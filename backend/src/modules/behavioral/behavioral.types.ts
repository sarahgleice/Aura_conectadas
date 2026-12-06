import type { AttentionLevel, BehavioralEventSource, BehavioralPatternCode } from '@prisma/client';

export interface BehavioralPatternCatalogItem {
  code: BehavioralPatternCode;
  label: string;
  description: string;
  relatedPillSlugs: string[];
}

export interface BehavioralConsentDto {
  consented: boolean;
  consentedAt: Date | null;
  revokedAt: Date | null;
  trackAgentInteractions: boolean;
  trackSafetyChecks: boolean;
  trackLearningProgress: boolean;
  updatedAt: Date | null;
}

export interface BehavioralEventItem {
  id: string;
  sourceType: BehavioralEventSource;
  sourceRefId: string | null;
  patternCode: BehavioralPatternCode;
  patternLabel: string;
  severity: AttentionLevel;
  contextSummary: string;
  isDemo: boolean;
  createdAt: Date;
}

export interface BehavioralPatternSummary {
  patternCode: BehavioralPatternCode;
  label: string;
  occurrences: number;
  highestSeverity: AttentionLevel;
  lastObservedAt: Date;
}

export interface BehavioralCompetencyScore {
  area: string;
  levelPercent: number;
  evidenceSummary: string;
}

export interface BehavioralAssessmentDto {
  id: string;
  summary: string;
  identifiedPatterns: string[];
  recommendations: string[];
  competencyScores: BehavioralCompetencyScore[];
  recommendedPillSlugs: string[];
  limitationsNotice: string;
  createdAt: Date;
}

export interface RelatedPillRef {
  id: string;
  slug: string;
  title: string;
  category: string;
}

export interface BehavioralOverviewResponse {
  howItWorks: {
    purpose: string;
    onlyInternalInteractions: string;
    neverDoes: string[];
    limitationsNotice: string;
  };
  consent: BehavioralConsentDto;
  patternCatalog: BehavioralPatternCatalogItem[];
  identifiedPatterns: BehavioralPatternSummary[];
  events: BehavioralEventItem[];
  assessments: BehavioralAssessmentDto[];
  competencyEvolution: BehavioralCompetencyScore[];
  recommendations: string[];
  recommendedPills: RelatedPillRef[];
}
