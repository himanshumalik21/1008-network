import { randomUUID } from "node:crypto";
import type { CommunityAccount, Prisma } from "@prisma/client";
import { accountFor, activeMember, displayNameOf, handle, isModerator, memberFor } from "./auth";
import { database, day, hour, increment, limit, minute, transaction, withDbRetry } from "./db";
import { createNotification } from "./notifications";
import {
  CommunityError, contentFingerprint, extractMentions, hasSecretKey, idField,
  moderationCheck, optionalTextField, parseTagList, seal, textField, unseal,
} from "./security";
import { recentPostSource } from "./recent-posts";
import { websiteAuthorId } from "./website-posts";
import {
  activePostCutoff, isIntent, isPillar, isReaction, isVisibility, parseHashtags, POST_RETENTION_DAYS, postLimits, splitPostText,
  type Comment, type Page, type Post, type PostIntent, type PostVisibility,
} from "./shared";

const postSize = 12;
const commentSize = 24;
const PUBLIC_FEED_TTL_MS = 15_000;
const publicFeedCache = new Map<string, { value: Page<Post>; expiresAt: number }>();

export function invalidatePublicFeedCache() {
  publicFeedCache.clear();
}

const authorSelect = {
  id: true,
  username: true,
  displayName: true,
  headline: true,
  usernameCipher: true,
  nameCipher: true,
} as const;

function cursorFor(cursor: string | null): { cursor?: { id: string }; skip?: number } {
  return cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {};
}

function pageOf<T extends { id: string }>(items: T[], size: number): Page<T> {
  const page = items.slice(0, size);
  return { items: page, next: items.length > size ? page.at(-1)?.id ?? null : null };
}

function safeUnseal(cipher: string | null | undefined, context: string) {
  if (!cipher || !hasSecretKey()) return null;
  try {
    return unseal(cipher, context);
  } catch {
    return null;
  }
}

function resolvePostText(post: {
  id: string;
  title: string | null;
  body: string | null;
  hashtags: string[];
  titleCipher: string | null;
  bodyCipher: string | null;
}) {
  const title = post.title ?? safeUnseal(post.titleCipher, `post:${post.id}:title`) ?? "(Discussion unavailable)";
  if (post.body !== null) {
    return { title, body: post.body, hashtags: post.hashtags ?? [] };
  }
  const rawBody = safeUnseal(post.bodyCipher, `post:${post.id}:body`) ?? "";
  const split = splitPostText(rawBody);
  return { title, body: split.body, hashtags: post.hashtags?.length ? post.hashtags : split.hashtags };
}

async function recordStrike(tx: Prisma.TransactionClient, accountId: string) {
  const strikes = await increment(tx, "moderation-strike", accountId, day);
  if (strikes >= 3) {
    await tx.communityAccount.update({ where: { id: accountId }, data: { suspendedUntil: new Date(Date.now() + day) } });
    return "This account is paused for 24 hours after repeated policy violations.";
  }
  return null;
}

export async function visiblePost(tx: Prisma.TransactionClient, id: string, viewerId?: string | null) {
  const post = await tx.communityPost.findFirst({
    where: { id, hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } },
    select: { id: true, authorId: true, visibility: true, title: true, titleCipher: true },
  });
  if (!post) throw new CommunityError(404, "That post is unavailable.");
  if (post.visibility === "MEMBERS_ONLY" && !viewerId) {
    throw new CommunityError(401, "Sign in to view this members-only discussion.");
  }
  return post;
}

