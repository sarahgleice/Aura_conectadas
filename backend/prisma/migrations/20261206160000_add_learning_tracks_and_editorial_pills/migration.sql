-- AlterEnum
ALTER TYPE "point_source_type" ADD VALUE 'external_course_completed';
ALTER TYPE "point_source_type" ADD VALUE 'learning_track_completed';

-- CreateEnum
CREATE TYPE "course_pricing_model" AS ENUM ('free_with_certificate', 'free_paid_certificate', 'free_with_conditions', 'paid');

-- CreateEnum
CREATE TYPE "course_availability_status" AS ENUM ('available', 'temporarily_unavailable', 'archived', 'unverified');

-- CreateEnum
CREATE TYPE "course_modality" AS ENUM ('online_self_paced', 'online_live', 'hybrid', 'in_person');

-- CreateEnum
CREATE TYPE "user_course_progress_status" AS ENUM ('saved', 'in_progress', 'completed');

-- CreateEnum
CREATE TYPE "editorial_format" AS ENUM ('artigo', 'reflexao', 'historia', 'pergunta_provocadora', 'guia_pratico', 'lista_educativa', 'mitos_e_verdades', 'analise_digital', 'conscientizacao', 'entrevista_relato', 'serie');

-- CreateTable
CREATE TABLE "learning_categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_platforms" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "official_url" VARCHAR(400) NOT NULL,
    "description" TEXT NOT NULL,
    "trusted" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_tracks" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "level" "difficulty_level" NOT NULL DEFAULT 'beginner',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "order_index" INTEGER NOT NULL,
    "related_pill_categories" JSONB NOT NULL,
    "complementary_resources" JSONB,
    "legacy_lume_track_slug" VARCHAR(80),
    "updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_track_modules" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_track_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_courses" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "cover_image_url" VARCHAR(500),
    "platform_id" UUID NOT NULL,
    "official_url" VARCHAR(500) NOT NULL,
    "category_id" UUID NOT NULL,
    "track_id" UUID,
    "track_module_id" UUID,
    "workload_hours" INTEGER,
    "level" "difficulty_level" NOT NULL DEFAULT 'beginner',
    "language" VARCHAR(60) NOT NULL DEFAULT 'Português (PT-BR)',
    "modality" "course_modality" NOT NULL DEFAULT 'online_self_paced',
    "prerequisites" TEXT,
    "availability_status" "course_availability_status" NOT NULL DEFAULT 'available',
    "last_verified_at" TIMESTAMP(3),
    "pricing_model" "course_pricing_model" NOT NULL,
    "is_free_verified" BOOLEAN NOT NULL DEFAULT false,
    "certificate_info" TEXT NOT NULL,
    "additional_costs_info" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_course_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "status" "user_course_progress_status" NOT NULL DEFAULT 'saved',
    "personal_notes" VARCHAR(1200),
    "certificate_obtained" BOOLEAN NOT NULL DEFAULT false,
    "interest_tag" VARCHAR(80),
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_course_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "editorial_categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_pill_favorites" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pill_favorites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_pill_reflections" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "reflection" VARCHAR(2000),
    "useful" BOOLEAN,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pill_reflections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_pill_access_history" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "read_progress_percent" INTEGER NOT NULL DEFAULT 0,
    "last_accessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pill_access_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_education_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "personalization_enabled" BOOLEAN NOT NULL DEFAULT true,
    "preferred_category_slugs" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_education_preferences_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "knowledge_pills"
    ADD COLUMN "subtitle" VARCHAR(260),
    ADD COLUMN "editorial_format" "editorial_format" NOT NULL DEFAULT 'artigo',
    ADD COLUMN "editorial_category_id" UUID,
    ADD COLUMN "highlights" JSONB,
    ADD COLUMN "reflection_question" TEXT,
    ADD COLUMN "practical_situation" TEXT,
    ADD COLUMN "practical_action" TEXT,
    ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "quiz_optional" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "author_name" VARCHAR(120) NOT NULL DEFAULT 'Equipe Editorial AURA',
    ADD COLUMN "published_at" TIMESTAMP(3),
    ADD COLUMN "scheduled_publish_at" TIMESTAMP(3),
    ADD COLUMN "related_track_id" UUID,
    ADD COLUMN "media_resources" JSONB,
    ADD COLUMN "updated_by_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "learning_categories_slug_key" ON "learning_categories"("slug");
