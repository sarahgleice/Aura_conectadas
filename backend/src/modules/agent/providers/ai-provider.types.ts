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
}

export interface AIProviderGenerateOutput {
  replyText: string;
  structuredGuidance: AgentStructuredGuidance;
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

/**
 * Contrato desacoplado para provedores de IA do Agente AURA.
 */
export interface AIProvider {
  readonly name: string;
  readonly mode: 'live' | 'simulated';
  isAvailable(): boolean;
  generateReply(input: AIProviderGenerateInput): Promise<AIProviderGenerateOutput>;
}
