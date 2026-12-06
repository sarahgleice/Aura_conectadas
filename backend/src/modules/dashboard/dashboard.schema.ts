import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';
import {
  hierarchyOverviewSchema,
  knowledgeBadgeSchema,
  knowledgePillSummarySchema,
} from '../knowledge/knowledge.schema.js';
import { userPreferencesSchema } from '../preferences/preferences.schema.js';

export const dashboardModuleStatusSchema = z.enum([
  'planned',
  'in_development',
  'available',
  'unavailable',
]);

export const dashboardModuleKeySchema = z.enum([
  'learning_tracks',
  'knowledge_pills',
  'aura_agent',
  'behavioral_intelligence',
  'social_intelligence',
  'threat_intelligence',
  'safety_bumps',
  'reminders',
  'threat_radar',
  'support_forum',
  'help_protection_center',
]);

export const dashboardProfileSchema = z.object({
  id: z.string().uuid(),
  avatarName: z.string(),
  createdAt: z.date(),
});

export const dashboardModuleOverviewSchema = z.object({
  key: dashboardModuleKeySchema,
  name: z.string(),
  description: z.string(),
  path: z.string(),
  status: dashboardModuleStatusSchema,
  metrics: z.object({
    itemsCount: z.number().int().nonnegative(),
    pendingAlertsCount: z.number().int().nonnegative(),
  }),
});

export const dashboardProgressSummarySchema = z.object({
  points: z.number().int().nonnegative(),
  pillsRead: z.number().int().nonnegative(),
  totalPills: z.number().int().nonnegative(),
  quizzesPassed: z.number().int().nonnegative(),
  categoriesExplored: z.number().int().nonnegative(),
  totalCategories: z.number().int().nonnegative(),
  earnedBadges: z.number().int().nonnegative(),
  totalBadges: z.number().int().nonnegative(),
});

export const dashboardResponseSchema = z.object({
  greeting: z.string(),
  profile: dashboardProfileSchema,
  preferences: userPreferencesSchema,
  hierarchy: hierarchyOverviewSchema,
  progress: dashboardProgressSummarySchema,
  recentBadges: z.array(knowledgeBadgeSchema),
  recommendedPills: z.array(knowledgePillSummarySchema),
  recentHistory: z.array(
    z.object({
      id: z.string().uuid(),
      type: z.enum(['read', 'quiz']),
      title: z.string(),
      detail: z.string(),
      date: z.date(),
    })
  ),
  alerts: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      severity: z.enum(['info', 'attention']),
      actionPath: z.string(),
    })
  ),
  moduleStatusLegend: z.object({
    planned: z.string(),
    in_development: z.string(),
    available: z.string(),
    unavailable: z.string(),
  }),
  modules: z.array(dashboardModuleOverviewSchema),
});

export { errorResponseSchema };
