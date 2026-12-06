import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const knowledgeCategorySchema = z.enum([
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
]);

export const hierarchyLevelCodeSchema = z.enum([
  'exploradora',
  'investigadora',
  'estrategista',
  'autonoma',
]);

export const knowledgeBadgeCategorySchema = z.enum([
  'descoberta',
  'consistencia',
  'seguranca_digital',
  'pensamento_critico',
  'comunidade',
  'autonomia_tecnologica',
]);

export const pillIdParamsSchema = z.object({
  pillId: z.string().uuid('Identificador de pílula inválido.'),
});

export const listPillsQuerySchema = z.object({
  category: knowledgeCategorySchema.optional(),
  editorialCategory: z.string().trim().max(80).optional(),
  format: z
    .enum([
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
    ])
    .optional(),
  featured: z.enum(['true', 'false']).optional(),
  favoritesOnly: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const saveReflectionBodySchema = z
  .object({
    reflection: z.string().max(2000).nullable().optional(),
    useful: z.boolean().nullable().optional(),
  })
  .strict();

export const recordAccessBodySchema = z
  .object({
    readProgressPercent: z.number().int().min(0).max(100).optional(),
  })
  .strict();

export const submitQuizBodySchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z.string().uuid('questionId deve ser um UUID válido.'),
            selectedOptionKey: z.enum(['A', 'B', 'C']),
          })
          .strict()
      )
      .min(3, 'O quiz exige ao menos 3 respostas.')
      .max(5, 'O quiz aceita no máximo 5 respostas.'),
  })
  .strict();

export const rankingVisibilityBodySchema = z
  .object({
    hidden: z.boolean(),
  })
  .strict();

export const knowledgePillSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullable().optional(),
  description: z.string(),
  category: knowledgeCategorySchema,
  categoryLabel: z.string(),
  editorialFormat: z.string().optional(),
  editorialFormatLabel: z.string().optional(),
  editorialCategory: z
    .object({
      id: z.string().uuid(),
      slug: z.string(),
      name: z.string(),
    })
    .nullable()
    .optional(),
  imageUrl: z.string().nullable(),
  estimatedReadMinutes: z.number().int().positive(),
  featured: z.boolean().optional(),
  quizOptional: z.boolean().optional(),
  authorName: z.string().optional(),
  publishedAt: z.date().nullable().optional(),
  isDemoContent: z.boolean(),
  isRead: z.boolean(),
  readAt: z.date().nullable(),
  isFavorite: z.boolean().optional(),
  quizPassed: z.boolean(),
  bestScorePercent: z.number().int().min(0).max(100).nullable(),
});

export const listPillsResponseSchema = z.object({
  pills: z.array(knowledgePillSummarySchema),
  categories: z.array(
    z.object({
      key: knowledgeCategorySchema,
      label: z.string(),
    })
  ),
  editorialCategories: z
    .array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        name: z.string(),
        description: z.string(),
      })
    )
    .optional(),
});

export const pillDetailResponseSchema = z.object({
  pill: knowledgePillSummarySchema.extend({
    content: z.object({
      summary: z.string(),
      sections: z.array(
        z.object({
          heading: z.string(),
          body: z.string(),
        })
      ),
    }),
    attentionSignals: z.array(z.string()),
    everydayExamples: z.array(z.string()),
    practicalGuidance: z.array(z.string()),
    highlights: z.array(z.string()).optional(),
    reflectionQuestion: z.string().nullable().optional(),
    practicalSituation: z.string().nullable().optional(),
    practicalAction: z.string().nullable().optional(),
    references: z.array(z.string()),
    privateReflection: z.string().nullable().optional(),
    usefulVote: z.boolean().nullable().optional(),
    readProgressPercent: z.number().int().min(0).max(100).optional(),
    relatedTrack: z
      .object({
        id: z.string().uuid(),
        slug: z.string(),
        title: z.string(),
        categoryName: z.string(),
      })
      .nullable()
      .optional(),
    recommendedCourses: z
      .array(
        z.object({
          id: z.string().uuid(),
          title: z.string(),
          platformName: z.string(),
          pricingLabel: z.string(),
          officialUrl: z.string(),
        })
      )
      .optional(),
    questions: z.array(
      z.object({
        id: z.string().uuid(),
        questionKey: z.string(),
        orderIndex: z.number().int().positive(),
        prompt: z.string(),
        options: z.array(
          z.object({
            key: z.enum(['A', 'B', 'C']),
            label: z.string(),
          })
        ),
      })
    ),
    relatedPills: z.array(knowledgePillSummarySchema),
  }),
});

export const knowledgeBadgeSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  category: knowledgeBadgeCategorySchema,
  categoryLabel: z.string(),
  description: z.string(),
  criteriaDescription: z.string(),
  pointsBonus: z.number().int().nonnegative(),
  earned: z.boolean(),
  earnedAt: z.date().nullable(),
  currentProgress: z.number().int().nonnegative(),
  targetProgress: z.number().int().positive(),
});

