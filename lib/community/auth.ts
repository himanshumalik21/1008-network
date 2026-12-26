import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { after } from "next/server";
import type { CommunityAccount, Prisma } from "@prisma/client";
import { sendCommunityCode, sendExistingCommunityAccountNotice } from "../email";
import { database, day, hour, limit, minute, prismaError, transaction, withDbRetry } from "./db";
import { cleanupExpiredAuthRows } from "./migration";
import { createNotification } from "./notifications";
import {
  cleanEmail, cleanOptionalUrl, CommunityError, digest, hasSecretKey, idField, localOtpEnabled,
  matchesDigest, optionalTextField, parseTagList, seal, textField, unseal,
} from "./security";
import { hashPassword, passwordInput, verifyPassword } from "./password";
import {
  activePostCutoff, isMemberRole, profileCompletionPercent, type MemberCard, type MemberRole, type Page,
  type PublicProfile, type SessionItem, type Viewer,
} from "./shared";

export const sessionAge = 7 * day;
const setupAge = 30 * minute;
const otpAge = 10 * minute;
const sessionPattern = /^[A-Za-z0-9_-]{43}$/;
const reserved = /^(?:admin|administrator|moderator|mod|support|staff|official|1008|1008_?network)(?:_|$)/;
const websiteAuthorId = "bc600074-5fd6-4a28-85cc-6d56ce818c76";

type PasswordPurpose = "signup" | "reset";

function passwordPurpose(value: unknown): PasswordPurpose {
  if (value === "signup" || value === "reset") return value;
  throw new CommunityError(400, "Invalid verification request.");
}

