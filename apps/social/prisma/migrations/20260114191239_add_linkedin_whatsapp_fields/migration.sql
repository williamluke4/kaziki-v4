-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "linkedinCaption" TEXT,
ADD COLUMN     "linkedinHashtags" TEXT[],
ADD COLUMN     "linkedinIncluded" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "whatsappIncluded" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "whatsappMessage" TEXT;
