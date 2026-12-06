import type { KnowledgeCategory, PrismaClient, ThreatCategory } from '@prisma/client';
import { KNOWLEDGE_CATEGORY_LABELS } from '../knowledge/knowledge.seed.js';
import { THREAT_CATEGORY_LABELS } from '../threats/threats.seed.js';

const MINIMUM_COHORT_SIZE = 5;

const DEMO_BASELINE_THEMES = [
  {
    theme: 'Pedidos de código de 6 dígitos por mensageiro',
    mentionsCount: 18,
    trendLabel: 'Cenário demonstrativo recorrente',
    isDemo: true,
  },
  {
    theme: 'Falsa central bancária pedindo acesso remoto',
    mentionsCount: 14,
    trendLabel: 'Cenário demonstrativo em alta',
    isDemo: true,
  },
  {
    theme: 'Pressão emocional e pedidos de segredo',
    mentionsCount: 11,
    trendLabel: 'Atenção preventiva demonstrativa',
    isDemo: true,
  },
  {
    theme: 'Vagas de renda extra com depósito prévio via Pix',
    mentionsCount: 9,
    trendLabel: 'Cenário demonstrativo frequente',
    isDemo: true,
  },
];

const FREQUENT_QUESTIONS = [
  {
    question: 'Recebi um código de SMS que não pedi. Alguém já entrou na minha conta?',
    guidanceSummary:
      'Não necessariamente: geralmente indica tentativa de login ou transferência. Não compartilhe o código e revise sessões ativas e senha.',
    relatedPillSlug: 'pilula-seguranca-digital-camadas',
  },
  {
    question: 'Como saber se uma vaga ou oferta de renda extra é golpe?',
    guidanceSummary:
      'Desconfie de ganhos fáceis garantidos e nunca faça Pix ou depósito prévio para trabalhar ou liberar saque.',
    relatedPillSlug: 'pilula-trabalho-renda-segura',
  },
  {
    question: 'Estou sofrendo chantagem com ameaça de expor fotos. O que fazer primeiro?',
    guidanceSummary:
      'Não pague nem ceda às exigências; salve capturas completas de prova sem apagar a conversa e acione o Ligue 180 e a DEAM/Delegacia Cibernética.',
    relatedPillSlug: 'pilula-violencia-sexual-digital',
  },
  {
    question: 'Como reduzir a exposição dos meus dados e localização nas redes?',
    guidanceSummary:
      'Revise permissões de localização do celular, desative o compartilhamento em tempo real e limite quem vê seu perfil e lista de contatos.',
    relatedPillSlug: 'pilula-privacidade-protecao-dados',
  },
];

const SUGGESTED_NEW_PILLS = [
  {
    proposedTitle: 'Como configurar recuperação segura sem depender só do chip SMS',
    categoryLabel: 'Segurança Digital',
    rationale: 'Alta recorrência de dúvidas sobre captura de código SMS e clonagem de chip.',
    priority: 'alta' as const,
  },
  {
    proposedTitle: 'Checklist de privacidade ao trocar de celular ou encerrar relacionamentos',
    categoryLabel: 'Privacidade e Proteção de Dados',
    rationale: 'Demanda preventiva sobre sessões ativas, contas compartilhadas e rastreamento.',
    priority: 'alta' as const,
  },
  {
    proposedTitle: 'Como identificar áudios e vídeos sintéticos (deepfakes) em pedidos financeiros',
    categoryLabel: 'IA e Pensamento Crítico',
    rationale: 'Prevenção emergente contra clonagem de voz e falsos pedidos urgentes.',
    priority: 'media' as const,
  },
];

export interface SocialService {
  getOverview(): Promise<{
    privacyNotice: string;
    sampleStatus: {
      totalParticipantsCount: number;
      minimumCohortForBehavioralStats: number;
      hasMinimumSample: boolean;
      includesDemoBaseline: boolean;
      sampleNotice: string;
    };
    mostConsultedCategories: Array<{
      category: string;
      label: string;
      readsCount: number;
      quizPassRatePercent: number;
      isDemoBaseline: boolean;
    }>;
    recurrentThemes: Array<{
      theme: string;
      mentionsCount: number;
      trendLabel: string;
      isDemo: boolean;
    }>;
    threatCategoryTrends: Array<{
      category: string;
      label: string;
      corroboratedCount: number;
      occurrencesCount: number;
      isDemo: boolean;
    }>;
    behavioralAggregatePatterns: Array<{
      patternCode: string;
      label: string;
      percentage: number;
      isDemo: boolean;
    }>;
    frequentQuestions: typeof FREQUENT_QUESTIONS;
    recommendedExistingPills: Array<{
      id: string;
      slug: string;
      title: string;
      category: string;
    }>;
    suggestedNewPills: typeof SUGGESTED_NEW_PILLS;
  }>;
}

