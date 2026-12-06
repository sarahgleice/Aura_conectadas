export type ContentPublishStatus = 'draft' | 'published' | 'archived';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type LessonActivityType =
  | 'educational_text'
  | 'contextual_scenario'
  | 'multiple_choice'
  | 'decision_scenario'
  | 'interactive_challenge';

export type LessonProgressStatus = 'in_progress' | 'completed';
export type ChallengeCategory =
  | 'between_lines'
  | 'decision_under_pressure'
  | 'security_mission'
  | 'critical_thinking';

export type ChallengeEvaluationOutcome = 'safe_decision' | 'partial_attention' | 'needs_care';
export type PointSourceType =
  | 'lesson_completed'
  | 'challenge_completed'
  | 'badge_earned'
  | 'track_completed';
export type CertificateStatus = 'issued' | 'revoked';

export interface LessonContentBlock {
  type: 'paragraph' | 'highlights' | 'simulation_note';
  title?: string;
  body?: string;
  items?: string[];
}

export interface LessonContentPayload {
  summary: string;
  blocks: LessonContentBlock[];
}

export interface ChallengeFeedback {
  evaluationSummary: string;
  contextExplanation: string;
  identifiedSignals: string[];
  missedSignals: string[];
  associatedRisks: string[];
  protectionAlternatives: string[];
  keyLearning: string;
  recommendedContent: string;
}

export interface LumeTrackSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  objective: string;
  estimatedHours: number;
  orderIndex: number;
  isInstitutionalDemo: boolean;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  hasCertificate: boolean;
}

export interface LumeModuleLessonSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  orderIndex: number;
  estimatedMinutes: number;
  difficulty: DifficultyLevel;
  activityType: LessonActivityType;
  pointsPossible: number;
  progressStatus: 'not_started' | LessonProgressStatus;
  completedAt: Date | null;
}

export interface LumeTrackDetail extends LumeTrackSummary {
  modules: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    orderIndex: number;
    lessons: LumeModuleLessonSummary[];
  }>;
}

export interface LumeChallengePublicOption {
  id: string;
  optionKey: string;
  label: string;
  orderIndex: number;
}

export interface LumeChallengePublic {
  id: string;
  slug: string;
  title: string;
  category: ChallengeCategory;
  isEducationalSimulation: boolean;
  simulationNotice: string;
  context: string;
  prompt: string;
  pointsPossible: number;
  options: LumeChallengePublicOption[];
}

export interface LumeLessonDetail {
  id: string;
  slug: string;
  trackId: string;
  trackTitle: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  description: string;
  learningObjective: string;
  content: LessonContentPayload;
  orderIndex: number;
  estimatedMinutes: number;
  difficulty: DifficultyLevel;
  activityType: LessonActivityType;
  pointsPossible: number;
  completionCriteria: string;
  progressStatus: 'not_started' | LessonProgressStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  challenges: LumeChallengePublic[];
}

export interface LumeAwardedBadgeSummary {
  id: string;
  code: string;
  name: string;
  description: string;
  pointsBonus: number;
  earnedAt: Date;
}

export interface LumeIssuedCertificateSummary {
  id: string;
  trackId: string;
  avatarName: string;
  trackTitle: string;
  estimatedHours: number;
  validationCode: string;
  status: CertificateStatus;
  completedAt: Date;
  issuedAt: Date;
}

export interface SubmitChallengeResult {
  attemptId: string;
  challengeId: string;
  selectedOptionId: string;
  outcome: ChallengeEvaluationOutcome;
  pointsAwarded: number;
  totalUserPoints: number;
  lessonCompleted: boolean;
  newlyEarnedBadges: LumeAwardedBadgeSummary[];
  issuedCertificate: LumeIssuedCertificateSummary | null;
  feedback: ChallengeFeedback;
}

export interface CompleteLessonResult {
  lessonId: string;
  status: LessonProgressStatus;
  pointsAwarded: number;
  totalUserPoints: number;
  completedAt: Date;
  newlyEarnedBadges: LumeAwardedBadgeSummary[];
  issuedCertificate: LumeIssuedCertificateSummary | null;
}

export interface LumeProgressOverview {
  totalPoints: number;
  completedLessons: number;
  totalPublishedLessons: number;
  startedTracks: number;
  activeTracks: number;
  completedTracks: number;
  earnedBadges: number;
  earnedCertificates: number;
  tracks: LumeTrackSummary[];
}

export interface LumeHistoryOverview {
  attempts: Array<{
    id: string;
    challengeId: string;
    challengeTitle: string;
    category: ChallengeCategory;
    selectedOptionId: string;
    selectedOptionLabel: string;
    outcome: ChallengeEvaluationOutcome;
    pointsAwarded: number;
    feedback: ChallengeFeedback;
    createdAt: Date;
  }>;
  pointsLedger: Array<{
    id: string;
    sourceType: PointSourceType;
    sourceId: string;
    points: number;
    description: string;
    createdAt: Date;
  }>;
}

export interface LumeAchievementItem {
  id: string;
  code: string;
  name: string;
  description: string;
  criteriaDescription: string;
  pointsBonus: number;
  earned: boolean;
  earnedAt: Date | null;
}

export interface PublicCertificateValidation {
  valid: boolean;
  validationCode: string;
  status: CertificateStatus;
  avatarName: string;
  trackTitle: string;
  estimatedHours: number;
  completedAt: Date;
  issuedAt: Date;
}

export interface LumeDashboardSummary {
  points: number;
  completedLessons: number;
  activeTracks: number;
  completedTracks: number;
  earnedBadges: number;
  earnedCertificates: number;
  publishedTracksCount: number;
}