export async function readFeed(options: {
  pillar?: string | null;
  sort?: string | null;
  cursor?: string | null;
  token?: string;
  preloadedAccount?: CommunityAccount | null;
  includeTrendingTags?: boolean;
  search?: string | null;
  tag?: string | null;
  intent?: string | null;
  location?: string | null;
  authorUsername?: string | null;
  view?: string | null;
  ip?: string;
  limit?: number;
}): Promise<Page<Post>> {
  const viewer = options.preloadedAccount !== undefined
    ? options.preloadedAccount
    : await accountFor(options.token);
  const viewerMod = viewer ? isModerator(viewer) : false;

  const rawPillar = options.pillar ?? "all";
  const pillar = isPillar(rawPillar) ? rawPillar : undefined;
  if (rawPillar !== "all" && !pillar) throw new CommunityError(400, "Choose a community pillar.");

  const view = options.view ?? "home";
  if ((view === "mine" || view === "saved") && !viewer) {
    throw new CommunityError(401, "Sign in to view your saved or authored posts.");
  }

  const search = options.search ? textField(options.search, 2, 100, "Search") : "";
  const tag = options.tag ? options.tag.trim().replace(/^#/, "").toLowerCase() : "";
  const intent = isIntent(options.intent) ? options.intent : undefined;
  const location = options.location ? optionalTextField(options.location, 80, "Location") : null;
  const takeSize = Math.min(Math.max(options.limit ?? postSize, 1), 24);
  const sort = options.sort ?? "latest";

  const cacheKey = !viewer && !options.cursor && view === "home" && !search && !tag && !intent && !location && !options.authorUsername && !options.includeTrendingTags
    ? `${pillar ?? "all"}:${sort}:${takeSize}`
    : null;
  if (cacheKey) {
    const cached = publicFeedCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
  }

  const db = database();
  if (search) {
    await transaction(tx => limit(tx, "post-search", viewer?.id ?? options.ip ?? "shared", 30, minute));
  }

  const cutoff = activePostCutoff();
  const where: Prisma.CommunityPostWhereInput = {
    hiddenAt: null,
    deletedAt: null,
    createdAt: { gte: cutoff },
    ...(pillar && { pillar }),
    ...(intent && { intent }),
    ...(location && { location: { contains: location, mode: "insensitive" } }),
    ...(tag && { hashtags: { has: tag } }),
    ...(!viewer && { visibility: "PUBLIC" }),
    ...(view === "mine" && viewer && { authorId: viewer.id }),
    ...(view === "saved" && viewer && { bookmarks: { some: { accountId: viewer.id } } }),
    ...(options.authorUsername && {
      author: { username: options.authorUsername.trim().toLowerCase(), bannedAt: null, deactivatedAt: null },
    }),
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { body: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
        { roleLabel: { contains: search, mode: "insensitive" } },
        { hashtags: { has: search.replace(/^#/, "").toLowerCase() } },
        { author: { username: { contains: search.replace(/^@/, ""), mode: "insensitive" } } },
        { author: { displayName: { contains: search, mode: "insensitive" } } },
      ],
    }),
  };

  const orderBy: Prisma.CommunityPostOrderByWithRelationInput[] =
    view === "home" && !search && !tag && !options.authorUsername && sort === "latest"
      ? [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }]
      : sort === "active" || sort === "relevant"
        ? [{ activityAt: "desc" }, { id: "desc" }]
        : sort === "top"
          ? [{ reactions: { _count: "desc" } }, { comments: { _count: "desc" } }, { createdAt: "desc" }, { id: "desc" }]
          : [{ createdAt: "desc" }, { id: "desc" }];

  const candidates = await withDbRetry(() => db.communityPost.findMany({
    where,
    orderBy,
    take: takeSize + 1,
    ...cursorFor(options.cursor ?? null),
    select: {
      id: true,
      authorId: true,
      pillar: true,
      visibility: true,
      intent: true,
      location: true,
      roleLabel: true,
      skills: true,
      hashtags: true,
      title: true,
      body: true,
      titleCipher: true,
      bodyCipher: true,
      createdAt: true,
      editedAt: true,
      pinnedAt: true,
      author: { select: authorSelect },
      _count: { select: { comments: { where: { hiddenAt: null, deletedAt: null } } } },
      ...(viewer && {
        reactions: { where: { accountId: viewer.id }, select: { kind: true } },
        bookmarks: { where: { accountId: viewer.id }, select: { createdAt: true } },
      }),
    },
  }));

  const hasMore = candidates.length > takeSize;
  const rows = candidates.slice(0, takeSize);

  const [tallies, tagRows] = await withDbRetry(() => Promise.all([
    rows.length
      ? db.communityReaction.groupBy({
          by: ["postId", "kind"],
          where: { postId: { in: rows.map(p => p.id) } },
          _count: { _all: true },
        })
      : Promise.resolve([]),
    options.includeTrendingTags && !options.cursor && view === "home"
      ? db.communityPost.findMany({
          where: { hiddenAt: null, deletedAt: null, createdAt: { gte: cutoff }, ...(!viewer && { visibility: "PUBLIC" }) },
          orderBy: { createdAt: "desc" },
          take: 80,
          select: { hashtags: true },
        })
      : Promise.resolve([]),
  ]));

  const tagCounts = new Map<string, number>();
  for (const row of tagRows) {
    for (const t of row.hashtags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }
  const trendingTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([t, count]) => ({ tag: t, count }));

  const items: Post[] = rows.flatMap((post): Post[] => {
    if (!isPillar(post.pillar)) return [];
    const text = resolvePostText(post);
    const official = post.author.id === websiteAuthorId;
    const username = official ? "1008-network" : handle(post.author);
    const displayName = official ? "1008 Network" : displayNameOf(post.author);
    const counts = { helpful: 0, interested: 0, support: 0 };
    for (const { postId, kind, _count } of tallies) {
      if (postId === post.id && isReaction(kind)) counts[kind] = _count._all;
    }
    const reaction = "reactions" in post && Array.isArray(post.reactions) ? post.reactions[0]?.kind : undefined;
    const bookmarked = "bookmarks" in post && Array.isArray(post.bookmarks) ? post.bookmarks.length > 0 : false;
    const isOwner = viewer?.id === post.authorId;

    return [{
      id: post.id,
      title: text.title,
      body: text.body,
      pillar: post.pillar,
      visibility: (isVisibility(post.visibility) ? post.visibility : "PUBLIC") as PostVisibility,
      intent: (isIntent(post.intent) ? post.intent : "DISCUSSION") as PostIntent,
      location: post.location,
      roleLabel: post.roleLabel,
      skills: post.skills ?? [],
      hashtags: text.hashtags,
      username,
      displayName,
      authorHeadline: post.author.headline,
      createdAt: post.createdAt.toISOString(),
      editedAt: post.editedAt ? post.editedAt.toISOString() : null,
      pinnedAt: post.pinnedAt ? post.pinnedAt.toISOString() : null,
      official,
      canEdit: Boolean(isOwner),
      canDelete: Boolean(isOwner || viewerMod),
      bookmarked,
      source: official ? recentPostSource(post.id) : undefined,
      commentCount: post._count.comments,
      myReaction: isReaction(reaction) ? reaction : null,
      counts,
    }];
  });

  const pageResult: Page<Post> = {
    items,
    next: hasMore ? rows.at(-1)?.id ?? null : null,
    ...(trendingTags.length > 0 && { trendingTags }),
  };

  if (cacheKey) {
    if (publicFeedCache.size >= 20) publicFeedCache.clear();
    publicFeedCache.set(cacheKey, { value: pageResult, expiresAt: Date.now() + PUBLIC_FEED_TTL_MS });
  }

  return pageResult;
}

export async function readSinglePost(
  rawPostId: string,
  token?: string,
  preloadedAccount?: CommunityAccount | null,
): Promise<Post | null> {
  const postId = idField(rawPostId);
  const viewer = preloadedAccount !== undefined ? preloadedAccount : await accountFor(token);
  const viewerMod = viewer ? isModerator(viewer) : false;
  const db = database();

  const post = await withDbRetry(() => db.communityPost.findFirst({
    where: { id: postId, hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } },
    select: {
      id: true,
      authorId: true,
      pillar: true,
      visibility: true,
      intent: true,
      location: true,
      roleLabel: true,
      skills: true,
      hashtags: true,
      title: true,
      body: true,
      titleCipher: true,
      bodyCipher: true,
      createdAt: true,
      editedAt: true,
      pinnedAt: true,
      author: { select: authorSelect },
      _count: { select: { comments: { where: { hiddenAt: null, deletedAt: null } } } },
      ...(viewer && {
        reactions: { where: { accountId: viewer.id }, select: { kind: true } },
        bookmarks: { where: { accountId: viewer.id }, select: { createdAt: true } },
      }),
    },
  }));
  if (!post || !isPillar(post.pillar)) return null;
  if (post.visibility === "MEMBERS_ONLY" && !viewer) {
    throw new CommunityError(401, "Sign in to view this members-only discussion.");
  }

  const text = resolvePostText(post);
  const tallies = await withDbRetry(() => db.communityReaction.groupBy({
    by: ["kind"],
    where: { postId: post.id },
    _count: { _all: true },
  }));
  const counts = { helpful: 0, interested: 0, support: 0 };
  for (const { kind, _count } of tallies) {
    if (isReaction(kind)) counts[kind] = _count._all;
  }
  const official = post.author.id === websiteAuthorId;
  const reaction = "reactions" in post && Array.isArray(post.reactions) ? post.reactions[0]?.kind : undefined;
  const bookmarked = "bookmarks" in post && Array.isArray(post.bookmarks) ? post.bookmarks.length > 0 : false;
  const isOwner = viewer?.id === post.authorId;

  return {
    id: post.id,
    title: text.title,
    body: text.body,
    pillar: post.pillar,
    visibility: (isVisibility(post.visibility) ? post.visibility : "PUBLIC") as PostVisibility,
    intent: (isIntent(post.intent) ? post.intent : "DISCUSSION") as PostIntent,
    location: post.location,
    roleLabel: post.roleLabel,
    skills: post.skills ?? [],
    hashtags: text.hashtags,
    username: official ? "1008-network" : handle(post.author),
    displayName: official ? "1008 Network" : displayNameOf(post.author),
    authorHeadline: post.author.headline,
    createdAt: post.createdAt.toISOString(),
    editedAt: post.editedAt ? post.editedAt.toISOString() : null,
    pinnedAt: post.pinnedAt ? post.pinnedAt.toISOString() : null,
    official,
    canEdit: Boolean(isOwner),
    canDelete: Boolean(isOwner || viewerMod),
    bookmarked,
    source: official ? recentPostSource(post.id) : undefined,
    commentCount: post._count.comments,
    myReaction: isReaction(reaction) ? reaction : null,
    counts,
  };
}

