import type {
  AttentionLevel,
  ThreatCategory,
  ThreatVerificationStatus,
  UserRole,
} from '@prisma/client';

export interface ThreatRadarItemDto {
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
  updatedAt: Date;
}

export interface ThreatCampaignDto {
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
  updatedAt: Date;
}

export interface ThreatIndicatorDto {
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
  retentionExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ThreatRelationDto {
  id: string;
  fromIndicatorId: string;
  fromValue: string;
  toIndicatorId: string;
  toValue: string;
  relationType: string;
  rationale: string;
  createdAt: Date;
}

export interface ThreatAuditLogDto {
  id: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string | null;
  details: Record<string, unknown> | null;
  createdAt: Date;
}
