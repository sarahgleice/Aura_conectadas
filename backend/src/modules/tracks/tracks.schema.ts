import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export { errorResponseSchema };

export const coursePricingModelSchema = z.enum([
  'free_with_certificate',
  'free_paid_certificate',
  'free_with_conditions',
  'paid',
]);

export const courseAvailabilityStatusSchema = z.enum([
  'available',
  'temporarily_unavailable',
  'archived',
  'unverified',
]);

export const courseModalitySchema = z.enum([
  'online_self_paced',
  'online_live',
  'hybrid',
  'in_person',
]);

export const difficultyLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const publishStatusSchema = z.enum(['draft', 'published', 'archived']);

export const userCourseProgressStatusSchema = z.enum(['saved', 'in_progress', 'completed']);

export const editorialFormatSchema = z.enum([
  'artigo',
  'reflexao',
  'historia',
  'pergunta_provocadora',
  'guia_pratico',
  'lista_educativa',
  'mitos_e_verdades',
  'analise_digital',
  'conscientizacao',
  'entrevista_relato',
  'serie',
]);

export const trackIdOrSlugParamsSchema = z.object({
  trackIdOrSlug: z.string().trim().min(1).max(120),
});

export const courseIdParamsSchema = z.object({
  courseId: z.string().uuid('Identificador de curso inválido.'),
});

export const categoryIdParamsSchema = z.object({
  categoryId: z.string().uuid('Identificador de categoria inválido.'),
});

export const trackIdParamsSchema = z.object({
  trackId: z.string().uuid('Identificador de trilha inválido.'),
});

export const pillIdAdminParamsSchema = z.object({
  pillId: z.string().uuid('Identificador de pílula inválido.'),
});

export const listCoursesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  categorySlug: z.string().trim().max(80).optional(),
  trackId: z.string().uuid().optional(),
  level: difficultyLevelSchema.optional(),
  pricingModel: coursePricingModelSchema.optional(),
  workloadBucket: z.enum(['short', 'medium', 'long']).optional(),
  progressFilter: z.enum(['saved', 'in_progress', 'completed']).optional(),
  featured: z.enum(['true', 'false']).optional(),
});

export const updateCourseProgressBodySchema = z
  .object({
    saved: z.boolean().optional(),
    status: userCourseProgressStatusSchema.optional(),
    personalNotes: z.string().max(1200).nullable().optional(),
    certificateObtained: z.boolean().optional(),
    interestTag: z.string().trim().max(80).nullable().optional(),
  })
  .strict();

export const updatePersonalizationBodySchema = z
  .object({
    personalizationEnabled: z.boolean(),
    preferredCategorySlugs: z.array(z.string().trim().max(80)).max(20).optional(),
  })
  .strict();

export const createLearningCategoryBodySchema = z
  .object({
    slug: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(4).max(600),
    orderIndex: z.number().int().min(0).max(500).default(0),
    active: z.boolean().default(true),
  })
  .strict();

export const updateLearningCategoryBodySchema = createLearningCategoryBodySchema.partial();

export const createPlatformBodySchema = z
  .object({
    slug: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(120),
    officialUrl: z.string().trim().min(8).max(400),
    description: z.string().trim().min(4).max(600),
    trusted: z.boolean().default(true),
  })
  .strict();

export const createTrackBodySchema = z
  .object({
    slug: z.string().trim().min(2).max(100),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(8).max(2000),
    objective: z.string().trim().min(8).max(1000),
    categoryId: z.string().uuid(),
    level: difficultyLevelSchema.default('beginner'),
    featured: z.boolean().default(false),
    status: publishStatusSchema.default('published'),
    orderIndex: z.number().int().min(0).max(500).default(0),
    relatedPillCategories: z.array(z.string().trim().max(80)).default([]),
    complementaryResources: z
      .array(
        z.object({
          title: z.string().trim().min(2).max(140),
          type: z.string().trim().min(2).max(60),
          description: z.string().trim().min(2).max(400),
        })
      )
      .optional(),
  })
  .strict();

export const updateTrackBodySchema = createTrackBodySchema.partial();

