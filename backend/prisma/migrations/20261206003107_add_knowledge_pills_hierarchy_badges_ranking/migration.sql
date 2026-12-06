-- CreateEnum
CREATE TYPE "knowledge_category" AS ENUM ('seguranca_digital', 'golpes_e_fraudes', 'manipulacao_e_coercao', 'violencia_psicologica_e_emocional', 'violencia_sexual_digital', 'privacidade_e_protecao_de_dados', 'direitos_digitais_e_lgpd', 'ia_e_pensamento_critico', 'autonomia_tecnologica', 'trabalho_renda_e_tecnologia');

-- CreateEnum
CREATE TYPE "hierarchy_level_code" AS ENUM ('exploradora', 'investigadora', 'estrategista', 'autonoma');

-- CreateEnum
CREATE TYPE "knowledge_badge_category" AS ENUM ('descoberta', 'consistencia', 'seguranca_digital', 'pensamento_critico', 'comunidade', 'autonomia_tecnologica');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "point_source_type" ADD VALUE 'pill_read';
ALTER TYPE "point_source_type" ADD VALUE 'pill_quiz_passed';
ALTER TYPE "point_source_type" ADD VALUE 'knowledge_badge_earned';

-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "hide_from_ranking" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "knowledge_pills" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "category" "knowledge_category" NOT NULL,
    "content" JSONB NOT NULL,
    "image_url" TEXT,
    "estimated_read_minutes" INTEGER NOT NULL,
    "attention_signals" JSONB NOT NULL,
    "everyday_examples" JSONB NOT NULL,
    "practical_guidance" JSONB NOT NULL,
    "references" JSONB NOT NULL,
    "is_demo_content" BOOLEAN NOT NULL DEFAULT true,
    "status" "content_publish_status" NOT NULL DEFAULT 'published',
    "order_index" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_pills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pill_quiz_questions" (
    "id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "question_key" VARCHAR(20) NOT NULL,
    "order_index" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,

    CONSTRAINT "pill_quiz_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_pill_reads" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pill_reads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_pill_quiz_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "pill_id" UUID NOT NULL,
    "answers" JSONB NOT NULL,
    "correct_count" INTEGER NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "score_percent" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "points_awarded" INTEGER NOT NULL,
    "feedback" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pill_quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_badges" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category" "knowledge_badge_category" NOT NULL,
    "description" TEXT NOT NULL,
    "criteria_description" TEXT NOT NULL,
    "criteria_type" VARCHAR(50) NOT NULL,
    "criteria_target" INTEGER NOT NULL,
    "criteria_category" "knowledge_category",
    "points_bonus" INTEGER NOT NULL DEFAULT 10,
    "order_index" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "knowledge_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_knowledge_badges" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "badge_id" UUID NOT NULL,
    "earned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_knowledge_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_hierarchy_history" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "level" "hierarchy_level_code" NOT NULL,
    "achieved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" VARCHAR(200) NOT NULL,

    CONSTRAINT "user_hierarchy_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_pills_slug_key" ON "knowledge_pills"("slug");

-- CreateIndex
CREATE INDEX "knowledge_pills_status_category_order_index_idx" ON "knowledge_pills"("status", "category", "order_index");

-- CreateIndex
CREATE INDEX "pill_quiz_questions_pill_id_order_index_idx" ON "pill_quiz_questions"("pill_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "pill_quiz_questions_pill_id_question_key_key" ON "pill_quiz_questions"("pill_id", "question_key");

-- CreateIndex
CREATE INDEX "user_pill_reads_user_id_read_at_idx" ON "user_pill_reads"("user_id", "read_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_pill_reads_user_id_pill_id_key" ON "user_pill_reads"("user_id", "pill_id");

-- CreateIndex
CREATE INDEX "user_pill_quiz_attempts_user_id_pill_id_created_at_idx" ON "user_pill_quiz_attempts"("user_id", "pill_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_badges_code_key" ON "knowledge_badges"("code");

-- CreateIndex
CREATE INDEX "knowledge_badges_category_order_index_idx" ON "knowledge_badges"("category", "order_index");

-- CreateIndex
CREATE INDEX "user_knowledge_badges_user_id_earned_at_idx" ON "user_knowledge_badges"("user_id", "earned_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_knowledge_badges_user_id_badge_id_key" ON "user_knowledge_badges"("user_id", "badge_id");

-- CreateIndex
CREATE INDEX "user_hierarchy_history_user_id_achieved_at_idx" ON "user_hierarchy_history"("user_id", "achieved_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_hierarchy_history_user_id_level_key" ON "user_hierarchy_history"("user_id", "level");

-- AddForeignKey
ALTER TABLE "pill_quiz_questions" ADD CONSTRAINT "pill_quiz_questions_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_reads" ADD CONSTRAINT "user_pill_reads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_reads" ADD CONSTRAINT "user_pill_reads_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_quiz_attempts" ADD CONSTRAINT "user_pill_quiz_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_pill_quiz_attempts" ADD CONSTRAINT "user_pill_quiz_attempts_pill_id_fkey" FOREIGN KEY ("pill_id") REFERENCES "knowledge_pills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_knowledge_badges" ADD CONSTRAINT "user_knowledge_badges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_knowledge_badges" ADD CONSTRAINT "user_knowledge_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "knowledge_badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_hierarchy_history" ADD CONSTRAINT "user_hierarchy_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
