import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const uuidParamSchema = z.string().uuid('Identificador UUID inválido.');

export const trackIdParamsSchema = z.object({
  trackId: uuidParamSchema,
});

export const lessonIdParamsSchema = z.object({
  lessonId: uuidParamSchema,
});

export const challengeIdParamsSchema = z.object({
  challengeId: uuidParamSchema,
});

export const certificateCodeParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .min(10, 'Código de validação inválido.')
    .max(64, 'Código de validação inválido.')
    .regex(/^[A-Za-z0-9-]+$/, 'Formato de código de validação inválido.'),
});

export const submitChallengeBodySchema = z
  .object({
    selectedOptionId: z.string().uuid('selectedOptionId deve ser um UUID válido.'),
  })
  .strict();

export const challengeFeedbackSchema = z.object({
  evaluationSummary: z.string(),
  contextExplanation: z.string(),
  identifiedSignals: z.array(z.string()),
  missedSignals: z.array(z.string()),
  associatedRisks: z.array(z.string()),
  protectionAlternatives: z.array(z.string()),
  keyLearning: z.string(),
  recommendedContent: z.string(),
});

export const lumeTrackSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  objective: z.string(),
  estimatedHours: z.number().int().positive(),
  orderIndex: z.number().int().nonnegative(),
  isInstitutionalDemo: z.boolean(),
  totalLessons: z.number().int().nonnegative(),
  completedLessons: z.number().int().nonnegative(),
  progressPercent: z.number().int().min(0).max(100),
  hasCertificate: z.boolean(),
});

export const listTracksResponseSchema = z.object({
  tracks: z.array(lumeTrackSummarySchema),
});

export const lumeTrackDetailResponseSchema = z.object({
  track: lumeTrackSummarySchema.extend({
    modules: z.array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        title: z.string(),
        description: z.string(),
        orderIndex: z.number().int().nonnegative(),
        lessons: z.array(
          z.object({
            id: z.string().uuid(),
            slug: z.string(),
            title: z.string(),
            description: z.string(),
            orderIndex: z.number().int().nonnegative(),
            estimatedMinutes: z.number().int().positive(),
            difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
            activityType: z.enum([
              'educational_text',
              'contextual_scenario',
              'multiple_choice',
              'decision_scenario',
              'interactive_challenge',
            ]),
            pointsPossible: z.number().int().nonnegative(),
            progressStatus: z.enum(['not_started', 'in_progress', 'completed']),
            completedAt: z.date().nullable(),
          })
        ),
      })
    ),
  }),
});

export const lessonContentBlockSchema = z.object({
  type: z.enum(['paragraph', 'highlights', 'simulation_note']),
  title: z.string().optional(),
  body: z.string().optional(),
  items: z.array(z.string()).optional(),
});

export const lumeLessonDetailResponseSchema = z.object({
  lesson: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    trackId: z.string().uuid(),
    trackTitle: z.string(),
    moduleId: z.string().uuid(),
    moduleTitle: z.string(),
    title: z.string(),
    description: z.string(),
    learningObjective: z.string(),
    content: z.object({
      summary: z.string(),
      blocks: z.array(lessonContentBlockSchema),
    }),
    orderIndex: z.number().int().nonnegative(),
    estimatedMinutes: z.number().int().positive(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    activityType: z.enum([
      'educational_text',
      'contextual_scenario',
      'multiple_choice',
      'decision_scenario',
      'interactive_challenge',
    ]),
    pointsPossible: z.number().int().nonnegative(),
    completionCriteria: z.string(),
    progressStatus: z.enum(['not_started', 'in_progress', 'completed']),
    startedAt: z.date().nullable(),
    completedAt: z.date().nullable(),
    challenges: z.array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        title: z.string(),
        category: z.enum([
          'between_lines',
          'decision_under_pressure',
          'security_mission',
          'critical_thinking',
        ]),
        isEducationalSimulation: z.boolean(),
        simulationNotice: z.string(),
        context: z.string(),
        prompt: z.string(),
        pointsPossible: z.number().int().nonnegative(),
        options: z.array(
          z.object({
            id: z.string().uuid(),
            optionKey: z.string(),
            label: z.string(),
            orderIndex: z.number().int().nonnegative(),
          })
        ),
      })
    ),
  }),
});