export async function readComments(
  rawId: unknown,
  cursor: string | null,
  token?: string,
  sort: string | null = "newest",
  preloadedAccount?: CommunityAccount | null,
): Promise<Page<Comment>> {
  const postId = idField(rawId);
  const viewer = preloadedAccount !== undefined ? preloadedAccount : await accountFor(token);
  const viewerMod = viewer ? isModerator(viewer) : false;
  const db = database();

  const post = await withDbRetry(() => db.communityPost.findFirst({
    where: { id: postId, hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } },
    select: { id: true, visibility: true },
  }));
  if (!post) throw new CommunityError(404, "That post is unavailable.");
  if (post.visibility === "MEMBERS_ONLY" && !viewer) {
    throw new CommunityError(401, "Sign in to view comments on this members-only discussion.");
  }

  const orderBy: Prisma.CommunityCommentOrderByWithRelationInput[] =
    sort === "oldest"
      ? [{ createdAt: "asc" }, { id: "asc" }]
      : sort === "helpful"
        ? [{ reactions: { _count: "desc" } }, { createdAt: "desc" }, { id: "desc" }]
        : [{ createdAt: "desc" }, { id: "desc" }];

  const parents = await withDbRetry(() => db.communityComment.findMany({
    where: { postId, parentId: null, hiddenAt: null, deletedAt: null },
    orderBy,
    take: commentSize + 1,
    ...cursorFor(cursor),
    include: {
      author: { select: authorSelect },
      _count: { select: { reactions: true } },
      ...(viewer && { reactions: { where: { accountId: viewer.id }, select: { kind: true } } }),
      replies: {
        where: { hiddenAt: null, deletedAt: null },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: 25,
        include: {
          author: { select: authorSelect },
          _count: { select: { reactions: true } },
          ...(viewer && { reactions: { where: { accountId: viewer.id }, select: { kind: true } } }),
        },
      },
    },
  }));

  const formatComment = (c: {
    id: string;
    postId: string;
    parentId: string | null;
    authorId: string;
    body: string | null;
    bodyCipher: string | null;
    createdAt: Date;
    editedAt: Date | null;
    author: { id: string; username: string | null; displayName: string | null; usernameCipher: string | null; nameCipher: string | null };
    _count: { reactions: number };
    reactions?: { kind: string }[];
  }): Comment => ({
    id: c.id,
    postId: c.postId,
    parentId: c.parentId,
    body: c.body ?? safeUnseal(c.bodyCipher, `comment:${c.id}:body`) ?? "",
    username: handle(c.author),
    displayName: displayNameOf(c.author),
    createdAt: c.createdAt.toISOString(),
    editedAt: c.editedAt ? c.editedAt.toISOString() : null,
    helpfulCount: c._count.reactions,
    myHelpful: Boolean(c.reactions?.length),
    canEdit: Boolean(viewer?.id === c.authorId),
    canDelete: Boolean(viewer?.id === c.authorId || viewerMod),
  });

  const hasMore = parents.length > commentSize;
  const items: Comment[] = parents.slice(0, commentSize).map(parent => ({
    ...formatComment(parent),
    replies: parent.replies.map(reply => formatComment(reply)),
  }));

  return {
    items,
    next: hasMore ? items.at(-1)?.id ?? null : null,
  };
}

