export type UserRole = 'participant' | 'analyst' | 'admin';

export interface PublicUser {
  id: string;
  avatarName: string;
  role?: UserRole;
  createdAt: string;
  updatedAt?: string;
}

export interface UserPreferences {
  fontSize: 'small' | 'medium' | 'large' | 'extra_large';
  contrastMode: 'normal' | 'high';
  reducedMotion: boolean;
  lineSpacing: 'normal' | 'relaxed' | 'expanded';
  letterSpacing: 'normal' | 'increased';
  simplifiedLanguage: boolean;
  captionsEnabled: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigation: boolean;
  hideFromRanking?: boolean;
  updatedAt: string;
}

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

export interface KnowledgePillSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: KnowledgeCategory;
  categoryLabel: string;
  imageUrl: string | null;
  estimatedReadMinutes: number;
  isDemoContent: boolean;
  isRead: boolean;
  readAt: string | null;
  quizPassed: boolean;
  bestScorePercent: number | null;
}

export interface KnowledgePillDetail extends KnowledgePillSummary {
  content: {
    summary: string;
    sections: Array<{ heading: string; body: string }>;
  };
  attentionSignals: string[];
  everydayExamples: string[];
  practicalGuidance: string[];
  references: string[];
  questions: Array<{
    id: string;
    questionKey: string;
    orderIndex: number;
    prompt: string;
    options: Array<{ key: 'A' | 'B' | 'C'; label: string }>;
  }>;
  relatedPills: KnowledgePillSummary[];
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
  adaptiveRecommendation?: {
    tier: 'advance' | 'reinforce' | 'mentoria' | 'guided';
    headline: string;
    guidance: string;
    recommendMentoria: boolean;
    recommendedActionPath: string;
  };
  questionFeedback: Array<{
    questionId: string;
    questionKey: string;
    prompt: string;
    selectedOptionKey: 'A' | 'B' | 'C';
    isCorrect: boolean;
    feedback: string;
  }>;
  newlyEarnedBadges: KnowledgeBadgeItem[];
  currentHierarchy: HierarchyLevelInfo;
}

export interface KnowledgeBadgeItem {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryLabel: string;
  description: string;
  criteriaDescription: string;
  pointsBonus: number;
  earned: boolean;
  earnedAt: string | null;
  currentProgress: number;
  targetProgress: number;
}

export interface HierarchyLevelInfo {
  code: 'exploradora' | 'investigadora' | 'estrategista' | 'autonoma';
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
  levels: Array<HierarchyLevelInfo & { achieved: boolean; achievedAt: string | null }>;
  history: Array<{
    level: string;
    title: string;
    achievedAt: string;
    reason: string;
  }>;
}

export interface RankingOverview {
  criteriaDescription: string;
  currentUserHidden: boolean;
  currentUserPosition: number | null;
  totalVisibleParticipants: number;
  entries: Array<{
    position: number;
    avatarName: string;
    points: number;
    hierarchyLevel: string;
    hierarchyTitle: string;
    pillsRead: number;
    quizzesPassed: number;
    badgesCount: number;
    isCurrentUser: boolean;
  }>;
}

export interface DashboardData {
  greeting: string;
  profile: PublicUser;
  preferences: UserPreferences;
  hierarchy: HierarchyOverview;
  progress: {
    points: number;
    pillsRead: number;
    totalPills: number;
    quizzesPassed: number;
    categoriesExplored: number;
    totalCategories: number;
    earnedBadges: number;
    totalBadges: number;
  };
  recentBadges: KnowledgeBadgeItem[];
  recommendedPills: KnowledgePillSummary[];
  recentHistory: Array<{
    id: string;
    type: 'read' | 'quiz';
    title: string;
    detail: string;
    date: string;
  }>;
  alerts: Array<{
    id: string;
    title: string;
    description: string;
    severity: 'info' | 'attention';
    actionPath: string;
  }>;
  moduleStatusLegend: Record<string, string>;
  modules: Array<{
    key: string;
    name: string;
    description: string;
    path: string;
    status: 'planned' | 'in_development' | 'available' | 'unavailable';
    metrics: { itemsCount: number; pendingAlertsCount: number };
  }>;
}

export type AttentionLevel = 'low' | 'moderate' | 'high' | 'urgent';

export interface IdentifiedSituationSignal {
  code: string;
  label: string;
  patternCode: string;
  whyItMatters: string;
}

