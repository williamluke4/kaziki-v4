-- Add linking fields to connect Social users to Tasks accounts
ALTER TABLE "users" ADD COLUMN "linkedTasksUserId" TEXT UNIQUE;
ALTER TABLE "users" ADD COLUMN "linkedTasksOrgId" TEXT;
ALTER TABLE "users" ADD COLUMN "linkedAt" TIMESTAMP(3);
