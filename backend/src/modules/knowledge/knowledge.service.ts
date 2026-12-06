import type { Prisma, PrismaClient } from '@prisma/client';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { sanitizeOptionalEditorialText } from '../tracks/content-sanitizer.js';
import { PRICING_MODEL_LABELS } from '../tracks/tracks.service.js';
import { BADGE_CATEGORY_LABELS, KNOWLEDGE_CATEGORY_LABELS } from './knowledge.seed.js';
import type {
  AdaptiveLearningRecommendation,
  EditorialFormat,
  HierarchyLevelCode,
  HierarchyLevelInfo,
  HierarchyOverview,
  KnowledgeBadgeItem,
  KnowledgeCategory,
  KnowledgeDashboardSummary,
  KnowledgePillDetail,
  KnowledgePillSummary,
  MarkReadResult,
  PillContentPayload,
  QuizQuestionFeedbackItem,
  QuizQuestionOptionStored,
  QuizSubmitResult,
  RankingOverview,
} from './knowledge.types.js';

const PILL_READ_POINTS = 15;
const PILL_QUIZ_PASS_POINTS = 35;

export const HIERARCHY_LEVELS: HierarchyLevelInfo[] = [
  {
    code: 'exploradora',
    order: 1,
    title: 'Exploradora',
    description:
      'Início da jornada na AURA, conhecendo os primeiros conceitos de proteção e autonomia digital.',
    criteriaSummary: 'Nível inicial ao criar sua conta na plataforma.',
    competencies: [
      'Abertura para observar situações digitais com calma',
      'Reconhecimento inicial da própria privacidade',
    ],
    minPillsRead: 0,
    minQuizzesPassed: 0,
    minCategoriesExplored: 0,
  },
  {
    code: 'investigadora',
    order: 2,
    title: 'Investigadora',
    description:
      'Observa sinais de contexto, valida mensagens suspeitas e conecta temas diferentes.',
    criteriaSummary: 'Ler 2 pílulas, passar em 2 quizzes e explorar 2 categorias diferentes.',
    competencies: [
      'Identificação de urgência artificial e links suspeitos',
      'Verificação de compreensão em temas variados',
    ],
    minPillsRead: 2,
    minQuizzesPassed: 2,
    minCategoriesExplored: 2,
  },
  {
    code: 'estrategista',
    order: 3,
    title: 'Estrategista',
    description:
      'Aplica pensamento crítico e combina camadas técnicas e comportamentais de prevenção.',
    criteriaSummary: 'Ler 5 pílulas, passar em 4 quizzes e explorar 4 categorias diferentes.',
    competencies: [
      'Prevenção contra manipulação, coerção e fraudes',
      'Gestão consciente de permissões, senhas e evidências',
    ],
    minPillsRead: 5,
    minQuizzesPassed: 4,
    minCategoriesExplored: 4,
  },
  {
    code: 'autonoma',
    order: 4,
    title: 'Autônoma',
    description:
      'Domina fundamentos amplos de segurança, direitos digitais, IA crítica e autonomia tecnológica.',
    criteriaSummary: 'Ler 8 pílulas, passar em 7 quizzes e explorar 7 categorias diferentes.',
    competencies: [
      'Visão integral de direitos digitais, segurança e renda segura',
      'Capacidade de orientar decisões com independência e senso crítico',
    ],
    minPillsRead: 8,
    minQuizzesPassed: 7,
    minCategoriesExplored: 7,
  },
];

export const EDITORIAL_FORMAT_LABELS: Record<EditorialFormat, string> = {
  artigo: 'Artigo',
  reflexao: 'Reflexão curta',
  historia: 'História cotidiana',
  pergunta_provocadora: 'Pergunta provocadora',
  guia_pratico: 'Guia prático',
  lista_educativa: 'Lista educativa',
  mitos_e_verdades: 'Mitos e verdades',
  analise_digital: 'Análise de situação digital',
  conscientizacao: 'Conscientização',
  entrevista_relato: 'Entrevista / relato autorizado',
  serie: 'Série',
};

export interface KnowledgeService {
  listPills(
    userId: string,
    filters?: {
      category?: KnowledgeCategory;
      editorialCategory?: string;
      format?: EditorialFormat;
      featured?: string;
      favoritesOnly?: string;
      search?: string;
    }
  ): Promise<{
    pills: KnowledgePillSummary[];
    categories: Array<{ key: KnowledgeCategory; label: string }>;
    editorialCategories: Array<{ id: string; slug: string; name: string; description: string }>;
  }>;
  getEditorialHome(userId: string): Promise<{
    featuredPill: KnowledgePillSummary | null;
    latestPills: KnowledgePillSummary[];
    editorialCategories: Array<{ id: string; slug: string; name: string; description: string }>;
    favorites: KnowledgePillSummary[];
    history: Array<{ pill: KnowledgePillSummary; lastAccessedAt: Date; readProgressPercent: number }>;
    recommendedTracks: Array<{ id: string; slug: string; title: string; description: string }>;
    personalizationEnabled: boolean;
  }>;
  toggleFavorite(userId: string, pillId: string): Promise<{ pillId: string; isFavorite: boolean }>;
  savePrivateReflection(
    userId: string,
    pillId: string,
    input: { reflection?: string | null; useful?: boolean | null }
  ): Promise<{
    pillId: string;
    reflection: string | null;
    useful: boolean | null;
    privacyNotice: string;
  }>;
  recordAccess(
    userId: string,
    pillId: string,
    readProgressPercent?: number
  ): Promise<{ pillId: string; readProgressPercent: number; lastAccessedAt: Date }>;
  getPillById(userId: string, pillId: string): Promise<KnowledgePillDetail>;
  markPillAsRead(userId: string, pillId: string): Promise<MarkReadResult>;
  submitQuiz(
    userId: string,
    pillId: string,
    answers: Array<{ questionId: string; selectedOptionKey: 'A' | 'B' | 'C' }>
  ): Promise<QuizSubmitResult>;
  getQuizHistory(userId: string): Promise<
    Array<{
      id: string;
      pillId: string;
      pillTitle: string;
      category: KnowledgeCategory;
      categoryLabel: string;
      correctCount: number;
      totalQuestions: number;
      scorePercent: number;
      passed: boolean;
      pointsAwarded: number;
      createdAt: Date;
    }>
  >;
  getHierarchyOverview(userId: string): Promise<HierarchyOverview>;
  getBadges(userId: string): Promise<{
    summary: { earnedCount: number; totalCount: number };
    badges: KnowledgeBadgeItem[];
  }>;
  getRanking(userId: string): Promise<RankingOverview>;
  setRankingVisibility(userId: string, hidden: boolean): Promise<{ hidden: boolean; message: string }>;
  getDashboardSummary(userId: string): Promise<KnowledgeDashboardSummary>;
}

