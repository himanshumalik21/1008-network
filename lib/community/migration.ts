import { database } from "./db";
import { hasSecretKey, unseal } from "./security";
import { splitPostText } from "./shared";

let backfilled = false;
let backfillPromise: Promise<void> | null = null;
let lastCleanupAt = 0;

function safeUnseal(cipher: string | null | undefined, context: string): string | null {
  if (!cipher || !hasSecretKey()) return null;
  try {
    return unseal(cipher, context);
  } catch {
    return null;
  }
}

/**
 * Lazily and idempotently decrypts legacy Community v1 encrypted rows
 * (where plaintext public fields are still null) on the server when COMMUNITY_SECRET matches.
 */
export async function ensureLegacyCommunityBackfilled() {
  if (backfilled) return;
  if (!hasSecretKey()) return;
  if (backfillPromise) return backfillPromise;

  backfillPromise = (async () => {
    const db = database();
    try {
      const modEmails = (process.env.COMMUNITY_MODERATORS ?? "")
        .split(",")
        .map(v => v.trim().toLowerCase())
        .filter(Boolean);

      const legacyAccounts = await db.communityAccount.findMany({
        where: { OR: [{ username: null, usernameCipher: { not: null } }, { displayName: null, nameCipher: { not: null } }] },
        take: 100,
        select: { id: true, emailCipher: true, nameCipher: true, usernameCipher: true, username: true, displayName: true, role: true },
      });

      for (const acc of legacyAccounts) {
        const username = acc.username ?? safeUnseal(acc.usernameCipher, `account:${acc.id}:username`);
        const displayName = acc.displayName ?? safeUnseal(acc.nameCipher, `account:${acc.id}:name`);
        const email = safeUnseal(acc.emailCipher, `account:${acc.id}:email`)?.toLowerCase();
        const role = email && modEmails.includes(email) ? "ADMIN" : acc.role;
        if (username !== acc.username || displayName !== acc.displayName || role !== acc.role) {
          await db.communityAccount.update({
            where: { id: acc.id },
            data: {
              ...(username && { username }),
              ...(displayName && { displayName }),
              role,
            },
          }).catch(() => {});
        }
      }

      const legacyPosts = await db.communityPost.findMany({
        where: { OR: [{ title: null, titleCipher: { not: null } }, { body: null, bodyCipher: { not: null } }] },
        take: 100,
        select: { id: true, title: true, body: true, titleCipher: true, bodyCipher: true },
      });

      for (const post of legacyPosts) {
        const title = post.title ?? safeUnseal(post.titleCipher, `post:${post.id}:title`);
        const rawBody = post.body ?? safeUnseal(post.bodyCipher, `post:${post.id}:body`);
        if (title && rawBody) {
          const split = splitPostText(rawBody);
          await db.communityPost.update({
            where: { id: post.id },
            data: { title, body: split.body, hashtags: split.hashtags },
          }).catch(() => {});
        }
      }

      const legacyComments = await db.communityComment.findMany({
        where: { body: null, bodyCipher: { not: null } },
        take: 200,
        select: { id: true, bodyCipher: true },
      });

      for (const comment of legacyComments) {
        const body = safeUnseal(comment.bodyCipher, `comment:${comment.id}:body`);
        if (body) {
          await db.communityComment.update({
            where: { id: comment.id },
            data: { body },
          }).catch(() => {});
        }
      }

      const remaining = await db.communityPost.count({ where: { title: null, titleCipher: { not: null } } });
      if (remaining === 0) backfilled = true;
    } catch {
      // Non-fatal: reads still fall back to unseal() when available
    } finally {
      backfillPromise = null;
    }
  })();

  return backfillPromise;
}

export async function cleanupExpiredAuthRows() {
  const now = Date.now();
  if (now - lastCleanupAt < 15 * 60_000) return;
  lastCleanupAt = now;
  const db = database();
  const cutoff = new Date(now);
  await Promise.allSettled([
    db.communitySession.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
    db.communityOtp.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
    db.communityRate.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
  ]);
}
