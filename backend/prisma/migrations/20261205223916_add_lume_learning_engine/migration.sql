-- CreateEnum
CREATE TYPE "content_publish_status" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "difficulty_level" AS ENUM ('beginner', 'intermediate', 'advanced');

-- CreateEnum
CREATE TYPE "lesson_activity_type" AS ENUM ('educational_text', 'contextual_scenario', 'multiple_choice', 'decision_scenario', 'interactive_challenge');

-- CreateEnum
CREATE TYPE "lesson_progress_status" AS ENUM ('in_progress', 'completed');

-- CreateEnum
CREATE TYPE "challenge_category" AS ENUM ('between_lines', 'decision_under_pressure', 'security_mission', 'critical_thinking');

-- CreateEnum
CREATE TYPE "challenge_evaluation_outcome" AS ENUM ('safe_decision', 'partial_attention', 'needs_care');

-- CreateEnum
CREATE TYPE "point_source_type" AS ENUM ('lesson_completed', 'challenge_completed', 'badge_earned', 'track_completed');

-- CreateEnum
CREATE TYPE "certificate_status" AS ENUM ('issued', 'revoked');

-- CreateTable
CREATE TABLE "lume_tracks" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "estimated_hours" INTEGER NOT NULL,
    "order_index" INTEGER NOT NULL,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "is_institutional_demo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lume_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_modules" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "description" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lume_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_lessons" (
    "id" UUID NOT NULL,
    "module_id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "learning_objective" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "order_index" INTEGER NOT NULL,
    "estimated_minutes" INTEGER NOT NULL,
    "difficulty" "difficulty_level" NOT NULL,
    "activity_type" "lesson_activity_type" NOT NULL,
    "points_possible" INTEGER NOT NULL,
    "completion_criteria" TEXT NOT NULL,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lume_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_challenges" (
    "id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "category" "challenge_category" NOT NULL,
    "is_educational_simulation" BOOLEAN NOT NULL DEFAULT true,
    "simulation_notice" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "points_possible" INTEGER NOT NULL,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lume_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_challenge_options" (
    "id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "option_key" VARCHAR(20) NOT NULL,
    "label" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "is_recommended" BOOLEAN NOT NULL DEFAULT false,
    "outcome" "challenge_evaluation_outcome" NOT NULL,
    "points_awarded" INTEGER NOT NULL,
    "feedback" JSONB NOT NULL,

    CONSTRAINT "lume_challenge_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_lesson_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "status" "lesson_progress_status" NOT NULL DEFAULT 'in_progress',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_challenge_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "selected_option_id" UUID NOT NULL,
    "outcome" "challenge_evaluation_outcome" NOT NULL,
    "points_awarded" INTEGER NOT NULL,
    "feedback" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_challenge_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_point_ledger" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source_type" "point_source_type" NOT NULL,
    "source_id" UUID NOT NULL,
    "points" INTEGER NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_point_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_badges" (
    "id" UUID NOT NULL,
    "code" VARCHAR(60) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "criteria_description" TEXT NOT NULL,
    "points_bonus" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lume_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_badges" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "badge_id" UUID NOT NULL,
    "earned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lume_certificates" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "avatar_name_snapshot" VARCHAR(30) NOT NULL,
    "track_title_snapshot" VARCHAR(120) NOT NULL,
    "estimated_hours" INTEGER NOT NULL,
    "validation_code" VARCHAR(64) NOT NULL,
    "status" "certificate_status" NOT NULL DEFAULT 'issued',
    "completed_at" TIMESTAMP(3) NOT NULL,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lume_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lume_tracks_slug_key" ON "lume_tracks"("slug");

-- CreateIndex
CREATE INDEX "lume_tracks_status_order_index_idx" ON "lume_tracks"("status", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "lume_modules_slug_key" ON "lume_modules"("slug");

-- CreateIndex
CREATE INDEX "lume_modules_track_id_order_index_idx" ON "lume_modules"("track_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "lume_lessons_slug_key" ON "lume_lessons"("slug");

-- CreateIndex
CREATE INDEX "lume_lessons_module_id_order_index_idx" ON "lume_lessons"("module_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "lume_challenges_slug_key" ON "lume_challenges"("slug");

-- CreateIndex
CREATE INDEX "lume_challenges_lesson_id_idx" ON "lume_challenges"("lesson_id");

-- CreateIndex
CREATE INDEX "lume_challenge_options_challenge_id_order_index_idx" ON "lume_challenge_options"("challenge_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "lume_challenge_options_challenge_id_option_key_key" ON "lume_challenge_options"("challenge_id", "option_key");

-- CreateIndex
CREATE INDEX "user_lesson_progress_user_id_status_idx" ON "user_lesson_progress"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_lesson_progress_user_id_lesson_id_key" ON "user_lesson_progress"("user_id", "lesson_id");

-- CreateIndex
CREATE INDEX "user_challenge_attempts_user_id_challenge_id_created_at_idx" ON "user_challenge_attempts"("user_id", "challenge_id", "created_at");

-- CreateIndex
CREATE INDEX "user_point_ledger_user_id_created_at_idx" ON "user_point_ledger"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_point_ledger_user_id_source_type_source_id_key" ON "user_point_ledger"("user_id", "source_type", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "lume_badges_code_key" ON "lume_badges"("code");

-- CreateIndex
CREATE INDEX "user_badges_user_id_earned_at_idx" ON "user_badges"("user_id", "earned_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_badges_user_id_badge_id_key" ON "user_badges"("user_id", "badge_id");

-- CreateIndex
CREATE UNIQUE INDEX "lume_certificates_validation_code_key" ON "lume_certificates"("validation_code");

-- CreateIndex
CREATE INDEX "lume_certificates_user_id_idx" ON "lume_certificates"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "lume_certificates_user_id_track_id_key" ON "lume_certificates"("user_id", "track_id");

-- AddForeignKey
ALTER TABLE "lume_modules" ADD CONSTRAINT "lume_modules_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "lume_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lume_lessons" ADD CONSTRAINT "lume_lessons_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "lume_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lume_challenges" ADD CONSTRAINT "lume_challenges_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lume_lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lume_challenge_options" ADD CONSTRAINT "lume_challenge_options_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "lume_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lume_lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_challenge_attempts" ADD CONSTRAINT "user_challenge_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_challenge_attempts" ADD CONSTRAINT "user_challenge_attempts_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "lume_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_challenge_attempts" ADD CONSTRAINT "user_challenge_attempts_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "lume_challenge_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_point_ledger" ADD CONSTRAINT "user_point_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "lume_badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lume_certificates" ADD CONSTRAINT "lume_certificates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lume_certificates" ADD CONSTRAINT "lume_certificates_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "lume_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
