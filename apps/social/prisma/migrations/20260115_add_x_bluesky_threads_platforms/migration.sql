-- AlterTable
ALTER TABLE "posts" ADD COLUMN "xCaption" TEXT;
ALTER TABLE "posts" ADD COLUMN "xIncluded" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "posts" ADD COLUMN "blueskyCaption" TEXT;
ALTER TABLE "posts" ADD COLUMN "blueskyIncluded" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "posts" ADD COLUMN "threadsCaption" TEXT;
ALTER TABLE "posts" ADD COLUMN "threadsIncluded" BOOLEAN NOT NULL DEFAULT true;
