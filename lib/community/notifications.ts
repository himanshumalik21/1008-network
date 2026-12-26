import type { Prisma } from "@prisma/client";
import { after } from "next/server";
import { sendCommunityAccountEmail } from "../email";
import { database, transaction } from "./db";
import { CommunityError, idField, unseal } from "./security";
import { activePostCutoff, type NotificationItem, type Page } from "./shared";

export type NotificationType =
  | "POST_COMMENT"
  | "COMMENT_REPLY"
  | "POST_REACTION"
  | "MENTION"
  | "MODERATION"
  | "SECURITY";

interface NotifyInput {
  accountId: string;
  actorId?: string | null;
  type: NotificationType;
  postId?: string | null;
  commentId?: string | null;
  message: string;
}

export async function createNotification(tx: Prisma.TransactionClient, input: NotifyInput) {
  if (input.actorId && input.actorId === input.accountId) return;

  const recipient = await tx.communityAccount.findUnique({
    where: { id: input.accountId },
    select: {
      id: true,
      emailCipher: true,
      deactivatedAt: true,
      bannedAt: true,
      notifyReplies: true,
      notifyMentions: true,
      notifyModeration: true,
    },
  });
  if (!recipient || recipient.deactivatedAt || recipient.bannedAt) return;

  if ((input.type === "POST_COMMENT" || input.type === "COMMENT_REPLY") && !recipient.notifyReplies) return;
  if (input.type === "MENTION" && !recipient.notifyMentions) return;
  if (input.type === "MODERATION" && !recipient.notifyModeration) return;

  await tx.communityNotification.create({
    data: {
      accountId: input.accountId,
      actorId: input.actorId ?? null,
      type: input.type,
      postId: input.postId ?? null,
      commentId: input.commentId ?? null,
      message: input.message.slice(0, 280),
    },
  });

  // Send concise email notice for high-signal security events or post replies when opted-in
  if (input.type === "SECURITY" || input.type === "MODERATION" || input.type === "POST_COMMENT" || input.type === "COMMENT_REPLY") {
    const emailCipher = recipient.emailCipher;
    const recipientId = recipient.id;
    const postId = input.postId;
    const msg = input.message;
    const type = input.type;
    after(async () => {
      try {
        const email = unseal(emailCipher, `account:${recipientId}:email`);
        if (!email) return;
        const origin = (process.env.COMMUNITY_ORIGIN ?? "https://www.1008.network").split(",")[0].trim();
        const link = postId ? `${origin}/community/post/${postId}` : `${origin}/community/notifications`;
        const subject =
          type === "SECURITY" ? "Security update on your 1008 Network account" :
          type === "MODERATION" ? "Moderation notice on 1008 Network Community" :
          "New reply in 1008 Network Community";
        await sendCommunityAccountEmail(
          email,
          subject,
          `${msg}\n\nView details: ${link}\n\nManage preferences: ${origin}/community/settings`,
        );
      } catch {
        // Non-blocking notification email failure
      }
    });
  }
}

export async function readNotifications(accountId: string, unreadOnly: boolean, cursor: string | null): Promise<Page<NotificationItem>> {
  const size = 24;
  const cutoff = activePostCutoff();
  const rows = await database().communityNotification.findMany({
    where: {
      accountId,
      ...(unreadOnly && { readAt: null }),
      OR: [{ postId: null }, { post: { createdAt: { gte: cutoff }, deletedAt: null } }],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: size + 1,
    ...(cursor ? { cursor: { id: idField(cursor) }, skip: 1 } : {}),
    include: {
      actor: { select: { id: true, username: true, usernameCipher: true } },
    },
  });

  const items: NotificationItem[] = rows.slice(0, size).map((row) => {
    let actorUsername: string | null = row.actor?.username ?? null;
    if (!actorUsername && row.actor?.usernameCipher) {
      try {
        actorUsername = unseal(row.actor.usernameCipher, `account:${row.actor.id}:username`);
      } catch {
        actorUsername = null;
      }
    }
    return {
      id: row.id,
      type: row.type,
      postId: row.postId,
      commentId: row.commentId,
      actorUsername,
      message: row.message,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  });

  return {
    items,
    next: rows.length > size ? items.at(-1)?.id ?? null : null,
  };
}

export async function markNotificationsRead(accountId: string, ids?: unknown) {
  const validIds = Array.isArray(ids)
    ? ids.map(id => idField(id)).slice(0, 50)
    : null;
  if (Array.isArray(ids) && (!validIds || validIds.length === 0)) {
    throw new CommunityError(400, "Select notifications to mark as read.");
  }

  await transaction(async (tx) => {
    await tx.communityNotification.updateMany({
      where: {
        accountId,
        readAt: null,
        ...(validIds && { id: { in: validIds } }),
      },
      data: { readAt: new Date() },
    });
  });
}