CREATE INDEX "learning_categories_active_order_index_idx" ON "learning_categories"("active", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "external_platforms_slug_key" ON "external_platforms"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "learning_tracks_slug_key" ON "learning_tracks"("slug");
CREATE INDEX "learning_tracks_status_category_id_order_index_idx" ON "learning_tracks"("status", "category_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "learning_track_modules_slug_key" ON "learning_track_modules"("slug");
CREATE INDEX "learning_track_modules_track_id_order_index_idx" ON "learning_track_modules"("track_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "external_courses_slug_key" ON "external_courses"("slug");
CREATE INDEX "external_courses_availability_status_category_id_level_idx" ON "external_courses"("availability_status", "category_id", "level");
CREATE INDEX "external_courses_track_id_order_index_idx" ON "external_courses"("track_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "user_course_progress_user_id_course_id_key" ON "user_course_progress"("user_id", "course_id");
CREATE INDEX "user_course_progress_user_id_status_saved_idx" ON "user_course_progress"("user_id", "status", "saved");

-- CreateIndex
CREATE UNIQUE INDEX "editorial_categories_slug_key" ON "editorial_categories"("slug");
CREATE INDEX "editorial_categories_active_order_index_idx" ON "editorial_categories"("active", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "user_pill_favorites_user_id_pill_id_key" ON "user_pill_favorites"("user_id", "pill_id");
CREATE INDEX "user_pill_favorites_user_id_created_at_idx" ON "user_pill_favorites"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_pill_reflections_user_id_pill_id_key" ON "user_pill_reflections"("user_id", "pill_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_pill_access_history_user_id_pill_id_key" ON "user_pill_access_history"("user_id", "pill_id");
CREATE INDEX "user_pill_access_history_user_id_last_accessed_at_idx" ON "user_pill_access_history"("user_id", "last_accessed_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_education_preferences_user_id_key" ON "user_education_preferences"("user_id");

-- CreateIndex
CREATE INDEX "knowledge_pills_status_editorial_category_id_featured_idx" ON "knowledge_pills"("status", "editorial_category_id", "featured");

-- AddForeignKey
ALTER TABLE "knowledge_pills" ADD CONSTRAINT "knowledge_pills_editorial_category_id_fkey" FOREIGN KEY ("editorial_category_id") REFERENCES "editorial_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "knowledge_pills" ADD CONSTRAINT "knowledge_pills_related_track_id_fkey" FOREIGN KEY ("related_track_id") REFERENCES "learning_tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "knowledge_pills" ADD CONSTRAINT "knowledge_pills_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_tracks" ADD CONSTRAINT "learning_tracks_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "learning_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "learning_tracks" ADD CONSTRAINT "learning_tracks_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_track_modules" ADD CONSTRAINT "learning_track_modules_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "learning_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_courses" ADD CONSTRAINT "external_courses_platform_id_fkey" FOREIGN KEY ("platform_id") REFERENCES "external_platforms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "external_courses" ADD CONSTRAINT "external_courses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "learning_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "external_courses" ADD CONSTRAINT "external_courses_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "learning_tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "external_courses" ADD CONSTRAINT "external_courses_track_module_id_fkey" FOREIGN KEY ("track_module_id") REFERENCES "learning_track_modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "external_courses" ADD CONSTRAINT "external_courses_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "external_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_favorites" ADD CONSTRAINT "user_pill_favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_pill_favorites" ADD CONSTRAINT "user_pill_favorites_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_reflections" ADD CONSTRAINT "user_pill_reflections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_pill_reflections" ADD CONSTRAINT "user_pill_reflections_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_access_history" ADD CONSTRAINT "user_pill_access_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_pill_access_history" ADD CONSTRAINT "user_pill_access_history_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_education_preferences" ADD CONSTRAINT "user_education_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