export interface RecommendedPillRef {
  id: string;
  slug: string;
  title: string;
  category: string;
  reason?: string;
}

export interface DemoSafetyScenario {
  code: string;
  title: string;
  categoryLabel: string;
  sampleText: string;
  isDemoScenario: true;
}

export interface AgentConversationSummary {
  id: string;
  title: string;
  status: 'active' | 'closed';
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messagesCount: number;
}

export interface AgentMessageItem {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  urgencyLevel: 'routine' | 'attention' | 'urgent';
  metadata: {
    providerName: string;
    providerMode: 'live' | 'simulated';
    isSimulated: boolean;
    simulationNotice: string | null;
    urgency: {
      level: 'routine' | 'attention' | 'urgent';
      signals: string[];
      disclaimer: string;
    };
    recommendedPills?: RecommendedPillRef[];
    identifiedSignals?: IdentifiedSituationSignal[];
    matchedThreatPatterns?: Array<{
      indicatorId: string;
      indicatorType: string;
      category: string;
      verificationStatus: 'corroborated' | 'verified_authority';
      attentionLevel: AttentionLevel;
      summary: string;
      campaignTitle: string | null;
    }>;
    attachmentMeta?: {
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    } | null;
    behavioralRecorded?: boolean;
    externalAiSkippedByConsent?: boolean;
    maskedFieldsCount?: number;
    sourcesUsed?: string[];
    situationAnalysis?: {
      attentionLevel: AttentionLevel;
      detectedCategories?: Array<{ code: string; label: string }>;
      recommendProtectionCenter?: boolean;
      limitationsNotice: string;
    };
    structuredGuidance: {
      summary: string;
      immediateActions: string[];
      reflectionQuestions: string[];
      safetyNotes: string[];
      officialChannels: string[];
      simplifiedLanguageApplied: boolean;
    };
  } | null;
  createdAt: string;
}

export interface AgentStatusResponse {
  status: 'in_development' | 'available' | 'unavailable';
  providerName: string;
  providerMode: 'live' | 'simulated';
  model: string;
  supportsImageAnalysis: boolean;
  simulationNotice: string | null;
}

export interface BehavioralOverviewResponse {
  howItWorks: {
    purpose: string;
    onlyInternalInteractions: string;
    neverDoes: string[];
    limitationsNotice: string;
  };
  consent: {
    consented: boolean;
    consentedAt: string | null;
    revokedAt: string | null;
    trackAgentInteractions: boolean;
    trackSafetyChecks: boolean;
    trackLearningProgress: boolean;
    updatedAt: string | null;
  };
  patternCatalog: Array<{
    code: string;
    label: string;
    description: string;
    relatedPillSlugs: string[];
  }>;
  identifiedPatterns: Array<{
    patternCode: string;
    label: string;
    occurrences: number;
    highestSeverity: AttentionLevel;
    lastObservedAt: string;
  }>;
  events: Array<{
    id: string;
    sourceType: string;
    patternCode: string;
    patternLabel: string;
    severity: AttentionLevel;
    contextSummary: string;
    isDemo: boolean;
    createdAt: string;
  }>;
  assessments: Array<{
    id: string;
    summary: string;
    identifiedPatterns: string[];
    recommendations: string[];
    competencyScores: Array<{ area: string; levelPercent: number; evidenceSummary: string }>;
    limitationsNotice: string;
    createdAt: string;
  }>;
  competencyEvolution: Array<{
    area: string;
    levelPercent: number;
    evidenceSummary: string;
  }>;
  recommendations: string[];
  recommendedPills: RecommendedPillRef[];
}

export type ThreatCategory =
  | 'phishing_link'
  | 'fake_support'
  | 'financial_scam'
  | 'credential_theft'
  | 'extortion_sextortion'
  | 'impersonation'
  | 'malicious_app'
  | 'social_engineering';

export type ThreatVerificationStatus =
  | 'reported'
  | 'under_review'
  | 'corroborated'
  | 'verified_authority'
  | 'discarded';

export interface ThreatRadarItem {
  id: string;
  slug: string;
  title: string;
  category: ThreatCategory;
  categoryLabel: string;
  attentionLevel: AttentionLevel;
  summary: string;
  howItWorks: string;
  attentionSignals: string[];
  howToProtect: string[];
  source: string;
  isDemoContent: boolean;
  published: boolean;
  updatedAt: string;
}