function envModerator(emailKey: string) {
  if (!hasSecretKey()) return false;
  return (process.env.COMMUNITY_MODERATORS ?? "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .some(email => email !== "" && digest("email", email) === emailKey);
}

export function effectiveRole(account: Pick<CommunityAccount, "emailKey" | "role">): MemberRole {
  if (envModerator(account.emailKey)) return "ADMIN";
  return isMemberRole(account.role) ? account.role : "MEMBER";
}

export function isAdmin(account: Pick<CommunityAccount, "emailKey" | "role">) {
  return effectiveRole(account) === "ADMIN";
}

export function isModerator(account: Pick<CommunityAccount, "emailKey" | "role">) {
  const role = effectiveRole(account);
  return role === "ADMIN" || role === "MODERATOR";
}

export function handle(account: Pick<CommunityAccount, "id" | "username" | "usernameCipher">) {
  if (account.username) return account.username;
  if (account.usernameCipher && hasSecretKey()) {
    try {
      return unseal(account.usernameCipher, `account:${account.id}:username`);
    } catch {
      return "member";
    }
  }
  return "member";
}

export function displayNameOf(account: Pick<CommunityAccount, "id" | "displayName" | "nameCipher" | "username" | "usernameCipher">) {
  if (account.displayName) return account.displayName;
  if (account.nameCipher && hasSecretKey()) {
    try {
      return unseal(account.nameCipher, `account:${account.id}:name`);
    } catch {
      // Fallback to username
    }
  }
  return handle(account);
}

export async function requestPasswordCode(rawEmail: unknown, rawPurpose: unknown, ip: string) {
  const purpose = passwordPurpose(rawPurpose);
  const email = cleanEmail(rawEmail);
  const emailKey = digest("email", email);
  const challengeKey = digest("password-challenge", `${purpose}:${emailKey}`);
  const id = randomUUID();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeKey = digest("otp", `${id}:${code}`);

  const notification = await transaction(async tx => {
    await limit(tx, "otp-send-ip", ip, ip === "shared" ? 40 : 15, hour);
    await limit(tx, "otp-send-address", emailKey, 5, hour);
    await limit(tx, "otp-send-daily", emailKey, 12, day);
    await limit(tx, "otp-send-global", "all", 350, hour);
    const previous = await tx.communityOtp.findUnique({ where: { emailKey: challengeKey } });
    if (previous && previous.expiresAt.getTime() > Date.now() + otpAge - minute) {
      throw new CommunityError(429, "Wait one minute before requesting another code.");
    }
    const account = await tx.communityAccount.findUnique({ where: { emailKey }, select: { id: true, bannedAt: true } });
    const notification =
      account?.bannedAt ? "none" :
      purpose === "signup" && account ? "existing-account" :
      purpose === "reset" && !account ? "none" : "code";
    const expiresAt = new Date(Date.now() + otpAge);
    const details = { id, codeKey, expiresAt, attempts: 0, consumedAt: notification === "code" ? null : new Date() };
    await tx.communityOtp.upsert({
      where: { emailKey: challengeKey },
      create: { ...details, emailKey: challengeKey },
      update: details,
    });
    return notification;
  });

  const local = localOtpEnabled();
  after(async () => {
    void cleanupExpiredAuthRows().catch(() => {});
    if (notification === "none") return;
    if (local) {
      if (notification === "existing-account") console.info("[Community local mail] Existing account notice");
      else console.info(`[Community local verification] ${email} → ${code}`);
      return;
    }
    try {
      if (notification === "existing-account") await sendExistingCommunityAccountNotice(email);
      else await sendCommunityCode(email, code, purpose);
    } catch {
      console.error("[community] account email delivery failed");
    }
  });
  return { challenge: id, delivery: local ? "local-log" : "email" } as const;
}

async function createSession(tx: Prisma.TransactionClient, account: CommunityAccount, priorToken?: string) {
  const now = new Date();
  await tx.communitySession.deleteMany({
    where: {
      OR: [
        ...(priorToken && sessionPattern.test(priorToken) ? [{ tokenKey: digest("session", priorToken) }] : []),
        { accountId: account.id, expiresAt: { lte: now } },
      ],
    },
  });
  const token = randomBytes(32).toString("base64url");
  const hasProfile = Boolean(account.username || account.usernameCipher);
  const age = hasProfile ? sessionAge : setupAge;
  await tx.communitySession.create({
    data: { accountId: account.id, tokenKey: digest("session", token), expiresAt: new Date(Date.now() + age) },
  });
  return { viewer: await viewerForAccount(account, tx), age, token };
}

export async function signInWithPassword(rawEmail: unknown, rawPassword: unknown, ip: string, priorToken?: string) {
  const emailKey = digest("email", cleanEmail(rawEmail));
  const password = passwordInput(rawPassword);
  const account = await transaction(async tx => {
    await limit(tx, "password-login-ip", ip, ip === "shared" ? 60 : 24, 15 * minute);
    await limit(tx, "password-login-address", emailKey, 12, 15 * minute);
    await limit(tx, "password-login-global", "all", 400, minute);
    return tx.communityAccount.findUnique({ where: { emailKey } });
  });
  const valid = await verifyPassword(password, account?.passwordHash);
  const incorrect = "Email or password is incorrect.";
  if (!valid || !account) throw new CommunityError(401, incorrect);
  if (account.bannedAt) throw new CommunityError(403, "This account has been permanently suspended for violating guidelines.");

  const result = await transaction(async tx => {
    const current = await tx.communityAccount.findUnique({ where: { id: account.id } });
    if (!current || current.passwordHash !== account.passwordHash) throw new CommunityError(401, incorrect);
    const updated = current.deactivatedAt
      ? await tx.communityAccount.update({ where: { id: current.id }, data: { deactivatedAt: null } })
      : current;
    return createSession(tx, updated, priorToken);
  });
  after(() => { void cleanupExpiredAuthRows().catch(() => {}); });
  return result;
}

export async function completePassword(
  rawEmail: unknown, rawPurpose: unknown, rawChallenge: unknown, code: unknown,
  rawPassword: unknown, ip: string, priorToken?: string,
) {
  const purpose = passwordPurpose(rawPurpose);
  const email = cleanEmail(rawEmail);
  const emailKey = digest("email", email);
  const challengeKey = digest("password-challenge", `${purpose}:${emailKey}`);
  const id = idField(rawChallenge);
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw new CommunityError(400, "Enter the six-digit email code.");
  const password = passwordInput(rawPassword, true, email);

  const result = await transaction(async tx => {
    await limit(tx, "otp-verify-ip", ip, ip === "shared" ? 160 : 45, 15 * minute);
    await limit(tx, "otp-verify-address", emailKey, 18, hour);
    const otp = await tx.communityOtp.findUnique({ where: { id } });
    if (!otp || otp.emailKey !== challengeKey || otp.consumedAt || otp.expiresAt <= new Date() || otp.attempts >= 5) return null;
    if (!matchesDigest(digest("otp", `${id}:${code}`), otp.codeKey)) {
      await tx.communityOtp.update({ where: { id }, data: { attempts: { increment: 1 } } });
      return null;
    }

    const account = await tx.communityAccount.findUnique({ where: { emailKey } });
    if (purpose === "reset" ? !account || Boolean(account.bannedAt) : Boolean(account)) return null;
    const passwordHash = await hashPassword(password);
    await tx.communityOtp.update({ where: { id }, data: { consumedAt: new Date() } });
    if (account) {
      await tx.communitySession.deleteMany({ where: { accountId: account.id } });
      await tx.communityAccount.update({ where: { id: account.id }, data: { passwordHash, deactivatedAt: null } });
      await createNotification(tx, {
        accountId: account.id,
        type: "SECURITY",
        message: "Your account password was reset via email verification.",
      });
      return { session: null };
    }

    const accountId = randomUUID();
    const role = envModerator(emailKey) ? "ADMIN" : "MEMBER";
    const created = await tx.communityAccount.create({
      data: { id: accountId, emailKey, emailCipher: seal(email, `account:${accountId}:email`), passwordHash, role },
    });
    return { session: await createSession(tx, created, priorToken) };
  }, { serializable: true });

  if (!result) throw new CommunityError(400, "That code is invalid, expired, or has too many attempts. Request a new code if needed.");
  return result;
}

export async function accountFor(token?: string, tx?: Prisma.TransactionClient) {
  if (!token || !sessionPattern.test(token)) return null;
  const run = async () => {
    const db = tx ?? database();
    const session = await db.communitySession.findUnique({
      where: { tokenKey: digest("session", token) },
      include: { account: true },
    });
    if (!session || session.expiresAt <= new Date()) return null;
    if (session.account.bannedAt || session.account.deactivatedAt) return null;
    if (!tx && Date.now() - session.lastSeenAt.getTime() > 5 * minute) {
      void db.communitySession.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
    }
    return session.account;
  };
  return tx ? run() : withDbRetry(run);
}

export function publicViewer(account: CommunityAccount | null, unreadNotifications = 0): Viewer | null {
  if (!account) return null;
  const role = effectiveRole(account);
  const username = account.username ?? (account.usernameCipher ? handle(account) : null);
  const name = account.displayName ?? (account.nameCipher ? displayNameOf(account) : null);
  return {
    id: account.id,
    name: username ? name : null,
    username,
    headline: account.headline ?? null,
    bio: account.bio ?? null,
    location: account.location ?? null,
    industry: account.industry ?? null,
    roleTitle: account.roleTitle ?? null,
    company: account.company ?? null,
    websiteUrl: account.websiteUrl ?? null,
    linkedinUrl: account.linkedinUrl ?? null,
    skills: account.skills ?? [],
    seekingHelp: account.seekingHelp ?? [],
    offeringHelp: account.offeringHelp ?? [],
    profileVisibility: account.profileVisibility === "MEMBERS_ONLY" ? "MEMBERS_ONLY" : "PUBLIC",
    role,
    suspendedUntil: account.suspendedUntil && account.suspendedUntil > new Date() ? account.suspendedUntil.toISOString() : null,
    moderator: role === "ADMIN" || role === "MODERATOR",
    admin: role === "ADMIN",
    unreadNotifications,
    onboardingCompleted: Boolean(account.onboardingCompletedAt),
    notifyReplies: account.notifyReplies,
    notifyMentions: account.notifyMentions,
    notifyModeration: account.notifyModeration,
    notifyDigest: account.notifyDigest,
  };
}

export async function viewerForAccount(account: CommunityAccount | null, tx?: Prisma.TransactionClient): Promise<Viewer | null> {
  if (!account) return null;
  const db = tx ?? database();
  const unread = await db.communityNotification.count({
    where: {
      accountId: account.id,
      readAt: null,
      OR: [{ postId: null }, { post: { createdAt: { gte: activePostCutoff() }, deletedAt: null } }],
    },
  });
  return publicViewer(account, unread);
}

export async function memberFor(token?: string, tx?: Prisma.TransactionClient) {
  const account = await accountFor(token, tx);
  if (!account || (!account.username && !account.usernameCipher)) {
    throw new CommunityError(401, "Sign in and finish your profile to access member features.");
  }
  return account;
}

export async function activeMember(tx: Prisma.TransactionClient, token?: string) {
  const account = await memberFor(token, tx);
  if (account.bannedAt) throw new CommunityError(403, "This account has been permanently suspended.");
  if (account.suspendedUntil && account.suspendedUntil > new Date()) {
    throw new CommunityError(403, "This account is temporarily suspended from posting and interacting.");
  }
  return account;
}

export async function setupProfile(
  token: string | undefined,
  rawName: unknown,
  rawUsername: unknown,
  optionalFields?: Record<string, unknown>,
) {
  if (!token || !sessionPattern.test(token)) throw new CommunityError(401, "Verify your email first.");
  const name = textField(rawName, 2, 80, "Name");
  const username = textField(rawUsername, 3, 24, "Username").toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,23}$/.test(username) || reserved.test(username)) {
    throw new CommunityError(400, "Choose a username starting with a letter and using only letters, numbers, or underscores.");
  }

  const extra = optionalFields ? parseProfileExtras(optionalFields) : {};

  try {
    return await transaction(async tx => {
      const account = await accountFor(token, tx);
      if (!account) throw new CommunityError(401, "Verify your email again to finish setup.");
      if (account.username || account.usernameCipher) return viewerForAccount(account, tx);
      const updated = await tx.communityAccount.update({
        where: { id: account.id },
        data: {
          nameCipher: seal(name, `account:${account.id}:name`),
          usernameCipher: seal(username, `account:${account.id}:username`),
          usernameKey: digest("username", username),
          username,
          displayName: name,
          onboardingCompletedAt: new Date(),
          ...extra,
        },
      });
      await tx.communitySession.update({
        where: { tokenKey: digest("session", token) },
        data: { expiresAt: new Date(Date.now() + sessionAge) },
      });
      return viewerForAccount(updated, tx);
    });
  } catch (error) {
    if (prismaError(error, "P2002")) throw new CommunityError(409, "That username is already taken.");
    throw error;
  }
}

