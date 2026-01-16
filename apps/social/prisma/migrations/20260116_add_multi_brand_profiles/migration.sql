-- Multi-Brand Profiles Migration
-- This migration adds support for multiple brand profiles per user

-- Step 1: Add maxProfiles to users
ALTER TABLE "users" ADD COLUMN "maxProfiles" INTEGER NOT NULL DEFAULT 3;

-- Step 2: Drop the unique constraint on brand_profiles.userId
DROP INDEX IF EXISTS "brand_profiles_userId_key";

-- Step 3: Add new columns to brand_profiles (name is required but we'll handle existing data)
ALTER TABLE "brand_profiles" ADD COLUMN "isDefault" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "brand_profiles" ADD COLUMN "name" TEXT;

-- Step 4: Update existing brand profiles to have a name (use businessName or 'Default Profile')
UPDATE "brand_profiles"
SET "name" = COALESCE("businessName", 'Default Profile'),
    "isDefault" = true;

-- Step 5: Make name NOT NULL after data is populated
ALTER TABLE "brand_profiles" ALTER COLUMN "name" SET NOT NULL;

-- Step 6: Add brandProfileId to connected_accounts (nullable first)
ALTER TABLE "connected_accounts" ADD COLUMN "brandProfileId" TEXT;

-- Step 7: Link existing connected accounts to their user's default brand profile
UPDATE "connected_accounts" ca
SET "brandProfileId" = bp.id
FROM "brand_profiles" bp
WHERE ca."userId" = bp."userId" AND bp."isDefault" = true;

-- Step 8: For connected accounts without a brand profile, create one
-- First, identify users with connected accounts but no brand profile
INSERT INTO "brand_profiles" ("id", "userId", "name", "isDefault", "createdAt", "updatedAt")
SELECT
  gen_random_uuid()::text,
  ca."userId",
  'Default Profile',
  true,
  NOW(),
  NOW()
FROM "connected_accounts" ca
WHERE ca."brandProfileId" IS NULL
AND NOT EXISTS (SELECT 1 FROM "brand_profiles" bp WHERE bp."userId" = ca."userId")
GROUP BY ca."userId";

-- Step 9: Link remaining connected accounts to their brand profile
UPDATE "connected_accounts" ca
SET "brandProfileId" = bp.id
FROM "brand_profiles" bp
WHERE ca."userId" = bp."userId" AND ca."brandProfileId" IS NULL;

-- Step 10: Make brandProfileId NOT NULL and add foreign key
ALTER TABLE "connected_accounts" ALTER COLUMN "brandProfileId" SET NOT NULL;

-- Step 11: Drop old unique constraint and add new one
DROP INDEX IF EXISTS "connected_accounts_userId_platform_key";
CREATE UNIQUE INDEX "connected_accounts_brandProfileId_platform_key" ON "connected_accounts"("brandProfileId", "platform");
CREATE INDEX "connected_accounts_userId_idx" ON "connected_accounts"("userId");

-- Step 12: Add foreign key for connected_accounts -> brand_profiles
ALTER TABLE "connected_accounts" ADD CONSTRAINT "connected_accounts_brandProfileId_fkey"
  FOREIGN KEY ("brandProfileId") REFERENCES "brand_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Step 13: Add brandProfileId to posts (nullable first)
ALTER TABLE "posts" ADD COLUMN "brandProfileId" TEXT;

-- Step 14: Link existing posts to their user's default brand profile
UPDATE "posts" p
SET "brandProfileId" = bp.id
FROM "brand_profiles" bp
WHERE p."userId" = bp."userId" AND bp."isDefault" = true;

-- Step 15: For posts without a brand profile (user has no brand profile), create one
INSERT INTO "brand_profiles" ("id", "userId", "name", "isDefault", "createdAt", "updatedAt")
SELECT
  gen_random_uuid()::text,
  p."userId",
  'Default Profile',
  true,
  NOW(),
  NOW()
FROM "posts" p
WHERE p."brandProfileId" IS NULL
AND NOT EXISTS (SELECT 1 FROM "brand_profiles" bp WHERE bp."userId" = p."userId")
GROUP BY p."userId";

-- Step 16: Link remaining posts to their brand profile
UPDATE "posts" p
SET "brandProfileId" = bp.id
FROM "brand_profiles" bp
WHERE p."userId" = bp."userId" AND p."brandProfileId" IS NULL;

-- Step 17: Make brandProfileId NOT NULL and add index/foreign key
ALTER TABLE "posts" ALTER COLUMN "brandProfileId" SET NOT NULL;
CREATE INDEX "posts_brandProfileId_idx" ON "posts"("brandProfileId");
ALTER TABLE "posts" ADD CONSTRAINT "posts_brandProfileId_fkey"
  FOREIGN KEY ("brandProfileId") REFERENCES "brand_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Step 18: Add index on brand_profiles.userId for efficient lookups
CREATE INDEX "brand_profiles_userId_idx" ON "brand_profiles"("userId");
