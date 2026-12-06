-- CreateEnum
CREATE TYPE "font_size_preference" AS ENUM ('small', 'medium', 'large', 'extra_large');

-- CreateEnum
CREATE TYPE "contrast_mode_preference" AS ENUM ('normal', 'high');

-- CreateEnum
CREATE TYPE "line_spacing_preference" AS ENUM ('normal', 'relaxed', 'expanded');

-- CreateEnum
CREATE TYPE "letter_spacing_preference" AS ENUM ('normal', 'increased');

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "font_size" "font_size_preference" NOT NULL DEFAULT 'medium',
    "contrast_mode" "contrast_mode_preference" NOT NULL DEFAULT 'normal',
    "reduced_motion" BOOLEAN NOT NULL DEFAULT false,
    "line_spacing" "line_spacing_preference" NOT NULL DEFAULT 'normal',
    "letter_spacing" "letter_spacing_preference" NOT NULL DEFAULT 'normal',
    "simplified_language" BOOLEAN NOT NULL DEFAULT false,
    "captions_enabled" BOOLEAN NOT NULL DEFAULT false,
    "screen_reader_optimized" BOOLEAN NOT NULL DEFAULT false,
    "keyboard_navigation" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