async function notifyMentions(
  tx: Prisma.TransactionClient,
  text: string,
  actorId: string,
  actorHandle: string,
  postId: string,
  commentId?: string,
) {
  const handles = extractMentions(text).filter(h => h !== actorHandle.toLowerCase());
  if (handles.length === 0) return;
  const targets = await tx.communityAccount.findMany({
    where: { username: { in: handles }, bannedAt: null, deactivatedAt: null },
    select: { id: true },
  });
  for (const target of targets) {
    await createNotification(tx, {
      accountId: target.id,
      actorId,
      type: "MENTION",
      postId,
      commentId: commentId ?? null,
      message: `@${actorHandle} mentioned you in a discussion.`,
    });
  }
}

export async function createPost(token: string | undefined, input: Record<string, unknown>) {
  if (!isPillar(input.pillar)) throw new CommunityError(400, "Choose a community pillar.");
  const title = textField(input.title, postLimits.titleMin, postLimits.titleMax, "Title");
  const body = textField(input.body, postLimits.bodyMin, postLimits.bodyMax, "Post", true);
  const visibility: PostVisibility = isVisibility(input.visibility) ? input.visibility : "PUBLIC";
  const intent: PostIntent = isIntent(input.intent) ? input.intent : "DISCUSSION";
  const location = optionalTextField(input.location, 80, "Location");
  const roleLabel = optionalTextField(input.roleLabel, 80, "Role or focus");
  const skills = parseTagList(input.skills, 8, 36, "Skills");
  const hashtags = input.hashtags === undefined
    ? []
    : typeof input.hashtags === "string" && input.hashtags.length <= 160
      ? parseHashtags(input.hashtags)
      : null;
  if (!hashtags) throw new CommunityError(400, "Use up to five hashtags of 24 characters each. Use letters, numbers or underscores.");

  const check = moderationCheck(`${title}\n${body}`);
  if (check && !check.strike) throw new CommunityError(422, check.reason);

  const fingerprint = contentFingerprint(body);
  const result = await transaction(async tx => {
    const author = await activeMember(tx, token);
    await limit(tx, "post-write", author.id, 6, hour);
    await limit(tx, "post-write-daily", author.id, 20, day);
    if (check?.strike) {
      return { blocked: (await recordStrike(tx, author.id)) ?? check.reason };
    }
    const duplicate = await tx.communityPost.findFirst({
      where: { authorId: author.id, fingerprint, deletedAt: null, createdAt: { gte: new Date(Date.now() - 7 * day) } },
      select: { id: true },
    });
    if (duplicate) {
      return { blocked: "You already shared this post recently. Edit the existing post or change the wording." };
    }

    const id = randomUUID();
    const authorHandle = handle(author);
    await tx.communityPost.create({
      data: {
        id,
        authorId: author.id,
        pillar: input.pillar as string,
        visibility,
        intent,
        location,
        roleLabel,
        skills,
        hashtags,
        title,
        body,
        fingerprint,
      },
    });
    await notifyMentions(tx, `${title}\n${body}`, author.id, authorHandle, id);
    return { id };
  });

  if (result.blocked) throw new CommunityError(422, result.blocked);
  invalidatePublicFeedCache();
  return result;
}