export const createCourseBodySchema = z
  .object({
    slug: z.string().trim().min(2).max(120),
    title: z.string().trim().min(3).max(180),
    description: z.string().trim().min(10).max(2000),
    coverImageUrl: z.string().trim().max(500).nullable().optional(),
    platformId: z.string().uuid(),
    officialUrl: z.string().trim().min(8).max(500),
    categoryId: z.string().uuid(),
    trackId: z.string().uuid().nullable().optional(),
    trackModuleId: z.string().uuid().nullable().optional(),
    workloadHours: z.number().int().min(1).max(2000).nullable().optional(),
    level: difficultyLevelSchema.default('beginner'),
    language: z.string().trim().min(2).max(60).default('Português (PT-BR)'),
    modality: courseModalitySchema.default('online_self_paced'),
    prerequisites: z.string().trim().max(500).nullable().optional(),
    availabilityStatus: courseAvailabilityStatusSchema.default('available'),
    pricingModel: coursePricingModelSchema,
    isFreeVerified: z.boolean(),
    certificateInfo: z.string().trim().min(4).max(600),
    additionalCostsInfo: z.string().trim().max(600).nullable().optional(),
    featured: z.boolean().default(false),
    orderIndex: z.number().int().min(0).max(500).default(0),
  })
  .strict();

export const updateCourseBodySchema = createCourseBodySchema.partial();

export const verifyCourseBodySchema = z
  .object({
    availabilityStatus: courseAvailabilityStatusSchema,
    isFreeVerified: z.boolean().optional(),
    pricingModel: coursePricingModelSchema.optional(),
    officialUrl: z.string().trim().min(8).max(500).optional(),
  })
  .strict();

export const createEditorialPillBodySchema = z
  .object({
    slug: z.string().trim().min(2).max(120),
    title: z.string().trim().min(3).max(160),
    subtitle: z.string().trim().max(260).nullable().optional(),
    description: z.string().trim().min(8).max(1000),
    category: z.enum([
      'seguranca_digital',
      'golpes_e_fraudes',
      'manipulacao_e_coercao',
      'violencia_psicologica_e_emocional',
      'violencia_sexual_digital',
      'privacidade_e_protecao_de_dados',
      'direitos_digitais_e_lgpd',
      'ia_e_pensamento_critico',
      'autonomia_tecnologica',
      'trabalho_renda_e_tecnologia',
    ]),
    editorialFormat: editorialFormatSchema.default('artigo'),
    editorialCategoryId: z.string().uuid().nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    estimatedReadMinutes: z.number().int().min(1).max(60).default(3),
    content: z.object({
      summary: z.string().trim().min(8).max(1500),
      sections: z
        .array(
          z.object({
            heading: z.string().trim().min(2).max(160),
            body: z.string().trim().min(4).max(5000),
          })
        )
        .min(1),
    }),
    highlights: z.array(z.string().trim().max(300)).optional(),
    attentionSignals: z.array(z.string().trim().max(300)).default([]),
    everydayExamples: z.array(z.string().trim().max(300)).default([]),
    practicalGuidance: z.array(z.string().trim().max(300)).default([]),
    reflectionQuestion: z.string().trim().max(500).nullable().optional(),
    practicalSituation: z.string().trim().max(800).nullable().optional(),
    practicalAction: z.string().trim().max(500).nullable().optional(),
    references: z.array(z.string().trim().max(300)).default([]),
    featured: z.boolean().default(false),
    quizOptional: z.boolean().default(true),
    authorName: z.string().trim().min(2).max(120).default('Equipe Editorial AURA'),
    status: publishStatusSchema.default('draft'),
    scheduledPublishAt: z.string().datetime().nullable().optional(),
    relatedTrackId: z.string().uuid().nullable().optional(),
    orderIndex: z.number().int().min(0).max(500).default(99),
  })
  .strict();

export const updateEditorialPillBodySchema = createEditorialPillBodySchema.partial();

export const updateEditorialPillStatusBodySchema = z
  .object({
    status: publishStatusSchema,
    scheduledPublishAt: z.string().datetime().nullable().optional(),
  })
  .strict();