function parseProfileExtras(input: Record<string, unknown>) {
  return {
    headline: optionalTextField(input.headline, 120, "Headline"),
    bio: optionalTextField(input.bio, 800, "Biography", true),
    location: optionalTextField(input.location, 80, "Location"),
    industry: optionalTextField(input.industry, 80, "Industry"),
    roleTitle: optionalTextField(input.roleTitle, 80, "Professional role"),
    company: optionalTextField(input.company, 80, "Company or venture"),
    websiteUrl: cleanOptionalUrl(input.websiteUrl, "Website"),
    linkedinUrl: cleanOptionalUrl(input.linkedinUrl, "LinkedIn"),
    skills: parseTagList(input.skills, 10, 36, "Skills"),
    seekingHelp: parseTagList(input.seekingHelp, 6, 48, "Seeking help"),
    offeringHelp: parseTagList(input.offeringHelp, 6, 48, "Offering help"),
  };
}

export async function updateProfile(token: string | undefined, input: Record<string, unknown>) {
  const account = await activeMember(database(), token);
  const displayName = textField(input.name ?? input.displayName, 2, 80, "Name");
  const extras = parseProfileExtras(input);
  const profileVisibility = input.profileVisibility === "MEMBERS_ONLY" ? "MEMBERS_ONLY" : "PUBLIC";

  const updated = await transaction(async tx => {
    await limit(tx, "profile-update", account.id, 20, hour);
    return tx.communityAccount.update({
      where: { id: account.id },
      data: {
        nameCipher: seal(displayName, `account:${account.id}:name`),
        displayName,
        profileVisibility,
        onboardingCompletedAt: account.onboardingCompletedAt ?? new Date(),
        ...extras,
      },
    });
  });
  return viewerForAccount(updated);
}

