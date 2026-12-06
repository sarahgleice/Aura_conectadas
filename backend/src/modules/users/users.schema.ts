import { z } from 'zod';
import { avatarNameSchema, errorResponseSchema } from '../auth/auth.schema.js';
import { userPreferencesSchema } from '../preferences/preferences.schema.js';

export const userProfileSchema = z.object({
  id: z.string().uuid(),
  avatarName: z.string(),
  role: z.enum(['participant', 'analyst', 'admin']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const userProgressSummarySchema = z.object({
  points: z.number().int().nonnegative(),
  completedLessons: z.number().int().nonnegative(),
  activeTracks: z.number().int().nonnegative(),
  earnedCertificates: z.number().int().nonnegative(),
});

export const userProfileResponseSchema = z.object({
  user: userProfileSchema,
});

export const userProfileDetailsResponseSchema = z.object({
  user: userProfileSchema,
  preferences: userPreferencesSchema,
  progress: userProgressSummarySchema,
});

export const updateProfileBodySchema = z
  .object({
    avatarName: avatarNameSchema,
  })
  .strict();

export { errorResponseSchema };
