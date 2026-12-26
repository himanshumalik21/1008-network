import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { accountFor, activeMember, handle, isModerator, memberFor, publicViewer } from "./auth";
import { database, day, hour, increment, limit, minute, transaction } from "./db";
import { CommunityError, contentFingerprint, idField, moderationReason, seal, textField, unseal } from "./security";
import { recentPostSource } from "./recent-posts";
import { websiteAuthorId } from "./website-posts";
import { isPillar, isReaction, parseHashtags, postLimits, reportReasons, splitPostText, type Comment, type Page, type Post, type Report } from "./shared";

const postSize = 12;
const commentSize = 24;
const authorSelect = { id: true, usernameCipher: true } as const;

function cursorFor(cursor: string | null): { cursor?: { id: string }; skip?: number } {
  return cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {};
}

function pageOf<T extends { id: string }>(items: T[], size: number): Page<T> {
  const page = items.slice(0, size);
  return { items: page, next: items.length > size ? page.at(-1)?.id ?? null : null };
}

const searchScanSize = 120;

export async function readFeed(rawPillar: string | null, sort: string | null, cursor: string | null, token?: string, rawSearch?: string | null, ownOnly = false) {
  const account = await memberFor(token);
  const pillar = isPillar(rawPillar) ? rawPillar : undefined;
  if (rawPillar !== "all" && !pillar) throw new CommunityError(400, "Choose a community pillar.");
  const terms = rawSearch ? textField(rawSearch, 2, 100, "Search").toLowerCase().split(/\s+/u) : [];
  const db = database();
  if (terms.length) await transaction(tx => limit(tx, "post-search", account.id, 30, minute));
  const candidates = await db.communityPost.findMany({
    where: { pillar, hiddenAt: null, ...(ownOnly && { authorId: account.id }) },
    orderBy: ownOnly || terms.length || sort === "latest" ? [{ createdAt: "desc" }, { id: "desc" }] : [{ activityAt: "desc" }, { id: "desc" }],
    take: terms.length ? searchScanSize + 1 : postSize + 1,
    ...cursorFor(cursor),
    select: {
      id: true, pillar: true, titleCipher: true, bodyCipher: true, createdAt: true,
      author: { select: authorSelect },
      _count: { select: { comments: { where: { hiddenAt: null } } } },
      reactions: {
        where: { accountId: account.id },
        select: { kind: true },
      },
    },
  });
  const scanned = terms.length ? candidates.slice(0, searchScanSize) : candidates;
  const readable = scanned.flatMap(post => {
    if (!isPillar(post.pillar)) return [];
    const title = unseal(post.titleCipher, `post:${post.id}:title`);
    const { body, hashtags } = splitPostText(unseal(post.bodyCipher, `post:${post.id}:body`));
    const official = post.author.id === websiteAuthorId;
    const username = official ? "1008-network" : handle(post.author);
    const searchable = `${title}\n${body}\n@${username}\n${hashtags.map(tag => `#${tag}`).join(" ")}`.normalize("NFKC").toLowerCase();
    if (terms.length && !terms.every(term => searchable.includes(term))) return [];
    return [{ ...post, pillar: post.pillar, title, body, hashtags, username, official }];
  });
  const page = pageOf(readable, postSize);
  const posts = page.items;
  const next = page.next ?? (terms.length && candidates.length > searchScanSize ? scanned.at(-1)?.id ?? null : null);
  const tallies = posts.length ? await db.communityReaction.groupBy({
    by: ["postId", "kind"],
    where: { postId: { in: posts.map(post => post.id) } },
    _count: { _all: true },
  }) : [];
  const items: Post[] = posts.map(post => {
    const counts = { helpful: 0, interested: 0, support: 0 };
    for (const { postId, kind, _count } of tallies) {
      if (postId === post.id && isReaction(kind)) counts[kind] = _count._all;
    }
    const reaction = post.reactions[0]?.kind;
    return {
      id: post.id,
      title: post.title,
      body: post.body,
      pillar: post.pillar,
      hashtags: post.hashtags,
      username: post.username,
      official: post.official,
      source: post.official ? recentPostSource(post.id) : undefined,
      createdAt: post.createdAt.toISOString(),
      commentCount: post._count.comments,
      myReaction: isReaction(reaction) ? reaction : null,
      counts,
    };
  });
  return { items, next };
}

