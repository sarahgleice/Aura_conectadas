export type KnowledgeCategory =
  | 'seguranca_digital'
  | 'golpes_e_fraudes'
  | 'manipulacao_e_coercao'
  | 'violencia_psicologica_e_emocional'
  | 'violencia_sexual_digital'
  | 'privacidade_e_protecao_de_dados'
  | 'direitos_digitais_e_lgpd'
  | 'ia_e_pensamento_critico'
  | 'autonomia_tecnologica'
  | 'trabalho_renda_e_tecnologia';

export type HierarchyLevelCode =
  | 'exploradora'
  | 'investigadora'
  | 'estrategista'
  | 'autonoma';

export type KnowledgeBadgeCategory =
  | 'descoberta'
  | 'consistencia'
  | 'seguranca_digital'
  | 'pensamento_critico'
  | 'comunidade'
  | 'autonomia_tecnologica';

export interface PillContentSection {
  heading: string;
  body: string;
}

export interface PillContentPayload {
  summary: string;
  sections: PillContentSection[];
}

export interface QuizQuestionOptionStored {
  key: 'A' | 'B' | 'C';
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface QuizQuestionOptionPublic {
  key: 'A' | 'B' | 'C';
  label: string;
}

export type EditorialFormat =
  | 'artigo'
  | 'reflexao'
  | 'historia'
  | 'pergunta_provocadora'
  | 'guia_pratico'
  | 'lista_educativa'
  | 'mitos_e_verdades'
  | 'analise_digital'
  | 'conscientizacao'
  | 'entrevista_relato'
  | 'serie';

export interface KnowledgePillSummary {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description: string;
  category: KnowledgeCategory;
  categoryLabel: string;
  editorialFormat?: EditorialFormat;
  editorialFormatLabel?: string;
  editorialCategory?: { id: string; slug: string; name: string } | null;
  imageUrl: string | null;
  estimatedReadMinutes: number;
  featured?: boolean;
  quizOptional?: boolean;
  authorName?: string;
  publishedAt?: Date | null;
  isDemoContent: boolean;
  isRead: boolean;
  readAt: Date | null;
  isFavorite?: boolean;
  quizPassed: boolean;
  bestScorePercent: number | null;
}

export interface KnowledgePillDetail extends KnowledgePillSummary {
  content: PillContentPayload;
  attentionSignals: string[];
  everydayExamples: string[];
  practicalGuidance: string[];
  highlights?: string[];
  reflectionQuestion?: string | null;
  practicalSituation?: string | null;
  practicalAction?: string | null;
  references: string[];
  privateReflection?: string | null;
  usefulVote?: boolean | null;
  readProgressPercent?: number;
  relatedTrack?: { id: string; slug: string; title: string; categoryName: string } | null;
  recommendedCourses?: Array<{
    id: string;
    title: string;
    platformName: string;
    pricingLabel: string;
    officialUrl: string;
  }>;
  questions: Array<{
    id: string;
    questionKey: string;
    orderIndex: number;
    prompt: string;
    options: QuizQuestionOptionPublic[];
  }>;
  relatedPills: KnowledgePillSummary[];
}

export interface QuizQuestionFeedbackItem {
  questionId: string;
  questionKey: string;
  prompt: string;
  selectedOptionKey: 'A' | 'B' | 'C';
  isCorrect: boolean;
  feedback: string;
}

export interface KnowledgeBadgeItem {
  id: string;
  code: string;
  name: string;
  category: KnowledgeBadgeCategory;
  categoryLabel: string;
  description: string;
  criteriaDescription: string;
  pointsBonus: number;
  earned: boolean;
  earnedAt: Date | null;
  currentProgress: number;
  targetProgress: number;
}

export interface HierarchyLevelInfo {
  code: HierarchyLevelCode;
  order: number;
  title: string;
  description: string;
  criteriaSummary: string;
  competencies: string[];
  minPillsRead: number;
  minQuizzesPassed: number;
  minCategoriesExplored: number;
}

export interface HierarchyOverview {
  currentLevel: HierarchyLevelInfo;
  nextLevel: HierarchyLevelInfo | null;
  progressPercentToNext: number;
  metrics: {
    pillsRead: number;
    quizzesPassed: number;
    categoriesExplored: number;
    totalPoints: number;
  };
  nextCriteriaBreakdown: Array<{
    label: string;
    current: number;
    target: number;
    met: boolean;
  }>;
  competencyFeedback: string;
  levels: Array<HierarchyLevelInfo & { achieved: boolean; achievedAt: Date | null }>;
  history: Array<{
    level: HierarchyLevelCode;
    title: string;
    achievedAt: Date;
    reason: string;
  }>;
}

export interface AdaptiveLearningRecommendation {
  tier: 'advance' | 'reinforce' | 'mentoria' | 'guided';
  headline: string;
  guidance: string;
  recommendMentoria: boolean;
  recommendedActionPath: string;
}

export interface QuizSubmitResult {
  attemptId: string;
  pillId: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  passed: boolean;
  pointsAwarded: number;
  totalUserPoints: number;
  reviewRecommendation: string | null;
  adaptiveRecommendation: AdaptiveLearningRecommendation;
  questionFeedback: QuizQuestionFeedbackItem[];
  newlyEarnedBadges: KnowledgeBadgeItem[];
  currentHierarchy: HierarchyLevelInfo;
}

export interface MarkReadResult {
  pillId: string;
  readAt: Date;
  pointsAwarded: number;
  totalUserPoints: number;
  newlyEarnedBadges: KnowledgeBadgeItem[];
  currentHierarchy: HierarchyLevelInfo;
}

export interface RankingEntry {
  position: number;
  avatarName: string;
  points: number;
  hierarchyLevel: HierarchyLevelCode;
  hierarchyTitle: string;
  pillsRead: number;
  quizzesPassed: number;
  badgesCount: number;
  isCurrentUser: boolean;
}

export interface RankingOverview {
  criteriaDescription: string;
  currentUserHidden: boolean;
  currentUserPosition: number | null;
  totalVisibleParticipants: number;
  entries: RankingEntry[];
}

export interface KnowledgeDashboardSummary {
  totalPoints: number;
  pillsRead: number;
  totalPills: number;
  quizzesPassed: number;
  categoriesExplored: number;
  totalCategories: number;
  earnedBadges: number;
  totalBadges: number;
  hierarchy: HierarchyOverview;
  recentBadges: KnowledgeBadgeItem[];
  recommendedPills: KnowledgePillSummary[];
  recentHistory: Array<{
    id: string;
    type: 'read' | 'quiz';
    title: string;
    detail: string;
    date: Date;
  }>;
}
