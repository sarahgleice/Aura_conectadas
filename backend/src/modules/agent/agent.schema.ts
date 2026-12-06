import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const conversationIdParamsSchema = z.object({
  conversationId: z.string().uuid('Identificador de conversa inválido.'),
});

export const createConversationBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Título não pode ser vazio.')
      .max(120, 'Título deve ter no máximo 120 caracteres.')
      .optional(),
  })
  .strict();

export const imageAttachmentBodySchema = z
  .object({
    fileName: z.string().trim().min(1, 'Nome do arquivo é obrigatório.').max(120),
    mimeType: z.string().trim().min(1, 'Tipo do arquivo é obrigatório.').max(60),
    dataBase64: z.string().trim().min(1, 'Conteúdo da imagem é obrigatório.').max(3_200_000),
  })
  .strict();

export const sendMessageBodySchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, 'A mensagem não pode estar vazia.')
      .max(2000, 'A mensagem deve ter no máximo 2000 caracteres.'),
    attachment: imageAttachmentBodySchema.optional(),
    allowExternalAi: z.boolean().optional(),
  })
  .strict();

export const agentConversationSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: z.enum(['active', 'closed']),
  closedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  messagesCount: z.number().int().nonnegative(),
});

export const urgencyAssessmentSchema = z.object({
  level: z.enum(['routine', 'attention', 'urgent']),
  signals: z.array(z.string()),
  disclaimer: z.string(),
});

export const recommendedLumeLessonSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  trackTitle: z.string(),
  reason: z.string(),
});

export const recommendedKnowledgePillSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  category: z.string(),
  reason: z.string(),
});

export const identifiedSituationSignalSchema = z.object({
  code: z.string(),
  label: z.string(),
  patternCode: z.string(),
  whyItMatters: z.string(),
});

export const matchedThreatPatternSchema = z.object({
  indicatorId: z.string().uuid(),
  indicatorType: z.string(),
  category: z.string(),
  verificationStatus: z.enum(['corroborated', 'verified_authority']),
  attentionLevel: z.enum(['low', 'moderate', 'high', 'urgent']),
  summary: z.string(),
  campaignTitle: z.string().nullable(),
});

export const attachmentMetaSchema = z.object({
  fileName: z.string(),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  sizeBytes: z.number().int().nonnegative(),
  sha256: z.string(),
});

export const situationAnalysisSchema = z.object({
  attentionLevel: z.enum(['low', 'moderate', 'high', 'urgent']),
  detectedCategories: z
    .array(z.object({ code: z.string(), label: z.string() }))
    .optional(),
  recommendProtectionCenter: z.boolean().optional(),
  signals: z.array(identifiedSituationSignalSchema),
  practicalActions: z.array(z.string()),
  recommendedPillSlugs: z.array(z.string()),
  limitationsNotice: z.string(),
});

export const structuredGuidanceSchema = z.object({
  summary: z.string(),
  immediateActions: z.array(z.string()),
  reflectionQuestions: z.array(z.string()),
  safetyNotes: z.array(z.string()),
  officialChannels: z.array(z.string()),
  simplifiedLanguageApplied: z.boolean(),
});

export const recommendedLearningTrackSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  categoryName: z.string(),
});

export const agentExecutionMetadataSchema = z.object({
  providerName: z.string(),
  providerMode: z.enum(['live', 'simulated']),
  model: z.string(),
  isSimulated: z.boolean(),
  simulationNotice: z.string().nullable(),
  urgency: urgencyAssessmentSchema,
  promptInjectionDetected: z.boolean(),
  recommendedLessons: z.array(recommendedLumeLessonSchema),
  recommendedPills: z.array(recommendedKnowledgePillSchema).optional(),
  recommendedTracks: z.array(recommendedLearningTrackSchema).optional(),
  identifiedSignals: z.array(identifiedSituationSignalSchema).optional(),
  matchedThreatPatterns: z.array(matchedThreatPatternSchema).optional(),
  attachmentMeta: attachmentMetaSchema.nullable().optional(),
  behavioralRecorded: z.boolean().optional(),
  externalAiSkippedByConsent: z.boolean().optional(),
  maskedFieldsCount: z.number().int().nonnegative().optional(),
  sourcesUsed: z.array(z.string()).optional(),
  situationAnalysis: situationAnalysisSchema.optional(),
  structuredGuidance: structuredGuidanceSchema,
});

export const agentMessageSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  urgencyLevel: z.enum(['routine', 'attention', 'urgent']),
  metadata: agentExecutionMetadataSchema.nullable(),
  createdAt: z.date(),
});

export const createConversationResponseSchema = z.object({
  conversation: agentConversationSummarySchema,
});

export const listConversationsResponseSchema = z.object({
  conversations: z.array(agentConversationSummarySchema),
});

export const getConversationResponseSchema = z.object({
  conversation: agentConversationSummarySchema,
  messages: z.array(agentMessageSchema),
});

export const sendMessageResponseSchema = z.object({
  conversation: agentConversationSummarySchema,
  userMessage: agentMessageSchema,
  assistantMessage: agentMessageSchema,
});

export const closeConversationResponseSchema = z.object({
  conversation: agentConversationSummarySchema,
});

export const deleteConversationResponseSchema = z.object({
  message: z.string(),
});

export const agentStatusResponseSchema = z.object({
  status: z.enum(['in_development', 'available', 'unavailable']),
  providerName: z.string(),
  providerMode: z.enum(['live', 'simulated']),
  model: z.string(),
  supportsImageAnalysis: z.boolean(),
  simulationNotice: z.string().nullable(),
});

export const demoScenariosResponseSchema = z.object({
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

export { errorResponseSchema };