export async function editPost(token: string | undefined, rawId: unknown, input: Record<string, unknown>) {
  const id = idField(rawId);
  const title = textField(input.title, postLimits.titleMin, postLimits.titleMax, "Title");
  const body = textField(input.body, postLimits.bodyMin, postLimits.bodyMax, "Post", true);
  const pillar = input.pillar ? (isPillar(input.pillar) ? input.pillar : null) : undefined;
  if (pillar === null) throw new CommunityError(400, "Choose a community pillar.");
  const visibility = input.visibility !== undefined ? (isVisibility(input.visibility) ? input.visibility : null) : undefined;
  if (visibility === null) throw new CommunityError(400, "Invalid visibility setting.");
  const intent = input.intent !== undefined ? (isIntent(input.intent) ? input.intent : null) : undefined;
  if (intent === null) throw new CommunityError(400, "Invalid post intent.");
  const location = optionalTextField(input.location, 80, "Location");
  const roleLabel = optionalTextField(input.roleLabel, 80, "Role or focus");
  const skills = input.skills !== undefined ? parseTagList(input.skills, 8, 36, "Skills") : undefined;
  const hashtags = input.hashtags === undefined
    ? undefined
    : typeof input.hashtags === "string" && input.hashtags.length <= 160
      ? parseHashtags(input.hashtags)
      : null;
  if (hashtags === null) throw new CommunityError(400, "Use up to five hashtags of 24 characters each.");

  const check = moderationCheck(`${title}\n${body}`);
  if (check) throw new CommunityError(422, check.reason);

  await transaction(async tx => {
    const editor = await activeMember(tx, token);
    const post = await tx.communityPost.findFirst({
      where: { id, hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } },
      select: { id: true, authorId: true, hashtags: true },
    });
    if (!post) throw new CommunityError(404, "That post is unavailable.");
    if (post.authorId !== editor.id) throw new CommunityError(403, "Only the author can edit this post.");

    const finalTags = hashtags ?? post.hashtags;
    await tx.communityPost.update({
      where: { id },
      data: {
        title,
        body,
        titleCipher: null,
        bodyCipher: null,
        ...(pillar && { pillar }),
        ...(visibility && { visibility }),
        ...(intent && { intent }),
        ...(input.location !== undefined && { location }),
        ...(input.roleLabel !== undefined && { roleLabel }),
        ...(skills && { skills }),
        ...(hashtags && { hashtags }),
        fingerprint: contentFingerprint(body),
        editedAt: new Date(),
      },
    });
  });
  invalidatePublicFeedCache();
}