export async function updatePreferences(token: string | undefined, input: Record<string, unknown>) {
  const account = await memberFor(token);
  const data = {
    ...(typeof input.notifyReplies === "boolean" && { notifyReplies: input.notifyReplies }),
    ...(typeof input.notifyMentions === "boolean" && { notifyMentions: input.notifyMentions }),
    ...(typeof input.notifyModeration === "boolean" && { notifyModeration: input.notifyModeration }),
    ...(typeof input.notifyDigest === "boolean" && { notifyDigest: input.notifyDigest }),
    ...(input.profileVisibility === "PUBLIC" || input.profileVisibility === "MEMBERS_ONLY"
      ? { profileVisibility: input.profileVisibility }
      : {}),
  };
  const updated = await database().communityAccount.update({ where: { id: account.id }, data });
  return viewerForAccount(updated);
}

export async function changePassword(
  token: string | undefined,
  currentPasswordRaw: unknown,
  newPasswordRaw: unknown,
  ip: string,
) {
  const account = await memberFor(token);
  const currentPassword = passwordInput(currentPasswordRaw);
  let email = "";
  if (account.emailCipher && hasSecretKey()) {
    try {
      email = unseal(account.emailCipher, `account:${account.id}:email`);
    } catch {
      email = "";
    }
  }
  const newPassword = passwordInput(newPasswordRaw, true, email);
  await transaction(tx => limit(tx, "sensitive-pw-verify", account.id, 10, 15 * minute));
  const valid = await verifyPassword(currentPassword, account.passwordHash);
  if (!valid) throw new CommunityError(401, "Current password is incorrect.");

  const newHash = await hashPassword(newPassword);
  await transaction(async tx => {
    await limit(tx, "password-change", account.id, 5, hour);
    await limit(tx, "password-change-ip", ip, 15, hour);
    const currentTokenKey = token && sessionPattern.test(token) ? digest("session", token) : "";
    await tx.communityAccount.update({ where: { id: account.id }, data: { passwordHash: newHash } });
    await tx.communitySession.deleteMany({
      where: { accountId: account.id, ...(currentTokenKey && { tokenKey: { not: currentTokenKey } }) },
    });
    await createNotification(tx, {
      accountId: account.id,
      type: "SECURITY",
      message: "Your password was changed and other active sessions were signed out.",
    });
  });
}

