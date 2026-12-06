import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const behavioralPatternCodeSchema = z.enum([
  'pressao_psicologica',
  'manipulacao',
  'coercao',
  'isolamento',
  'controle',
  'chantagem',
  'exploracao',
  'inducao_decisao',
  'fraude_engenharia_social',
]);

export const attentionLevelSchema = z.enum(['low', 'moderate', 'high', 'urgent']);

export const updateBehavioralConsentBodySchema = z
  .object({
    consented: z.boolean(),
    trackAgentInteractions: z.boolean().default(true),
    trackSafetyChecks: z.boolean().default(true),
    trackLearningProgress: z.boolean().default(true),
  })
  .strict();

export const revokeBehavioralConsentBodySchema = z
  .object({
    purgeHistory: z.boolean().default(false),
  })
  .strict();

export const createBehavioralEventBodySchema = z
  .object({
    patternCode: behavioralPatternCodeSchema.optional(),
    severity: attentionLevelSchema.optional(),
    situationText: z
      .string()
      .trim()
      .min(8, 'Descreva a situação com ao menos 8 caracteres.')
      .max(1000, 'Descrição deve ter no máximo 1000 caracteres.'),
    isDemo: z.boolean().optional(),
  })
  .strict();

export const behavioralConsentDtoSchema = z.object({
  consented: z.boolean(),
  consentedAt: z.date().nullable(),
  revokedAt: z.date().nullable(),
  trackAgentInteractions: z.boolean(),
  trackSafetyChecks: z.boolean(),
  trackLearningProgress: z.boolean(),
  updatedAt: z.date().nullable(),
});

export const behavioralEventItemSchema = z.object({
  id: z.string().uuid(),
  sourceType: z.enum([
    'agent_interaction',
    'safety_check',
    'voluntary_report',
    'learning_reflection',
  ]),
  sourceRefId: z.string().nullable(),
  patternCode: behavioralPatternCodeSchema,
  patternLabel: z.string(),
  severity: attentionLevelSchema,
  contextSummary: z.string(),
  isDemo: z.boolean(),
  createdAt: z.date(),
});

export const behavioralCompetencyScoreSchema = z.object({
  area: z.string(),
  levelPercent: z.number().int().min(0).max(100),
  evidenceSummary: z.string(),
});

export const behavioralAssessmentDtoSchema = z.object({
  id: z.string().uuid(),
  summary: z.string(),
  identifiedPatterns: z.array(z.string()),
  recommendations: z.array(z.string()),
  competencyScores: z.array(behavioralCompetencyScoreSchema),
  recommendedPillSlugs: z.array(z.string()),
  limitationsNotice: z.string(),
  createdAt: z.date(),
});

export const behavioralOverviewResponseSchema = z.object({
  howItWorks: z.object({
    purpose: z.string(),
    onlyInternalInteractions: z.string(),
    neverDoes: z.array(z.string()),
    limitationsNotice: z.string(),
  }),
  consent: behavioralConsentDtoSchema,
  patternCatalog: z.array(
    z.object({
      code: behavioralPatternCodeSchema,
      label: z.string(),
      description: z.string(),
      relatedPillSlugs: z.array(z.string()),
    })
  ),
  identifiedPatterns: z.array(
    z.object({
      patternCode: behavioralPatternCodeSchema,
      label: z.string(),
      occurrences: z.number().int().nonnegative(),
      highestSeverity: attentionLevelSchema,
      lastObservedAt: z.date(),
    })
  ),
  events: z.array(behavioralEventItemSchema),
  assessments: z.array(behavioralAssessmentDtoSchema),
  competencyEvolution: z.array(behavioralCompetencyScoreSchema),
  recommendations: z.array(z.string()),
  recommendedPills: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      title: z.string(),
      category: z.string(),
    })
  ),
});

export const behavioralConsentResponseSchema = z.object({
  consent: behavioralConsentDtoSchema,
  message: z.string(),
});

export const createBehavioralEventResponseSchema = z.object({
  event: behavioralEventItemSchema,
  recommendedPills: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      title: z.string(),
      category: z.string(),
    })
  ),
});

export const generateAssessmentResponseSchema = z.object({
  assessment: behavioralAssessmentDtoSchema,
});

export { errorResponseSchema };
