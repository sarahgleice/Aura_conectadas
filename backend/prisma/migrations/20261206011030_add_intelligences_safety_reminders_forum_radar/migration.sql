-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('participant', 'analyst', 'admin');

-- CreateEnum
CREATE TYPE "behavioral_pattern_code" AS ENUM ('pressao_psicologica', 'manipulacao', 'coercao', 'isolamento', 'controle', 'chantagem', 'exploracao', 'inducao_decisao', 'fraude_engenharia_social');

-- CreateEnum
CREATE TYPE "behavioral_event_source" AS ENUM ('agent_interaction', 'safety_check', 'voluntary_report', 'learning_reflection');

-- CreateEnum
CREATE TYPE "threat_verification_status" AS ENUM ('reported', 'under_review', 'corroborated', 'verified_authority', 'discarded');

-- CreateEnum
CREATE TYPE "threat_category" AS ENUM ('phishing_link', 'fake_support', 'financial_scam', 'credential_theft', 'extortion_sextortion', 'impersonation', 'malicious_app', 'social_engineering');

-- CreateEnum
CREATE TYPE "attention_level" AS ENUM ('low', 'moderate', 'high', 'urgent');

-- CreateEnum
CREATE TYPE "reminder_period" AS ENUM ('morning', 'afternoon', 'evening');

-- CreateEnum
CREATE TYPE "reminder_frequency" AS ENUM ('daily', 'weekdays', 'three_times_week', 'weekly');

-- CreateEnum
CREATE TYPE "forum_category" AS ENUM ('duvidas_seguranca', 'troca_experiencias', 'apoio_emocional', 'privacidade', 'direitos_digitais', 'acessibilidade');

-- CreateEnum
CREATE TYPE "moderation_status" AS ENUM ('visible', 'flagged', 'hidden_auto', 'hidden_moderator', 'restored');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "user_role" NOT NULL DEFAULT 'participant';