export async function requestEmailChange(token: string | undefined, rawNewEmail: unknown, currentPasswordRaw: unknown, ip: string) {
  const account = await memberFor(token);
  const currentPassword = passwordInput(currentPasswordRaw);
  await transaction(tx => limit(tx, "sensitive-pw-verify", account.id, 10, 15 * minute));
  if (!await verifyPassword(currentPassword, account.passwordHash)) {
    throw new CommunityError(401, "Current password is incorrect.");
  }
  const newEmail = cleanEmail(rawNewEmail);
  const newEmailKey = digest("email", newEmail);
  if (newEmailKey === account.emailKey) throw new CommunityError(400, "Enter a different email address.");

  const id = randomUUID();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeKey = digest("otp", `${id}:${code}`);
  const challengeKey = digest("email-change", `${account.id}:${newEmailKey}`);

  await transaction(async tx => {
    await limit(tx, "email-change-ip", ip, 10, hour);
    await limit(tx, "email-change-account", account.id, 4, day);
    const existing = await tx.communityAccount.findUnique({ where: { emailKey: newEmailKey }, select: { id: true } });
    if (existing) throw new CommunityError(409, "That email address is already linked to another account.");

    const expiresAt = new Date(Date.now() + otpAge);
    await tx.communityAccount.update({
      where: { id: account.id },
      data: {
        pendingEmailKey: newEmailKey,
        pendingEmailCipher: seal(newEmail, `account:${account.id}:pending-email`),
      },
    });
    await tx.communityOtp.upsert({
      where: { emailKey: challengeKey },
      create: { id, emailKey: challengeKey, codeKey, expiresAt, attempts: 0, consumedAt: null },
      update: { id, codeKey, expiresAt, attempts: 0, consumedAt: null },
    });
  });

  const local = localOtpEnabled();
  after(async () => {
    if (local) {
      console.info(`[Community email-change code] ${newEmail} → ${code}`);
      return;
    }
    try {
      await sendCommunityCode(newEmail, code, "email_change");
    } catch {
      console.error("[community] email-change verification delivery failed");
    }
  });
  return { challenge: id, delivery: local ? "local-log" : "email" } as const;
}

