import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const socialOverviewResponseSchema = z.object({
  privacyNotice: z.string(),
  sampleStatus: z.object({
    totalParticipantsCount: z.number().int().nonnegative(),
    minimumCohortForBehavioralStats: z.number().int().positive(),
    hasMinimumSample: z.boolean(),
    includesDemoBaseline: z.boolean(),
    sampleNotice: z.string(),
  }),
  mostConsultedCategories: z.array(
    z.object({
      category: z.string(),
      label: z.string(),
      readsCount: z.number().int().nonnegative(),
      quizPassRatePercent: z.number().int().min(0).max(100),
      isDemoBaseline: z.boolean(),
    })
  ),
  recurrentThemes: z.array(
    z.object({
      theme: z.string(),
      mentionsCount: z.number().int().nonnegative(),
      trendLabel: z.string(),
      isDemo: z.boolean(),
    })
  ),
  threatCategoryTrends: z.array(
    z.object({
      category: z.string(),
      label: z.string(),
      corroboratedCount: z.number().int().nonnegative(),
      occurrencesCount: z.number().int().nonnegative(),
      isDemo: z.boolean(),
    })
  ),
  behavioralAggregatePatterns: z.array(
    z.object({
      patternCode: z.string(),
      label: z.string(),
      percentage: z.number().int().min(0).max(100),
      isDemo: z.boolean(),
    })
  ),
  frequentQuestions: z.array(
    z.object({
      question: z.string(),
      guidanceSummary: z.string(),
      relatedPillSlug: z.string(),
    })
  ),
  recommendedExistingPills: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      title: z.string(),
      category: z.string(),
    })
  ),
  suggestedNewPills: z.array(
    z.object({
      proposedTitle: z.string(),
      categoryLabel: z.string(),
      rationale: z.string(),
      priority: z.enum(['alta', 'media']),
    })
  ),
});

export { errorResponseSchema };
