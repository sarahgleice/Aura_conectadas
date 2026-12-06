import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const fontSizePreferenceSchema = z.enum(['small', 'medium', 'large', 'extra_large']);
export const contrastModePreferenceSchema = z.enum(['normal', 'high']);
export const lineSpacingPreferenceSchema = z.enum(['normal', 'relaxed', 'expanded']);
export const letterSpacingPreferenceSchema = z.enum(['normal', 'increased']);

export const userPreferencesSchema = z.object({
  fontSize: fontSizePreferenceSchema,
  contrastMode: contrastModePreferenceSchema,
  reducedMotion: z.boolean(),
  lineSpacing: lineSpacingPreferenceSchema,
  letterSpacing: letterSpacingPreferenceSchema,
  simplifiedLanguage: z.boolean(),
  captionsEnabled: z.boolean(),
  screenReaderOptimized: z.boolean(),
  keyboardNavigation: z.boolean(),
  hideFromRanking: z.boolean().optional(),
  updatedAt: z.date(),
});

export const userPreferencesResponseSchema = z.object({
  preferences: userPreferencesSchema,
});

export const updatePreferencesBodySchema = z
  .object({
    fontSize: fontSizePreferenceSchema.optional(),
    contrastMode: contrastModePreferenceSchema.optional(),
    reducedMotion: z.boolean().optional(),
    lineSpacing: lineSpacingPreferenceSchema.optional(),
    letterSpacing: letterSpacingPreferenceSchema.optional(),
    simplifiedLanguage: z.boolean().optional(),
    captionsEnabled: z.boolean().optional(),
    screenReaderOptimized: z.boolean().optional(),
    keyboardNavigation: z.boolean().optional(),
    hideFromRanking: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    'Informe ao menos uma preferência para atualização.'
  );

export { errorResponseSchema };
