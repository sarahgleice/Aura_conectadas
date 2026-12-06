-- CreateEnum
CREATE TYPE "theme_mode_preference" AS ENUM ('light', 'dark', 'high_contrast_light', 'high_contrast_dark');

-- CreateEnum
CREATE TYPE "paragraph_spacing_preference" AS ENUM ('normal', 'relaxed', 'expanded');

-- AlterTable
ALTER TABLE "user_preferences"
ADD COLUMN "theme_mode" "theme_mode_preference" NOT NULL DEFAULT 'light',
ADD COLUMN "paragraph_spacing" "paragraph_spacing_preference" NOT NULL DEFAULT 'normal',
ADD COLUMN "enhanced_focus" BOOLEAN NOT NULL DEFAULT false;

-- Preserve existing high-contrast user preferences cleanly
UPDATE "user_preferences"
SET "theme_mode" = 'high_contrast_dark'
WHERE "contrast_mode" = 'high';
