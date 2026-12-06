import { randomUUID } from 'node:crypto';
import type {
  AttentionLevel,
  Prisma,
  PrismaClient,
  ThreatCategory,
  ThreatVerificationStatus,
  UserRole,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { THREAT_CATEGORY_LABELS } from './threats.seed.js';
import type {
  ThreatAuditLogDto,
  ThreatCampaignDto,
  ThreatIndicatorDto,
  ThreatRadarItemDto,
  ThreatRelationDto,
} from './threats.types.js';

function sanitizePii(input: string): string {
  return input
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF REMOVIDO]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL REMOVIDO]')
    .replace(/(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?(?:9?\d{4}[-.\s]?\d{4})/g, '[TELEFONE REMOVIDO]')
    .trim();
}

function normalizeIndicatorValue(indicatorType: string, rawValue: string): string {
  const scrubbed = sanitizePii(rawValue).toLowerCase();
  if (indicatorType === 'url_domain') {
    try {
      const candidate = scrubbed.startsWith('http') ? scrubbed : `https://${scrubbed}`;
      return new URL(candidate).hostname.slice(0, 255);
    } catch {
      return scrubbed.slice(0, 255);
    }
  }
  return scrubbed.slice(0, 255);
}

function slugifyTitle(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  return `${base || 'ameaca'}-${randomUUID().slice(0, 8)}`;
}

function mapRadarItem(row: {
  id: string;
  slug: string;
  title: string;
  category: ThreatCategory;
  attentionLevel: AttentionLevel;
  summary: string;
  howItWorks: string;
  attentionSignals: Prisma.JsonValue;
  howToProtect: Prisma.JsonValue;
  source: string;
  isDemoContent: boolean;
  published: boolean;
  updatedAt: Date;
}): ThreatRadarItemDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    categoryLabel: THREAT_CATEGORY_LABELS[row.category],
    attentionLevel: row.attentionLevel,
    summary: row.summary,
    howItWorks: row.howItWorks,
    attentionSignals: Array.isArray(row.attentionSignals)
      ? (row.attentionSignals as string[])
      : [],
    howToProtect: Array.isArray(row.howToProtect) ? (row.howToProtect as string[]) : [],
    source: row.source,
    isDemoContent: row.isDemoContent,
    published: row.published,
    updatedAt: row.updatedAt,
  };
}