export const hierarchyLevelInfoSchema = z.object({
  code: hierarchyLevelCodeSchema,
  order: z.number().int().min(1).max(4),
  title: z.string(),
  description: z.string(),
  criteriaSummary: z.string(),
  competencies: z.array(z.string()),
  minPillsRead: z.number().int().nonnegative(),
  minQuizzesPassed: z.number().int().nonnegative(),
  minCategoriesExplored: z.number().int().nonnegative(),
});

export const hierarchyOverviewSchema = z.object({
  currentLevel: hierarchyLevelInfoSchema,
  nextLevel: hierarchyLevelInfoSchema.nullable(),
  progressPercentToNext: z.number().int().min(0).max(100),
  metrics: z.object({
    pillsRead: z.number().int().nonnegative(),
    quizzesPassed: z.number().int().nonnegative(),
    categoriesExplored: z.number().int().nonnegative(),
    totalPoints: z.number().int().nonnegative(),
  }),
  nextCriteriaBreakdown: z.array(
    z.object({
      label: z.string(),
      current: z.number().int().nonnegative(),
      target: z.number().int().nonnegative(),
      met: z.boolean(),
    })
  ),
  competencyFeedback: z.string(),
  levels: z.array(
    hierarchyLevelInfoSchema.extend({
      achieved: z.boolean(),
      achievedAt: z.date().nullable(),
    })
  ),
  history: z.array(
    z.object({
      level: hierarchyLevelCodeSchema,
      title: z.string(),
      achievedAt: z.date(),
      reason: z.string(),
    })
  ),
});

export const markReadResponseSchema = z.object({
  pillId: z.string().uuid(),
  readAt: z.date(),
  pointsAwarded: z.number().int().nonnegative(),
  totalUserPoints: z.number().int().nonnegative(),
  newlyEarnedBadges: z.array(knowledgeBadgeSchema),
  currentHierarchy: hierarchyLevelInfoSchema,
});

export const quizSubmitResponseSchema = z.object({
  attemptId: z.string().uuid(),
  pillId: z.string().uuid(),
  correctCount: z.number().int().min(0).max(5),
  totalQuestions: z.number().int().min(1),
  scorePercent: z.number().int().min(0).max(100),
  passed: z.boolean(),
  pointsAwarded: z.number().int().nonnegative(),
  totalUserPoints: z.number().int().nonnegative(),
  reviewRecommendation: z.string().nullable(),
  adaptiveRecommendation: z.object({
    tier: z.enum(['advance', 'reinforce', 'mentoria', 'guided']),
    headline: z.string(),
    guidance: z.string(),
    recommendMentoria: z.boolean(),
    recommendedActionPath: z.string(),
  }),
  questionFeedback: z.array(
    z.object({
      questionId: z.string().uuid(),
      questionKey: z.string(),
      prompt: z.string(),
      selectedOptionKey: z.enum(['A', 'B', 'C']),
      isCorrect: z.boolean(),
      feedback: z.string(),
    })
  ),
  newlyEarnedBadges: z.array(knowledgeBadgeSchema),
  currentHierarchy: hierarchyLevelInfoSchema,
});

export const quizHistoryResponseSchema = z.object({
  attempts: z.array(
    z.object({
      id: z.string().uuid(),
      pillId: z.string().uuid(),
      pillTitle: z.string(),
      category: knowledgeCategorySchema,
      categoryLabel: z.string(),
      correctCount: z.number().int().nonnegative(),
      totalQuestions: z.number().int().positive(),
      scorePercent: z.number().int().min(0).max(100),
      passed: z.boolean(),
      pointsAwarded: z.number().int().nonnegative(),
      createdAt: z.date(),
    })
  ),
});

export const hierarchyResponseSchema = z.object({
  hierarchy: hierarchyOverviewSchema,
});

export const badgesResponseSchema = z.object({
  summary: z.object({
    earnedCount: z.number().int().nonnegative(),
    totalCount: z.number().int().nonnegative(),
  }),
  badges: z.array(knowledgeBadgeSchema),
});

export const rankingOverviewResponseSchema = z.object({
  criteriaDescription: z.string(),
  currentUserHidden: z.boolean(),
  currentUserPosition: z.number().int().positive().nullable(),
  totalVisibleParticipants: z.number().int().nonnegative(),
  entries: z.array(
    z.object({
      position: z.number().int().positive(),
      avatarName: z.string(),
      points: z.number().int().nonnegative(),
      hierarchyLevel: hierarchyLevelCodeSchema,
      hierarchyTitle: z.string(),
      pillsRead: z.number().int().nonnegative(),
      quizzesPassed: z.number().int().nonnegative(),
      badgesCount: z.number().int().nonnegative(),
      isCurrentUser: z.boolean(),
    })
  ),
});

export const rankingVisibilityResponseSchema = z.object({
  hidden: z.boolean(),
  message: z.string(),
});

export { errorResponseSchema };