export interface ThreatIntelligenceOverview {
  viewerRole: UserRole;
  isRestrictedBase: boolean;
  governanceNotice: string;
  statusCounts: Array<{ status: ThreatVerificationStatus; count: number }>;
  campaigns: Array<{
    id: string;
    code: string;
    title: string;
    category: ThreatCategory;
    categoryLabel: string;
    description: string;
    verificationStatus: ThreatVerificationStatus;
    attentionLevel: AttentionLevel;
    isDemo: boolean;
    indicatorsCount: number;
    updatedAt: string;
  }>;
  corroboratedPatterns: Array<{
    id: string;
    indicatorType: string;
    category: ThreatCategory;
    categoryLabel: string;
    verificationStatus: ThreatVerificationStatus;
    attentionLevel: AttentionLevel;
    summary: string;
    occurrencesCount: number;
    isDemo: boolean;
    updatedAt: string;
  }>;
  correlations: Array<{
    id: string;
    fromIndicatorId: string;
    fromValue: string;
    toIndicatorId: string;
    toValue: string;
    relationType: string;
    rationale: string;
    createdAt: string;
  }>;
}

export interface ThreatIndicatorRestricted {
  id: string;
  campaignId: string | null;
  campaignTitle: string | null;
  indicatorType: string;
  normalizedValue: string;
  category: ThreatCategory;
  categoryLabel: string;
  verificationStatus: ThreatVerificationStatus;
  attentionLevel: AttentionLevel;
  sourceName: string;
  summary: string;
  isDemo: boolean;
  occurrencesCount: number;
  retentionExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SocialOverviewResponse {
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
  frequentQuestions: Array<{
    question: string;
    guidanceSummary: string;
    relatedPillSlug: string;
  }>;
  recommendedExistingPills: RecommendedPillRef[];
  suggestedNewPills: Array<{
    proposedTitle: string;
    categoryLabel: string;
    rationale: string;
    priority: 'alta' | 'media';
  }>;
}

export interface SafetyCheckItem {
  id: string;
  inputType: string;
  scenarioCode: string | null;
  situationPreview: string;
  attentionLevel: AttentionLevel;
  detectedCategories?: Array<{ code: string; label: string }>;
  recommendProtectionCenter?: boolean;
  signals: IdentifiedSituationSignal[];
  practicalActions: string[];
  recommendedPills: RecommendedPillRef[];
  matchedThreatPatterns: Array<{
    indicatorId: string;
    category: string;
    verificationStatus: 'corroborated' | 'verified_authority';
    summary: string;
  }>;
  attachmentMeta: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    sha256: string;
  } | null;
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
  createdAt: string;
}

export interface RemindersOverviewResponse {
  deliveryLimitationNotice: string;
  preferences: {
    morningEnabled: boolean;
    morningTime: string;
    afternoonEnabled: boolean;
    afternoonTime: string;
    eveningEnabled: boolean;
    eveningTime: string;
    frequency: 'daily' | 'weekdays' | 'three_times_week' | 'weekly';
    quietHoursStart: string;
    quietHoursEnd: string;
    paused: boolean;
    updatedAt: string;
  };
  unreadCount: number;
  logs: Array<{
    id: string;
    period: 'morning' | 'afternoon' | 'evening';
    title: string;
    message: string;
    actionTip: string;
    scheduledFor: string;
    viewedAt: string | null;
    deliveryChannel: string;
    createdAt: string;
  }>;
}

export type ForumCategory =
  | 'duvidas_seguranca'
  | 'troca_experiencias'
  | 'apoio_emocional'
  | 'privacidade'
  | 'direitos_digitais'
  | 'acessibilidade';

export interface ForumPostItem {
  id: string;
  category: ForumCategory;
  categoryLabel: string;
  authorAvatar: string;
  isMine: boolean;
  title: string;
  content: string;
  moderationStatus: string;
  isDemo: boolean;
  commentsCount: number;
  comments: Array<{
    id: string;
    postId: string;
    authorAvatar: string;
    isMine: boolean;
    content: string;
    isDemo: boolean;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ProtectionGuidesResponse {
  emergencyDisclaimer: string;
  officialChannels: Array<{
    code: string;
    name: string;
    contact: string;
    description: string;
    availability: string;
    whenToUse: string;
  }>;
  guides: Array<{
    code: string;
    title: string;
    urgencyTag: 'urgente' | 'preventivo' | 'orientacao';
    summary: string;
    steps: string[];
    whatNotToDo: string[];
  }>;
}