function mapIndicator(row: {
  id: string;
  campaignId: string | null;
  campaign: { title: string } | null;
  indicatorType: string;
  normalizedValue: string;
  category: ThreatCategory;
  verificationStatus: ThreatVerificationStatus;
  attentionLevel: AttentionLevel;
  sourceName: string;
  summary: string;
  isDemo: boolean;
  retentionExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { occurrences: number };
}): ThreatIndicatorDto {
  return {
    id: row.id,
    campaignId: row.campaignId,
    campaignTitle: row.campaign?.title ?? null,
    indicatorType: row.indicatorType,
    normalizedValue: row.normalizedValue,
    category: row.category,
    categoryLabel: THREAT_CATEGORY_LABELS[row.category],
    verificationStatus: row.verificationStatus,
    attentionLevel: row.attentionLevel,
    sourceName: row.sourceName,
    summary: row.summary,
    isDemo: row.isDemo,
    occurrencesCount: row._count.occurrences,
    retentionExpiresAt: row.retentionExpiresAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export interface ThreatsService {
  listRadarItems(filters: {
    category?: ThreatCategory;
    attentionLevel?: AttentionLevel;
    search?: string;
  }): Promise<{ hasDemoContent: boolean; items: ThreatRadarItemDto[] }>;
  getRadarItem(radarId: string): Promise<ThreatRadarItemDto>;
  createRadarItem(
    actor: { id: string; role: UserRole },
    input: {
      title: string;
      category: ThreatCategory;
      attentionLevel: AttentionLevel;
      summary: string;
      howItWorks: string;
      attentionSignals: string[];
      howToProtect: string[];
      source: string;
      isDemoContent: boolean;
      published: boolean;
    }
  ): Promise<ThreatRadarItemDto>;
  updateRadarItem(
    actor: { id: string; role: UserRole },
    radarId: string,
    input: Partial<{
      title: string;
      category: ThreatCategory;
      attentionLevel: AttentionLevel;
      summary: string;
      howItWorks: string;
      attentionSignals: string[];
      howToProtect: string[];
      source: string;
      isDemoContent: boolean;
      published: boolean;
    }>
  ): Promise<ThreatRadarItemDto>;
  getIntelligenceOverview(viewerRole: UserRole): Promise<{
    viewerRole: UserRole;
    isRestrictedBase: boolean;
    governanceNotice: string;
    statusCounts: Array<{ status: ThreatVerificationStatus; count: number }>;
    campaigns: ThreatCampaignDto[];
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
      updatedAt: Date;
    }>;
    correlations: ThreatRelationDto[];
  }>;
  submitThreatReport(
    actor: { id: string; role: UserRole },
    input: {
      indicatorType: string;
      value: string;
      category: ThreatCategory;
      channel: string;
      contextNote: string;
    }
  ): Promise<{
    id: string;
    verificationStatus: ThreatVerificationStatus;
    category: ThreatCategory;
    createdAt: Date;
  }>;
  listRestrictedIndicators(
    actor: { id: string; role: UserRole },
    filters: {
      status?: ThreatVerificationStatus;
      category?: ThreatCategory;
      search?: string;
    }
  ): Promise<ThreatIndicatorDto[]>;
  updateIndicatorStatus(
    actor: { id: string; role: UserRole },
    indicatorId: string,
    input: {
      verificationStatus: ThreatVerificationStatus;
      attentionLevel?: AttentionLevel;
      campaignId?: string | null;
      rationale?: string;
    }
  ): Promise<ThreatIndicatorDto>;
  createCorrelation(
    actor: { id: string; role: UserRole },
    input: {
      fromIndicatorId: string;
      toIndicatorId: string;
      relationType: string;
      rationale: string;
    }
  ): Promise<ThreatRelationDto>;
  listAuditLogs(): Promise<ThreatAuditLogDto[]>;
}

/**
 * Cria o serviço integrado de Inteligência de Ameaças (base restrita e auditada) e Radar de Ameaças.
 */
export function createThreatsService(prisma: PrismaClient): ThreatsService {
  return {
    async listRadarItems(filters) {
      const searchTerm = filters.search?.trim();
      const rows = await prisma.threatRadarItem.findMany({
        where: {
          published: true,
          ...(filters.category ? { category: filters.category } : {}),
          ...(filters.attentionLevel ? { attentionLevel: filters.attentionLevel } : {}),
          ...(searchTerm
            ? {
                OR: [
                  { title: { contains: searchTerm, mode: 'insensitive' } },
                  { summary: { contains: searchTerm, mode: 'insensitive' } },
                  { howItWorks: { contains: searchTerm, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: [{ attentionLevel: 'desc' }, { updatedAt: 'desc' }],
      });

      const items = rows.map(mapRadarItem);
      return {
        hasDemoContent: items.some((i) => i.isDemoContent),
        items,
      };
    },

    async getRadarItem(radarId) {
      const row = await prisma.threatRadarItem.findUnique({
        where: { id: radarId },
      });
      if (!row || !row.published) {
        throw new NotFoundError('Item do Radar de Ameaças não encontrado.');
      }
      return mapRadarItem(row);
    },

    async createRadarItem(actor, input) {
      const created = await prisma.$transaction(async (tx) => {
        const item = await tx.threatRadarItem.create({
          data: {
            slug: slugifyTitle(input.title),
            title: input.title,
            category: input.category,
            attentionLevel: input.attentionLevel,
            summary: input.summary,
            howItWorks: input.howItWorks,
            attentionSignals: input.attentionSignals as Prisma.InputJsonValue,
            howToProtect: input.howToProtect as Prisma.InputJsonValue,
            source: input.source,
            isDemoContent: input.isDemoContent,
            published: input.published,
            updatedById: actor.id,
          },
        });

        await tx.threatAuditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'radar_item_created',
            targetType: 'threat_radar_item',
            targetId: item.id,
            details: { category: item.category, isDemoContent: item.isDemoContent },
          },
        });

        return item;
      });

      return mapRadarItem(created);
    },

    async updateRadarItem(actor, radarId, input) {
      const existing = await prisma.threatRadarItem.findUnique({ where: { id: radarId } });
      if (!existing) {
        throw new NotFoundError('Item do Radar de Ameaças não encontrado.');
      }

      const updated = await prisma.$transaction(async (tx) => {
        const item = await tx.threatRadarItem.update({
          where: { id: radarId },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.category !== undefined ? { category: input.category } : {}),
            ...(input.attentionLevel !== undefined
              ? { attentionLevel: input.attentionLevel }
              : {}),
            ...(input.summary !== undefined ? { summary: input.summary } : {}),
            ...(input.howItWorks !== undefined ? { howItWorks: input.howItWorks } : {}),
            ...(input.attentionSignals !== undefined
              ? { attentionSignals: input.attentionSignals as Prisma.InputJsonValue }
              : {}),
            ...(input.howToProtect !== undefined
              ? { howToProtect: input.howToProtect as Prisma.InputJsonValue }
              : {}),
            ...(input.source !== undefined ? { source: input.source } : {}),
            ...(input.isDemoContent !== undefined ? { isDemoContent: input.isDemoContent } : {}),
            ...(input.published !== undefined ? { published: input.published } : {}),
            updatedById: actor.id,
          },
        });

        await tx.threatAuditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'radar_item_updated',
            targetType: 'threat_radar_item',
            targetId: item.id,
            details: { fields: Object.keys(input) },
          },
        });

        return item;
      });

      return mapRadarItem(updated);
    },

    async getIntelligenceOverview(viewerRole) {
      const [statusGroups, campaignsRaw, corroboratedRaw, relationsRaw] = await Promise.all([
        prisma.threatIndicator.groupBy({
          by: ['verificationStatus'],
          _count: { _all: true },
        }),
        prisma.threatCampaign.findMany({
          where:
            viewerRole === 'participant'
              ? { verificationStatus: { in: ['corroborated', 'verified_authority'] } }
              : undefined,
          orderBy: { updatedAt: 'desc' },
          include: {
            _count: { select: { indicators: true } },
          },
        }),
        prisma.threatIndicator.findMany({
          where: {
            verificationStatus: { in: ['corroborated', 'verified_authority'] },
          },
          orderBy: { updatedAt: 'desc' },
          take: 25,
          include: {
            _count: { select: { occurrences: true } },
          },
        }),
        prisma.threatIndicatorRelation.findMany({
          where:
            viewerRole === 'participant'
              ? {
                  fromIndicator: {
                    verificationStatus: { in: ['corroborated', 'verified_authority'] },
                  },
                  toIndicator: {
                    verificationStatus: { in: ['corroborated', 'verified_authority'] },
                  },
                }
              : undefined,
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            fromIndicator: { select: { normalizedValue: true, indicatorType: true } },
            toIndicator: { select: { normalizedValue: true, indicatorType: true } },
          },
        }),
      ]);

      const countMap = new Map<ThreatVerificationStatus, number>(
        statusGroups.map((g) => [g.verificationStatus, g._count._all])
      );
      const statuses: ThreatVerificationStatus[] = [
        'reported',
        'under_review',
        'corroborated',
        'verified_authority',
        'discarded',
      ];

      return {
        viewerRole,
        isRestrictedBase: true,
        governanceNotice:
          'A base de Inteligência de Ameaças diferencia relatos iniciais de padrões corroborados ou verificados. Denúncias isoladas nunca são publicadas como fato confirmado e dados pessoais são removidos.',
        statusCounts: statuses.map((s) => ({ status: s, count: countMap.get(s) ?? 0 })),
        campaigns: campaignsRaw.map((c) => ({
          id: c.id,
          code: c.code,
          title: c.title,
          category: c.category,
          categoryLabel: THREAT_CATEGORY_LABELS[c.category],
          description: c.description,
          verificationStatus: c.verificationStatus,
          attentionLevel: c.attentionLevel,
          isDemo: c.isDemo,
          indicatorsCount: c._count.indicators,
          updatedAt: c.updatedAt,
        })),
        corroboratedPatterns: corroboratedRaw.map((ind) => ({
          id: ind.id,
          indicatorType: ind.indicatorType,
          category: ind.category,
          categoryLabel: THREAT_CATEGORY_LABELS[ind.category],
          verificationStatus: ind.verificationStatus,
          attentionLevel: ind.attentionLevel,
          summary: ind.summary,
          occurrencesCount: ind._count.occurrences,
          isDemo: ind.isDemo,
          updatedAt: ind.updatedAt,
        })),
        correlations: relationsRaw.map((rel) => ({
          id: rel.id,
          fromIndicatorId: rel.fromIndicatorId,
          fromValue:
            viewerRole === 'participant'
              ? rel.fromIndicator.indicatorType
              : rel.fromIndicator.normalizedValue,
          toIndicatorId: rel.toIndicatorId,
          toValue:
            viewerRole === 'participant'
              ? rel.toIndicator.indicatorType
              : rel.toIndicator.normalizedValue,
          relationType: rel.relationType,
          rationale: rel.rationale,
          createdAt: rel.createdAt,
        })),
      };
    },

    async submitThreatReport(actor, input) {
      const normalizedValue = normalizeIndicatorValue(input.indicatorType, input.value);
      const cleanNote = sanitizePii(input.contextNote);
      const retentionExpiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);

      const result = await prisma.$transaction(async (tx) => {
        let indicator = await tx.threatIndicator.findFirst({
          where: {
            indicatorType: input.indicatorType,
            normalizedValue,
          },
        });

        if (!indicator) {
          indicator = await tx.threatIndicator.create({
            data: {
              submittedById: actor.id,
              indicatorType: input.indicatorType,
              normalizedValue,
              category: input.category,
              verificationStatus: 'reported',
              attentionLevel: 'moderate',
              sourceName: 'Relato inicial de participante (sanitizado)',
              summary: cleanNote.slice(0, 240),
              isDemo: false,
              retentionExpiresAt,
            },
          });
        }

        await tx.threatOccurrence.create({
          data: {
            indicatorId: indicator.id,
            reporterId: actor.id,
            category: input.category,
            channel: sanitizePii(input.channel).slice(0, 80),
            contextNote: cleanNote.slice(0, 600),
            isDemo: false,
          },
        });

        await tx.threatAuditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'threat_occurrence_reported',
            targetType: 'threat_indicator',
            targetId: indicator.id,
            details: {
              category: input.category,
              verificationStatus: indicator.verificationStatus,
            },
          },
        });

        return indicator;
      });

      return {
        id: result.id,
        verificationStatus: result.verificationStatus,
        category: result.category,
        createdAt: result.createdAt,
      };
    },

    async listRestrictedIndicators(actor, filters) {
      const search = filters.search?.trim();
      const indicators = await prisma.threatIndicator.findMany({
        where: {
          ...(filters.status ? { verificationStatus: filters.status } : {}),
          ...(filters.category ? { category: filters.category } : {}),
          ...(search
            ? {
                OR: [
                  { normalizedValue: { contains: search, mode: 'insensitive' } },
                  { summary: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: { updatedAt: 'desc' },
        take: 100,
        include: {
          campaign: { select: { title: true } },
          _count: { select: { occurrences: true } },
        },
      });

      await prisma.threatAuditLog.create({
        data: {
          actorId: actor.id,
          actorRole: actor.role,
          action: 'restricted_indicators_queried',
          targetType: 'threat_indicator',
          details: { count: indicators.length, statusFilter: filters.status ?? null },
        },
      });

      return indicators.map(mapIndicator);
    },

    async updateIndicatorStatus(actor, indicatorId, input) {
      const existing = await prisma.threatIndicator.findUnique({
        where: { id: indicatorId },
      });

      if (!existing) {
        throw new NotFoundError('Indicador não encontrado.');
      }

      const updated = await prisma.$transaction(async (tx) => {
        const ind = await tx.threatIndicator.update({
          where: { id: indicatorId },
          data: {
            verificationStatus: input.verificationStatus,
            ...(input.attentionLevel !== undefined
              ? { attentionLevel: input.attentionLevel }
              : {}),
            ...(input.campaignId !== undefined ? { campaignId: input.campaignId } : {}),
          },
          include: {
            campaign: { select: { title: true } },
            _count: { select: { occurrences: true } },
          },
        });

        await tx.threatAuditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'indicator_status_updated',
            targetType: 'threat_indicator',
            targetId: ind.id,
            details: {
              previousStatus: existing.verificationStatus,
              newStatus: ind.verificationStatus,
              rationale: input.rationale ?? null,
            },
          },
        });

        return ind;
      });

      return mapIndicator(updated);
    },

    async createCorrelation(actor, input) {
      if (input.fromIndicatorId === input.toIndicatorId) {
        throw new BadRequestError('Selecione dois indicadores diferentes para correlacionar.');
      }

      const [fromInd, toInd] = await Promise.all([
        prisma.threatIndicator.findUnique({ where: { id: input.fromIndicatorId } }),
        prisma.threatIndicator.findUnique({ where: { id: input.toIndicatorId } }),
      ]);

      if (!fromInd || !toInd) {
        throw new NotFoundError('Um ou ambos os indicadores não foram encontrados.');
      }

      const relation = await prisma.$transaction(async (tx) => {
        const created = await tx.threatIndicatorRelation.upsert({
          where: {
            fromIndicatorId_toIndicatorId_relationType: {
              fromIndicatorId: input.fromIndicatorId,
              toIndicatorId: input.toIndicatorId,
              relationType: input.relationType,
            },
          },
          create: {
            fromIndicatorId: input.fromIndicatorId,
            toIndicatorId: input.toIndicatorId,
            relationType: input.relationType,
            rationale: input.rationale,
          },
          update: {
            rationale: input.rationale,
          },
          include: {
            fromIndicator: { select: { normalizedValue: true } },
            toIndicator: { select: { normalizedValue: true } },
          },
        });

        await tx.threatAuditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'indicator_correlation_created',
            targetType: 'threat_indicator_relation',
            targetId: created.id,
            details: {
              fromIndicatorId: input.fromIndicatorId,
              toIndicatorId: input.toIndicatorId,
              relationType: input.relationType,
            },
          },
        });

        return created;
      });

      return {
        id: relation.id,
        fromIndicatorId: relation.fromIndicatorId,
        fromValue: relation.fromIndicator.normalizedValue,
        toIndicatorId: relation.toIndicatorId,
        toValue: relation.toIndicator.normalizedValue,
        relationType: relation.relationType,
        rationale: relation.rationale,
        createdAt: relation.createdAt,
      };
    },

    async listAuditLogs() {
      const logs = await prisma.threatAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      return logs.map((l) => ({
        id: l.id,
        actorRole: l.actorRole,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        details: (l.details as Record<string, unknown> | null) ?? null,
        createdAt: l.createdAt,
      }));
    },
  };
}
