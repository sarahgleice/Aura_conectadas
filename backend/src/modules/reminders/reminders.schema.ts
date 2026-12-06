import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe o horário no formato HH:MM.');

export const reminderPeriodSchema = z.enum(['morning', 'afternoon', 'evening']);
export const reminderFrequencySchema = z.enum([
  'daily',
  'weekdays',
  'three_times_week',
  'weekly',
]);

export const updateReminderPreferencesBodySchema = z
  .object({
    morningEnabled: z.boolean(),
    morningTime: timeStringSchema,
    afternoonEnabled: z.boolean(),
    afternoonTime: timeStringSchema,
    eveningEnabled: z.boolean(),
    eveningTime: timeStringSchema,
    frequency: reminderFrequencySchema,
    quietHoursStart: timeStringSchema,
    quietHoursEnd: timeStringSchema,
    paused: z.boolean(),
  })
  .strict();

export const generateReminderBodySchema = z
  .object({
    period: reminderPeriodSchema.optional(),
  })
  .strict();

export const reminderLogIdParamsSchema = z.object({
  logId: z.string().uuid('Identificador de lembrete inválido.'),
});

export const reminderPreferencesDtoSchema = z.object({
  morningEnabled: z.boolean(),
  morningTime: z.string(),
  afternoonEnabled: z.boolean(),
  afternoonTime: z.string(),
  eveningEnabled: z.boolean(),
  eveningTime: z.string(),
  frequency: reminderFrequencySchema,
  quietHoursStart: z.string(),
  quietHoursEnd: z.string(),
  paused: z.boolean(),
  updatedAt: z.date(),
});

export const reminderLogItemSchema = z.object({
  id: z.string().uuid(),
  period: reminderPeriodSchema,
  title: z.string(),
  message: z.string(),
  actionTip: z.string(),
  scheduledFor: z.date(),
  viewedAt: z.date().nullable(),
  deliveryChannel: z.string(),
  createdAt: z.date(),
});

export const remindersOverviewResponseSchema = z.object({
  deliveryLimitationNotice: z.string(),
  preferences: reminderPreferencesDtoSchema,
  unreadCount: z.number().int().nonnegative(),
  logs: z.array(reminderLogItemSchema),
});

export const updateReminderPreferencesResponseSchema = z.object({
  preferences: reminderPreferencesDtoSchema,
  message: z.string(),
});

export const generateReminderResponseSchema = z.object({
  reminder: reminderLogItemSchema,
  message: z.string(),
});

export const markReminderViewedResponseSchema = z.object({
  reminder: reminderLogItemSchema,
});

export { errorResponseSchema };