export async function deletePost(token: string | undefined, rawId: unknown) {
  const id = idField(rawId);
  await transaction(async tx => {
    const actor = await activeMember(tx, token);
    const post = await tx.communityPost.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, authorId: true },
    });
    if (!post) throw new CommunityError(404, "That post is already deleted.");
    const mod = isModerator(actor);
    if (post.authorId !== actor.id && !mod) {
      throw new CommunityError(403, "You do not have permission to delete this post.");
    }
    await tx.communityPost.update({ where: { id }, data: { deletedAt: new Date() } });
    if (post.authorId !== actor.id) {
      await tx.communityAuditLog.create({
        data: { actorId: actor.id, action: "DELETE_POST", targetType: "post", targetId: id },
      });
    }
  });
  invalidatePublicFeedCache();
}

export async function addComment(token: string | undefined, rawId: unknown, rawBody: unknown, rawParentId?: unknown) {
  const postId = idField(rawId);
  const parentId = rawParentId ? idField(rawParentId) : null;
  const body = textField(rawBody, 2, 1200, "Comment", true);
  const check = moderationCheck(body);
  if (check && !check.strike) throw new CommunityError(422, check.reason);

  const fingerprint = contentFingerprint(body);
  const result = await transaction(async tx => {
    const author = await activeMember(tx, token);
    const post = await visiblePost(tx, postId, author.id);
    let parentAuthorId: string | null = null;
    if (parentId) {
      const parent = await tx.communityComment.findFirst({
        where: { id: parentId, postId, hiddenAt: null, deletedAt: null, parentId: null },
        select: { id: true, authorId: true },
      });
      if (!parent) throw new CommunityError(404, "The parent comment is unavailable.");
      parentAuthorId = parent.authorId;
    }

    await limit(tx, "comment-write", author.id, 10, 10 * minute);
    await limit(tx, "comment-write-daily", author.id, 40, day);
    if (check?.strike) {
      return { blocked: (await recordStrike(tx, author.id)) ?? check.reason };
    }
    const duplicate = await tx.communityComment.findFirst({
      where: { authorId: author.id, fingerprint, deletedAt: null, createdAt: { gte: new Date(Date.now() - hour) } },
      select: { id: true },
    });
    if (duplicate) return { blocked: "You recently posted the same comment." };

    const id = randomUUID();
    const comment = await tx.communityComment.create({
      data: {
        id,
        postId,
        parentId,
        authorId: author.id,
        fingerprint,
        body,
      },
      select: { createdAt: true },
    });
    await tx.communityPost.update({ where: { id: postId }, data: { activityAt: comment.createdAt } });

    const actorHandle = handle(author);
    const postTitle = post.title ?? safeUnseal(post.titleCipher, `post:${post.id}:title`) ?? "your post";
    if (parentAuthorId && parentAuthorId !== author.id) {
      await createNotification(tx, {
        accountId: parentAuthorId,
        actorId: author.id,
        type: "COMMENT_REPLY",
        postId,
        commentId: id,
        message: `@${actorHandle} replied to your comment on "${postTitle.slice(0, 70)}".`,
      });
    }
    if (post.authorId !== author.id && post.authorId !== parentAuthorId) {
      await createNotification(tx, {
        accountId: post.authorId,
        actorId: author.id,
        type: "POST_COMMENT",
        postId,
        commentId: id,
        message: `@${actorHandle} commented on "${postTitle.slice(0, 70)}".`,
      });
    }
    await notifyMentions(tx, body, author.id, actorHandle, postId, id);

    return {
      comment: {
        id,
        postId,
        parentId,
        body,
        username: actorHandle,
        displayName: displayNameOf(author),
        createdAt: comment.createdAt.toISOString(),
        editedAt: null,
        helpfulCount: 0,
        myHelpful: false,
        canEdit: true,
        canDelete: true,
        replies: [],
      } satisfies Comment,
    };
  });
  if (result.blocked) throw new CommunityError(422, result.blocked);
  invalidatePublicFeedCache();
  return result;
}