function determineHierarchyLevel(metrics: {
  pillsRead: number;
  quizzesPassed: number;
  categoriesExplored: number;
}): HierarchyLevelInfo {
  let current = HIERARCHY_LEVELS[0]!;
  for (const level of HIERARCHY_LEVELS) {
    if (
      metrics.pillsRead >= level.minPillsRead &&
      metrics.quizzesPassed >= level.minQuizzesPassed &&
      metrics.categoriesExplored >= level.minCategoriesExplored
    ) {
      current = level;
    }
  }
  return current;
}

async function awardKnowledgePointsOnce(
  tx: Prisma.TransactionClient,
  userId: string,
  sourceType: 'pill_read' | 'pill_quiz_passed' | 'knowledge_badge_earned',
  sourceId: string,
  points: number,
  description: string
): Promise<number> {
  if (points <= 0) {
    return 0;
  }

  const inserted = await tx.userPointLedger.createMany({
    data: [
      {
        userId,
        sourceType,
        sourceId,
        points,
        description,
      },
    ],
    skipDuplicates: true,
  });

  return inserted.count > 0 ? points : 0;
}

async function getUserTotalPoints(tx: Prisma.TransactionClient, userId: string): Promise<number> {
  const agg = await tx.userPointLedger.aggregate({
    where: { userId },
    _sum: { points: true },
  });
  return agg._sum.points ?? 0;
}

interface UserMetricsSnapshot {
  pillsRead: number;
  quizzesPassed: number;
  perfectQuizzes: number;
  categoriesExplored: number;
  masteredCategories: Set<KnowledgeCategory>;
  preferencesCustomized: boolean;
  agentConversationsCount: number;
  totalPoints: number;
}

async function collectUserKnowledgeMetrics(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<UserMetricsSnapshot> {
  const [reads, passedAttempts, preferences, conversationsCount, totalPoints] = await Promise.all([
    tx.userPillRead.findMany({
      where: { userId, pill: { status: 'published' } },
      select: {
        pillId: true,
        pill: { select: { category: true } },
      },
    }),
    tx.userPillQuizAttempt.findMany({
      where: { userId, passed: true, pill: { status: 'published' } },
      select: {
        pillId: true,
        correctCount: true,
        totalQuestions: true,
        pill: { select: { category: true } },
      },
    }),
    tx.userPreferences.findUnique({
      where: { userId },
      select: {
        fontSize: true,
        contrastMode: true,
        themeMode: true,
        reducedMotion: true,
        lineSpacing: true,
        letterSpacing: true,
        paragraphSpacing: true,
        simplifiedLanguage: true,
        captionsEnabled: true,
        screenReaderOptimized: true,
        keyboardNavigation: true,
        enhancedFocus: true,
      },
    }),
    tx.agentConversation.count({ where: { userId } }),
    getUserTotalPoints(tx, userId),
  ]);

  const readPillIds = new Set(reads.map((r) => r.pillId));
  const exploredCategories = new Set(reads.map((r) => r.pill.category));
  const passedPillIds = new Set(passedAttempts.map((a) => a.pillId));
  const perfectPillIds = new Set(
    passedAttempts.filter((a) => a.correctCount === a.totalQuestions).map((a) => a.pillId)
  );

  const masteredCategories = new Set<KnowledgeCategory>();
  for (const attempt of passedAttempts) {
    if (readPillIds.has(attempt.pillId)) {
      masteredCategories.add(attempt.pill.category);
    }
  }

  const preferencesCustomized = preferences
    ? preferences.fontSize !== 'medium' ||
      preferences.contrastMode !== 'normal' ||
      preferences.themeMode !== 'light' ||
      preferences.reducedMotion ||
      preferences.lineSpacing !== 'normal' ||
      preferences.letterSpacing !== 'normal' ||
      preferences.paragraphSpacing !== 'normal' ||
      preferences.simplifiedLanguage ||
      preferences.captionsEnabled ||
      preferences.screenReaderOptimized ||
      preferences.keyboardNavigation ||
      preferences.enhancedFocus
    : false;

  return {
    pillsRead: readPillIds.size,
    quizzesPassed: passedPillIds.size,
    perfectQuizzes: perfectPillIds.size,
    categoriesExplored: exploredCategories.size,
    masteredCategories,
    preferencesCustomized,
    agentConversationsCount: conversationsCount,
    totalPoints,
  };
}

async function syncHierarchyInTx(
  tx: Prisma.TransactionClient,
  userId: string,
  metrics: UserMetricsSnapshot
): Promise<HierarchyLevelInfo> {
  const current = determineHierarchyLevel(metrics);

  const toEnsure = HIERARCHY_LEVELS.filter((lvl) => lvl.order <= current.order).map((lvl) => ({
    userId,
    level: lvl.code,
    reason:
      lvl.order === 1
        ? 'Ingresso na plataforma AURA.'
        : `Critérios alcançados: ${metrics.pillsRead} pílulas lidas, ${metrics.quizzesPassed} quizzes aprovados e ${metrics.categoriesExplored} categorias exploradas.`,
  }));

  await tx.userHierarchyHistory.createMany({
    data: toEnsure,
    skipDuplicates: true,
  });

  return current;
}

function computeBadgeProgress(
  badge: {
    criteriaType: string;
    criteriaTarget: number;
    criteriaCategory: KnowledgeCategory | null;
  },
  metrics: UserMetricsSnapshot,
  hierarchyOrder: number
): number {
  switch (badge.criteriaType) {
    case 'reads_count':
      return Math.min(metrics.pillsRead, badge.criteriaTarget);
    case 'quizzes_passed':
      return Math.min(metrics.quizzesPassed, badge.criteriaTarget);
    case 'perfect_quizzes':
      return Math.min(metrics.perfectQuizzes, badge.criteriaTarget);
    case 'categories_explored':
      return Math.min(metrics.categoriesExplored, badge.criteriaTarget);
    case 'category_mastery':
      return badge.criteriaCategory && metrics.masteredCategories.has(badge.criteriaCategory)
        ? 1
        : 0;
    case 'preferences_customized':
      return metrics.preferencesCustomized ? 1 : 0;
    case 'agent_conversations':
      return Math.min(metrics.agentConversationsCount, badge.criteriaTarget);
    case 'hierarchy_level':
      return Math.min(hierarchyOrder, badge.criteriaTarget);
    case 'points_total':
      return Math.min(metrics.totalPoints, badge.criteriaTarget);
    default:
      return 0;
  }
}

async function evaluateAndAwardKnowledgeBadges(
  tx: Prisma.TransactionClient,
  userId: string,
  metrics: UserMetricsSnapshot,
  hierarchyOrder: number
): Promise<KnowledgeBadgeItem[]> {
  const [badges, existing] = await Promise.all([
    tx.knowledgeBadge.findMany({
      orderBy: [{ category: 'asc' }, { orderIndex: 'asc' }],
    }),
    tx.userKnowledgeBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    }),
  ]);

  const earnedIds = new Set(existing.map((e) => e.badgeId));

  // Avalia badges de pontos por último para considerar bônus das conquistas simultâneas
  const ordered = [...badges].sort((a, b) => {
    if (a.criteriaType === 'points_total' && b.criteriaType !== 'points_total') return 1;
    if (b.criteriaType === 'points_total' && a.criteriaType !== 'points_total') return -1;
    return 0;
  });

  const newlyEarned: KnowledgeBadgeItem[] = [];

  for (const badge of ordered) {
    if (earnedIds.has(badge.id)) {
      continue;
    }

    const progress = computeBadgeProgress(badge, metrics, hierarchyOrder);
    if (progress < badge.criteriaTarget) {
      continue;
    }

    const now = new Date();
    const inserted = await tx.userKnowledgeBadge.createMany({
      data: [{ userId, badgeId: badge.id, earnedAt: now }],
      skipDuplicates: true,
    });

    if (inserted.count > 0) {
      earnedIds.add(badge.id);
      const bonus = await awardKnowledgePointsOnce(
        tx,
        userId,
        'knowledge_badge_earned',
        badge.id,
        badge.pointsBonus,
        `Medalha conquistada: ${badge.name}`
      );
      metrics.totalPoints += bonus;

      newlyEarned.push({
        id: badge.id,
        code: badge.code,
        name: badge.name,
        category: badge.category,
        categoryLabel: BADGE_CATEGORY_LABELS[badge.category],
        description: badge.description,
        criteriaDescription: badge.criteriaDescription,
        pointsBonus: badge.pointsBonus,
        earned: true,
        earnedAt: now,
        currentProgress: badge.criteriaTarget,
        targetProgress: badge.criteriaTarget,
      });
    }
  }

  return newlyEarned;
}

