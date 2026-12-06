import type {
  IdentifiedSituationSignal,
  MatchedThreatPattern,
  SituationAnalysisResult,
  ValidatedAttachmentMeta,
} from './situation-analyzer.js';

export type AgentConversationStatus = 'active' | 'closed';
export type AgentMessageRole = 'user' | 'assistant';
export type AgentUrgencyLevel = 'routine' | 'attention' | 'urgent';

export interface UrgencyAssessment {
  level: AgentUrgencyLevel;
  signals: string[];
  disclaimer: string;
}

export interface RecommendedLumeLesson {
  id: string;
  slug: string;
  title: string;
  trackTitle: string;
  reason: string;
}

export interface RecommendedKnowledgePill {
  id: string;
  slug: string;
  title: string;
  category: string;
  reason: string;
}

export interface RecommendedLearningTrack {
  id: string;
  slug: string;
  title: string;
  categoryName: string;
}

export interface AgentStructuredGuidance {
  summary: string;
  immediateActions: string[];
  reflectionQuestions: string[];
  safetyNotes: string[];
  officialChannels: string[];
  simplifiedLanguageApplied: boolean;
}

export interface AgentExecutionMetadata {
  providerName: string;
  providerMode: 'live' | 'simulated';
  model: string;
  isSimulated: boolean;
  simulationNotice: string | null;
  urgency: UrgencyAssessment;
  promptInjectionDetected: boolean;
  recommendedLessons: RecommendedLumeLesson[];
  recommendedPills?: RecommendedKnowledgePill[];
  recommendedTracks?: RecommendedLearningTrack[];
  identifiedSignals?: IdentifiedSituationSignal[];
  matchedThreatPatterns?: MatchedThreatPattern[];
  attachmentMeta?: ValidatedAttachmentMeta | null;
  behavioralRecorded?: boolean;
  externalAiSkippedByConsent?: boolean;
  maskedFieldsCount?: number;
  sourcesUsed?: string[];
  situationAnalysis?: SituationAnalysisResult;
  structuredGuidance: AgentStructuredGuidance;
}

export interface AgentConversationSummary {
  id: string;
  title: string;
  status: AgentConversationStatus;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  messagesCount: number;
}

export interface AgentMessageItem {
  id: string;
  conversationId: string;
  role: AgentMessageRole;
  content: string;
  urgencyLevel: AgentUrgencyLevel;
  metadata: AgentExecutionMetadata | null;
  createdAt: Date;
}

export interface SendMessageAttachmentInput {
  fileName: string;
  mimeType: string;
  dataBase64: string;
}

export interface SendMessageResult {
  conversation: AgentConversationSummary;
  userMessage: AgentMessageItem;
  assistantMessage: AgentMessageItem;
}

export interface AgentModuleAvailability {
  status: 'in_development' | 'available' | 'unavailable';
  providerName: string;
  providerMode: 'live' | 'simulated';
  model: string;
  supportsImageAnalysis: boolean;
  simulationNotice: string | null;
}