export async function editComment(token: string | undefined, rawCommentId: unknown, rawBody: unknown) {
  const id = idField(rawCommentId);
  const body = textField(rawBody, 2, 1200, "Comment", true);
  const check = moderationCheck(body);
  if (check) throw new CommunityError(422, check.reason);

  await transaction(async tx => {
    const actor = await activeMember(tx, token);
    const comment = await tx.communityComment.findFirst({
      where: { id, hiddenAt: null, deletedAt: null, post: { hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } } },
      select: { id: true, authorId: true },
    });
    if (!comment) throw new CommunityError(404, "That comment is unavailable.");
    if (comment.authorId !== actor.id) throw new CommunityError(403, "Only the author can edit this comment.");
    await tx.communityComment.update({
      where: { id },
      data: {
        body,
        bodyCipher: null,
        fingerprint: contentFingerprint(body),
        editedAt: new Date(),
      },
    });
  });
  invalidatePublicFeedCache();
}

export async function deleteComment(token: string | undefined, rawCommentId: unknown) {
  const id = idField(rawCommentId);
  await transaction(async tx => {
    const actor = await activeMember(tx, token);
    const comment = await tx.communityComment.findFirst({
      where: { id, deletedAt: null, post: { deletedAt: null, createdAt: { gte: activePostCutoff() } } },
      select: { id: true, authorId: true },
    });
    if (!comment) throw new CommunityError(404, "That comment is already deleted.");
    if (comment.authorId !== actor.id && !isModerator(actor)) {
      throw new CommunityError(403, "You do not have permission to delete this comment.");
    }
    await tx.communityComment.update({ where: { id }, data: { deletedAt: new Date() } });
  });
  invalidatePublicFeedCache();
}

export async function toggleCommentReaction(token: string | undefined, rawCommentId: unknown) {
  const commentId = idField(rawCommentId);
  return transaction(async tx => {
    const account = await activeMember(tx, token);
    await limit(tx, "comment-reaction", account.id, 40, minute);
    const comment = await tx.communityComment.findFirst({
      where: { id: commentId, hiddenAt: null, deletedAt: null, post: { hiddenAt: null, deletedAt: null, createdAt: { gte: activePostCutoff() } } },
      select: { id: true },
    });
    if (!comment) throw new CommunityError(404, "That comment is unavailable.");
    const key = { commentId, accountId: account.id };
    const existing = await tx.communityCommentReaction.findUnique({ where: { commentId_accountId: key } });
    let myHelpful = false;
    if (existing) {
      await tx.communityCommentReaction.delete({ where: { commentId_accountId: key } });
    } else {
      await tx.communityCommentReaction.create({ data: { ...key, kind: "helpful" } });
      myHelpful = true;
    }
    const helpfulCount = await tx.communityCommentReaction.count({ where: { commentId } });
    return { helpfulCount, myHelpful };
  });
}

