import { accountFor, activeMember, displayNameOf, effectiveRole, handle, isAdmin, isModerator } from "./auth";
import { database, day, limit, transaction, withDbRetry } from "./db";
import { invalidatePublicFeedCache, visiblePost } from "./feed";
import { createNotification } from "./notifications";
import { CommunityError, hasSecretKey, idField, unseal } from "./security";
import {
  activePostCutoff, isMemberRole, reportReasons,
  type AdminStats, type AuditEntry, type ModPost, type ModUser, type Page, type Report,
} from "./shared";

function safeUnseal(cipher: string | null | undefined, context: string) {
  if (!cipher || !hasSecretKey()) return "";
  try {
    return unseal(cipher, context);
  } catch {
    return "";
  }
}

async function requireModerator(token?: string) {
  const account = await accountFor(token);
  if (!account || (!account.username && !account.usernameCipher) || !isModerator(account) || (account.suspendedUntil && account.suspendedUntil > new Date())) {
    throw new CommunityError(403, "Moderator access is required.");
  }
  return account;
}

export async function reportContent(token: string | undefined, rawPost: unknown, rawComment: unknown, reason: unknown) {
  const postId = idField(rawPost);
  const commentId = rawComment ? idField(rawComment) : null;
  if (typeof reason !== "string" || !reportReasons.some(item => item === reason)) {
    throw new CommunityError(400, "Select a report reason.");
  }
  const targetKey = commentId ? `comment:${commentId}` : `post:${postId}`;
  await transaction(async tx => {
    const account = await activeMember(tx, token);
    await visiblePost(tx, postId, account.id);
    if (commentId && !await tx.communityComment.findFirst({
      where: { id: commentId, postId, hiddenAt: null, deletedAt: null }, select: { id: true },
    })) throw new CommunityError(404, "That comment is unavailable.");
    await limit(tx, "report-write", account.id, 10, day);
    await tx.communityReport.upsert({
      where: { reporterId_targetKey: { reporterId: account.id, targetKey } },
      create: { reporterId: account.id, postId, commentId, targetKey, reason },
      update: {},
    });
  });
}

