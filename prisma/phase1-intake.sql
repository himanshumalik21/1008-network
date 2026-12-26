-- Additive Phase 1 intake persistence migration (safe to rerun).
BEGIN;

ALTER TABLE "OpportunityApplication" ALTER COLUMN "opportunityId" DROP NOT NULL;
ALTER TABLE "OpportunityApplication" ADD COLUMN IF NOT EXISTS "opportunityRef" TEXT;
ALTER TABLE "OpportunityApplication" ADD COLUMN IF NOT EXISTS "opportunityTitle" TEXT;
CREATE INDEX IF NOT EXISTS "OpportunityApplication_opportunityRef_idx" ON "OpportunityApplication"("opportunityRef");

ALTER TABLE "DealExpressionOfInterest" ALTER COLUMN "dealId" DROP NOT NULL;
ALTER TABLE "DealExpressionOfInterest" ADD COLUMN IF NOT EXISTS "dealRef" TEXT;
CREATE INDEX IF NOT EXISTS "DealExpressionOfInterest_dealRef_idx" ON "DealExpressionOfInterest"("dealRef");

CREATE TABLE IF NOT EXISTS "TalentProfile" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "linkedinUrl" TEXT NOT NULL,
    "currentRole" TEXT NOT NULL,
    "yearsOfExperience" INTEGER NOT NULL,
    "primaryFunction" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "preferredCommitment" TEXT NOT NULL,
    "targetEquityRange" TEXT,
    "keySkills" TEXT,
    "sectorsOfInterest" TEXT,
    "bio" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TalentProfile_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "TalentProfile_email_idx" ON "TalentProfile"("email");
CREATE INDEX IF NOT EXISTS "TalentProfile_primaryFunction_idx" ON "TalentProfile"("primaryFunction");

CREATE TABLE IF NOT EXISTS "InvestorProfile" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "investorType" TEXT NOT NULL,
    "capitalAmount" TEXT NOT NULL,
    "riskAppetite" TEXT NOT NULL,
    "preferredIndustries" TEXT[],
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InvestorProfile_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "InvestorProfile_email_idx" ON "InvestorProfile"("email");

CREATE TABLE IF NOT EXISTS "StartupCapitalRequest" (
    "id" TEXT NOT NULL,
    "startupName" TEXT NOT NULL,
    "founderName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "currentStage" TEXT NOT NULL,
    "targetCapital" TEXT NOT NULL,
    "capitalUse" TEXT NOT NULL,
    "pitchDeckUrl" TEXT,
    "thesis" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StartupCapitalRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StartupCapitalRequest_email_idx" ON "StartupCapitalRequest"("email");
CREATE INDEX IF NOT EXISTS "StartupCapitalRequest_sector_idx" ON "StartupCapitalRequest"("sector");

CREATE TABLE IF NOT EXISTS "StudioInvestmentRequest" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "intendedTicket" TEXT NOT NULL,
    "investorType" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudioInvestmentRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StudioInvestmentRequest_email_idx" ON "StudioInvestmentRequest"("email");

CREATE TABLE IF NOT EXISTS "GigRequest" (
    "id" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT,
    "gigTitle" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "budgetINR" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "workMode" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "goalSummary" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "skillsRequired" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GigRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "GigRequest_contactEmail_idx" ON "GigRequest"("contactEmail");
CREATE INDEX IF NOT EXISTS "GigRequest_category_idx" ON "GigRequest"("category");

CREATE TABLE IF NOT EXISTS "GigApplication" (
    "id" TEXT NOT NULL,
    "gigId" TEXT NOT NULL,
    "gigTitle" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "freelancerName" TEXT NOT NULL,
    "freelancerEmail" TEXT NOT NULL,
    "freelancerPhone" TEXT,
    "profileUrl" TEXT NOT NULL,
    "pitchNote" TEXT NOT NULL,
    "proposedTimeline" TEXT,
    "expectedPay" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GigApplication_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "GigApplication_gigId_idx" ON "GigApplication"("gigId");
CREATE INDEX IF NOT EXISTS "GigApplication_freelancerEmail_idx" ON "GigApplication"("freelancerEmail");

CREATE TABLE IF NOT EXISTS "GetStartedSubmission" (
    "id" TEXT NOT NULL,
    "pillar" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "city" TEXT,
    "stage" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GetStartedSubmission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "GetStartedSubmission_email_idx" ON "GetStartedSubmission"("email");
CREATE INDEX IF NOT EXISTS "GetStartedSubmission_pillar_idx" ON "GetStartedSubmission"("pillar");

COMMIT;
