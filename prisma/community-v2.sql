-- Idempotent Phase A/B/C Community v2 migration
-- Safe to run on both Neon Preview and Production PostgreSQL without losing existing rows.

ALTER TABLE "CommunityAccount"
  ADD COLUMN IF NOT EXISTS "username" TEXT,
  ADD COLUMN IF NOT EXISTS "displayName" TEXT,
  ADD COLUMN IF NOT EXISTS "headline" TEXT,
  ADD COLUMN IF NOT EXISTS "bio" TEXT,
  ADD COLUMN IF NOT EXISTS "location" TEXT,
  ADD COLUMN IF NOT EXISTS "industry" TEXT,
  ADD COLUMN IF NOT EXISTS "roleTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "company" TEXT,
  ADD COLUMN IF NOT EXISTS "websiteUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "linkedinUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "seekingHelp" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "offeringHelp" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "profileVisibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'MEMBER',
  ADD COLUMN IF NOT EXISTS "bannedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deactivatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "onboardingCompletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "notifyReplies" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "notifyMentions" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "notifyModeration" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "notifyDigest" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "pendingEmailKey" TEXT,
  ADD COLUMN IF NOT EXISTS "pendingEmailCipher" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityAccount_username_key" ON "CommunityAccount"("username");
CREATE INDEX IF NOT EXISTS "CommunityAccount_role_idx" ON "CommunityAccount"("role");
CREATE INDEX IF NOT EXISTS "CommunityAccount_location_idx" ON "CommunityAccount"("location");
CREATE INDEX IF NOT EXISTS "CommunityAccount_industry_idx" ON "CommunityAccount"("industry");

-- Allow multi-session management by id without exposing tokenKey
ALTER TABLE "CommunitySession"
  ADD COLUMN IF NOT EXISTS "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Switch CommunitySession primary key from tokenKey to id safely if still on tokenKey
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
    WHERE c.conrelid = '"CommunitySession"'::regclass
      AND c.contype = 'p'
      AND a.attname = 'tokenKey'
  ) THEN
    ALTER TABLE "CommunitySession" DROP CONSTRAINT "CommunitySession_pkey";
    ALTER TABLE "CommunitySession" ADD CONSTRAINT "CommunitySession_pkey" PRIMARY KEY ("id");
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "CommunitySession_tokenKey_key" ON "CommunitySession"("tokenKey");

-- Public-ready post fields (keep titleCipher/bodyCipher nullable for backward compatibility)
ALTER TABLE "CommunityPost"
  ALTER COLUMN "titleCipher" DROP NOT NULL,
  ALTER COLUMN "bodyCipher" DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS "title" TEXT,
  ADD COLUMN IF NOT EXISTS "body" TEXT,
  ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  ADD COLUMN IF NOT EXISTS "intent" TEXT NOT NULL DEFAULT 'DISCUSSION',
  ADD COLUMN IF NOT EXISTS "location" TEXT,
  ADD COLUMN IF NOT EXISTS "roleLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "hashtags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "editedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pinnedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "CommunityPost_visibility_hiddenAt_deletedAt_pinnedAt_createdAt_id_idx"
  ON "CommunityPost"("visibility", "hiddenAt", "deletedAt", "pinnedAt", "createdAt", "id");
CREATE INDEX IF NOT EXISTS "CommunityPost_visibility_hiddenAt_deletedAt_activityAt_id_idx"
  ON "CommunityPost"("visibility", "hiddenAt", "deletedAt", "activityAt", "id");
CREATE INDEX IF NOT EXISTS "CommunityPost_authorId_createdAt_idx"
  ON "CommunityPost"("authorId", "createdAt");

-- Comments v2: plaintext + nested replies + edit/delete
ALTER TABLE "CommunityComment"
  ALTER COLUMN "bodyCipher" DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS "parentId" UUID,
  ADD COLUMN IF NOT EXISTS "body" TEXT,
  ADD COLUMN IF NOT EXISTS "editedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityComment_parentId_fkey') THEN
    ALTER TABLE "CommunityComment"
      ADD CONSTRAINT "CommunityComment_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "CommunityComment_postId_parentId_hiddenAt_deletedAt_createdAt_id_idx"
  ON "CommunityComment"("postId", "parentId", "hiddenAt", "deletedAt", "createdAt", "id");

-- Comment reactions
CREATE TABLE IF NOT EXISTS "CommunityCommentReaction" (
  "commentId" UUID NOT NULL,
  "accountId" UUID NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'helpful',
  CONSTRAINT "CommunityCommentReaction_pkey" PRIMARY KEY ("commentId", "accountId"),
  CONSTRAINT "CommunityCommentReaction_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityCommentReaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Bookmarks
CREATE TABLE IF NOT EXISTS "CommunityBookmark" (
  "postId" UUID NOT NULL,
  "accountId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityBookmark_pkey" PRIMARY KEY ("postId", "accountId"),
  CONSTRAINT "CommunityBookmark_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityBookmark_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CommunityBookmark_accountId_createdAt_idx"
  ON "CommunityBookmark"("accountId", "createdAt");

-- Notifications
CREATE TABLE IF NOT EXISTS "CommunityNotification" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "accountId" UUID NOT NULL,
  "actorId" UUID,
  "type" TEXT NOT NULL,
  "postId" UUID,
  "commentId" UUID,
  "message" TEXT NOT NULL,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityNotification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityNotification_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityNotification_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "CommunityAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CommunityNotification_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityNotification_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CommunityNotification_accountId_readAt_createdAt_id_idx"
  ON "CommunityNotification"("accountId", "readAt", "createdAt", "id");
CREATE INDEX IF NOT EXISTS "CommunityNotification_accountId_createdAt_id_idx"
  ON "CommunityNotification"("accountId", "createdAt", "id");

-- Audit logs
CREATE TABLE IF NOT EXISTS "CommunityAuditLog" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actorId" UUID,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "details" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityAuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "CommunityAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CommunityAuditLog_createdAt_id_idx"
  ON "CommunityAuditLog"("createdAt", "id");
CREATE INDEX IF NOT EXISTS "CommunityAuditLog_targetType_targetId_idx"
  ON "CommunityAuditLog"("targetType", "targetId");
