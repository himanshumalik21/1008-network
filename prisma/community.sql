-- Add the community tables and indexes in one transaction.
BEGIN;
-- CreateTable
CREATE TABLE "CommunityAccount" (
    "id" UUID NOT NULL,
    "emailKey" TEXT NOT NULL,
    "emailCipher" TEXT NOT NULL,
    "nameCipher" TEXT,
    "usernameKey" TEXT,
    "usernameCipher" TEXT,
    "suspendedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunitySession" (
    "tokenKey" TEXT NOT NULL,
    "accountId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunitySession_pkey" PRIMARY KEY ("tokenKey")
);

-- CreateTable
CREATE TABLE "CommunityOtp" (
    "id" UUID NOT NULL,
    "emailKey" TEXT NOT NULL,
    "codeKey" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "CommunityOtp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityRate" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityRate_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "CommunityPost" (
    "id" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "pillar" TEXT NOT NULL,
    "titleCipher" TEXT NOT NULL,
    "bodyCipher" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenAt" TIMESTAMP(3),

    CONSTRAINT "CommunityPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityComment" (
    "id" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "bodyCipher" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenAt" TIMESTAMP(3),

    CONSTRAINT "CommunityComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityReaction" (
    "postId" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "kind" TEXT NOT NULL,

    CONSTRAINT "CommunityReaction_pkey" PRIMARY KEY ("postId","accountId")
);

-- CreateTable
CREATE TABLE "CommunityReport" (
    "id" UUID NOT NULL,
    "reporterId" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "commentId" UUID,
    "targetKey" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "CommunityReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityAccount_emailKey_key" ON "CommunityAccount"("emailKey");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityAccount_usernameKey_key" ON "CommunityAccount"("usernameKey");

-- CreateIndex
CREATE INDEX "CommunitySession_expiresAt_idx" ON "CommunitySession"("expiresAt");

-- CreateIndex
CREATE INDEX "CommunitySession_accountId_idx" ON "CommunitySession"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityOtp_emailKey_key" ON "CommunityOtp"("emailKey");

-- CreateIndex
CREATE INDEX "CommunityOtp_expiresAt_idx" ON "CommunityOtp"("expiresAt");

-- CreateIndex
CREATE INDEX "CommunityRate_expiresAt_idx" ON "CommunityRate"("expiresAt");

-- CreateIndex
CREATE INDEX "CommunityPost_pillar_hiddenAt_createdAt_id_idx" ON "CommunityPost"("pillar", "hiddenAt", "createdAt", "id");

-- CreateIndex
CREATE INDEX "CommunityPost_pillar_hiddenAt_activityAt_id_idx" ON "CommunityPost"("pillar", "hiddenAt", "activityAt", "id");

-- CreateIndex
CREATE INDEX "CommunityPost_authorId_fingerprint_createdAt_idx" ON "CommunityPost"("authorId", "fingerprint", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityComment_postId_hiddenAt_createdAt_id_idx" ON "CommunityComment"("postId", "hiddenAt", "createdAt", "id");

-- CreateIndex
CREATE INDEX "CommunityComment_authorId_fingerprint_createdAt_idx" ON "CommunityComment"("authorId", "fingerprint", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityReport_resolvedAt_createdAt_id_idx" ON "CommunityReport"("resolvedAt", "createdAt", "id");

-- CreateIndex
CREATE INDEX "CommunityReport_targetKey_idx" ON "CommunityReport"("targetKey");

-- CreateIndex
CREATE INDEX "CommunityReport_postId_idx" ON "CommunityReport"("postId");

-- CreateIndex
CREATE INDEX "CommunityReport_commentId_idx" ON "CommunityReport"("commentId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityReport_reporterId_targetKey_key" ON "CommunityReport"("reporterId", "targetKey");

-- AddForeignKey
ALTER TABLE "CommunitySession" ADD CONSTRAINT "CommunitySession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityPost" ADD CONSTRAINT "CommunityPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "CommunityAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "CommunityAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityComment" ADD CONSTRAINT "CommunityComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReaction" ADD CONSTRAINT "CommunityReaction_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReaction" ADD CONSTRAINT "CommunityReaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "CommunityAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "CommunityPost" ADD CONSTRAINT "CommunityPost_pillar_check"
  CHECK ("pillar" IN ('network', 'capital', 'studio', 'gigs'));
ALTER TABLE "CommunityReaction" ADD CONSTRAINT "CommunityReaction_kind_check"
  CHECK ("kind" IN ('helpful', 'interested', 'support'));
ALTER TABLE "CommunityReport" ADD CONSTRAINT "CommunityReport_reason_check"
  CHECK ("reason" IN ('Spam', 'Off-topic', 'Harassment', 'Scam or unsafe content'));

COMMIT;