export const startLessonResponseSchema = z.object({
  lessonId: z.string().uuid(),
  status: z.enum(['in_progress', 'completed']),
  startedAt: z.date(),
  completedAt: z.date().nullable(),
});

export const awardedBadgeSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string(),
  pointsBonus: z.number().int().nonnegative(),
  earnedAt: z.date(),
});

export const issuedCertificateSchema = z.object({
  id: z.string().uuid(),
  trackId: z.string().uuid(),
  avatarName: z.string(),
  trackTitle: z.string(),
  estimatedHours: z.number().int().positive(),
  validationCode: z.string(),
  status: z.enum(['issued', 'revoked']),
  completedAt: z.date(),
  issuedAt: z.date(),
});

export const completeLessonResponseSchema = z.object({
  lessonId: z.string().uuid(),
  status: z.enum(['in_progress', 'completed']),
  pointsAwarded: z.number().int().nonnegative(),
  totalUserPoints: z.number().int().nonnegative(),
  completedAt: z.date(),
  newlyEarnedBadges: z.array(awardedBadgeSchema),
  issuedCertificate: issuedCertificateSchema.nullable(),
});

export const submitChallengeResponseSchema = z.object({
  attemptId: z.string().uuid(),
  challengeId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
  outcome: z.enum(['safe_decision', 'partial_attention', 'needs_care']),
  pointsAwarded: z.number().int().nonnegative(),
  totalUserPoints: z.number().int().nonnegative(),
  lessonCompleted: z.boolean(),
  newlyEarnedBadges: z.array(awardedBadgeSchema),
  issuedCertificate: issuedCertificateSchema.nullable(),
  feedback: challengeFeedbackSchema,
});

export const progressResponseSchema = z.object({
  progress: z.object({
    totalPoints: z.number().int().nonnegative(),
    completedLessons: z.number().int().nonnegative(),
    totalPublishedLessons: z.number().int().nonnegative(),
    startedTracks: z.number().int().nonnegative(),
    activeTracks: z.number().int().nonnegative(),
    completedTracks: z.number().int().nonnegative(),
    earnedBadges: z.number().int().nonnegative(),
    earnedCertificates: z.number().int().nonnegative(),
    tracks: z.array(lumeTrackSummarySchema),
  }),
});

export const historyResponseSchema = z.object({
  attempts: z.array(
    z.object({
      id: z.string().uuid(),
      challengeId: z.string().uuid(),
      challengeTitle: z.string(),
      category: z.enum([
        'between_lines',
        'decision_under_pressure',
        'security_mission',
        'critical_thinking',
      ]),
      selectedOptionId: z.string().uuid(),
      selectedOptionLabel: z.string(),
      outcome: z.enum(['safe_decision', 'partial_attention', 'needs_care']),
      pointsAwarded: z.number().int().nonnegative(),
      feedback: challengeFeedbackSchema,
      createdAt: z.date(),
    })
  ),
  pointsLedger: z.array(
    z.object({
      id: z.string().uuid(),
      sourceType: z.enum([
        'lesson_completed',
        'challenge_completed',
        'badge_earned',
        'track_completed',
      ]),
      sourceId: z.string().uuid(),
      points: z.number().int(),
      description: z.string(),
      createdAt: z.date(),
    })
  ),
});

export const achievementsResponseSchema = z.object({
  achievements: z.array(
    z.object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
      description: z.string(),
      criteriaDescription: z.string(),
      pointsBonus: z.number().int().nonnegative(),
      earned: z.boolean(),
      earnedAt: z.date().nullable(),
    })
  ),
});

export const certificatesListResponseSchema = z.object({
  certificates: z.array(issuedCertificateSchema),
});

export const publicCertificateValidationResponseSchema = z.object({
  valid: z.boolean(),
  validationCode: z.string(),
  status: z.enum(['issued', 'revoked']),
  avatarName: z.string(),
  trackTitle: z.string(),
  estimatedHours: z.number().int().positive(),
  completedAt: z.date(),
  issuedAt: z.date(),
});

export { errorResponseSchema };
