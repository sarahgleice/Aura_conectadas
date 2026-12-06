import type { AttentionLevel, BehavioralPatternCode, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError } from '../../shared/errors/app-error.js';
import { analyzeSituationContext } from '../agent/situation-analyzer.js';
import type {
  BehavioralAssessmentDto,
  BehavioralCompetencyScore,
  BehavioralConsentDto,
  BehavioralEventItem,
  BehavioralOverviewResponse,
  BehavioralPatternCatalogItem,
  BehavioralPatternSummary,
  RelatedPillRef,
} from './behavioral.types.js';

export const BEHAVIORAL_PATTERN_CATALOG: BehavioralPatternCatalogItem[] = [
  {
    code: 'pressao_psicologica',
    label: 'Pressão psicológica',
    description: 'Uso de culpa, insistência ou urgência emocional para ultrapassar seus limites.',
    relatedPillSlugs: ['pilula-violencia-psicologica-digital', 'pilula-manipulacao-e-coercao'],
  },
  {
    code: 'manipulacao',
    label: 'Manipulação',
    description: 'Distorção de fatos ou inversão de responsabilidade para gerar dúvida e submissão.',
    relatedPillSlugs: ['pilula-manipulacao-e-coercao', 'pilula-ia-pensamento-critico'],
  },
  {
    code: 'coercao',
    label: 'Coerção',
    description: 'Constrangimento ou intimidação para forçar uma decisão contra a sua vontade.',
    relatedPillSlugs: ['pilula-manipulacao-e-coercao', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'isolamento',
    label: 'Isolamento',
    description: 'Tentativas de afastar você de familiares, amigas ou da sua rede de apoio.',
    relatedPillSlugs: ['pilula-violencia-psicologica-digital', 'pilula-manipulacao-e-coercao'],
  },
  {
    code: 'controle',
    label: 'Controle',
    description: 'Monitoramento de celular, exigência de senhas ou vigilância constante de localização.',
    relatedPillSlugs: ['pilula-privacidade-protecao-dados', 'pilula-seguranca-digital-camadas'],
  },
  {
    code: 'chantagem',
    label: 'Chantagem',
    description: 'Ameaça de expor imagens, conversas ou dados caso não haja pagamento ou obediência.',
    relatedPillSlugs: ['pilula-violencia-sexual-digital', 'pilula-direitos-digitais-lgpd'],
  },
  {
    code: 'exploracao',
    label: 'Exploração',
    description: 'Aproveitamento de vulnerabilidade emocional ou financeira para obter vantagem indevida.',
    relatedPillSlugs: ['pilula-trabalho-renda-segura', 'pilula-golpes-e-fraudes-urgencia'],
  },
  {
    code: 'inducao_decisao',
    label: 'Indução a decisões precipitadas',
    description: 'Contagem regressiva ou pânico artificial para impedir você de checar os fatos.',
    relatedPillSlugs: ['pilula-golpes-e-fraudes-urgencia', 'pilula-ia-pensamento-critico'],
  },
  {
    code: 'fraude_engenharia_social',
    label: 'Fraude e engenharia social',
    description: 'Falsos atendimentos, links enganosos ou pedidos de código de autenticação.',
    relatedPillSlugs: ['pilula-seguranca-digital-camadas', 'pilula-golpes-e-fraudes-urgencia'],
  },
];

const PATTERN_MAP = new Map(BEHAVIORAL_PATTERN_CATALOG.map((item) => [item.code, item]));

const SEVERITY_RANK: Record<AttentionLevel, number> = {
  low: 1,
  moderate: 2,
  high: 3,
  urgent: 4,
};

const LIMITATIONS_NOTICE =
  'A Inteligência Comportamental da AURA analisa exclusivamente suas interações internas autorizadas na plataforma e relatos voluntários. Ela nunca monitora WhatsApp, redes sociais ou dispositivos externos, não cria diagnósticos psicológicos e não classifica pessoas como agressoras.';

export interface BehavioralService {
  getOverview(userId: string): Promise<BehavioralOverviewResponse>;
  updateConsent(
    userId: string,
    input: {
      consented: boolean;
      trackAgentInteractions: boolean;
      trackSafetyChecks: boolean;
      trackLearningProgress: boolean;
    }
  ): Promise<BehavioralConsentDto>;
  revokeConsent(userId: string, purgeHistory: boolean): Promise<BehavioralConsentDto>;
  recordVoluntaryEvent(
    userId: string,
    input: {
      patternCode?: BehavioralPatternCode;
      severity?: AttentionLevel;
      situationText: string;
      isDemo?: boolean;
    }
  ): Promise<{ event: BehavioralEventItem; recommendedPills: RelatedPillRef[] }>;
  generateAssessment(userId: string): Promise<BehavioralAssessmentDto>;
}

function toConsentDto(
  record: {
    consented: boolean;
    consentedAt: Date | null;
    revokedAt: Date | null;
    trackAgentInteractions: boolean;
    trackSafetyChecks: boolean;
    trackLearningProgress: boolean;
    updatedAt: Date;
  } | null
): BehavioralConsentDto {
  if (!record) {
    return {
      consented: false,
      consentedAt: null,
      revokedAt: null,
      trackAgentInteractions: true,
      trackSafetyChecks: true,
      trackLearningProgress: true,
      updatedAt: null,
    };
  }

  return {
    consented: record.consented,
    consentedAt: record.consentedAt,
    revokedAt: record.revokedAt,
    trackAgentInteractions: record.trackAgentInteractions,
    trackSafetyChecks: record.trackSafetyChecks,
    trackLearningProgress: record.trackLearningProgress,
    updatedAt: record.updatedAt,
  };
}

async function computeCompetencyEvolution(
  prisma: PrismaClient,
  userId: string,
  eventsCount: number
): Promise<BehavioralCompetencyScore[]> {
  const [readsCount, quizzesPassed, safetyChecksCount] = await Promise.all([
    prisma.userPillRead.count({ where: { userId } }),
    prisma.userPillQuizAttempt.count({ where: { userId, passed: true } }),
    prisma.safetyCheck.count({ where: { userId } }),
  ]);

  return [
    {
      area: 'Identificação de Golpes e Engenharia Social',
      levelPercent: Math.min(100, 20 + readsCount * 10 + safetyChecksCount * 12),
      evidenceSummary: `${readsCount} pílula(s) lida(s) e ${safetyChecksCount} checagem(ns) nas Lombadas de Segurança.`,
    },
    {
      area: 'Pensamento Crítico sob Pressão',
      levelPercent: Math.min(100, 15 + quizzesPassed * 12 + eventsCount * 8),
      evidenceSummary: `${quizzesPassed} quiz(zes) aprovados e ${eventsCount} registro(s) contextual(is) analisado(s).`,
    },
    {
      area: 'Autonomia, Limites e Rede de Apoio',
      levelPercent: Math.min(100, 25 + readsCount * 8 + quizzesPassed * 8),
      evidenceSummary: 'Evolução calculada apenas com seu histórico interno na AURA.',
    },
  ];
}

function summarizePatterns(
  events: Array<{
    patternCode: BehavioralPatternCode;
    severity: AttentionLevel;
    createdAt: Date;
  }>
): BehavioralPatternSummary[] {
  const grouped = new Map<
    BehavioralPatternCode,
    { count: number; highestSeverity: AttentionLevel; lastObservedAt: Date }
  >();

  for (const ev of events) {
    const current = grouped.get(ev.patternCode);
    if (!current) {
      grouped.set(ev.patternCode, {
        count: 1,
        highestSeverity: ev.severity,
        lastObservedAt: ev.createdAt,
      });
    } else {
      current.count += 1;
      if (SEVERITY_RANK[ev.severity] > SEVERITY_RANK[current.highestSeverity]) {
        current.highestSeverity = ev.severity;
      }
      if (ev.createdAt > current.lastObservedAt) {
        current.lastObservedAt = ev.createdAt;
      }
    }
  }

  return Array.from(grouped.entries())
    .map(([code, stats]) => ({
      patternCode: code,
      label: PATTERN_MAP.get(code)?.label ?? code,
      occurrences: stats.count,
      highestSeverity: stats.highestSeverity,
      lastObservedAt: stats.lastObservedAt,
    }))
    .sort((a, b) => b.occurrences - a.occurrences);
}

/**
 * Cria o serviço de Inteligência Comportamental consentida da AURA.
 */
export function createBehavioralService(prisma: PrismaClient): BehavioralService {
  return {
    async getOverview(userId: string): Promise<BehavioralOverviewResponse> {
      const [consentRecord, eventsRaw, assessmentsRaw] = await Promise.all([
        prisma.behavioralConsent.findUnique({
          where: { userId },
        }),
        prisma.behavioralEvent.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 30,
        }),
        prisma.behavioralAssessment.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
      ]);

      const consent = toConsentDto(consentRecord);
      const identifiedPatterns = summarizePatterns(eventsRaw);
      const competencyEvolution = await computeCompetencyEvolution(
        prisma,
        userId,
        eventsRaw.length
      );

      const recommendedSlugSet = new Set<string>();
      const recommendations: string[] = [];

      for (const pat of identifiedPatterns.slice(0, 3)) {
        const meta = PATTERN_MAP.get(pat.patternCode);
        if (meta) {
          recommendations.push(
            `Sobre "${meta.label}": ${meta.description} Revise conteúdos relacionados e mantenha sua rede de confiança próxima.`
          );
          for (const slug of meta.relatedPillSlugs) {
            recommendedSlugSet.add(slug);
          }
        }
      }

      if (recommendations.length === 0) {
        recommendations.push(
          consent.consented
            ? 'Seu acompanhamento está autorizado. Registre situações de dúvida ou utilize as Lombadas de Segurança e o Agente AURA para construir leituras contextuais.'
            : 'Você pode explorar Pílulas do Conhecimento livremente mesmo sem ativar o acompanhamento comportamental.'
        );
        recommendedSlugSet.add('pilula-manipulacao-e-coercao');
        recommendedSlugSet.add('pilula-seguranca-digital-camadas');
      }

      const recommendedPills = await prisma.knowledgePill.findMany({
        where: {
          slug: { in: Array.from(recommendedSlugSet).slice(0, 4) },
          status: 'published',
        },
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
        },
      });

      return {
        howItWorks: {
          purpose:
            'Apoiar você a perceber padrões recorrentes de pressão, manipulação, controle ou fraude ao longo das suas interações dentro da AURA.',
          onlyInternalInteractions:
            'Funciona somente após autorização explícita, analisando conversas no Agente AURA, checagens nas Lombadas de Segurança, evolução em Pílulas/Quizzes e registros voluntários.',
          neverDoes: [
            'Não monitora WhatsApp, redes sociais, ligações ou aplicativos externos do seu celular.',
            'Não cria diagnósticos psicológicos ou médicos.',
            'Não rotula pessoas como criminosas ou agressoras.',
          ],
          limitationsNotice: LIMITATIONS_NOTICE,
        },
        consent,
        patternCatalog: BEHAVIORAL_PATTERN_CATALOG,
        identifiedPatterns,
        events: eventsRaw.map((ev) => ({
          id: ev.id,
          sourceType: ev.sourceType,
          sourceRefId: ev.sourceRefId,
          patternCode: ev.patternCode,
          patternLabel: PATTERN_MAP.get(ev.patternCode)?.label ?? ev.patternCode,
          severity: ev.severity,
          contextSummary: ev.contextSummary,
          isDemo: ev.isDemo,
          createdAt: ev.createdAt,
        })),
        assessments: assessmentsRaw.map((a) => ({
          id: a.id,
          summary: a.summary,
          identifiedPatterns: (a.identifiedPatterns as string[]) ?? [],
          recommendations: (a.recommendations as string[]) ?? [],
          competencyScores: (a.competencyScores as unknown as BehavioralCompetencyScore[]) ?? [],
          recommendedPillSlugs: (a.recommendedPillSlugs as string[]) ?? [],
          limitationsNotice: a.limitationsNotice,
          createdAt: a.createdAt,
        })),
        competencyEvolution,
        recommendations,
        recommendedPills,
      };
    },

    async updateConsent(userId, input): Promise<BehavioralConsentDto> {
      const now = new Date();
      const record = await prisma.behavioralConsent.upsert({
        where: { userId },
        create: {
          userId,
          consented: input.consented,
          consentedAt: input.consented ? now : null,
          revokedAt: input.consented ? null : now,
          trackAgentInteractions: input.trackAgentInteractions,
          trackSafetyChecks: input.trackSafetyChecks,
          trackLearningProgress: input.trackLearningProgress,
        },
        update: {
          consented: input.consented,
          consentedAt: input.consented ? now : undefined,
          revokedAt: input.consented ? null : now,
          trackAgentInteractions: input.trackAgentInteractions,
          trackSafetyChecks: input.trackSafetyChecks,
          trackLearningProgress: input.trackLearningProgress,
        },
      });

      return toConsentDto(record);
    },

    async revokeConsent(userId: string, purgeHistory: boolean): Promise<BehavioralConsentDto> {
      const now = new Date();
      const record = await prisma.$transaction(async (tx) => {
        if (purgeHistory) {
          await tx.behavioralEvent.deleteMany({ where: { userId } });
          await tx.behavioralAssessment.deleteMany({ where: { userId } });
        }

        return tx.behavioralConsent.upsert({
          where: { userId },
          create: {
            userId,
            consented: false,
            consentedAt: null,
            revokedAt: now,
            trackAgentInteractions: false,
            trackSafetyChecks: false,
            trackLearningProgress: false,
          },
          update: {
            consented: false,
            revokedAt: now,
          },
        });
      });

      return toConsentDto(record);
    },

    async recordVoluntaryEvent(userId, input) {
      const consent = await prisma.behavioralConsent.findUnique({
        where: { userId },
        select: { consented: true },
      });

      if (!consent?.consented) {
        throw new ConflictError(
          'Ative o consentimento explícito na Inteligência Comportamental antes de registrar situações.'
        );
      }

      const analysis = analyzeSituationContext({ text: input.situationText });
      const detectedSignal = analysis.signals[0];
      const patternCode: BehavioralPatternCode =
        input.patternCode ?? detectedSignal?.patternCode ?? 'inducao_decisao';
      const severity: AttentionLevel = input.severity ?? analysis.attentionLevel;
      const patternLabel = PATTERN_MAP.get(patternCode)?.label ?? patternCode;

      const sanitizedSummary = `${patternLabel}: ${input.situationText.slice(0, 240)}`;

      const created = await prisma.behavioralEvent.create({
        data: {
          userId,
          sourceType: 'voluntary_report',
          patternCode,
          severity,
          contextSummary: sanitizedSummary,
          evidenceNotes: {
            signalCodes: analysis.signals.map((s) => s.code),
          } as Prisma.InputJsonValue,
          isDemo: Boolean(input.isDemo),
        },
      });

      const pillSlugs =
        PATTERN_MAP.get(patternCode)?.relatedPillSlugs ?? analysis.recommendedPillSlugs;

      const recommendedPills = await prisma.knowledgePill.findMany({
        where: { slug: { in: pillSlugs }, status: 'published' },
        select: { id: true, slug: true, title: true, category: true },
      });

      return {
        event: {
          id: created.id,
          sourceType: created.sourceType,
          sourceRefId: created.sourceRefId,
          patternCode: created.patternCode,
          patternLabel,
          severity: created.severity,
          contextSummary: created.contextSummary,
          isDemo: created.isDemo,
          createdAt: created.createdAt,
        },
        recommendedPills,
      };
    },

    async generateAssessment(userId: string): Promise<BehavioralAssessmentDto> {
      const consent = await prisma.behavioralConsent.findUnique({
        where: { userId },
        select: { consented: true },
      });

      if (!consent?.consented) {
        throw new ConflictError(
          'Ative o consentimento explícito na Inteligência Comportamental para gerar uma avaliação contextual.'
        );
      }

      const eventsRaw = await prisma.behavioralEvent.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      const patterns = summarizePatterns(eventsRaw);
      const competencyScores = await computeCompetencyEvolution(prisma, userId, eventsRaw.length);

      const identifiedLabels = patterns.map(
        (p) => `${p.label} (${p.occurrences} registro(s), atenção ${p.highestSeverity})`
      );

      const pillSlugsSet = new Set<string>();
      const recommendations: string[] = [];
      for (const p of patterns.slice(0, 3)) {
        const meta = PATTERN_MAP.get(p.patternCode);
        if (meta) {
          recommendations.push(
            `Aprofundar leitura em "${meta.label}" e revisar limites digitais e canais oficiais de proteção.`
          );
          for (const slug of meta.relatedPillSlugs) {
            pillSlugsSet.add(slug);
          }
        }
      }

      if (recommendations.length === 0) {
        recommendations.push(
          'Continue explorando as Pílulas do Conhecimento e utilizando as Lombadas de Segurança antes de decisões sob pressão.'
        );
        pillSlugsSet.add('pilula-seguranca-digital-camadas');
      }

      const summary =
        patterns.length > 0
          ? `Avaliação gerada a partir de ${eventsRaw.length} registro(s) internos autorizados. Principal sinal observado: ${patterns[0]!.label}.`
          : 'Nenhum padrão recorrente de risco registrado até o momento nas suas interações autorizadas.';

      const created = await prisma.behavioralAssessment.create({
        data: {
          userId,
          summary,
          identifiedPatterns: identifiedLabels as Prisma.InputJsonValue,
          recommendations: recommendations as Prisma.InputJsonValue,
          competencyScores: competencyScores as unknown as Prisma.InputJsonValue,
          recommendedPillSlugs: Array.from(pillSlugsSet) as Prisma.InputJsonValue,
          limitationsNotice: LIMITATIONS_NOTICE,
        },
      });

      return {
        id: created.id,
        summary: created.summary,
        identifiedPatterns: identifiedLabels,
        recommendations,
        competencyScores,
        recommendedPillSlugs: Array.from(pillSlugsSet),
        limitationsNotice: created.limitationsNotice,
        createdAt: created.createdAt,
      };
    },
  };
}
