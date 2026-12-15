import { randomBytes, randomInt, randomUUID } from "node:crypto";
import type { CommunityAccount, Prisma } from "@prisma/client";
import { sendCommunityCode } from "../email";
import { database, day, hour, limit, minute, prismaError, transaction } from "./db";
import { cleanEmail, CommunityError, digest, idField, localOtpEnabled, matchesDigest, seal, textField, unseal } from "./security";
import type { Viewer } from "./shared";

export const sessionAge = 7 * day;
const setupAge = 30 * minute;
const otpAge = 10 * minute;
const sessionPattern = /^[A-Za-z0-9_-]{43}$/;
const reserved = /^(?:admin|administrator|moderator|mod|support|staff|official|1008|1008_?network)(?:_|$)/;

export async function requestCode(rawEmail: unknown, ip: string) {
  const email = cleanEmail(rawEmail);
  const emailKey = digest("email", email);
  const id = randomUUID();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeKey = digest("otp", `${id}:${code}`);

  await transaction(async tx => {
    await limit(tx, "otp-send-ip", ip, ip === "shared" ? 40 : 15, hour);
    await limit(tx, "otp-send-address", emailKey, 5, hour);
    const previous = await tx.communityOtp.findUnique({ where: { emailKey } });
    if (previous && previous.expiresAt.getTime() > Date.now() + otpAge - minute) {
      throw new CommunityError(429, "Wait one minute before requesting another code.");
    }
    const expiresAt = new Date(Date.now() + otpAge);
    await tx.communityOtp.upsert({
      where: { emailKey },
      create: { id, emailKey, codeKey, expiresAt },
      update: { id, codeKey, expiresAt, attempts: 0, consumedAt: null },
    });
  });

  const localDelivery = localOtpEnabled();
  if (localDelivery) {
    console.info(`[Community local verification] ${email} → ${code}`);
  } else {
    try {
      await sendCommunityCode(email, code);
    } catch {
      await database().communityOtp.updateMany({ where: { id }, data: { consumedAt: new Date() } });
      throw new CommunityError(503, "Verification email could not be sent. Try again in a minute.");
    }
  }

  return { challenge: id, delivery: localDelivery ? "local-log" : "email" } as const;
}

export async function verifyCode(rawEmail: unknown, rawChallenge: unknown, code: unknown, ip: string, priorToken?: string) {
  const email = cleanEmail(rawEmail);
  const emailKey = digest("email", email);
  const id = idField(rawChallenge);
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw new CommunityError(400, "Enter the six-digit email code.");
  const token = randomBytes(32).toString("base64url");

  const result = await transaction(async tx => {
    await limit(tx, "otp-verify-ip", ip, ip === "shared" ? 160 : 45, 15 * minute);
    await limit(tx, "otp-verify-address", emailKey, 18, hour);
    const otp = await tx.communityOtp.findUnique({ where: { id } });
    if (!otp || otp.emailKey !== emailKey || otp.consumedAt || otp.expiresAt <= new Date() || otp.attempts >= 5) return null;
    if (!matchesDigest(digest("otp", `${id}:${code}`), otp.codeKey)) {
      await tx.communityOtp.update({ where: { id }, data: { attempts: { increment: 1 } } });
      return null;
    }

    await tx.communityOtp.update({ where: { id }, data: { consumedAt: new Date() } });
    const accountId = randomUUID();
    const account = await tx.communityAccount.upsert({
      where: { emailKey },
      create: { id: accountId, emailKey, emailCipher: seal(email, `account:${accountId}:email`) },
      update: {},
    });
    if (priorToken && sessionPattern.test(priorToken)) {
      await tx.communitySession.deleteMany({ where: { tokenKey: digest("session", priorToken) } });
    }
    const age = account.usernameCipher ? sessionAge : setupAge;
    await tx.communitySession.create({
      data: { accountId: account.id, tokenKey: digest("session", token), expiresAt: new Date(Date.now() + age) },
    });
    return { viewer: publicViewer(account), age };
  });

  if (!result) throw new CommunityError(400, "That code is invalid, expired, or has too many attempts. Request a new code if needed.");
  return { ...result, token };
}

export async function accountFor(token?: string, tx?: Prisma.TransactionClient) {
  if (!token || !sessionPattern.test(token)) return null;
  const session = await (tx ?? database()).communitySession.findUnique({
    where: { tokenKey: digest("session", token) },
    include: { account: true },
  });
  return session && session.expiresAt > new Date() ? session.account : null;
}

export function isModerator(account: Pick<CommunityAccount, "emailKey">) {
  return (process.env.COMMUNITY_MODERATORS ?? "").split(",").map(email => email.trim().toLowerCase())
    .some(email => email !== "" && digest("email", email) === account.emailKey);
}

export function handle(account: Pick<CommunityAccount, "id" | "usernameCipher">) {
  return account.usernameCipher ? unseal(account.usernameCipher, `account:${account.id}:username`) : "member";
}

export function publicViewer(account: CommunityAccount | null): Viewer | null {
  if (!account) return null;
  return {
    name: account.nameCipher ? unseal(account.nameCipher, `account:${account.id}:name`) : null,
    username: account.usernameCipher ? handle(account) : null,
    suspendedUntil: account.suspendedUntil && account.suspendedUntil > new Date() ? account.suspendedUntil.toISOString() : null,
    moderator: isModerator(account),
  };
}

export async function memberFor(token?: string, tx?: Prisma.TransactionClient) {
  const account = await accountFor(token, tx);
  if (!account?.usernameCipher) throw new CommunityError(401, "Sign in and finish your profile to access discussions.");
  return account;
}

export async function activeMember(tx: Prisma.TransactionClient, token?: string) {
  const account = await memberFor(token, tx);
  if (account.suspendedUntil && account.suspendedUntil > new Date()) {
    throw new CommunityError(403, "This account is temporarily suspended from posting and interacting.");
  }
  return account;
}

export async function setupProfile(token: string | undefined, rawName: unknown, rawUsername: unknown) {
  if (!token || !sessionPattern.test(token)) throw new CommunityError(401, "Verify your email first.");
  const name = textField(rawName, 2, 80, "Name");
  const username = textField(rawUsername, 3, 24, "Username").toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,23}$/.test(username) || reserved.test(username)) {
    throw new CommunityError(400, "Choose a username starting with a letter and using only letters, numbers, or underscores.");
  }

  try {
    return await transaction(async tx => {
      const account = await accountFor(token, tx);
      if (!account) throw new CommunityError(401, "Verify your email again to finish setup.");
      if (account.usernameCipher) return publicViewer(account);
      const updated = await tx.communityAccount.update({
        where: { id: account.id },
        data: {
          nameCipher: seal(name, `account:${account.id}:name`),
          usernameCipher: seal(username, `account:${account.id}:username`),
          usernameKey: digest("username", username),
        },
      });
      await tx.communitySession.update({
        where: { tokenKey: digest("session", token) },
        data: { expiresAt: new Date(Date.now() + sessionAge) },
      });
      return publicViewer(updated);
    });
  } catch (error) {
    if (prismaError(error, "P2002")) throw new CommunityError(409, "That username is already taken.");
    throw error;
  }
}

export async function signOut(token?: string) {
  if (token && sessionPattern.test(token)) {
    await database().communitySession.deleteMany({ where: { tokenKey: digest("session", token) } });
  }
}