export async function readReports(token?: string, cursor: string | null = null): Promise<Page<Report>> {
  await requireModerator(token);
  const size = 24;
  const rows = await withDbRetry(() => database().communityReport.findMany({
    where: { resolvedAt: null, post: { createdAt: { gte: activePostCutoff() }, deletedAt: null } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: {
      post: { include: { author: { select: { id: true, username: true, usernameCipher: true } } } },
      comment: { include: { author: { select: { id: true, username: true, usernameCipher: true } } } },
    },
  }));
  const slice = rows.slice(0, size);
  return {
    items: slice.map((row): Report => ({
      id: row.id,
      reason: row.reason,
      title: row.post.title ?? safeUnseal(row.post.titleCipher, `post:${row.postId}:title`),
      body: row.comment
        ? (row.comment.body ?? safeUnseal(row.comment.bodyCipher, `comment:${row.comment.id}:body`))
        : (row.post.body ?? safeUnseal(row.post.bodyCipher, `post:${row.postId}:body`)),
      username: handle(row.comment?.author ?? row.post.author),
      target: row.comment ? "comment" : "post",
      postId: row.postId,
      createdAt: row.createdAt.toISOString(),
    })),
    next: rows.length > size ? slice.at(-1)?.id ?? null : null,
  };
}

export async function resolveReport(token: string | undefined, rawId: unknown, action: unknown) {
  if (action !== "dismiss" && action !== "hide" && action !== "suspend" && action !== "ban") {
    throw new CommunityError(400, "Invalid report action.");
  }
  const id = idField(rawId);
  await transaction(async tx => {
    const moderator = await requireModerator(token);
    const report = await tx.communityReport.findFirst({
      where: { id, resolvedAt: null },
      include: { post: { select: { authorId: true } }, comment: { select: { authorId: true } } },
    });
    if (!report) throw new CommunityError(404, "That report has already been resolved.");
    const now = new Date();
    const targetAuthorId = report.comment?.authorId ?? report.post.authorId;

    if (action !== "dismiss") {
      if (report.commentId) {
        await tx.communityComment.update({ where: { id: report.commentId }, data: { hiddenAt: now } });
      } else {
        await tx.communityPost.update({ where: { id: report.postId }, data: { hiddenAt: now } });
      }
      await createNotification(tx, {
        accountId: targetAuthorId,
        actorId: moderator.id,
        type: "MODERATION",
        postId: report.postId,
        message: `A moderator removed your ${report.commentId ? "comment" : "post"} (${report.reason}).`,
      });
    }

    if (action === "suspend") {
      await tx.communityAccount.updateMany({
        where: { id: targetAuthorId, OR: [{ suspendedUntil: null }, { suspendedUntil: { lt: new Date(now.getTime() + 7 * day) } }] },
        data: { suspendedUntil: new Date(now.getTime() + 7 * day) },
      });
      await tx.communitySession.deleteMany({ where: { accountId: targetAuthorId } });
    } else if (action === "ban") {
      if (targetAuthorId === moderator.id) throw new CommunityError(400, "You cannot ban your own account.");
      await tx.communityAccount.update({ where: { id: targetAuthorId }, data: { bannedAt: now } });
      await tx.communitySession.deleteMany({ where: { accountId: targetAuthorId } });
    }

    await tx.communityReport.updateMany({
      where: action !== "dismiss" && !report.commentId
        ? { postId: report.postId, resolvedAt: null }
        : { targetKey: report.targetKey, resolvedAt: null },
      data: { resolvedAt: now },
    });

    await tx.communityAuditLog.create({
      data: {
        actorId: moderator.id,
        action: `REPORT_${action.toUpperCase()}`,
        targetType: report.commentId ? "comment" : "post",
        targetId: report.commentId ?? report.postId,
        details: report.reason,
      },
    });
  });
  invalidatePublicFeedCache();
}

export async function readAdminStats(token?: string): Promise<AdminStats> {
  await requireModerator(token);
  const db = database();
  const now = new Date();
  const cutoff = activePostCutoff(now.getTime());
  const [members, publicPosts, membersOnlyPosts, comments, openReports, suspendedUsers] = await Promise.all([
    db.communityAccount.count({ where: { bannedAt: null, deactivatedAt: null } }),
    db.communityPost.count({ where: { visibility: "PUBLIC", hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff } } }),
    db.communityPost.count({ where: { visibility: "MEMBERS_ONLY", hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff } } }),
    db.communityComment.count({ where: { hiddenAt: null, deletedAt: null, post: { hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff } } } }),
    db.communityReport.count({ where: { resolvedAt: null, post: { deletedAt: null, createdAt: { gte: cutoff } } } }),
    db.communityAccount.count({ where: { OR: [{ bannedAt: { not: null } }, { suspendedUntil: { gt: now } }] } }),
  ]);
  return { members, publicPosts, membersOnlyPosts, comments, openReports, suspendedUsers };
}

