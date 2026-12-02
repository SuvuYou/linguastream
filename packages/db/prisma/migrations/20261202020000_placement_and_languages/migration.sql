-- AlterTable
ALTER TABLE "users" ADD COLUMN     "onboarded_at" TIMESTAMPTZ(6),
ADD COLUMN     "placement_rank" INTEGER,
ADD COLUMN     "ui_language" TEXT NOT NULL DEFAULT 'en';