export async function readComments(rawId: unknown, cursor: string | null, token?: string) {
  await memberFor(token);
  const postId = idField(rawId);
  const comments = await database().communityComment.findMany({
    where: { postId, hiddenAt: null, post: { hiddenAt: null } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: commentSize + 1,
    ...cursorFor(cursor),
    include: { author: { select: authorSelect } },
  });
  const items: Comment[] = comments.map(comment => ({
    id: comment.id,
    body: unseal(comment.bodyCipher, `comment:${comment.id}:body`),
    username: handle(comment.author),
    createdAt: comment.createdAt.toISOString(),
  }));
  return pageOf(items, commentSize);
}

async function recordStrike(tx: Prisma.TransactionClient, accountId: string) {
  const strikes = await increment(tx, "moderation-strike", accountId, day);
  if (strikes >= 3) {
    await tx.communityAccount.update({ where: { id: accountId }, data: { suspendedUntil: new Date(Date.now() + day) } });
    return "This account is paused for 24 hours after repeated blocked submissions.";
  }
  return null;
}

async function visiblePost(tx: Prisma.TransactionClient, id: string) {
  const post = await tx.communityPost.findFirst({ where: { id, hiddenAt: null }, select: { id: true, authorId: true } });
  if (!post) throw new CommunityError(404, "That post is unavailable.");
  return post;
}

export async function createPost(token: string | undefined, rawPillar: unknown, rawTitle: unknown, rawBody: unknown, rawHashtags?: unknown) {
  if (!isPillar(rawPillar)) throw new CommunityError(400, "Choose a community pillar.");
  const title = textField(rawTitle, postLimits.titleMin, postLimits.titleMax, "Title");
  const body = textField(rawBody, postLimits.bodyMin, postLimits.bodyMax, "Post", true);
  const hashtags = rawHashtags === undefined ? [] : typeof rawHashtags === "string" && rawHashtags.length <= 160 ? parseHashtags(rawHashtags) : null;
  if (!hashtags) throw new CommunityError(400, "Use up to five hashtags of 24 characters each. Use letters, numbers or underscores.");
  const postText = hashtags.length ? `${body}\n\n${hashtags.map(tag => `#${tag}`).join(" ")}` : body;
  const fingerprint = contentFingerprint(body);
  const result = await transaction(async tx => {
    const author = await activeMember(tx, token);
    await limit(tx, "post-write", author.id, 4, hour);
    await limit(tx, "post-write-daily", author.id, 12, day);
    const duplicate = await tx.communityPost.findFirst({
      where: { authorId: author.id, fingerprint, createdAt: { gte: new Date(Date.now() - 7 * day) } },
      select: { id: true },
    });
    const reason = moderationReason(`${title}\n${postText}`) || (duplicate && "You already posted this text. Update the wording or use the existing discussion.");
    if (reason) return { blocked: await recordStrike(tx, author.id) ?? reason };
    const id = randomUUID();
    await tx.communityPost.create({
      data: {
        id, authorId: author.id, pillar: rawPillar, fingerprint,
        titleCipher: seal(title, `post:${id}:title`),
        bodyCipher: seal(postText, `post:${id}:body`),
      },
    });
    return { id };
  });
  if (result.blocked) throw new CommunityError(422, result.blocked);
  return result;
}

export async function addComment(token: string | undefined, rawId: unknown, rawBody: unknown) {
  const postId = idField(rawId);
  const body = textField(rawBody, 2, 800, "Comment", true);
  const fingerprint = contentFingerprint(body);
  const result = await transaction(async tx => {
    const author = await activeMember(tx, token);
    await visiblePost(tx, postId);
    await limit(tx, "comment-write", author.id, 6, 10 * minute);
    await limit(tx, "comment-write-daily", author.id, 30, day);
    const duplicate = await tx.communityComment.findFirst({
      where: { authorId: author.id, fingerprint, createdAt: { gte: new Date(Date.now() - hour) } },
      select: { id: true },
    });
    const reason = moderationReason(body) || (duplicate && "You recently posted the same comment.");
    if (reason) return { blocked: await recordStrike(tx, author.id) ?? reason };
    const id = randomUUID();
    const comment = await tx.communityComment.create({
      data: { id, postId, authorId: author.id, fingerprint, bodyCipher: seal(body, `comment:${id}:body`) },
      select: { createdAt: true },
    });
    await tx.communityPost.update({ where: { id: postId }, data: { activityAt: comment.createdAt } });
    return { comment: { id, body, username: handle(author), createdAt: comment.createdAt.toISOString() } };
  });
  if (result.blocked) throw new CommunityError(422, result.blocked);
  return result;
}

export async function setReaction(token: string | undefined, rawId: unknown, kind: unknown) {
  const postId = idField(rawId);
  if (kind !== null && !isReaction(kind)) throw new CommunityError(400, "Choose a valid reaction.");
  await transaction(async tx => {
    const account = await activeMember(tx, token);
    await limit(tx, "reaction-write", account.id, 40, minute);
    await visiblePost(tx, postId);
    const key = { postId, accountId: account.id };
    if (kind === null) {
      await tx.communityReaction.deleteMany({ where: key });
    } else {
      await tx.communityReaction.upsert({
        where: { postId_accountId: key }, create: { ...key, kind }, update: { kind },
      });
    }
  });
  const counts = { helpful: 0, interested: 0, support: 0 };
  const rows = await database().communityReaction.groupBy({ by: ["kind"], where: { postId }, _count: { _all: true } });
  for (const { kind: current, _count } of rows) {
    if (isReaction(current)) counts[current] = _count._all;
  }
  return { counts, myReaction: kind };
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
    await visiblePost(tx, postId);
    if (commentId && !await tx.communityComment.findFirst({
      where: { id: commentId, postId, hiddenAt: null }, select: { id: true },
    })) throw new CommunityError(404, "That comment is unavailable.");
    await limit(tx, "report-write", account.id, 10, day);
    await tx.communityReport.upsert({
      where: { reporterId_targetKey: { reporterId: account.id, targetKey } },
      create: { reporterId: account.id, postId, commentId, targetKey, reason },
      update: {},
    });
  });
}

