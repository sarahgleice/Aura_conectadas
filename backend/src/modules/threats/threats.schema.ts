import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const threatCategorySchema = z.enum([
  'phishing_link',
  'fake_support',
  'financial_scam',
  'credential_theft',
  'extortion_sextortion',
  'impersonation',
  'malicious_app',
  'social_engineering',
]);

export const threatVerificationStatusSchema = z.enum([
  'reported',
  'under_review',
  'corroborated',
  'verified_authority',
  'discarded',
]);

export const attentionLevelSchema = z.enum(['low', 'moderate', 'high', 'urgent']);

export const radarListQuerySchema = z.object({
  category: threatCategorySchema.optional(),
  attentionLevel: attentionLevelSchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export const radarIdParamsSchema = z.object({
  radarId: z.string().uuid('Identificador de ameaça inválido.'),
});

export const indicatorIdParamsSchema = z.object({
  indicatorId: z.string().uuid('Identificador de indicador inválido.'),
});

export const createRadarItemBodySchema = z
  .object({
    title: z.string().trim().min(5).max(160),
    category: threatCategorySchema,
    attentionLevel: attentionLevelSchema,
    summary: z.string().trim().min(10).max(800),
    howItWorks: z.string().trim().min(10).max(1500),
    attentionSignals: z.array(z.string().trim().min(3).max(300)).min(1).max(8),
    howToProtect: z.array(z.string().trim().min(3).max(300)).min(1).max(8),
    source: z.string().trim().min(3).max(160),
    isDemoContent: z.boolean().default(true),
    published: z.boolean().default(true),
  })
  .strict();

export const updateRadarItemBodySchema = createRadarItemBodySchema
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const submitThreatReportBodySchema = z
  .object({
    indicatorType: z.enum(['url_domain', 'channel_handle', 'message_pattern', 'payment_pattern']),
    value: z.string().trim().min(4).max(255),
    category: threatCategorySchema,
    channel: z.string().trim().min(2).max(80),
    contextNote: z.string().trim().min(10).max(600),
  })
  .strict();

export const listIndicatorsQuerySchema = z.object({
  status: threatVerificationStatusSchema.optional(),
  category: threatCategorySchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export const updateIndicatorStatusBodySchema = z
  .object({
    verificationStatus: threatVerificationStatusSchema,
    attentionLevel: attentionLevelSchema.optional(),
    campaignId: z.string().uuid().nullable().optional(),
    rationale: z.string().trim().min(4).max(300).optional(),
  })
  .strict();

export const createCorrelationBodySchema = z
  .object({
    fromIndicatorId: z.string().uuid(),
    toIndicatorId: z.string().uuid(),
    relationType: z.string().trim().min(3).max(60),
    rationale: z.string().trim().min(6).max(300),
  })
  .strict();

export const threatRadarItemSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  category: threatCategorySchema,
  categoryLabel: z.string(),
  attentionLevel: attentionLevelSchema,
  summary: z.string(),
  howItWorks: z.string(),
  attentionSignals: z.array(z.string()),
  howToProtect: z.array(z.string()),
  source: z.string(),
  isDemoContent: z.boolean(),
  published: z.boolean(),
  updatedAt: z.date(),
});

export const threatRadarListResponseSchema = z.object({
  hasDemoContent: z.boolean(),
  items: z.array(threatRadarItemSchema),
});

export const threatRadarDetailResponseSchema = z.object({
  item: threatRadarItemSchema,
});

export const threatCampaignSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  title: z.string(),
  category: threatCategorySchema,
  categoryLabel: z.string(),
  description: z.string(),
  verificationStatus: threatVerificationStatusSchema,
  attentionLevel: attentionLevelSchema,
  isDemo: z.boolean(),
  indicatorsCount: z.number().int().nonnegative(),
  updatedAt: z.date(),
});

export const threatIndicatorSchema = z.object({
  id: z.string().uuid(),
  campaignId: z.string().uuid().nullable(),
  campaignTitle: z.string().nullable(),
  indicatorType: z.string(),
  normalizedValue: z.string(),
  category: threatCategorySchema,
  categoryLabel: z.string(),
  verificationStatus: threatVerificationStatusSchema,
  attentionLevel: attentionLevelSchema,
  sourceName: z.string(),
  summary: z.string(),
  isDemo: z.boolean(),
  occurrencesCount: z.number().int().nonnegative(),
  retentionExpiresAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const threatRelationSchema = z.object({
  id: z.string().uuid(),
  fromIndicatorId: z.string().uuid(),
  fromValue: z.string(),
  toIndicatorId: z.string().uuid(),
  toValue: z.string(),
  relationType: z.string(),
  rationale: z.string(),
  createdAt: z.date(),
});

export const threatOverviewResponseSchema = z.object({
  viewerRole: z.enum(['participant', 'analyst', 'admin']),
  isRestrictedBase: z.boolean(),
  governanceNotice: z.string(),
  statusCounts: z.array(
    z.object({
      status: threatVerificationStatusSchema,
      count: z.number().int().nonnegative(),
    })
  ),
  campaigns: z.array(threatCampaignSchema),
  corroboratedPatterns: z.array(
    z.object({
      id: z.string().uuid(),
      indicatorType: z.string(),
      category: threatCategorySchema,
      categoryLabel: z.string(),
      verificationStatus: threatVerificationStatusSchema,
      attentionLevel: attentionLevelSchema,
      summary: z.string(),
      occurrencesCount: z.number().int().nonnegative(),
      isDemo: z.boolean(),
      updatedAt: z.date(),
    })
  ),
  correlations: z.array(threatRelationSchema),
});

export const submitThreatReportResponseSchema = z.object({
  message: z.string(),
  indicator: z.object({
    id: z.string().uuid(),
    verificationStatus: threatVerificationStatusSchema,
    category: threatCategorySchema,
    createdAt: z.date(),
  }),
});

export const listIndicatorsResponseSchema = z.object({
  indicators: z.array(threatIndicatorSchema),
});

export const updateIndicatorResponseSchema = z.object({
  indicator: threatIndicatorSchema,
});

export const createCorrelationResponseSchema = z.object({
  relation: threatRelationSchema,
});

export const threatAuditListResponseSchema = z.object({
  logs: z.array(
    z.object({
      id: z.string().uuid(),
      actorRole: z.enum(['participant', 'analyst', 'admin']),
      action: z.string(),
      targetType: z.string(),
      targetId: z.string().nullable(),
      details: z.record(z.unknown()).nullable(),
      createdAt: z.date(),
    })
  ),
});

export { errorResponseSchema };