export async function confirmEmailChange(token: string | undefined, rawChallenge: unknown, rawNewEmail: unknown, code: unknown) {
  const account = await memberFor(token);
  const id = idField(rawChallenge);
  const newEmail = cleanEmail(rawNewEmail);
  const newEmailKey = digest("email", newEmail);
  const challengeKey = digest("email-change", `${account.id}:${newEmailKey}`);
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw new CommunityError(400, "Enter the six-digit verification code.");

  await transaction(async tx => {
    await limit(tx, "email-change-verify", account.id, 12, hour);
    const fresh = await tx.communityAccount.findUnique({ where: { id: account.id } });
    if (!fresh || fresh.pendingEmailKey !== newEmailKey) throw new CommunityError(400, "No matching pending email change.");
    const otp = await tx.communityOtp.findUnique({ where: { id } });
    if (!otp || otp.emailKey !== challengeKey || otp.consumedAt || otp.expiresAt <= new Date() || otp.attempts >= 5) {
      throw new CommunityError(400, "That verification code is invalid or expired.");
    }
    if (!matchesDigest(digest("otp", `${id}:${code}`), otp.codeKey)) {
      await tx.communityOtp.update({ where: { id }, data: { attempts: { increment: 1 } } });
      throw new CommunityError(400, "Incorrect verification code.");
    }
    const taken = await tx.communityAccount.findUnique({ where: { emailKey: newEmailKey }, select: { id: true } });
    if (taken) throw new CommunityError(409, "That email address is already linked to another account.");

    await tx.communityOtp.update({ where: { id }, data: { consumedAt: new Date() } });
    await tx.communityAccount.update({
      where: { id: account.id },
      data: {
        emailKey: newEmailKey,
        emailCipher: seal(newEmail, `account:${account.id}:email`),
        pendingEmailKey: null,
        pendingEmailCipher: null,
      },
    });
    await createNotification(tx, {
      accountId: account.id,
      type: "SECURITY",
      message: `Your account email address was updated to ${newEmail}.`,
    });
  }, { serializable: true });
}

export async function listSessions(token: string | undefined): Promise<SessionItem[]> {
  const account = await memberFor(token);
  const currentKey = token && sessionPattern.test(token) ? digest("session", token) : "";
  const rows = await database().communitySession.findMany({
    where: { accountId: account.id, expiresAt: { gt: new Date() } },
    orderBy: [{ lastSeenAt: "desc" }],
    take: 20,
    select: { id: true, tokenKey: true, createdAt: true, lastSeenAt: true, expiresAt: true },
  });
  return rows.map(row => ({
    id: row.id,
    current: row.tokenKey === currentKey,
    createdAt: row.createdAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  }));
}

export async function revokeOtherSessions(token: string | undefined) {
  const account = await memberFor(token);
  const currentKey = token && sessionPattern.test(token) ? digest("session", token) : "";
  await database().communitySession.deleteMany({
    where: { accountId: account.id, ...(currentKey && { tokenKey: { not: currentKey } }) },
  });
}

export async function deactivateAccount(token: string | undefined, currentPasswordRaw: unknown) {
  const account = await memberFor(token);
  const currentPassword = passwordInput(currentPasswordRaw);
  await transaction(tx => limit(tx, "sensitive-pw-verify", account.id, 10, 15 * minute));
  if (!await verifyPassword(currentPassword, account.passwordHash)) {
    throw new CommunityError(401, "Current password is incorrect.");
  }
  await transaction(async tx => {
    await tx.communityAccount.update({ where: { id: account.id }, data: { deactivatedAt: new Date() } });
    await tx.communitySession.deleteMany({ where: { accountId: account.id } });
  });
}