/**
 * Cria o serviço de Pílulas do Conhecimento, Quiz, Hierarquia, 30 Medalhas e Ranking.
 */
export function createKnowledgeService(prisma: PrismaClient): KnowledgeService {
  async function getAllPublishedPillsWithUserState(userId: string): Promise<KnowledgePillSummary[]> {
    const [pills, reads, attempts, favorites] = await Promise.all([
      prisma.knowledgePill.findMany({
        where: { status: 'published' },
        orderBy: { orderIndex: 'asc' },
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          description: true,
          category: true,
          editorialFormat: true,
          editorialCategory: {
            select: { id: true, slug: true, name: true },
          },
          imageUrl: true,
          estimatedReadMinutes: true,
          featured: true,
          quizOptional: true,
          authorName: true,
          publishedAt: true,
          isDemoContent: true,
        },
      }),
      prisma.userPillRead.findMany({
        where: { userId },
        select: { pillId: true, readAt: true },
      }),
      prisma.userPillQuizAttempt.findMany({
        where: { userId },
        select: { pillId: true, passed: true, scorePercent: true },
      }),
      prisma.userPillFavorite.findMany({
        where: { userId },
        select: { pillId: true },
      }),
    ]);

    const readMap = new Map(reads.map((r) => [r.pillId, r.readAt]));
    const favoriteSet = new Set(favorites.map((f) => f.pillId));
    const quizMap = new Map<string, { passed: boolean; bestScore: number }>();

    for (const attempt of attempts) {
      const prev = quizMap.get(attempt.pillId);
      quizMap.set(attempt.pillId, {
        passed: (prev?.passed ?? false) || attempt.passed,
        bestScore: Math.max(prev?.bestScore ?? 0, attempt.scorePercent),
      });
    }

    return pills.map((pill) => {
      const readAt = readMap.get(pill.id) ?? null;
      const quizInfo = quizMap.get(pill.id);
      const format = pill.editorialFormat as EditorialFormat;
      return {
        id: pill.id,
        slug: pill.slug,
        title: pill.title,
        subtitle: pill.subtitle,
        description: pill.description,
        category: pill.category,
        categoryLabel: KNOWLEDGE_CATEGORY_LABELS[pill.category],
        editorialFormat: format,
        editorialFormatLabel: EDITORIAL_FORMAT_LABELS[format] ?? format,
        editorialCategory: pill.editorialCategory,
        imageUrl: pill.imageUrl,
        estimatedReadMinutes: pill.estimatedReadMinutes,
        featured: pill.featured,
        quizOptional: pill.quizOptional,
        authorName: pill.authorName,
        publishedAt: pill.publishedAt,
        isDemoContent: pill.isDemoContent,
        isRead: readAt !== null,
        readAt,
        isFavorite: favoriteSet.has(pill.id),
        quizPassed: quizInfo?.passed ?? false,
        bestScorePercent: quizInfo ? quizInfo.bestScore : null,
      };
    });
  }

  function buildHierarchyOverviewFromData(
    metrics: UserMetricsSnapshot,
    historyRows: Array<{ level: HierarchyLevelCode; achievedAt: Date; reason: string }>
  ): HierarchyOverview {
    const currentLevel = determineHierarchyLevel(metrics);
    const nextLevel =
      HIERARCHY_LEVELS.find((lvl) => lvl.order === currentLevel.order + 1) ?? null;

    const historyMap = new Map(historyRows.map((h) => [h.level, h]));

    let progressPercentToNext = 100;
    const nextCriteriaBreakdown: HierarchyOverview['nextCriteriaBreakdown'] = [];

    if (nextLevel) {
      const pRatio = Math.min(1, metrics.pillsRead / nextLevel.minPillsRead);
      const qRatio = Math.min(1, metrics.quizzesPassed / nextLevel.minQuizzesPassed);
      const cRatio = Math.min(1, metrics.categoriesExplored / nextLevel.minCategoriesExplored);
      progressPercentToNext = Math.round(((pRatio + qRatio + cRatio) / 3) * 100);

      nextCriteriaBreakdown.push(
        {
          label: 'Pílulas lidas',
          current: metrics.pillsRead,
          target: nextLevel.minPillsRead,
          met: metrics.pillsRead >= nextLevel.minPillsRead,
        },
        {
          label: 'Quizzes aprovados',
          current: metrics.quizzesPassed,
          target: nextLevel.minQuizzesPassed,
          met: metrics.quizzesPassed >= nextLevel.minQuizzesPassed,
        },
        {
          label: 'Categorias exploradas',
          current: metrics.categoriesExplored,
          target: nextLevel.minCategoriesExplored,
          met: metrics.categoriesExplored >= nextLevel.minCategoriesExplored,
        }
      );
    }

    const competencyFeedback = nextLevel
      ? `Você está no nível ${currentLevel.title}. Para avançar para ${nextLevel.title}, combine leituras em categorias diferentes com aprovação nos quizzes de compreensão.`
      : 'Você alcançou o nível Autônoma, explorando múltiplas categorias com compreensão comprovada.';

    return {
      currentLevel,
      nextLevel,
      progressPercentToNext,
      metrics: {
        pillsRead: metrics.pillsRead,
        quizzesPassed: metrics.quizzesPassed,
        categoriesExplored: metrics.categoriesExplored,
        totalPoints: metrics.totalPoints,
      },
      nextCriteriaBreakdown,
      competencyFeedback,
      levels: HIERARCHY_LEVELS.map((lvl) => {
        const record = historyMap.get(lvl.code);
        return {
          ...lvl,
          achieved: lvl.order <= currentLevel.order,
          achievedAt: record?.achievedAt ?? null,
        };
      }),
      history: historyRows
        .map((row) => ({
          level: row.level,
          title: HIERARCHY_LEVELS.find((l) => l.code === row.level)?.title ?? row.level,
          achievedAt: row.achievedAt,
          reason: row.reason,
        }))
        .sort((a, b) => a.achievedAt.getTime() - b.achievedAt.getTime()),
    };
  }

  return {
    async listPills(userId, filters) {
      const [all, editorialCategories] = await Promise.all([
        getAllPublishedPillsWithUserState(userId),
        prisma.editorialCategory.findMany({
          where: { active: true },
          orderBy: { orderIndex: 'asc' },
          select: { id: true, slug: true, name: true, description: true },
        }),
      ]);
      const searchLower = filters?.search?.trim().toLowerCase();

      const filtered = all.filter((pill) => {
        if (filters?.category && pill.category !== filters.category) {
          return false;
        }
        if (filters?.editorialCategory && pill.editorialCategory?.slug !== filters.editorialCategory) {
          return false;
        }
        if (filters?.format && pill.editorialFormat !== filters.format) {
          return false;
        }
        if (filters?.featured === 'true' && !pill.featured) {
          return false;
        }
        if (filters?.favoritesOnly === 'true' && !pill.isFavorite) {
          return false;
        }
        if (searchLower && searchLower.length > 0) {
          const matches =
            pill.title.toLowerCase().includes(searchLower) ||
            (pill.subtitle ?? '').toLowerCase().includes(searchLower) ||
            pill.description.toLowerCase().includes(searchLower) ||
            pill.categoryLabel.toLowerCase().includes(searchLower) ||
            (pill.editorialCategory?.name ?? '').toLowerCase().includes(searchLower);
          if (!matches) return false;
        }
        return true;
      });

      const categories = (Object.keys(KNOWLEDGE_CATEGORY_LABELS) as KnowledgeCategory[]).map(
        (key) => ({
          key,
          label: KNOWLEDGE_CATEGORY_LABELS[key],
        })
      );

      return { pills: filtered, categories, editorialCategories };
    },

    async getEditorialHome(userId) {
      const [allPills, editorialCategories, historyRows, eduPref, tracks] = await Promise.all([
        getAllPublishedPillsWithUserState(userId),
        prisma.editorialCategory.findMany({
          where: { active: true },
          orderBy: { orderIndex: 'asc' },
          select: { id: true, slug: true, name: true, description: true },
        }),
        prisma.userPillAccessHistory.findMany({
          where: { userId },
          orderBy: { lastAccessedAt: 'desc' },
          take: 8,
          select: { pillId: true, lastAccessedAt: true, readProgressPercent: true },
        }),
        prisma.userEducationPreference.findUnique({ where: { userId } }),
        prisma.learningTrack.findMany({
          where: { status: 'published', featured: true },
          take: 4,
          orderBy: { orderIndex: 'asc' },
          select: { id: true, slug: true, title: true, description: true },
        }),
      ]);

      const pillById = new Map(allPills.map((p) => [p.id, p]));
      const featuredPill =
        allPills.find((p) => p.slug === 'quando-o-cuidado-vira-controle') ??
        allPills.find((p) => p.featured) ??
        allPills[0] ??
        null;
      const latestPills = [...allPills].reverse();
      const favorites = allPills.filter((p) => p.isFavorite);
      const history = historyRows
        .map((h) => {
          const pill = pillById.get(h.pillId);
          return pill
            ? { pill, lastAccessedAt: h.lastAccessedAt, readProgressPercent: h.readProgressPercent }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      return {
        featuredPill,
        latestPills,
        editorialCategories,
        favorites,
        history,
        recommendedTracks: tracks,
        personalizationEnabled: eduPref?.personalizationEnabled ?? true,
      };
    },

    async toggleFavorite(userId, pillId) {
      const pill = await prisma.knowledgePill.findFirst({
        where: { id: pillId, status: 'published' },
        select: { id: true },
      });
      if (!pill) throw new NotFoundError('Pílula do Conhecimento não encontrada.');

      const existing = await prisma.userPillFavorite.findUnique({
        where: { userId_pillId: { userId, pillId } },
      });
      if (existing) {
        await prisma.userPillFavorite.delete({ where: { id: existing.id } });
        return { pillId, isFavorite: false };
      }
      await prisma.userPillFavorite.create({ data: { userId, pillId } });
      return { pillId, isFavorite: true };
    },

    async savePrivateReflection(userId, pillId, input) {
      const pill = await prisma.knowledgePill.findFirst({
        where: { id: pillId, status: 'published' },
        select: { id: true },
      });
      if (!pill) throw new NotFoundError('Pílula do Conhecimento não encontrada.');

      const existing = await prisma.userPillReflection.findUnique({
        where: { userId_pillId: { userId, pillId } },
      });

      const nextReflection =
        input.reflection !== undefined
          ? sanitizeOptionalEditorialText(input.reflection)
          : existing?.reflection ?? null;
      const nextUseful =
        input.useful !== undefined ? input.useful : existing?.useful ?? null;

      // Privacidade estrita: reflexões privadas nunca são publicadas nem enviadas a BehavioralEvent
      const saved = await prisma.userPillReflection.upsert({
        where: { userId_pillId: { userId, pillId } },
        create: {
          userId,
          pillId,
          reflection: nextReflection,
          useful: nextUseful,
        },
        update: {
          reflection: nextReflection,
          useful: nextUseful,
        },
      });

      return {
        pillId,
        reflection: saved.reflection,
        useful: saved.useful,
        privacyNotice:
          'Sua reflexão é privada, visível apenas para você e nunca é publicada ou usada para classificação comportamental.',
      };
    },

    async recordAccess(userId, pillId, readProgressPercent = 0) {
      const pill = await prisma.knowledgePill.findFirst({
        where: { id: pillId, status: 'published' },
        select: { id: true },
      });
      if (!pill) throw new NotFoundError('Pílula do Conhecimento não encontrada.');

      const existing = await prisma.userPillAccessHistory.findUnique({
        where: { userId_pillId: { userId, pillId } },
      });
      const clamped = Math.max(0, Math.min(100, readProgressPercent));
      const nextProgress = Math.max(existing?.readProgressPercent ?? 0, clamped);
      const saved = await prisma.userPillAccessHistory.upsert({
        where: { userId_pillId: { userId, pillId } },
        create: { userId, pillId, readProgressPercent: nextProgress, lastAccessedAt: new Date() },
        update: { readProgressPercent: nextProgress, lastAccessedAt: new Date() },
      });
      return {
        pillId,
        readProgressPercent: saved.readProgressPercent,
        lastAccessedAt: saved.lastAccessedAt,
      };
    },

    async getPillById(userId, pillId) {
      const [pill, privateReflectionRow, accessRow] = await Promise.all([
        prisma.knowledgePill.findFirst({
          where: { id: pillId, status: 'published' },
          select: {
            id: true,
            slug: true,
            title: true,
            subtitle: true,
            description: true,
            category: true,
            content: true,
            imageUrl: true,
            estimatedReadMinutes: true,
            attentionSignals: true,
            everydayExamples: true,
            practicalGuidance: true,
            highlights: true,
            reflectionQuestion: true,
            practicalSituation: true,
            practicalAction: true,
            references: true,
            isDemoContent: true,
            relatedTrack: {
              select: {
                id: true,
                slug: true,
                title: true,
                category: { select: { name: true } },
              },
            },
            questions: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                questionKey: true,
                orderIndex: true,
                prompt: true,
                options: true,
              },
            },
          },
        }),
        prisma.userPillReflection.findUnique({
          where: { userId_pillId: { userId, pillId } },
          select: { reflection: true, useful: true },
        }),
        prisma.userPillAccessHistory.findUnique({
          where: { userId_pillId: { userId, pillId } },
          select: { readProgressPercent: true },
        }),
      ]);

      if (!pill) {
        throw new NotFoundError('Pílula do Conhecimento não encontrada.');
      }

      // Registrar acesso recente sem bloquear leitura
      await prisma.userPillAccessHistory.upsert({
        where: { userId_pillId: { userId, pillId: pill.id } },
        create: { userId, pillId: pill.id, readProgressPercent: 10, lastAccessedAt: new Date() },
        update: { lastAccessedAt: new Date() },
      });

      const recommendedCoursesRaw = await prisma.externalCourse.findMany({
        where: {
          availabilityStatus: 'available',
          ...(pill.relatedTrack ? { trackId: pill.relatedTrack.id } : {}),
        },
        take: 3,
        orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }],
        select: {
          id: true,
          title: true,
          officialUrl: true,
          pricingModel: true,
          platform: { select: { name: true } },
        },
      });

      const allSummaries = await getAllPublishedPillsWithUserState(userId);
      const currentSummary = allSummaries.find((p) => p.id === pill.id)!;
      const relatedPills = allSummaries
        .filter((p) => p.id !== pill.id)
        .sort((a, b) => Number(b.category === pill.category) - Number(a.category === pill.category))
        .slice(0, 3);

      return {
        ...currentSummary,
        content: pill.content as unknown as PillContentPayload,
        attentionSignals: pill.attentionSignals as unknown as string[],
        everydayExamples: pill.everydayExamples as unknown as string[],
        practicalGuidance: pill.practicalGuidance as unknown as string[],
        highlights: (pill.highlights as unknown as string[] | null) ?? [],
        reflectionQuestion: pill.reflectionQuestion,
        practicalSituation: pill.practicalSituation,
        practicalAction: pill.practicalAction,
        references: pill.references as unknown as string[],
        privateReflection: privateReflectionRow?.reflection ?? null,
        usefulVote: privateReflectionRow?.useful ?? null,
        readProgressPercent: accessRow?.readProgressPercent ?? 10,
        relatedTrack: pill.relatedTrack
          ? {
              id: pill.relatedTrack.id,
              slug: pill.relatedTrack.slug,
              title: pill.relatedTrack.title,
              categoryName: pill.relatedTrack.category.name,
            }
          : null,
        recommendedCourses: recommendedCoursesRaw.map((c) => ({
          id: c.id,
          title: c.title,
          platformName: c.platform.name,
          pricingLabel: PRICING_MODEL_LABELS[c.pricingModel],
          officialUrl: c.officialUrl,
        })),
        questions: pill.questions.map((q) => {
          const storedOptions = q.options as unknown as QuizQuestionOptionStored[];
          return {
            id: q.id,
            questionKey: q.questionKey,
            orderIndex: q.orderIndex,
            prompt: q.prompt,
            options: storedOptions.map((opt) => ({
              key: opt.key,
              label: opt.label,
            })),
          };
        }),
        relatedPills,
      };
    },

    async markPillAsRead(userId, pillId): Promise<MarkReadResult> {
      return prisma.$transaction(async (tx) => {
        const pill = await tx.knowledgePill.findFirst({
          where: { id: pillId, status: 'published' },
          select: { id: true, title: true },
        });

        if (!pill) {
          throw new NotFoundError('Pílula do Conhecimento não encontrada.');
        }

        const now = new Date();
        await tx.userPillRead.createMany({
          data: [{ userId, pillId: pill.id, readAt: now }],
          skipDuplicates: true,
        });

        const readRecord = await tx.userPillRead.findUniqueOrThrow({
          where: { userId_pillId: { userId, pillId: pill.id } },
          select: { readAt: true },
        });

        const pointsFromRead = await awardKnowledgePointsOnce(
          tx,
          userId,
          'pill_read',
          pill.id,
          PILL_READ_POINTS,
          `Leitura concluída: ${pill.title}`
        );

        const metrics = await collectUserKnowledgeMetrics(tx, userId);
        const currentHierarchy = await syncHierarchyInTx(tx, userId, metrics);
        const newlyEarnedBadges = await evaluateAndAwardKnowledgeBadges(
          tx,
          userId,
          metrics,
          currentHierarchy.order
        );
        const totalUserPoints = await getUserTotalPoints(tx, userId);

        const badgeBonusSum = newlyEarnedBadges.reduce((s, b) => s + b.pointsBonus, 0);

        return {
          pillId: pill.id,
          readAt: readRecord.readAt,
          pointsAwarded: pointsFromRead + badgeBonusSum,
          totalUserPoints,
          newlyEarnedBadges,
          currentHierarchy,
        };
      });
    },

    async submitQuiz(userId, pillId, answers): Promise<QuizSubmitResult> {
      return prisma.$transaction(async (tx) => {
        const pill = await tx.knowledgePill.findFirst({
          where: { id: pillId, status: 'published' },
          select: {
            id: true,
            title: true,
            questions: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                questionKey: true,
                prompt: true,
                options: true,
              },
            },
          },
        });

        if (!pill) {
          throw new NotFoundError('Pílula do Conhecimento não encontrada.');
        }

        if (pill.questions.length === 0) {
          throw new BadRequestError('Esta pílula não possui perguntas de quiz cadastradas.');
        }

        const answerMap = new Map<string, 'A' | 'B' | 'C'>();
        for (const item of answers) {
          if (answerMap.has(item.questionId)) {
            throw new BadRequestError('Não envie respostas duplicadas para a mesma pergunta.');
          }
          answerMap.set(item.questionId, item.selectedOptionKey);
        }

        const questionFeedback: QuizQuestionFeedbackItem[] = [];
        let correctCount = 0;

        for (const question of pill.questions) {
          const chosenKey = answerMap.get(question.id);
          if (!chosenKey) {
            throw new BadRequestError('Responda todas as perguntas do quiz desta pílula.');
          }

          const options = question.options as unknown as QuizQuestionOptionStored[];
          const chosenOption = options.find((opt) => opt.key === chosenKey);
          if (!chosenOption) {
            throw new BadRequestError('Alternativa inválida informada para o quiz.');
          }

          if (chosenOption.isCorrect) {
            correctCount += 1;
          }

          questionFeedback.push({
            questionId: question.id,
            questionKey: question.questionKey,
            prompt: question.prompt,
            selectedOptionKey: chosenKey,
            isCorrect: chosenOption.isCorrect,
            feedback: chosenOption.feedback,
          });
        }

        const totalQuestions = pill.questions.length;
        const scorePercent = Math.round((correctCount / totalQuestions) * 100);
        const passed = correctCount >= Math.ceil((totalQuestions * 2) / 3);

        const pointsFromQuiz = passed
          ? await awardKnowledgePointsOnce(
              tx,
              userId,
              'pill_quiz_passed',
              pill.id,
              PILL_QUIZ_PASS_POINTS,
              `Quiz aprovado: ${pill.title}`
            )
          : 0;

        const attempt = await tx.userPillQuizAttempt.create({
          data: {
            userId,
            pillId: pill.id,
            answers: answers as unknown as Prisma.InputJsonValue,
            correctCount,
            totalQuestions,
            scorePercent,
            passed,
            pointsAwarded: pointsFromQuiz,
            feedback: questionFeedback as unknown as Prisma.InputJsonValue,
          },
          select: { id: true },
        });

        const metrics = await collectUserKnowledgeMetrics(tx, userId);
        const currentHierarchy = await syncHierarchyInTx(tx, userId, metrics);
        const newlyEarnedBadges = await evaluateAndAwardKnowledgeBadges(
          tx,
          userId,
          metrics,
          currentHierarchy.order
        );
        const totalUserPoints = await getUserTotalPoints(tx, userId);
        const badgeBonusSum = newlyEarnedBadges.reduce((s, b) => s + b.pointsBonus, 0);

        const reviewRecommendation = passed
          ? null
          : 'Recomendamos reler os sinais de atenção e orientações práticas desta pílula e tentar o quiz novamente quando desejar. Este quiz verifica compreensão, sem caráter punitivo.';

        let adaptiveRecommendation: AdaptiveLearningRecommendation;
        if (correctCount >= totalQuestions) {
          adaptiveRecommendation = {
            tier: 'advance',
            headline: 'Domínio completo — avance para novos conteúdos',
            guidance:
              'Você acertou todas as questões desta pílula. Pode explorar novas categorias no LUME e revisitar este tema futuramente para consolidar.',
            recommendMentoria: false,
            recommendedActionPath: '/pills',
          };
        } else if (correctCount === totalQuestions - 1) {
          adaptiveRecommendation = {
            tier: 'reinforce',
            headline: 'Ótima compreensão — reforce o ponto faltante',
            guidance:
              'Você acertou 4 de 5 questões. Releia o feedback específico da questão errada abaixo para fechar qualquer dúvida.',
            recommendMentoria: false,
            recommendedActionPath: `/pills/${pill.id}`,
          };
        } else if (correctCount >= 2) {
          adaptiveRecommendation = {
            tier: 'mentoria',
            headline: 'Compreensão em construção — converse com a Mentoria AURA',
            guidance: `Você acertou ${correctCount} de ${totalQuestions} questões. Recomendamos ver outra explicação dos conceitos com a Mentoria AURA antes de tentar novamente.`,
            recommendMentoria: true,
            recommendedActionPath: '/agent',
          };
        } else {
          adaptiveRecommendation = {
            tier: 'guided',
            headline: 'Aprendizagem guiada — vamos passo a passo',
            guidance:
              'Sem pressa ou cobrança: sugerimos reler os exemplos práticos com linguagem simples, conversar com a Mentoria AURA e refazer a avaliação no seu ritmo.',
            recommendMentoria: true,
            recommendedActionPath: '/agent',
          };
        }

        return {
          attemptId: attempt.id,
          pillId: pill.id,
          correctCount,
          totalQuestions,
          scorePercent,
          passed,
          pointsAwarded: pointsFromQuiz + badgeBonusSum,
          totalUserPoints,
          reviewRecommendation,
          adaptiveRecommendation,
          questionFeedback,
          newlyEarnedBadges,
          currentHierarchy,
        };
      });
    },

    async getQuizHistory(userId) {
      const attempts = await prisma.userPillQuizAttempt.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: {
          id: true,
          pillId: true,
          correctCount: true,
          totalQuestions: true,
          scorePercent: true,
          passed: true,
          pointsAwarded: true,
          createdAt: true,
          pill: {
            select: {
              title: true,
              category: true,
            },
          },
        },
      });

      return attempts.map((a) => ({
        id: a.id,
        pillId: a.pillId,
        pillTitle: a.pill.title,
        category: a.pill.category,
        categoryLabel: KNOWLEDGE_CATEGORY_LABELS[a.pill.category],
        correctCount: a.correctCount,
        totalQuestions: a.totalQuestions,
        scorePercent: a.scorePercent,
        passed: a.passed,
        pointsAwarded: a.pointsAwarded,
        createdAt: a.createdAt,
      }));
    },

    async getHierarchyOverview(userId): Promise<HierarchyOverview> {
      return prisma.$transaction(async (tx) => {
        const metrics = await collectUserKnowledgeMetrics(tx, userId);
        await syncHierarchyInTx(tx, userId, metrics);

        const historyRows = await tx.userHierarchyHistory.findMany({
          where: { userId },
          orderBy: { achievedAt: 'asc' },
          select: { level: true, achievedAt: true, reason: true },
        });

        return buildHierarchyOverviewFromData(metrics, historyRows);
      });
    },

    async getBadges(userId) {
      const { badges, earnedMap, metrics, currentLevel } = await prisma.$transaction(async (tx) => {
        const metricsSnap = await collectUserKnowledgeMetrics(tx, userId);
        const hierarchyLevel = await syncHierarchyInTx(tx, userId, metricsSnap);
        await evaluateAndAwardKnowledgeBadges(tx, userId, metricsSnap, hierarchyLevel.order);

        const [allBadges, userBadges] = await Promise.all([
          tx.knowledgeBadge.findMany({
            orderBy: [{ category: 'asc' }, { orderIndex: 'asc' }],
          }),
          tx.userKnowledgeBadge.findMany({
            where: { userId },
            select: { badgeId: true, earnedAt: true },
          }),
        ]);

        return {
          badges: allBadges,
          earnedMap: new Map(userBadges.map((u) => [u.badgeId, u.earnedAt])),
          metrics: metricsSnap,
          currentLevel: hierarchyLevel,
        };
      });

      const items: KnowledgeBadgeItem[] = badges.map((badge) => {
        const earnedAt = earnedMap.get(badge.id) ?? null;
        const progress =
          earnedAt !== null
            ? badge.criteriaTarget
            : computeBadgeProgress(badge, metrics, currentLevel.order);

        return {
          id: badge.id,
          code: badge.code,
          name: badge.name,
          category: badge.category,
          categoryLabel: BADGE_CATEGORY_LABELS[badge.category],
          description: badge.description,
          criteriaDescription: badge.criteriaDescription,
          pointsBonus: badge.pointsBonus,
          earned: earnedAt !== null,
          earnedAt,
          currentProgress: progress,
          targetProgress: badge.criteriaTarget,
        };
      });

      return {
        summary: {
          earnedCount: items.filter((b) => b.earned).length,
          totalCount: items.length,
        },
        badges: items,
      };
    },

    async getRanking(currentUserId): Promise<RankingOverview> {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          avatarName: true,
          createdAt: true,
          preferences: {
            select: { hideFromRanking: true },
          },
          pointLedger: {
            select: { points: true },
          },
          pillReads: {
            select: { pillId: true },
          },
          pillQuizAttempts: {
            where: { passed: true },
            select: { pillId: true },
          },
          knowledgeBadges: {
            select: { id: true },
          },
          hierarchyHistory: {
            select: { level: true },
          },
        },
      });

      const currentUserRecord = users.find((u) => u.id === currentUserId);
      const currentUserHidden = currentUserRecord?.preferences?.hideFromRanking ?? false;

      const visibleScored = users
        .filter((u) => !(u.preferences?.hideFromRanking ?? false))
        .map((u) => {
          const points = u.pointLedger.reduce((sum, p) => sum + p.points, 0);
          const pillsRead = new Set(u.pillReads.map((r) => r.pillId)).size;
          const quizzesPassed = new Set(u.pillQuizAttempts.map((a) => a.pillId)).size;
          const badgesCount = u.knowledgeBadges.length;

          const achievedOrders = u.hierarchyHistory.map(
            (h) => HIERARCHY_LEVELS.find((l) => l.code === h.level)?.order ?? 1
          );
          const maxOrder = achievedOrders.length > 0 ? Math.max(...achievedOrders) : 1;
          const hierarchy =
            HIERARCHY_LEVELS.find((l) => l.order === maxOrder) ?? HIERARCHY_LEVELS[0]!;

          return {
            userId: u.id,
            avatarName: u.avatarName,
            createdAt: u.createdAt,
            points,
            hierarchyLevel: hierarchy.code,
            hierarchyTitle: hierarchy.title,
            pillsRead,
            quizzesPassed,
            badgesCount,
          };
        })
        .sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          if (b.quizzesPassed !== a.quizzesPassed) return b.quizzesPassed - a.quizzesPassed;
          if (b.pillsRead !== a.pillsRead) return b.pillsRead - a.pillsRead;
          return a.createdAt.getTime() - b.createdAt.getTime();
        });

      const entries = visibleScored.map((item, idx) => ({
        position: idx + 1,
        avatarName: item.avatarName,
        points: item.points,
        hierarchyLevel: item.hierarchyLevel,
        hierarchyTitle: item.hierarchyTitle,
        pillsRead: item.pillsRead,
        quizzesPassed: item.quizzesPassed,
        badgesCount: item.badgesCount,
        isCurrentUser: item.userId === currentUserId,
      }));

      const currentEntry = entries.find((e) => e.isCurrentUser) ?? null;

      return {
        criteriaDescription:
          'Classificação por avatar ordenada por pontos acumulados, quizzes aprovados e pílulas lidas. Participantes que ativam a privacidade ficam ocultas do ranking sem perder pontos ou conquistas.',
        currentUserHidden,
        currentUserPosition: currentEntry?.position ?? null,
        totalVisibleParticipants: entries.length,
        entries,
      };
    },

    async setRankingVisibility(userId, hidden) {
      await prisma.userPreferences.upsert({
        where: { userId },
        create: { userId, hideFromRanking: hidden },
        update: { hideFromRanking: hidden },
      });

      return {
        hidden,
        message: hidden
          ? 'Seu avatar foi ocultado do ranking público.'
          : 'Seu avatar voltou a aparecer no ranking por avatar.',
      };
    },

    async getDashboardSummary(userId): Promise<KnowledgeDashboardSummary> {
      const badgesResult = await this.getBadges(userId);
      const [hierarchy, pills, history] = await Promise.all([
        this.getHierarchyOverview(userId),
        getAllPublishedPillsWithUserState(userId),
        this.getQuizHistory(userId),
      ]);

      const readEvents = await prisma.userPillRead.findMany({
        where: { userId },
        orderBy: { readAt: 'desc' },
        take: 5,
        select: {
          id: true,
          readAt: true,
          pill: { select: { title: true, category: true } },
        },
      });

      const recentHistory = [
        ...readEvents.map((r) => ({
          id: r.id,
          type: 'read' as const,
          title: r.pill.title,
          detail: `Leitura concluída (${KNOWLEDGE_CATEGORY_LABELS[r.pill.category]})`,
          date: r.readAt,
        })),
        ...history.slice(0, 5).map((h) => ({
          id: h.id,
          type: 'quiz' as const,
          title: h.pillTitle,
          detail: h.passed
            ? `Quiz aprovado (${h.scorePercent}%)`
            : `Quiz praticado (${h.scorePercent}%)`,
          date: h.createdAt,
        })),
      ]
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, 6);

      const recentBadges = badgesResult.badges
        .filter((b) => b.earned && b.earnedAt)
        .sort((a, b) => b.earnedAt!.getTime() - a.earnedAt!.getTime())
        .slice(0, 4);

      const recommendedPills = pills.filter((p) => !p.isRead || !p.quizPassed).slice(0, 3);

      return {
        totalPoints: hierarchy.metrics.totalPoints,
        pillsRead: hierarchy.metrics.pillsRead,
        totalPills: pills.length,
        quizzesPassed: hierarchy.metrics.quizzesPassed,
        categoriesExplored: hierarchy.metrics.categoriesExplored,
        totalCategories: Object.keys(KNOWLEDGE_CATEGORY_LABELS).length,
        earnedBadges: badgesResult.summary.earnedCount,
        totalBadges: badgesResult.summary.totalCount,
        hierarchy,
        recentBadges,
        recommendedPills,
        recentHistory,
      };
    },
  };
}