export async function readModPosts(token?: string, cursor: string | null = null): Promise<Page<ModPost>> {
  await requireModerator(token);
  const size = 25;
  const rows = await withDbRetry(() => database().communityPost.findMany({
    where: { deletedAt: null, createdAt: { gte: activePostCutoff() } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: {
      author: { select: { id: true, username: true, usernameCipher: true } },
      _count: { select: { comments: { where: { deletedAt: null } } } },
    },
  }));
  const slice = rows.slice(0, size);
  return {
    items: slice.map(post => ({
      id: post.id,
      title: post.title ?? safeUnseal(post.titleCipher, `post:${post.id}:title`) ?? "(Untitled)",
      pillar: post.pillar,
      visibility: post.visibility,
      username: handle(post.author),
      createdAt: post.createdAt.toISOString(),
      hiddenAt: post.hiddenAt ? post.hiddenAt.toISOString() : null,
      pinnedAt: post.pinnedAt ? post.pinnedAt.toISOString() : null,
      deletedAt: post.deletedAt ? post.deletedAt.toISOString() : null,
      commentCount: post._count.comments,
    })),
    next: rows.length > size ? slice.at(-1)?.id ?? null : null,
  };
}

export async function modUpdatePost(token: string | undefined, rawPostId: unknown, operation: unknown) {
  const postId = idField(rawPostId);
  if (operation !== "pin" && operation !== "unpin" && operation !== "hide" && operation !== "restore") {
    throw new CommunityError(400, "Invalid moderation operation.");
  }
  await transaction(async tx => {
    const moderator = await requireModerator(token);
    const post = await tx.communityPost.findFirst({ where: { id: postId, deletedAt: null, createdAt: { gte: activePostCutoff() } }, select: { id: true, authorId: true } });
    if (!post) throw new CommunityError(404, "Post not found.");
    const now = new Date();
    const data =
      operation === "pin" ? { pinnedAt: now } :
      operation === "unpin" ? { pinnedAt: null } :
      operation === "hide" ? { hiddenAt: now } :
      { hiddenAt: null };
    await tx.communityPost.update({ where: { id: postId }, data });
    await tx.communityAuditLog.create({
      data: { actorId: moderator.id, action: `POST_${operation.toUpperCase()}`, targetType: "post", targetId: postId },
    });
  });
  invalidatePublicFeedCache();
}

export async function readModUsers(token?: string, query?: string | null, cursor: string | null = null): Promise<Page<ModUser>> {
  await requireModerator(token);
  const size = 25;
  const q = query?.trim() ?? "";
  const rows = await withDbRetry(() => database().communityAccount.findMany({
    where: q ? {
      OR: [
        { username: { contains: q, mode: "insensitive" } },
        { displayName: { contains: q, mode: "insensitive" } },
      ],
    } : undefined,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: {
      _count: { select: { posts: { where: { deletedAt: null, createdAt: { gte: activePostCutoff() } } } } },
    },
  }));
  const slice = rows.slice(0, size);
  return {
    items: slice.map(acc => ({
      id: acc.id,
      username: handle(acc),
      displayName: displayNameOf(acc),
      role: effectiveRole(acc),
      createdAt: acc.createdAt.toISOString(),
      suspendedUntil: acc.suspendedUntil ? acc.suspendedUntil.toISOString() : null,
      bannedAt: acc.bannedAt ? acc.bannedAt.toISOString() : null,
      deactivatedAt: acc.deactivatedAt ? acc.deactivatedAt.toISOString() : null,
      postCount: acc._count.posts,
    })),
    next: rows.length > size ? slice.at(-1)?.id ?? null : null,
  };
}

export async function modUpdateUser(token: string | undefined, rawUserId: unknown, operation: unknown, roleValue?: unknown) {
  const userId = idField(rawUserId);
  if (operation !== "suspend" && operation !== "unsuspend" && operation !== "ban" && operation !== "unban" && operation !== "setRole") {
    throw new CommunityError(400, "Invalid user moderation action.");
  }
  await transaction(async tx => {
    const actor = await requireModerator(token);
    if (userId === actor.id) throw new CommunityError(400, "You cannot moderate your own account.");
    const target = await tx.communityAccount.findUnique({ where: { id: userId } });
    if (!target) throw new CommunityError(404, "Member not found.");
    if (isAdmin(target) && !isAdmin(actor)) {
      throw new CommunityError(403, "Only admins can moderate admin accounts.");
    }

    if (operation === "setRole") {
      if (!isAdmin(actor)) throw new CommunityError(403, "Admin role is required to change member roles.");
      if (!isMemberRole(roleValue)) throw new CommunityError(400, "Choose a valid role.");
      await tx.communityAccount.update({ where: { id: userId }, data: { role: roleValue } });
      await tx.communityAuditLog.create({
        data: { actorId: actor.id, action: "SET_ROLE", targetType: "account", targetId: userId, details: roleValue },
      });
      return;
    }

    const now = new Date();
    if (operation === "suspend") {
      await tx.communityAccount.update({ where: { id: userId }, data: { suspendedUntil: new Date(now.getTime() + 7 * day) } });
      await tx.communitySession.deleteMany({ where: { accountId: userId } });
      await createNotification(tx, { accountId: userId, actorId: actor.id, type: "MODERATION", message: "Your account has been temporarily suspended for 7 days." });
    } else if (operation === "unsuspend") {
      await tx.communityAccount.update({ where: { id: userId }, data: { suspendedUntil: null } });
    } else if (operation === "ban") {
      await tx.communityAccount.update({ where: { id: userId }, data: { bannedAt: now } });
      await tx.communitySession.deleteMany({ where: { accountId: userId } });
    } else if (operation === "unban") {
      await tx.communityAccount.update({ where: { id: userId }, data: { bannedAt: null } });
    }
    await tx.communityAuditLog.create({
      data: { actorId: actor.id, action: `USER_${operation.toUpperCase()}`, targetType: "account", targetId: userId },
    });
  });
}

export async function readAuditLogs(token?: string, cursor: string | null = null): Promise<Page<AuditEntry>> {
  await requireModerator(token);
  const size = 30;
  const rows = await database().communityAuditLog.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: { actor: { select: { id: true, username: true, usernameCipher: true } } },
  });
  const slice = rows.slice(0, size);
  return {
    items: slice.map(row => ({
      id: row.id,
      actorUsername: row.actor ? handle(row.actor) : null,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      details: row.details,
      createdAt: row.createdAt.toISOString(),
    })),
    next: rows.length > size ? slice.at(-1)?.id ?? null : null,
  };
}