export async function deleteAccount(token: string | undefined, currentPasswordRaw: unknown) {
  const account = await memberFor(token);
  const currentPassword = passwordInput(currentPasswordRaw);
  await transaction(tx => limit(tx, "sensitive-pw-verify", account.id, 10, 15 * minute));
  if (!await verifyPassword(currentPassword, account.passwordHash)) {
    throw new CommunityError(401, "Current password is incorrect.");
  }
  await transaction(async tx => {
    // Delete author's comments/posts (cascades reactions/bookmarks/reports) then delete account
    await tx.communityComment.deleteMany({ where: { authorId: account.id } });
    await tx.communityPost.deleteMany({ where: { authorId: account.id } });
    await tx.communityAccount.delete({ where: { id: account.id } });
  });
}

export async function exportMyData(token: string | undefined) {
  const account = await memberFor(token);
  const db = database();
  const cutoff = activePostCutoff();
  const [posts, comments, bookmarks] = await Promise.all([
    db.communityPost.findMany({
      where: { authorId: account.id, deletedAt: null, createdAt: { gte: cutoff } },
      orderBy: { createdAt: "desc" },
      select: { id: true, pillar: true, visibility: true, intent: true, title: true, body: true, hashtags: true, location: true, createdAt: true },
    }),
    db.communityComment.findMany({
      where: { authorId: account.id, deletedAt: null, post: { deletedAt: null, createdAt: { gte: cutoff } } },
      orderBy: { createdAt: "desc" },
      select: { id: true, postId: true, body: true, createdAt: true },
    }),
    db.communityBookmark.findMany({
      where: { accountId: account.id, post: { deletedAt: null, createdAt: { gte: cutoff } } },
      orderBy: { createdAt: "desc" },
      select: { postId: true, createdAt: true },
    }),
  ]);
  const email = unseal(account.emailCipher, `account:${account.id}:email`);
  return {
    exportedAt: new Date().toISOString(),
    profile: {
      username: handle(account),
      displayName: displayNameOf(account),
      email,
      headline: account.headline,
      bio: account.bio,
      location: account.location,
      industry: account.industry,
      roleTitle: account.roleTitle,
      company: account.company,
      websiteUrl: account.websiteUrl,
      linkedinUrl: account.linkedinUrl,
      skills: account.skills,
      seekingHelp: account.seekingHelp,
      offeringHelp: account.offeringHelp,
      profileVisibility: account.profileVisibility,
      createdAt: account.createdAt.toISOString(),
    },
    posts,
    comments,
    bookmarks,
  };
}

