import type { AttentionLevel, Prisma, PrismaClient } from '@prisma/client';
import type { SendMessageAttachmentInput } from '../agent/agent.types.js';
import {
  buildAuraKnowledgeContext,
  matchTracksByPillCategories,
} from '../agent/knowledge-grounding.js';
import { maskPersonalDataForExternalAI } from '../agent/privacy-sanitizer.js';
import type { AIProvider } from '../agent/providers/ai-provider.types.js';
import {
  analyzeSituationContext,
  DEMO_SAFETY_SCENARIOS,
  findCorroboratedThreatMatches,
  validateImageAttachment,
  VIOLENCE_TAXONOMY,
  type DemoSafetyScenario,
  type IdentifiedSituationSignal,
  type ValidatedAttachmentMeta,
  type ViolenceCategoryRef,
} from '../agent/situation-analyzer.js';

const ATTENTION_RANK: Record<AttentionLevel, number> = {
  low: 0,
  moderate: 1,
  high: 2,
  urgent: 3,
};

export interface SafetyCheckDto {
  id: string;
  inputType: string;
  scenarioCode: string | null;
  situationPreview: string;
  attentionLevel: AttentionLevel;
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
  recommendedTracks?: Array<{
    id: string;
    slug: string;
    title: string;
    categoryName: string;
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
  analysisMode?: 'live_ai' | 'simulated' | 'local_fallback' | 'local_by_consent';
  aiSummary?: string | null;
  imageInterpretation?: string | null;
  fallbackNotice?: string | null;
  providerName?: string;
  model?: string;
  maskedFieldsCount?: number;
  sourcesUsed?: string[];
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
      allowExternalAi?: boolean;
    }
  ): Promise<SafetyCheckDto>;
  getHistory(userId: string): Promise<SafetyCheckDto[]>;
}

/**
 * Cria o serviço das Lombadas de Segurança com análise contextual, multimodalidade via AIProvider,
 * grounding em pílulas reais do LUME, mascaramento de PII e fallback seguro.
 */
