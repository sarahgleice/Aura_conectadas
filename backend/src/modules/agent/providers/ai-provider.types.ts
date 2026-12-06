import type { AttentionLevel } from '@prisma/client';
import type { UserPreferencesData } from '../../preferences/preferences.types.js';
import type {
  AgentExecutionMetadata,
  AgentMessageRole,
  AgentStructuredGuidance,
  RecommendedKnowledgePill,
  RecommendedLumeLesson,
  UrgencyAssessment,
} from '../agent.types.js';
import type {
  MatchedThreatPattern,
  SituationAnalysisResult,
  ValidatedImageAttachment,
} from '../situation-analyzer.js';

export interface AIProviderHistoryMessage {
  role: AgentMessageRole;
  content: string;
}

export interface AIProviderGenerateInput {
  systemInstructions: string;
  history: AIProviderHistoryMessage[];
  userMessage: string;
  preferences: UserPreferencesData;
  urgency: UrgencyAssessment;
  promptInjectionDetected: boolean;
  recommendedLessons: RecommendedLumeLesson[];
  recommendedPills?: RecommendedKnowledgePill[];
  situationAnalysis?: SituationAnalysisResult;
  matchedThreatPatterns?: MatchedThreatPattern[];
  attachment?: ValidatedImageAttachment | null;
  knowledgeContext?: string;
}

export interface AIProviderGenerateOutput {
  replyText: string;
  structuredGuidance: AgentStructuredGuidance;
  suggestedPillSlugs?: string[];
  metadata: Omit<
    AgentExecutionMetadata,
    | 'urgency'
    | 'promptInjectionDetected'
    | 'recommendedLessons'
    | 'recommendedPills'
    | 'identifiedSignals'
    | 'matchedThreatPatterns'
    | 'attachmentMeta'
    | 'behavioralRecorded'
    | 'situationAnalysis'
    | 'structuredGuidance'
  >;
}

export interface AIProviderSituationInput {
  situationText: string;
  attachment?: ValidatedImageAttachment | null;
  knowledgeContext: string;
  availablePillSlugs: string[];
  deterministicBaseline: SituationAnalysisResult;
}

export interface AIProviderSituationOutput {
  aiSummary: string;
  imageInterpretation: string | null;
  additionalSignals: Array<{
    code: string;
    label: string;
    whyItMatters: string;
  }>;
  suggestedCategoryCodes: string[];
  practicalActions: string[];
  recommendedPillSlugs: string[];
  attentionLevelHint: AttentionLevel;
  recommendProtectionCenter: boolean;
  providerName: string;
  model: string;
}

/**
 * Contrato desacoplado para provedores de IA (texto e visão multimodal) da AURA.
 */
export interface AIProvider {
  readonly name: string;
  readonly mode: 'live' | 'simulated';
  readonly model?: string;
  isAvailable(): boolean;
  generateReply(input: AIProviderGenerateInput): Promise<AIProviderGenerateOutput>;
  analyzeSituation?(input: AIProviderSituationInput): Promise<AIProviderSituationOutput>;
}
