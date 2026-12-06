import { z } from 'zod';
import { imageAttachmentBodySchema } from '../agent/agent.schema.js';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const analyzeSafetySituationBodySchema = z
  .object({
    situationText: z
      .string()
      .trim()
      .max(2000, 'O texto da situação deve ter no máximo 2000 caracteres.')
      .optional(),
    scenarioCode: z.string().trim().max(80).optional(),
    attachment: imageAttachmentBodySchema.optional(),
    allowExternalAi: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      (data.situationText !== undefined && data.situationText.trim().length > 0) ||
      data.attachment !== undefined,
    {
      message: 'Descreva a situação ou anexe uma captura de tela para realizar a análise.',
    }
  );

export const safetySignalSchema = z.object({
  code: z.string(),
  label: z.string(),
  patternCode: z.string(),
  whyItMatters: z.string(),
});

export const safetyCheckItemSchema = z.object({
  id: z.string().uuid(),
  inputType: z.string(),
  scenarioCode: z.string().nullable(),
  situationPreview: z.string(),
  attentionLevel: z.enum(['low', 'moderate', 'high', 'urgent']),
  detectedCategories: z
    .array(z.object({ code: z.string(), label: z.string() }))
    .optional(),
  recommendProtectionCenter: z.boolean().optional(),
  signals: z.array(safetySignalSchema),
  practicalActions: z.array(z.string()),
  recommendedPills: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      title: z.string(),
      category: z.string(),
    })
  ),
  recommendedTracks: z
    .array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        title: z.string(),
        categoryName: z.string(),
      })
    )
    .optional(),
  matchedThreatPatterns: z.array(
    z.object({
      indicatorId: z.string().uuid(),
      category: z.string(),
      verificationStatus: z.enum(['corroborated', 'verified_authority']),
      summary: z.string(),
    })
  ),
  attachmentMeta: z
    .object({
      fileName: z.string(),
      mimeType: z.string(),
      sizeBytes: z.number().int().nonnegative(),
      sha256: z.string(),
    })
    .nullable(),
  limitationsNotice: z.string(),
  behavioralRecorded: z.boolean(),
  isDemoScenario: z.boolean(),
  analysisMode: z
    .enum(['live_ai', 'simulated', 'local_fallback', 'local_by_consent'])
    .optional(),
  aiSummary: z.string().nullable().optional(),
  imageInterpretation: z.string().nullable().optional(),
  fallbackNotice: z.string().nullable().optional(),
  providerName: z.string().optional(),
  model: z.string().optional(),
  maskedFieldsCount: z.number().int().nonnegative().optional(),
  sourcesUsed: z.array(z.string()).optional(),
  createdAt: z.date(),
});

export const safetyScenariosResponseSchema = z.object({
  isDemoContent: z.boolean(),
  scenarios: z.array(
    z.object({
      code: z.string(),
      title: z.string(),
      categoryLabel: z.string(),
      sampleText: z.string(),
      isDemoScenario: z.literal(true),
    })
  ),
});

export const analyzeSafetyResponseSchema = z.object({
  check: safetyCheckItemSchema,
});

export const safetyHistoryResponseSchema = z.object({
  checks: z.array(safetyCheckItemSchema),
});

export { errorResponseSchema };
