import type { Prisma, PrismaClient } from '@prisma/client';
import {
  analyzeSituationContext,
  DEMO_SAFETY_SCENARIOS,
  findCorroboratedThreatMatches,
  validateImageAttachment,
  type DemoSafetyScenario,
  type IdentifiedSituationSignal,
  type ValidatedAttachmentMeta,
  type ViolenceCategoryRef,
} from '../agent/situation-analyzer.js';
import type { SendMessageAttachmentInput } from '../agent/agent.types.js';

export interface SafetyCheckDto {
  id: string;
  inputType: string;
  scenarioCode: string | null;
  situationPreview: string;
  attentionLevel: 'low' | 'moderate' | 'high' | 'urgent';
  detectedCategories?: ViolenceCategoryRef[];
  recommendProtectionCenter?: boolean;
  signals: IdentifiedSituationSignal[];
  practicalActions: string[];
  recommendedPills: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
  }>;
  matchedThreatPatterns: Array<{
    indicatorId: string;
    category: string;
    verificationStatus: 'corroborated' | 'verified_authority';
    summary: string;
  }>;
  attachmentMeta: ValidatedAttachmentMeta | null;
  limitationsNotice: string;
  behavioralRecorded: boolean;
  isDemoScenario: boolean;
  createdAt: Date;
}

export interface SafetyBumpsService {
  getScenarios(): DemoSafetyScenario[];
  analyzeSituation(
    userId: string,
    input: {
      situationText?: string;
      scenarioCode?: string;
      attachment?: SendMessageAttachmentInput;
    }
  ): Promise<SafetyCheckDto>;
  getHistory(userId: string): Promise<SafetyCheckDto[]>;
}

/**
 * Cria o serviço das Lombadas de Segurança com análise contextual, anexo e integração com Pílulas e Comportamental.
 */
export function createSafetyBumpsService(prisma: PrismaClient): SafetyBumpsService {
  return {
    getScenarios() {
      return DEMO_SAFETY_SCENARIOS;
    },

    async analyzeSituation(userId, input): Promise<SafetyCheckDto> {
      const validatedAttachment = input.attachment
        ? validateImageAttachment(input.attachment)
        : null;

      const text = input.situationText?.trim() ?? '';
      const analysis = analyzeSituationContext({
        text,
        hasAttachment: Boolean(validatedAttachment),
      });

      const [pills, matchedThreats, behavioralConsent] = await Promise.all([
        prisma.knowledgePill.findMany({
          where: {
            slug: { in: analysis.recommendedPillSlugs },
            status: 'published',
          },
          select: { id: true, slug: true, title: true, category: true },
        }),
        findCorroboratedThreatMatches(prisma, text),
        prisma.behavioralConsent.findUnique({
          where: { userId },
          select: { consented: true, trackSafetyChecks: true },
        }),
      ]);

      const inputType =
        text && validatedAttachment
          ? 'text_and_image'
          : validatedAttachment
            ? 'image'
            : 'text';

      const isDemoScenario = Boolean(
        input.scenarioCode &&
          DEMO_SAFETY_SCENARIOS.some((scenario) => scenario.code === input.scenarioCode)
      );

      const preview =
        text.length > 0
          ? text.slice(0, 260)
          : `Captura de tela enviada (${validatedAttachment?.meta.fileName ?? 'imagem'})`;

      const canRecordBehavioral =
        Boolean(behavioralConsent?.consented && behavioralConsent.trackSafetyChecks) &&
        analysis.signals.length > 0;

      const created = await prisma.$transaction(async (tx) => {
        const record = await tx.safetyCheck.create({
          data: {
            userId,
            inputType,
            scenarioCode: input.scenarioCode ?? null,
            situationPreview: preview,
            attentionLevel: analysis.attentionLevel,
            signals: analysis.signals as unknown as Prisma.InputJsonValue,
            practicalActions: analysis.practicalActions as unknown as Prisma.InputJsonValue,
            recommendedPillSlugs: analysis.recommendedPillSlugs as unknown as Prisma.InputJsonValue,
            attachmentMeta: (validatedAttachment?.meta ?? null) as unknown as Prisma.InputJsonValue,
            isDemoScenario,
          },
        });

        if (canRecordBehavioral && analysis.signals[0]) {
          const topSignal = analysis.signals[0];
          await tx.behavioralEvent.create({
            data: {
              userId,
              sourceType: 'safety_check',
              sourceRefId: record.id,
              patternCode: topSignal.patternCode,
              severity: analysis.attentionLevel,
              contextSummary: `${topSignal.label} (registrado mediante consentimento na Lombada de Segurança).`,
              evidenceNotes: {
                signalCodes: analysis.signals.map((s) => s.code),
              } as Prisma.InputJsonValue,
              isDemo: isDemoScenario,
            },
          });
        }

        return record;
      });

      return {
        id: created.id,
        inputType: created.inputType,
        scenarioCode: created.scenarioCode,
        situationPreview: created.situationPreview,
        attentionLevel: created.attentionLevel,
        detectedCategories: analysis.detectedCategories,
        recommendProtectionCenter: analysis.recommendProtectionCenter,
        signals: analysis.signals,
        practicalActions: analysis.practicalActions,
        recommendedPills: pills,
        matchedThreatPatterns: matchedThreats.map((t) => ({
          indicatorId: t.indicatorId,
          category: t.category,
          verificationStatus: t.verificationStatus,
          summary: t.summary,
        })),
        attachmentMeta: validatedAttachment?.meta ?? null,
        limitationsNotice: analysis.limitationsNotice,
        behavioralRecorded: canRecordBehavioral,
        isDemoScenario,
        createdAt: created.createdAt,
      };
    },

    async getHistory(userId: string): Promise<SafetyCheckDto[]> {
      const rows = await prisma.safetyCheck.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      const allSlugs = new Set<string>();
      for (const r of rows) {
        const slugs = Array.isArray(r.recommendedPillSlugs)
          ? (r.recommendedPillSlugs as string[])
          : [];
        for (const s of slugs) allSlugs.add(s);
      }

      const pills =
        allSlugs.size > 0
          ? await prisma.knowledgePill.findMany({
              where: { slug: { in: Array.from(allSlugs) }, status: 'published' },
              select: { id: true, slug: true, title: true, category: true },
            })
          : [];
      const pillBySlug = new Map(pills.map((p) => [p.slug, p]));

      return rows.map((row) => {
        const slugs = Array.isArray(row.recommendedPillSlugs)
          ? (row.recommendedPillSlugs as string[])
          : [];
        return {
          id: row.id,
          inputType: row.inputType,
          scenarioCode: row.scenarioCode,
          situationPreview: row.situationPreview,
          attentionLevel: row.attentionLevel,
          signals: Array.isArray(row.signals)
            ? (row.signals as unknown as IdentifiedSituationSignal[])
            : [],
          practicalActions: Array.isArray(row.practicalActions)
            ? (row.practicalActions as string[])
            : [],
          recommendedPills: slugs
            .map((s) => pillBySlug.get(s))
            .filter((p): p is NonNullable<typeof p> => Boolean(p)),
          matchedThreatPatterns: [],
          attachmentMeta: (row.attachmentMeta as unknown as ValidatedAttachmentMeta | null) ?? null,
          limitationsNotice:
            'Análise indicativa baseada em contexto relatado, sem promessa de detecção infalível.',
          behavioralRecorded: false,
          isDemoScenario: row.isDemoScenario,
          createdAt: row.createdAt,
        };
      });
    },
  };
}
