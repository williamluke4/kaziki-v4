-- Add linking field to connect Tasks users to Social accounts
ALTER TABLE "User" ADD COLUMN "linkedSocialUserId" TEXT UNIQUE;