export function createSafetyBumpsService(
  prisma: PrismaClient,
  aiProvider?: AIProvider
): SafetyBumpsService {
  return {
    getScenarios() {
      return DEMO_SAFETY_SCENARIOS;
    },

    async analyzeSituation(userId, input): Promise<SafetyCheckDto> {
      const validatedAttachment = input.attachment
        ? validateImageAttachment(input.attachment)
        : null;

      const text = input.situationText?.trim() ?? '';
      const baseline = analyzeSituationContext({
        text,
        hasAttachment: Boolean(validatedAttachment),
      });

      const [grounding, matchedThreats, behavioralConsent] = await Promise.all([
        buildAuraKnowledgeContext(prisma, userId),
        findCorroboratedThreatMatches(prisma, text),
        prisma.behavioralConsent.findUnique({
          where: { userId },
          select: { consented: true, trackSafetyChecks: true },
        }),
      ]);

      let attentionLevel = baseline.attentionLevel;
      let recommendProtectionCenter = baseline.recommendProtectionCenter;
      const categoriesMap = new Map(baseline.detectedCategories.map((c) => [c.code, c]));
      const signalsList: IdentifiedSituationSignal[] = [...baseline.signals];
      const actionsSet = new Set(baseline.practicalActions);
      const pillSlugsSet = new Set(baseline.recommendedPillSlugs);

      let analysisMode: SafetyCheckDto['analysisMode'] =
        aiProvider?.mode === 'live'
          ? input.allowExternalAi === false
            ? 'local_by_consent'
            : 'local_fallback'
          : 'simulated';
      let aiSummary: string | null = null;
      let imageInterpretation: string | null = null;
      let fallbackNotice: string | null = null;
      let providerName = aiProvider?.name ?? 'aura-simulated-provider';
      let model = aiProvider?.model ?? 'aura-simulated-v1';
      let maskedFieldsCount = 0;

      if (
        aiProvider &&
        aiProvider.mode === 'live' &&
        input.allowExternalAi !== false &&
        aiProvider.analyzeSituation
      ) {
        if (!aiProvider.isAvailable()) {
          analysisMode = 'local_fallback';
          fallbackNotice =
            'O provedor externo de IA está configurado sem chave válida no momento; utilizamos a análise local indicativa com segurança.';
        } else {
          try {
            const sanitized = maskPersonalDataForExternalAI(text);
            maskedFieldsCount = sanitized.maskedFieldsCount;

            const aiOut = await aiProvider.analyzeSituation({
              situationText: sanitized.maskedText,
              attachment: validatedAttachment,
              knowledgeContext: grounding.promptBlock,
              availablePillSlugs: grounding.availablePillSlugs,
              deterministicBaseline: baseline,
            });

            analysisMode = 'live_ai';
            aiSummary = aiOut.aiSummary;
            imageInterpretation = aiOut.imageInterpretation;
            providerName = aiOut.providerName;
            model = aiOut.model;

            if (ATTENTION_RANK[aiOut.attentionLevelHint] > ATTENTION_RANK[attentionLevel]) {
              attentionLevel = aiOut.attentionLevelHint;
            }
            if (aiOut.recommendProtectionCenter) {
              recommendProtectionCenter = true;
            }
            for (const catCode of aiOut.suggestedCategoryCodes) {
              const cat = VIOLENCE_TAXONOMY[catCode];
              if (cat) categoriesMap.set(cat.code, cat);
            }
            for (const sig of aiOut.additionalSignals) {
              if (!signalsList.some((existing) => existing.code === sig.code)) {
                signalsList.push({
                  code: sig.code,
                  label: sig.label,
                  patternCode: signalsList[0]?.patternCode ?? 'inducao_decisao',
                  whyItMatters: sig.whyItMatters,
                });
              }
            }
            for (const act of aiOut.practicalActions) {
              actionsSet.add(act);
            }
            for (const slug of aiOut.recommendedPillSlugs) {
              if (grounding.pillsBySlug.has(slug)) {
                pillSlugsSet.add(slug);
              }
            }
          } catch {
            analysisMode = 'local_fallback';
            fallbackNotice =
              'O provedor externo de IA ficou temporariamente indisponível; exibimos a análise contextual local para manter sua proteção sem interrupção.';
          }
        }
      }

      const finalPillSlugs = Array.from(pillSlugsSet).slice(0, 3);
      const pills = finalPillSlugs
        .map((s) => grounding.pillsBySlug.get(s))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      const recommendedTracks = matchTracksByPillCategories(
        grounding.availableTracks,
        pills.map((p) => p.category)
      );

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
        signalsList.length > 0;

      const created = await prisma.$transaction(async (tx) => {
        const record = await tx.safetyCheck.create({
          data: {
            userId,
            inputType,
            scenarioCode: input.scenarioCode ?? null,
            situationPreview: preview,
            attentionLevel,
            signals: signalsList as unknown as Prisma.InputJsonValue,
            practicalActions: Array.from(actionsSet).slice(0, 6) as unknown as Prisma.InputJsonValue,
            recommendedPillSlugs: finalPillSlugs as unknown as Prisma.InputJsonValue,
            attachmentMeta: (validatedAttachment?.meta ?? null) as unknown as Prisma.InputJsonValue,
            isDemoScenario,
          },
        });

        if (canRecordBehavioral && signalsList[0]) {
          const topSignal = signalsList[0];
          await tx.behavioralEvent.create({
            data: {
              userId,
              sourceType: 'safety_check',
              sourceRefId: record.id,
              patternCode: topSignal.patternCode,
              severity: attentionLevel,
              contextSummary: `${topSignal.label} (registrado mediante consentimento na Lombada de Segurança).`,
              evidenceNotes: {
                signalCodes: signalsList.map((s) => s.code),
              } as Prisma.InputJsonValue,
              isDemo: isDemoScenario,
            },
          });
        }

        return record;
      });

      const limitationsNotice =
        analysisMode === 'live_ai'
          ? 'Análise indicativa com apoio de inteligência artificial e regras da AURA. A ausência de indicadores não significa que a situação é segura; a AURA não presume que capturas sejam completas, não declara culpabilidade e não substitui autoridades competentes.'
          : baseline.limitationsNotice;

      return {
        id: created.id,
        inputType: created.inputType,
        scenarioCode: created.scenarioCode,
        situationPreview: created.situationPreview,
        attentionLevel,
        detectedCategories: Array.from(categoriesMap.values()),
        recommendProtectionCenter,
        signals: signalsList,
        practicalActions: Array.from(actionsSet).slice(0, 6),
        recommendedPills: pills,
        recommendedTracks,
        matchedThreatPatterns: matchedThreats.map((t) => ({
          indicatorId: t.indicatorId,
          category: t.category,
          verificationStatus: t.verificationStatus,
          summary: t.summary,
        })),
        attachmentMeta: validatedAttachment?.meta ?? null,
        limitationsNotice,
        behavioralRecorded: canRecordBehavioral,
        isDemoScenario,
        analysisMode,
        aiSummary,
        imageInterpretation,
        fallbackNotice,
        providerName,
        model,
        maskedFieldsCount,
        sourcesUsed: grounding.sourcesUsed,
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