export async function setReaction(token: string | undefined, rawId: unknown, kind: unknown) {
  const postId = idField(rawId);
  if (kind !== null && !isReaction(kind)) throw new CommunityError(400, "Choose a valid reaction.");
  await transaction(async tx => {
    const account = await activeMember(tx, token);
    await limit(tx, "reaction-write", account.id, 40, minute);
    const post = await visiblePost(tx, postId, account.id);
    const key = { postId, accountId: account.id };
    if (kind === null) {
      await tx.communityReaction.deleteMany({ where: key });
    } else {
      const prev = await tx.communityReaction.findUnique({ where: { postId_accountId: key } });
      await tx.communityReaction.upsert({
        where: { postId_accountId: key }, create: { ...key, kind }, update: { kind },
      });
      if (!prev && post.authorId !== account.id) {
        await createNotification(tx, {
          accountId: post.authorId,
          actorId: account.id,
          type: "POST_REACTION",
          postId,
          message: `@${handle(account)} marked your post as ${kind}.`,
        });
      }
    }
  });
  const counts = { helpful: 0, interested: 0, support: 0 };
  const rows = await withDbRetry(() => database().communityReaction.groupBy({ by: ["kind"], where: { postId }, _count: { _all: true } }));
  for (const { kind: current, _count } of rows) {
    if (isReaction(current)) counts[current] = _count._all;
  }
  invalidatePublicFeedCache();
  return { counts, myReaction: kind };
}

export async function toggleBookmark(token: string | undefined, rawId: unknown) {
  const postId = idField(rawId);
  return transaction(async tx => {
    const account = await memberFor(token, tx);
    await visiblePost(tx, postId, account.id);
    const key = { postId, accountId: account.id };
    const existing = await tx.communityBookmark.findUnique({ where: { postId_accountId: key } });
    if (existing) {
      await tx.communityBookmark.delete({ where: { postId_accountId: key } });
      return { bookmarked: false };
    }
    await tx.communityBookmark.create({ data: key });
    return { bookmarked: true };
  });
}

/**
 * Permanently deletes all community posts older than POST_RETENTION_DAYS (45d) in bounded batches.
 * Attached comments, replies, reactions, bookmarks, reports, and post notifications cascade in Postgres.
 */
export async function purgeExpiredCommunityPosts(batchSize = 500): Promise<{ deletedPosts: number; cutoffIso: string }> {
  const cutoff = activePostCutoff();
  const db = database();
  const safeBatchSize = Math.min(Math.max(Math.trunc(batchSize), 50), 1000);
  let deletedPosts = 0;

  while (true) {
    const batch = await withDbRetry(() => db.communityPost.findMany({
      where: { createdAt: { lt: cutoff } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: safeBatchSize,
      select: { id: true },
    }));
    if (batch.length === 0) break;

    const ids = batch.map(row => row.id);
    const res = await withDbRetry(() => db.communityPost.deleteMany({
      where: { id: { in: ids } },
    }));
    deletedPosts += res.count;
    if (batch.length < safeBatchSize) break;
  }

  // Reclaim storage from redundant duplicate ciphers on active posts/comments and purge expired auth/read rows.
  const now = new Date();
  const readNotifCutoff = new Date(now.getTime() - 30 * day);
  await Promise.allSettled([
    db.communityPost.updateMany({
      where: { title: { not: null }, body: { not: null }, OR: [{ titleCipher: { not: null } }, { bodyCipher: { not: null } }] },
      data: { titleCipher: null, bodyCipher: null },
    }),
    db.communityComment.updateMany({
      where: { body: { not: null }, bodyCipher: { not: null } },
      data: { bodyCipher: null },
    }),
    db.communitySession.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.communityOtp.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.communityRate.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.communityNotification.deleteMany({ where: { readAt: { lt: readNotifCutoff } } }),
  ]);

  if (deletedPosts > 0) {
    invalidatePublicFeedCache();
    await withDbRetry(() => db.communityAuditLog.create({
      data: {
        actorId: null,
        action: "RETENTION_PURGE",
        targetType: "system",
        targetId: `${POST_RETENTION_DAYS}d-policy`,
        details: `Deleted ${deletedPosts} post(s) created before ${cutoff.toISOString()}.`,
      },
    })).catch(() => {});
  }

  return { deletedPosts, cutoffIso: cutoff.toISOString() };
}