/**
 * Cria o serviço de Inteligência Social agregada, sem exposição de mensagens privadas ou reidentificação.
 */
export function createSocialService(prisma: PrismaClient): SocialService {
  return {
    async getOverview() {
      const [
        participantsCount,
        pills,
        quizAttempts,
        corroboratedIndicators,
        forumPostsByCategory,
        consentedUsersCount,
        behavioralGroups,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.knowledgePill.findMany({
          where: { status: 'published' },
          select: {
            id: true,
            slug: true,
            title: true,
            category: true,
            _count: { select: { reads: true } },
          },
          orderBy: { orderIndex: 'asc' },
        }),
        prisma.userPillQuizAttempt.findMany({
          select: {
            passed: true,
            pill: { select: { category: true } },
          },
        }),
        prisma.threatIndicator.findMany({
          where: { verificationStatus: { in: ['corroborated', 'verified_authority'] } },
          select: {
            category: true,
            isDemo: true,
            _count: { select: { occurrences: true } },
          },
        }),
        prisma.forumPost.groupBy({
          by: ['category'],
          where: { moderationStatus: 'visible' },
          _count: { _all: true },
        }),
        prisma.behavioralConsent.count({ where: { consented: true } }),
        prisma.behavioralEvent.groupBy({
          by: ['patternCode'],
          _count: { _all: true },
        }),
      ]);

      // Agrega leituras e taxa de aprovação por categoria de Pílulas
      const categoryReads = new Map<KnowledgeCategory, number>();
      for (const pill of pills) {
        categoryReads.set(
          pill.category,
          (categoryReads.get(pill.category) ?? 0) + pill._count.reads
        );
      }

      const categoryQuizStats = new Map<KnowledgeCategory, { total: number; passed: number }>();
      for (const attempt of quizAttempts) {
        const current = categoryQuizStats.get(attempt.pill.category) ?? { total: 0, passed: 0 };
        current.total += 1;
        if (attempt.passed) current.passed += 1;
        categoryQuizStats.set(attempt.pill.category, current);
      }

      const totalRealReads = Array.from(categoryReads.values()).reduce((sum, n) => sum + n, 0);
      const usesDemoCategoryBaseline = totalRealReads < MINIMUM_COHORT_SIZE;

      const demoCategoryWeights: Record<KnowledgeCategory, { reads: number; passRate: number }> = {
        seguranca_digital: { reads: 24, passRate: 82 },
        golpes_e_fraudes: { reads: 21, passRate: 76 },
        manipulacao_e_coercao: { reads: 16, passRate: 71 },
        privacidade_e_protecao_de_dados: { reads: 15, passRate: 84 },
        violencia_psicologica_e_emocional: { reads: 12, passRate: 79 },
        direitos_digitais_e_lgpd: { reads: 11, passRate: 74 },
        trabalho_renda_e_tecnologia: { reads: 10, passRate: 80 },
        violencia_sexual_digital: { reads: 9, passRate: 88 },
        ia_e_pensamento_critico: { reads: 8, passRate: 75 },
        autonomia_tecnologica: { reads: 7, passRate: 86 },
      };

      const mostConsultedCategories = (
        Object.keys(KNOWLEDGE_CATEGORY_LABELS) as KnowledgeCategory[]
      )
        .map((cat) => {
          const realReads = categoryReads.get(cat) ?? 0;
          const qStat = categoryQuizStats.get(cat);
          const realRate =
            qStat && qStat.total > 0 ? Math.round((qStat.passed / qStat.total) * 100) : 0;

          if (usesDemoCategoryBaseline) {
            return {
              category: cat,
              label: KNOWLEDGE_CATEGORY_LABELS[cat],
              readsCount: realReads + demoCategoryWeights[cat].reads,
              quizPassRatePercent:
                qStat && qStat.total > 0 ? realRate : demoCategoryWeights[cat].passRate,
              isDemoBaseline: true,
            };
          }

          return {
            category: cat,
            label: KNOWLEDGE_CATEGORY_LABELS[cat],
            readsCount: realReads,
            quizPassRatePercent: realRate,
            isDemoBaseline: false,
          };
        })
        .sort((a, b) => b.readsCount - a.readsCount);

      // Tendências de ameaças corroboradas (nunca denúncias isoladas nem dados privados)
      const threatCatMap = new Map<
        ThreatCategory,
        { corroborated: number; occurrences: number; isDemo: boolean }
      >();
      for (const ind of corroboratedIndicators) {
        const cur = threatCatMap.get(ind.category) ?? {
          corroborated: 0,
          occurrences: 0,
          isDemo: true,
        };
        cur.corroborated += 1;
        cur.occurrences += ind._count.occurrences;
        if (!ind.isDemo) cur.isDemo = false;
        threatCatMap.set(ind.category, cur);
      }

      const threatCategoryTrends = Array.from(threatCatMap.entries())
        .map(([cat, stats]) => ({
          category: cat,
          label: THREAT_CATEGORY_LABELS[cat],
          corroboratedCount: stats.corroborated,
          occurrencesCount: stats.occurrences,
          isDemo: stats.isDemo,
        }))
        .sort((a, b) => b.occurrencesCount - a.occurrencesCount);

      // Temas do fórum + baseline demonstrativa
      const forumCategoryThemes = forumPostsByCategory.map((item) => ({
        theme: `Discussões no Fórum: ${item.category.replace(/_/g, ' ')}`,
        mentionsCount: item._count._all,
        trendLabel: 'Participação em fórum',
        isDemo: usesDemoCategoryBaseline,
      }));

      const recurrentThemes = [...DEMO_BASELINE_THEMES, ...forumCategoryThemes].slice(0, 6);

      // Padrões comportamentais agregados apenas quando coorte >= MINIMUM_COHORT_SIZE; caso contrário, baseline demonstrativa sinalizada
      const hasBehavioralCohort = consentedUsersCount >= MINIMUM_COHORT_SIZE;
      const totalBehavioralEvents = behavioralGroups.reduce((s, g) => s + g._count._all, 0);

      const behavioralAggregatePatterns =
        hasBehavioralCohort && totalBehavioralEvents >= MINIMUM_COHORT_SIZE
          ? behavioralGroups.map((g) => ({
              patternCode: g.patternCode,
              label: g.patternCode.replace(/_/g, ' '),
              percentage: Math.round((g._count._all / totalBehavioralEvents) * 100),
              isDemo: false,
            }))
          : [
              {
                patternCode: 'fraude_engenharia_social',
                label: 'Fraude e engenharia social (referência demo)',
                percentage: 36,
                isDemo: true,
              },
              {
                patternCode: 'inducao_decisao',
                label: 'Indução a decisões precipitadas (referência demo)',
                percentage: 27,
                isDemo: true,
              },
              {
                patternCode: 'pressao_psicologica',
                label: 'Pressão psicológica e culpa (referência demo)',
                percentage: 21,
                isDemo: true,
              },
              {
                patternCode: 'isolamento',
                label: 'Isolamento e pedido de segredo (referência demo)',
                percentage: 16,
                isDemo: true,
              },
            ];

      const sampleStatus = {
        totalParticipantsCount: participantsCount,
        minimumCohortForBehavioralStats: MINIMUM_COHORT_SIZE,
        hasMinimumSample: participantsCount >= MINIMUM_COHORT_SIZE && !usesDemoCategoryBaseline,
        includesDemoBaseline: usesDemoCategoryBaseline || !hasBehavioralCohort,
        sampleNotice:
          usesDemoCategoryBaseline || !hasBehavioralCohort
            ? `Amostra real atual (${participantsCount} participante(s), ${consentedUsersCount} com consentimento comportamental) ainda é menor que o mínimo estatístico de ${MINIMUM_COHORT_SIZE}. Valores marcados como demonstrativos combinam referência educativa para proteger o anonimato e evitar inferências indevidas.`
            : 'Indicadores calculados a partir de dados agregados anônimos dentro da plataforma.',
      };

      return {
        privacyNotice:
          'A Inteligência Social exibe apenas estatísticas agregadas, categorias e tendências preventivas. Mensagens privadas do Agente, relatos individuais ou identificadores de participantes nunca são exibidos.',
        sampleStatus,
        mostConsultedCategories,
        recurrentThemes,
        threatCategoryTrends,
        behavioralAggregatePatterns,
        frequentQuestions: FREQUENT_QUESTIONS,
        recommendedExistingPills: pills.slice(0, 4).map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          category: p.category,
        })),
        suggestedNewPills: SUGGESTED_NEW_PILLS,
      };
    },
  };
}