-- CreateTable
CREATE TABLE "behavioral_consents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "consented" BOOLEAN NOT NULL DEFAULT false,
    "consented_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "track_agent_interactions" BOOLEAN NOT NULL DEFAULT true,
    "track_safety_checks" BOOLEAN NOT NULL DEFAULT true,
    "track_learning_progress" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "behavioral_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "behavioral_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source_type" "behavioral_event_source" NOT NULL,
    "source_ref_id" VARCHAR(80),
    "pattern_code" "behavioral_pattern_code" NOT NULL,
    "severity" "attention_level" NOT NULL DEFAULT 'moderate',
    "context_summary" VARCHAR(400) NOT NULL,
    "evidence_notes" JSONB,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "behavioral_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "behavioral_assessments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "summary" TEXT NOT NULL,
    "identified_patterns" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "competency_scores" JSONB NOT NULL,
    "recommended_pill_slugs" JSONB NOT NULL,
    "limitations_notice" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "behavioral_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_campaigns" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "category" "threat_category" NOT NULL,
    "description" TEXT NOT NULL,
    "verification_status" "threat_verification_status" NOT NULL DEFAULT 'reported',
    "attention_level" "attention_level" NOT NULL DEFAULT 'moderate',
    "is_demo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "threat_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_indicators" (
    "id" UUID NOT NULL,
    "campaign_id" UUID,
    "submitted_by_id" UUID,
    "indicator_type" VARCHAR(50) NOT NULL,
    "normalized_value" VARCHAR(255) NOT NULL,
    "category" "threat_category" NOT NULL,
    "verification_status" "threat_verification_status" NOT NULL DEFAULT 'reported',
    "attention_level" "attention_level" NOT NULL DEFAULT 'moderate',
    "source_name" VARCHAR(120) NOT NULL,
    "summary" TEXT NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "retention_expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "threat_indicators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_occurrences" (
    "id" UUID NOT NULL,
    "indicator_id" UUID NOT NULL,
    "reporter_id" UUID,
    "category" "threat_category" NOT NULL,
    "channel" VARCHAR(80) NOT NULL,
    "context_note" VARCHAR(600) NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "threat_occurrences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_indicator_relations" (
    "id" UUID NOT NULL,
    "from_indicator_id" UUID NOT NULL,
    "to_indicator_id" UUID NOT NULL,
    "relation_type" VARCHAR(60) NOT NULL,
    "rationale" VARCHAR(300) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "threat_indicator_relations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_role" "user_role" NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "target_type" VARCHAR(60) NOT NULL,
    "target_id" VARCHAR(80),
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "threat_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threat_radar_items" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "category" "threat_category" NOT NULL,
    "attention_level" "attention_level" NOT NULL,
    "summary" TEXT NOT NULL,
    "how_it_works" TEXT NOT NULL,
    "attention_signals" JSONB NOT NULL,
    "how_to_protect" JSONB NOT NULL,
    "source" VARCHAR(160) NOT NULL,
    "is_demo_content" BOOLEAN NOT NULL DEFAULT true,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "threat_radar_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "safety_checks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "input_type" VARCHAR(30) NOT NULL,
    "scenario_code" VARCHAR(80),
    "situation_preview" VARCHAR(300) NOT NULL,
    "attention_level" "attention_level" NOT NULL,
    "signals" JSONB NOT NULL,
    "practical_actions" JSONB NOT NULL,
    "recommended_pill_slugs" JSONB NOT NULL,
    "attachment_meta" JSONB,
    "is_demo_scenario" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "safety_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_reminder_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "morning_enabled" BOOLEAN NOT NULL DEFAULT true,
    "morning_time" VARCHAR(5) NOT NULL DEFAULT '09:00',
    "afternoon_enabled" BOOLEAN NOT NULL DEFAULT false,
    "afternoon_time" VARCHAR(5) NOT NULL DEFAULT '14:30',
    "evening_enabled" BOOLEAN NOT NULL DEFAULT true,
    "evening_time" VARCHAR(5) NOT NULL DEFAULT '20:00',
    "frequency" "reminder_frequency" NOT NULL DEFAULT 'daily',
    "quiet_hours_start" VARCHAR(5) NOT NULL DEFAULT '22:00',
    "quiet_hours_end" VARCHAR(5) NOT NULL DEFAULT '07:00',
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_reminder_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reminder_contents" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "period" "reminder_period" NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "message" TEXT NOT NULL,
    "action_tip" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminder_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_reminder_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "content_id" UUID NOT NULL,
    "period" "reminder_period" NOT NULL,
    "scheduled_for" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "viewed_at" TIMESTAMP(3),
    "delivery_channel" VARCHAR(40) NOT NULL DEFAULT 'internal_dashboard',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_reminder_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_posts" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "category" "forum_category" NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "content" TEXT NOT NULL,
    "moderation_status" "moderation_status" NOT NULL DEFAULT 'visible',
    "moderation_reason" VARCHAR(300),
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forum_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_comments" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "moderation_status" "moderation_status" NOT NULL DEFAULT 'visible',
    "moderation_reason" VARCHAR(300),
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_reports" (
    "id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "post_id" UUID,
    "comment_id" UUID,
    "reason" VARCHAR(80) NOT NULL,
    "details" VARCHAR(500),
    "status" VARCHAR(30) NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_moderation_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "target_type" VARCHAR(30) NOT NULL,
    "target_id" VARCHAR(80),
    "trigger_code" VARCHAR(80) NOT NULL,
    "action_taken" VARCHAR(60) NOT NULL,
    "reason" VARCHAR(350) NOT NULL,
    "contested" BOOLEAN NOT NULL DEFAULT false,
    "contest_message" VARCHAR(500),
    "contested_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_moderation_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "behavioral_consents_user_id_key" ON "behavioral_consents"("user_id");

-- CreateIndex
CREATE INDEX "behavioral_events_user_id_created_at_idx" ON "behavioral_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "behavioral_events_pattern_code_created_at_idx" ON "behavioral_events"("pattern_code", "created_at");

-- CreateIndex
CREATE INDEX "behavioral_assessments_user_id_created_at_idx" ON "behavioral_assessments"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "threat_campaigns_code_key" ON "threat_campaigns"("code");

-- CreateIndex
CREATE INDEX "threat_campaigns_verification_status_category_idx" ON "threat_campaigns"("verification_status", "category");

-- CreateIndex
CREATE INDEX "threat_indicators_category_verification_status_idx" ON "threat_indicators"("category", "verification_status");

-- CreateIndex
CREATE INDEX "threat_indicators_normalized_value_idx" ON "threat_indicators"("normalized_value");

-- CreateIndex
CREATE INDEX "threat_occurrences_indicator_id_created_at_idx" ON "threat_occurrences"("indicator_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "threat_indicator_relations_from_indicator_id_to_indicator_i_key" ON "threat_indicator_relations"("from_indicator_id", "to_indicator_id", "relation_type");

-- CreateIndex
CREATE INDEX "threat_audit_logs_created_at_idx" ON "threat_audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "threat_audit_logs_actor_id_created_at_idx" ON "threat_audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "threat_radar_items_slug_key" ON "threat_radar_items"("slug");

-- CreateIndex
CREATE INDEX "threat_radar_items_published_category_attention_level_idx" ON "threat_radar_items"("published", "category", "attention_level");

-- CreateIndex
CREATE INDEX "safety_checks_user_id_created_at_idx" ON "safety_checks"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_reminder_preferences_user_id_key" ON "user_reminder_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "reminder_contents_code_key" ON "reminder_contents"("code");

-- CreateIndex
CREATE INDEX "reminder_contents_period_active_order_index_idx" ON "reminder_contents"("period", "active", "order_index");

-- CreateIndex
CREATE INDEX "user_reminder_logs_user_id_viewed_at_created_at_idx" ON "user_reminder_logs"("user_id", "viewed_at", "created_at");

-- CreateIndex
CREATE INDEX "forum_posts_moderation_status_category_created_at_idx" ON "forum_posts"("moderation_status", "category", "created_at");

-- CreateIndex
CREATE INDEX "forum_posts_author_id_created_at_idx" ON "forum_posts"("author_id", "created_at");

-- CreateIndex
CREATE INDEX "forum_comments_post_id_moderation_status_created_at_idx" ON "forum_comments"("post_id", "moderation_status", "created_at");

-- CreateIndex
CREATE INDEX "forum_reports_reporter_id_created_at_idx" ON "forum_reports"("reporter_id", "created_at");

-- CreateIndex
CREATE INDEX "forum_moderation_events_user_id_created_at_idx" ON "forum_moderation_events"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "behavioral_consents" ADD CONSTRAINT "behavioral_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "behavioral_events" ADD CONSTRAINT "behavioral_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "behavioral_assessments" ADD CONSTRAINT "behavioral_assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_indicators" ADD CONSTRAINT "threat_indicators_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "threat_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_indicators" ADD CONSTRAINT "threat_indicators_submitted_by_id_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_occurrences" ADD CONSTRAINT "threat_occurrences_indicator_id_fkey" FOREIGN KEY ("indicator_id") REFERENCES "threat_indicators"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_occurrences" ADD CONSTRAINT "threat_occurrences_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_indicator_relations" ADD CONSTRAINT "threat_indicator_relations_from_indicator_id_fkey" FOREIGN KEY ("from_indicator_id") REFERENCES "threat_indicators"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_indicator_relations" ADD CONSTRAINT "threat_indicator_relations_to_indicator_id_fkey" FOREIGN KEY ("to_indicator_id") REFERENCES "threat_indicators"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_audit_logs" ADD CONSTRAINT "threat_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threat_radar_items" ADD CONSTRAINT "threat_radar_items_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "safety_checks" ADD CONSTRAINT "safety_checks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_reminder_preferences" ADD CONSTRAINT "user_reminder_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_reminder_logs" ADD CONSTRAINT "user_reminder_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_reminder_logs" ADD CONSTRAINT "user_reminder_logs_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "reminder_contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_posts" ADD CONSTRAINT "forum_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_comments" ADD CONSTRAINT "forum_comments_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "forum_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_comments" ADD CONSTRAINT "forum_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_reports" ADD CONSTRAINT "forum_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_reports" ADD CONSTRAINT "forum_reports_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "forum_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_reports" ADD CONSTRAINT "forum_reports_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "forum_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_moderation_events" ADD CONSTRAINT "forum_moderation_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