export async function readReports(token?: string, cursor: string | null = null) {
  const account = await accountFor(token);
  if (!account?.usernameCipher || !isModerator(account) || publicViewer(account)?.suspendedUntil) {
    throw new CommunityError(403, "Moderator access is required.");
  }

  const rows = await database().communityReport.findMany({
    where: { resolvedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: commentSize + 1,
    ...cursorFor(cursor),
    include: {
      post: { include: { author: { select: authorSelect } } },
      comment: { include: { author: { select: authorSelect } } },
    },
  });
  return pageOf(rows.map((row): Report => ({
    id: row.id,
    reason: row.reason,
    title: unseal(row.post.titleCipher, `post:${row.postId}:title`),
    body: row.comment ? unseal(row.comment.bodyCipher, `comment:${row.comment.id}:body`) :
      unseal(row.post.bodyCipher, `post:${row.postId}:body`),
    username: handle(row.comment?.author ?? row.post.author),
    target: row.comment ? "comment" : "post",
  })), commentSize);
}

export async function resolveReport(token: string | undefined, rawId: unknown, action: unknown) {
  if (action !== "dismiss" && action !== "hide" && action !== "suspend") throw new CommunityError(400, "Invalid report action.");
  const id = idField(rawId);
  await transaction(async tx => {
    const moderator = await activeMember(tx, token);
    if (!isModerator(moderator)) throw new CommunityError(403, "Moderator access is required.");
    const report = await tx.communityReport.findFirst({
      where: { id, resolvedAt: null },
      include: { post: { select: { authorId: true } }, comment: { select: { authorId: true } } },
    });
    if (!report) throw new CommunityError(404, "That report has already been resolved.");
    const now = new Date();
    if (action !== "dismiss") {
      if (report.commentId) {
        await tx.communityComment.update({ where: { id: report.commentId }, data: { hiddenAt: now } });
      } else {
        await tx.communityPost.update({ where: { id: report.postId }, data: { hiddenAt: now } });
      }
    }
    if (action === "suspend") {
      const id = report.comment?.authorId ?? report.post.authorId;
      await tx.communityAccount.updateMany({
        where: { id, OR: [{ suspendedUntil: null }, { suspendedUntil: { lt: new Date(now.getTime() + 7 * day) } }] },
        data: { suspendedUntil: new Date(now.getTime() + 7 * day) },
      });
      await tx.communitySession.deleteMany({ where: { accountId: id } });
    }
    await tx.communityReport.updateMany({
      where: action !== "dismiss" && !report.commentId
        ? { postId: report.postId, resolvedAt: null } : { targetKey: report.targetKey, resolvedAt: null },
      data: { resolvedAt: now },
    });
  });
}