export async function readPublicProfile(
  rawUsername: string,
  viewerToken?: string,
  preloadedViewer?: CommunityAccount | null,
): Promise<PublicProfile | null> {
  const viewer = preloadedViewer !== undefined ? preloadedViewer : await accountFor(viewerToken);
  const username = rawUsername.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,24}$/.test(username)) return null;

  const db = database();
  const cutoff = activePostCutoff();
  const account = await withDbRetry(() => db.communityAccount.findFirst({
    where: {
      OR: [
        { username },
        ...(hasSecretKey() ? [{ usernameKey: digest("username", username) }] : []),
      ],
      bannedAt: null,
      deactivatedAt: null,
    },
    include: {
      _count: {
        select: {
          posts: { where: { hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff }, ...(viewer ? {} : { visibility: "PUBLIC" }) } },
          comments: { where: { hiddenAt: null, deletedAt: null, post: { hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff }, ...(viewer ? {} : { visibility: "PUBLIC" }) } } },
        },
      },
    },
  }));
  if (!account) return null;

  const isOwner = viewer?.id === account.id;
  const mod = viewer ? isModerator(viewer) : false;
  const restricted = account.profileVisibility === "MEMBERS_ONLY" && !viewer;
  const displayName = displayNameOf(account);
  const resolvedUsername = handle(account);
  const completionPercent = profileCompletionPercent({
    name: displayName,
    username: resolvedUsername,
    headline: account.headline,
    bio: account.bio,
    location: account.location,
    industry: account.industry,
    roleTitle: account.roleTitle,
    skills: account.skills,
    seekingHelp: account.seekingHelp,
    offeringHelp: account.offeringHelp,
  });

  if (restricted && !isOwner && !mod) {
    return {
      username: resolvedUsername,
      displayName,
      headline: null,
      bio: null,
      location: null,
      industry: null,
      roleTitle: null,
      company: null,
      websiteUrl: null,
      linkedinUrl: null,
      skills: [],
      seekingHelp: [],
      offeringHelp: [],
      profileVisibility: "MEMBERS_ONLY",
      role: effectiveRole(account),
      official: account.id === websiteAuthorId,
      joinedAt: account.createdAt.toISOString(),
      postCount: account._count.posts,
      commentCount: account._count.comments,
      completionPercent,
      restricted: true,
    };
  }

  return {
    username: resolvedUsername,
    displayName,
    headline: account.headline,
    bio: account.bio,
    location: account.location,
    industry: account.industry,
    roleTitle: account.roleTitle,
    company: account.company,
    websiteUrl: account.websiteUrl,
    linkedinUrl: account.linkedinUrl,
    skills: account.skills,
    seekingHelp: account.seekingHelp,
    offeringHelp: account.offeringHelp,
    profileVisibility: account.profileVisibility === "MEMBERS_ONLY" ? "MEMBERS_ONLY" : "PUBLIC",
    role: effectiveRole(account),
    official: account.id === websiteAuthorId,
    joinedAt: account.createdAt.toISOString(),
    postCount: account._count.posts,
    commentCount: account._count.comments,
    completionPercent,
  };
}

export async function readMembersDirectory(
  params: { q?: string | null; role?: string | null; location?: string | null; skill?: string | null },
  cursor: string | null,
  viewerToken?: string,
): Promise<Page<MemberCard>> {
  const viewer = await accountFor(viewerToken);
  const db = database();
  const size = 24;

  const q = params.q?.trim() || "";
  const location = params.location?.trim() || "";
  const role = params.role?.trim() || "";
  const skill = params.skill?.trim() || "";

  const rows = await withDbRetry(() => db.communityAccount.findMany({
    where: {
      id: { not: websiteAuthorId },
      bannedAt: null,
      deactivatedAt: null,
      username: { not: null },
      ...(viewer ? {} : { profileVisibility: "PUBLIC" }),
      ...(location && { location: { contains: location, mode: "insensitive" } }),
      ...(role && { OR: [{ roleTitle: { contains: role, mode: "insensitive" } }, { headline: { contains: role, mode: "insensitive" } }] }),
      ...(skill && { skills: { has: skill } }),
      ...(q && {
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
          { headline: { contains: q, mode: "insensitive" } },
          { company: { contains: q, mode: "insensitive" } },
          { industry: { contains: q, mode: "insensitive" } },
          { roleTitle: { contains: q, mode: "insensitive" } },
          { location: { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: {
      _count: {
        select: { posts: { where: { hiddenAt: null, deletedAt: null, visibility: "PUBLIC", createdAt: { gte: activePostCutoff() } } } },
      },
    },
  }));

  const page = rows.slice(0, size);
  const items: MemberCard[] = page.map(acc => ({
    username: handle(acc),
    displayName: displayNameOf(acc),
    headline: acc.headline,
    location: acc.location,
    industry: acc.industry,
    roleTitle: acc.roleTitle,
    company: acc.company,
    skills: acc.skills,
    seekingHelp: acc.seekingHelp,
    offeringHelp: acc.offeringHelp,
    postCount: acc._count.posts,
  }));

  return {
    items,
    next: rows.length > size ? page.at(-1)?.id ?? null : null,
  };
}

export async function signOut(token?: string) {
  if (token && sessionPattern.test(token)) {
    await database().communitySession.deleteMany({ where: { tokenKey: digest("session", token) } });
  }
}
