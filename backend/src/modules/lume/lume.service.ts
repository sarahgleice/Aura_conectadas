import crypto from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import type {
  ChallengeFeedback,
  CompleteLessonResult,
  LessonContentPayload,
  LumeAchievementItem,
  LumeAwardedBadgeSummary,
  LumeDashboardSummary,
  LumeHistoryOverview,
  LumeIssuedCertificateSummary,
  LumeLessonDetail,
  LumeProgressOverview,
  LumeTrackDetail,
  LumeTrackSummary,
  PointSourceType,
  PublicCertificateValidation,
  SubmitChallengeResult,
} from './lume.types.js';

/**
 * Gera código público de validação de certificado com 96 bits de entropia.
 */
export function generateCertificateValidationCode(): string {
  const hex = crypto.randomBytes(12).toString('hex').toUpperCase();
  const groups = hex.match(/.{1,4}/g) ?? [];
  return `AURA-CERT-${groups.join('-')}`;
}

export function normalizeCertificateCode(code: string): string {
  return code.trim().toUpperCase();
}

export interface LumeService {
  listTracks(userId: string): Promise<LumeTrackSummary[]>;
  getTrackById(userId: string, trackId: string): Promise<LumeTrackDetail>;
  getLessonById(userId: string, lessonId: string): Promise<LumeLessonDetail>;
  startLesson(
    userId: string,
    lessonId: string
  ): Promise<{
    lessonId: string;
    status: 'in_progress' | 'completed';
    startedAt: Date;
    completedAt: Date | null;
  }>;
  completeLesson(userId: string, lessonId: string): Promise<CompleteLessonResult>;
  submitChallenge(
    userId: string,
    challengeId: string,
    selectedOptionId: string
  ): Promise<SubmitChallengeResult>;
  getProgress(userId: string): Promise<LumeProgressOverview>;
  getHistory(userId: string): Promise<LumeHistoryOverview>;
  getAchievements(userId: string): Promise<LumeAchievementItem[]>;
  getCertificates(userId: string): Promise<LumeIssuedCertificateSummary[]>;
  validateCertificateByCode(code: string): Promise<PublicCertificateValidation>;
  getDashboardSummary(userId: string): Promise<LumeDashboardSummary>;
}

async function awardPointsOnce(
  tx: Prisma.TransactionClient,
  userId: string,
  sourceType: PointSourceType,
  sourceId: string,
  points: number,
  description: string
): Promise<number> {
  if (points <= 0) {
    return 0;
  }

  const inserted = await tx.userPointLedger.createMany({
    data: [
      {
        userId,
        sourceType,
        sourceId,
        points,
        description,
      },
    ],
    skipDuplicates: true,
  });

  return inserted.count > 0 ? points : 0;
}

async function upsertChallengePoints(
  tx: Prisma.TransactionClient,
  userId: string,
  challengeId: string,
  targetPoints: number,
  description: string
): Promise<number> {
  if (targetPoints <= 0) {
    return 0;
  }

  const existing = await tx.userPointLedger.findUnique({
    where: {
      userId_sourceType_sourceId: {
        userId,
        sourceType: 'challenge_completed',
        sourceId: challengeId,
      },
    },
    select: { id: true, points: true },
  });

  if (!existing) {
    return awardPointsOnce(
      tx,
      userId,
      'challenge_completed',
      challengeId,
      targetPoints,
      description
    );
  }

  if (targetPoints > existing.points) {
    const delta = targetPoints - existing.points;
    await tx.userPointLedger.update({
      where: { id: existing.id },
      data: { points: targetPoints, description },
    });
    return delta;
  }

  return 0;
}

async function getTotalPoints(tx: Prisma.TransactionClient, userId: string): Promise<number> {
  const result = await tx.userPointLedger.aggregate({
    where: { userId },
    _sum: { points: true },
  });

  return result._sum.points ?? 0;
}

async function evaluateAndIssueTrackCertificate(
  tx: Prisma.TransactionClient,
  userId: string,
  trackId: string
): Promise<LumeIssuedCertificateSummary | null> {
  const track = await tx.lumeTrack.findFirst({
    where: { id: trackId, status: 'published' },
    select: {
      id: true,
      title: true,
      estimatedHours: true,
      modules: {
        where: { status: 'published' },
        select: {
          lessons: {
            where: { status: 'published' },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!track) {
    return null;
  }

  const lessonIds = track.modules.flatMap((mod) => mod.lessons.map((lesson) => lesson.id));
  if (lessonIds.length === 0) {
    return null;
  }

  const completedCount = await tx.userLessonProgress.count({
    where: {
      userId,
      lessonId: { in: lessonIds },
      status: 'completed',
    },
  });

  if (completedCount < lessonIds.length) {
    return null;
  }

  const existing = await tx.lumeCertificate.findUnique({
    where: {
      userId_trackId: { userId, trackId },
    },
    select: { id: true },
  });

  if (existing) {
    return null;
  }

  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { avatarName: true },
  });

  if (!user) {
    return null;
  }

  const now = new Date();
  const validationCode = generateCertificateValidationCode();

  const created = await tx.lumeCertificate.createMany({
    data: [
      {
        userId,
        trackId,
        avatarNameSnapshot: user.avatarName,
        trackTitleSnapshot: track.title,
        estimatedHours: track.estimatedHours,
        validationCode,
        status: 'issued',
        completedAt: now,
        issuedAt: now,
      },
    ],
    skipDuplicates: true,
  });

  if (created.count === 0) {
    return null;
  }

  const cert = await tx.lumeCertificate.findUnique({
    where: {
      userId_trackId: { userId, trackId },
    },
    select: {
      id: true,
      trackId: true,
      avatarNameSnapshot: true,
      trackTitleSnapshot: true,
      estimatedHours: true,
      validationCode: true,
      status: true,
      completedAt: true,
      issuedAt: true,
    },
  });

  if (!cert) {
    return null;
  }

  return {
    id: cert.id,
    trackId: cert.trackId,
    avatarName: cert.avatarNameSnapshot,
    trackTitle: cert.trackTitleSnapshot,
    estimatedHours: cert.estimatedHours,
    validationCode: cert.validationCode,
    status: cert.status,
    completedAt: cert.completedAt,
    issuedAt: cert.issuedAt,
  };
}

async function evaluateAndAwardBadges(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<LumeAwardedBadgeSummary[]> {
  const [badges, existingUserBadges, completedLessonsCount, safeAttempts, tracks, progressRows] =
    await Promise.all([
      tx.lumeBadge.findMany({ orderBy: { code: 'asc' } }),
      tx.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
      tx.userLessonProgress.count({
        where: {
          userId,
          status: 'completed',
          lesson: {
            status: 'published',
            module: { status: 'published', track: { status: 'published' } },
          },
        },
      }),
      tx.userChallengeAttempt.findMany({
        where: { userId, outcome: 'safe_decision' },
        select: {
          challengeId: true,
          challenge: { select: { category: true } },
        },
      }),
      tx.lumeTrack.findMany({
        where: { status: 'published' },
        select: {
          slug: true,
          modules: {
            where: { status: 'published' },
            select: {
              lessons: {
                where: { status: 'published' },
                select: { id: true },
              },
            },
          },
        },
      }),
      tx.userLessonProgress.findMany({
        where: { userId, status: 'completed' },
        select: { lessonId: true },
      }),
    ]);

  const earnedBadgeIds = new Set(existingUserBadges.map((item) => item.badgeId));
  const completedLessonIds = new Set(progressRows.map((item) => item.lessonId));

  const completedTrackSlugs = new Set<string>();
  for (const track of tracks) {
    const lessonIds = track.modules.flatMap((mod) => mod.lessons.map((l) => l.id));
    if (lessonIds.length > 0 && lessonIds.every((id) => completedLessonIds.has(id))) {
      completedTrackSlugs.add(track.slug);
    }
  }

  const distinctSafeChallengeIds = new Set(safeAttempts.map((a) => a.challengeId));
  const hasBetweenLinesSafe = safeAttempts.some(
    (a) => a.challenge.category === 'between_lines'
  );
  const hasDecisionUnderPressureSafe = safeAttempts.some(
    (a) => a.challenge.category === 'decision_under_pressure'
  );

  let runningPoints = await getTotalPoints(tx, userId);

  const criteriaCheck: Record<string, () => boolean> = {
    first_steps: () => completedLessonsCount >= 1,
    attentive_eye: () => hasBetweenLinesSafe,
    conscious_decision: () => hasDecisionUnderPressureSafe,
    digital_guardian: () => completedTrackSlugs.has('protecao-digital'),
    investigative_mind: () => distinctSafeChallengeIds.size >= 3,
    autonomy_in_progress: () => runningPoints >= 100,
  };

  // Avalia primeiro medalhas que não dependem de pontuação acumulada para somar bônus antes de checar 100 pts.
  const orderedBadges = [...badges].sort((a, b) => {
    if (a.code === 'autonomy_in_progress') return 1;
    if (b.code === 'autonomy_in_progress') return -1;
    return a.code.localeCompare(b.code);
  });

  const newlyEarned: LumeAwardedBadgeSummary[] = [];

  for (const badge of orderedBadges) {
    if (earnedBadgeIds.has(badge.id)) {
      continue;
    }

    const matches = criteriaCheck[badge.code]?.() ?? false;
    if (!matches) {
      continue;
    }

    const now = new Date();
    const inserted = await tx.userBadge.createMany({
      data: [{ userId, badgeId: badge.id, earnedAt: now }],
      skipDuplicates: true,
    });

    if (inserted.count > 0) {
      earnedBadgeIds.add(badge.id);

      if (badge.pointsBonus > 0) {
        const bonusAwarded = await awardPointsOnce(
          tx,
          userId,
          'badge_earned',
          badge.id,
          badge.pointsBonus,
          `Medalha conquistada: ${badge.name}`
        );
        runningPoints += bonusAwarded;
      }

      newlyEarned.push({
        id: badge.id,
        code: badge.code,
        name: badge.name,
        description: badge.description,
        pointsBonus: badge.pointsBonus,
        earnedAt: now,
      });
    }
  }

  return newlyEarned;
}

/**
 * Cria o serviço do motor de aprendizagem LUME.
 */
export function createLumeService(prisma: PrismaClient): LumeService {
  async function computeTracksWithProgress(userId: string): Promise<LumeTrackSummary[]> {
    const [tracks, progressList, certificates] = await Promise.all([
      prisma.lumeTrack.findMany({
        where: { status: 'published' },
        orderBy: { orderIndex: 'asc' },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          objective: true,
          estimatedHours: true,
          orderIndex: true,
          isInstitutionalDemo: true,
          modules: {
            where: { status: 'published' },
            select: {
              lessons: {
                where: { status: 'published' },
                select: { id: true },
              },
            },
          },
        },
      }),
      prisma.userLessonProgress.findMany({
        where: { userId, status: 'completed' },
        select: { lessonId: true },
      }),
      prisma.lumeCertificate.findMany({
        where: { userId, status: 'issued' },
        select: { trackId: true },
      }),
    ]);

    const completedSet = new Set(progressList.map((item) => item.lessonId));
    const certifiedTrackIds = new Set(certificates.map((cert) => cert.trackId));

    return tracks.map((track) => {
      const lessonIds = track.modules.flatMap((mod) => mod.lessons.map((lesson) => lesson.id));
      const totalLessons = lessonIds.length;
      const completedLessons = lessonIds.filter((id) => completedSet.has(id)).length;
      const progressPercent =
        totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

      return {
        id: track.id,
        slug: track.slug,
        title: track.title,
        description: track.description,
        objective: track.objective,
        estimatedHours: track.estimatedHours,
        orderIndex: track.orderIndex,
        isInstitutionalDemo: track.isInstitutionalDemo,
        totalLessons,
        completedLessons,
        progressPercent,
        hasCertificate: certifiedTrackIds.has(track.id),
      };
    });
  }

  return {
    async listTracks(userId: string): Promise<LumeTrackSummary[]> {
      return computeTracksWithProgress(userId);
    },

    async getTrackById(userId: string, trackId: string): Promise<LumeTrackDetail> {
      const track = await prisma.lumeTrack.findFirst({
        where: { id: trackId, status: 'published' },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          objective: true,
          estimatedHours: true,
          orderIndex: true,
          isInstitutionalDemo: true,
          modules: {
            where: { status: 'published' },
            orderBy: { orderIndex: 'asc' },
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              orderIndex: true,
              lessons: {
                where: { status: 'published' },
                orderBy: { orderIndex: 'asc' },
                select: {
                  id: true,
                  slug: true,
                  title: true,
                  description: true,
                  orderIndex: true,
                  estimatedMinutes: true,
                  difficulty: true,
                  activityType: true,
                  pointsPossible: true,
                },
              },
            },
          },
        },
      });

      if (!track) {
        throw new NotFoundError('Trilha não encontrada.');
      }

      const lessonIds = track.modules.flatMap((mod) => mod.lessons.map((lesson) => lesson.id));

      const [progressRows, certificate] = await Promise.all([
        prisma.userLessonProgress.findMany({
          where: { userId, lessonId: { in: lessonIds } },
          select: { lessonId: true, status: true, completedAt: true },
        }),
        prisma.lumeCertificate.findUnique({
          where: { userId_trackId: { userId, trackId } },
          select: { status: true },
        }),
      ]);

      const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
      const totalLessons = lessonIds.length;
      const completedLessons = progressRows.filter((row) => row.status === 'completed').length;
      const progressPercent =
        totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

      return {
        id: track.id,
        slug: track.slug,
        title: track.title,
        description: track.description,
        objective: track.objective,
        estimatedHours: track.estimatedHours,
        orderIndex: track.orderIndex,
        isInstitutionalDemo: track.isInstitutionalDemo,
        totalLessons,
        completedLessons,
        progressPercent,
        hasCertificate: certificate?.status === 'issued',
        modules: track.modules.map((mod) => ({
          id: mod.id,
          slug: mod.slug,
          title: mod.title,
          description: mod.description,
          orderIndex: mod.orderIndex,
          lessons: mod.lessons.map((lesson) => {
            const prog = progressMap.get(lesson.id);
            return {
              ...lesson,
              progressStatus: prog ? prog.status : 'not_started',
              completedAt: prog?.completedAt ?? null,
            };
          }),
        })),
      };
    },

    async getLessonById(userId: string, lessonId: string): Promise<LumeLessonDetail> {
      const lesson = await prisma.lumeLesson.findFirst({
        where: {
          id: lessonId,
          status: 'published',
          module: {
            status: 'published',
            track: { status: 'published' },
          },
        },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          learningObjective: true,
          content: true,
          orderIndex: true,
          estimatedMinutes: true,
          difficulty: true,
          activityType: true,
          pointsPossible: true,
          completionCriteria: true,
          module: {
            select: {
              id: true,
              title: true,
              track: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
          challenges: {
            where: { status: 'published' },
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              slug: true,
              title: true,
              category: true,
              isEducationalSimulation: true,
              simulationNotice: true,
              context: true,
              prompt: true,
              pointsPossible: true,
              options: {
                orderBy: { orderIndex: 'asc' },
                select: {
                  id: true,
                  optionKey: true,
                  label: true,
                  orderIndex: true,
                },
              },
            },
          },
        },
      });

      if (!lesson) {
        throw new NotFoundError('Lição não encontrada.');
      }

      const progress = await prisma.userLessonProgress.findUnique({
        where: {
          userId_lessonId: { userId, lessonId },
        },
        select: {
          status: true,
          startedAt: true,
          completedAt: true,
        },
      });

      return {
        id: lesson.id,
        slug: lesson.slug,
        trackId: lesson.module.track.id,
        trackTitle: lesson.module.track.title,
        moduleId: lesson.module.id,
        moduleTitle: lesson.module.title,
        title: lesson.title,
        description: lesson.description,
        learningObjective: lesson.learningObjective,
        content: lesson.content as unknown as LessonContentPayload,
        orderIndex: lesson.orderIndex,
        estimatedMinutes: lesson.estimatedMinutes,
        difficulty: lesson.difficulty,
        activityType: lesson.activityType,
        pointsPossible: lesson.pointsPossible,
        completionCriteria: lesson.completionCriteria,
        progressStatus: progress ? progress.status : 'not_started',
        startedAt: progress?.startedAt ?? null,
        completedAt: progress?.completedAt ?? null,
        challenges: lesson.challenges,
      };
    },

    async startLesson(userId: string, lessonId: string) {
      const lesson = await prisma.lumeLesson.findFirst({
        where: {
          id: lessonId,
          status: 'published',
          module: {
            status: 'published',
            track: { status: 'published' },
          },
        },
        select: { id: true },
      });

      if (!lesson) {
        throw new NotFoundError('Lição não encontrada.');
      }

      await prisma.userLessonProgress.createMany({
        data: [{ userId, lessonId, status: 'in_progress' }],
        skipDuplicates: true,
      });

      const progress = await prisma.userLessonProgress.findUniqueOrThrow({
        where: { userId_lessonId: { userId, lessonId } },
        select: {
          lessonId: true,
          status: true,
          startedAt: true,
          completedAt: true,
        },
      });

      return progress;
    },

    async completeLesson(userId: string, lessonId: string): Promise<CompleteLessonResult> {
      return prisma.$transaction(async (tx) => {
        const lesson = await tx.lumeLesson.findFirst({
          where: {
            id: lessonId,
            status: 'published',
            module: {
              status: 'published',
              track: { status: 'published' },
            },
          },
          select: {
            id: true,
            title: true,
            pointsPossible: true,
            module: {
              select: {
                track: {
                  select: { id: true },
                },
              },
            },
            challenges: {
              where: { status: 'published' },
              select: { id: true },
            },
          },
        });

        if (!lesson) {
          throw new NotFoundError('Lição não encontrada.');
        }

        if (lesson.challenges.length > 0) {
          throw new BadRequestError(
            'Esta lição contém desafio interativo. Envie sua decisão no desafio para concluí-la.'
          );
        }

        const existingProgress = await tx.userLessonProgress.findUnique({
          where: { userId_lessonId: { userId, lessonId } },
          select: { status: true, completedAt: true },
        });

        const now = new Date();
        const completedAt = existingProgress?.completedAt ?? now;

        const saved = await tx.userLessonProgress.upsert({
          where: { userId_lessonId: { userId, lessonId } },
          create: {
            userId,
            lessonId,
            status: 'completed',
            startedAt: now,
            completedAt,
          },
          update: {
            status: 'completed',
            completedAt,
          },
          select: {
            status: true,
            completedAt: true,
          },
        });

        const pointsAwarded = await awardPointsOnce(
          tx,
          userId,
          'lesson_completed',
          lesson.id,
          lesson.pointsPossible,
          `Lição concluída: ${lesson.title}`
        );

        const issuedCertificate = await evaluateAndIssueTrackCertificate(
          tx,
          userId,
          lesson.module.track.id
        );
        const newlyEarnedBadges = await evaluateAndAwardBadges(tx, userId);
        const totalUserPoints = await getTotalPoints(tx, userId);

        return {
          lessonId: lesson.id,
          status: saved.status,
          pointsAwarded,
          totalUserPoints,
          completedAt: saved.completedAt ?? completedAt,
          newlyEarnedBadges,
          issuedCertificate,
        };
      });
    },

    async submitChallenge(
      userId: string,
      challengeId: string,
      selectedOptionId: string
    ): Promise<SubmitChallengeResult> {
      return prisma.$transaction(async (tx) => {
        const challenge = await tx.lumeChallenge.findFirst({
          where: {
            id: challengeId,
            status: 'published',
            lesson: {
              status: 'published',
              module: {
                status: 'published',
                track: { status: 'published' },
              },
            },
          },
          select: {
            id: true,
            title: true,
            lesson: {
              select: {
                id: true,
                title: true,
                pointsPossible: true,
                module: {
                  select: {
                    track: {
                      select: { id: true },
                    },
                  },
                },
                challenges: {
                  where: { status: 'published' },
                  select: { id: true },
                },
              },
            },
            options: {
              select: {
                id: true,
                outcome: true,
                pointsAwarded: true,
                feedback: true,
              },
            },
          },
        });

        if (!challenge) {
          throw new NotFoundError('Desafio não encontrado.');
        }

        const chosenOption = challenge.options.find((opt) => opt.id === selectedOptionId);
        if (!chosenOption) {
          throw new BadRequestError('Alternativa selecionada não pertence a este desafio.');
        }

        const feedback = chosenOption.feedback as unknown as ChallengeFeedback;

        const pointsFromChallenge = await upsertChallengePoints(
          tx,
          userId,
          challenge.id,
          chosenOption.pointsAwarded,
          `Desafio LUME: ${challenge.title}`
        );

        const attempt = await tx.userChallengeAttempt.create({
          data: {
            userId,
            challengeId: challenge.id,
            selectedOptionId: chosenOption.id,
            outcome: chosenOption.outcome,
            pointsAwarded: pointsFromChallenge,
            feedback: chosenOption.feedback as Prisma.InputJsonValue,
          },
          select: { id: true },
        });

        await tx.userLessonProgress.createMany({
          data: [{ userId, lessonId: challenge.lesson.id, status: 'in_progress' }],
          skipDuplicates: true,
        });

        const lessonChallengeIds = challenge.lesson.challenges.map((c) => c.id);
        const safeAttemptsInLesson = await tx.userChallengeAttempt.findMany({
          where: {
            userId,
            challengeId: { in: lessonChallengeIds },
            outcome: 'safe_decision',
          },
          select: { challengeId: true },
        });

        const completedChallengeSet = new Set(safeAttemptsInLesson.map((a) => a.challengeId));
        const allLessonChallengesSafe = lessonChallengeIds.every((id) =>
          completedChallengeSet.has(id)
        );

        let lessonCompleted = false;
        let pointsFromLesson = 0;

        if (allLessonChallengesSafe) {
          const existingLessonProgress = await tx.userLessonProgress.findUnique({
            where: {
              userId_lessonId: { userId, lessonId: challenge.lesson.id },
            },
            select: { status: true, completedAt: true },
          });

          const completedAt = existingLessonProgress?.completedAt ?? new Date();
          await tx.userLessonProgress.update({
            where: {
              userId_lessonId: { userId, lessonId: challenge.lesson.id },
            },
            data: {
              status: 'completed',
              completedAt,
            },
          });

          lessonCompleted = true;
          pointsFromLesson = await awardPointsOnce(
            tx,
            userId,
            'lesson_completed',
            challenge.lesson.id,
            challenge.lesson.pointsPossible,
            `Lição concluída: ${challenge.lesson.title}`
          );
        } else {
          const currentProgress = await tx.userLessonProgress.findUnique({
            where: {
              userId_lessonId: { userId, lessonId: challenge.lesson.id },
            },
            select: { status: true },
          });
          lessonCompleted = currentProgress?.status === 'completed';
        }

        const issuedCertificate = await evaluateAndIssueTrackCertificate(
          tx,
          userId,
          challenge.lesson.module.track.id
        );
        const newlyEarnedBadges = await evaluateAndAwardBadges(tx, userId);
        const totalUserPoints = await getTotalPoints(tx, userId);

        return {
          attemptId: attempt.id,
          challengeId: challenge.id,
          selectedOptionId: chosenOption.id,
          outcome: chosenOption.outcome,
          pointsAwarded: pointsFromChallenge + pointsFromLesson,
          totalUserPoints,
          lessonCompleted,
          newlyEarnedBadges,
          issuedCertificate,
          feedback,
        };
      });
    },

    async getProgress(userId: string): Promise<LumeProgressOverview> {
      const [tracks, pointsAgg, badgeCount, certificateCount, startedLessonTracks] =
        await Promise.all([
          computeTracksWithProgress(userId),
          prisma.userPointLedger.aggregate({
            where: { userId },
            _sum: { points: true },
          }),
          prisma.userBadge.count({ where: { userId } }),
          prisma.lumeCertificate.count({ where: { userId, status: 'issued' } }),
          prisma.userLessonProgress.findMany({
            where: { userId },
            select: {
              lesson: {
                select: {
                  module: { select: { trackId: true } },
                },
              },
            },
          }),
        ]);

      const startedTrackIds = new Set(
        startedLessonTracks.map((item) => item.lesson.module.trackId)
      );

      const completedLessons = tracks.reduce((sum, t) => sum + t.completedLessons, 0);
      const totalPublishedLessons = tracks.reduce((sum, t) => sum + t.totalLessons, 0);
      const completedTracks = tracks.filter(
        (t) => t.totalLessons > 0 && t.completedLessons === t.totalLessons
      ).length;
      const startedTracks = tracks.filter(
        (t) => startedTrackIds.has(t.id) || t.completedLessons > 0
      ).length;
      const activeTracks = tracks.filter(
        (t) =>
          (startedTrackIds.has(t.id) || t.completedLessons > 0) &&
          !(t.totalLessons > 0 && t.completedLessons === t.totalLessons)
      ).length;

      return {
        totalPoints: pointsAgg._sum.points ?? 0,
        completedLessons,
        totalPublishedLessons,
        startedTracks,
        activeTracks,
        completedTracks,
        earnedBadges: badgeCount,
        earnedCertificates: certificateCount,
        tracks,
      };
    },

    async getHistory(userId: string): Promise<LumeHistoryOverview> {
      const [attempts, ledger] = await Promise.all([
        prisma.userChallengeAttempt.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            challengeId: true,
            selectedOptionId: true,
            outcome: true,
            pointsAwarded: true,
            feedback: true,
            createdAt: true,
            challenge: {
              select: {
                title: true,
                category: true,
              },
            },
            selectedOption: {
              select: {
                label: true,
              },
            },
          },
        }),
        prisma.userPointLedger.findMany({
          where: {
            userId,
            sourceType: {
              in: ['lesson_completed', 'challenge_completed', 'badge_earned', 'track_completed'],
            },
          },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            sourceType: true,
            sourceId: true,
            points: true,
            description: true,
            createdAt: true,
          },
        }),
      ]);

      return {
        attempts: attempts.map((attempt) => ({
          id: attempt.id,
          challengeId: attempt.challengeId,
          challengeTitle: attempt.challenge.title,
          category: attempt.challenge.category,
          selectedOptionId: attempt.selectedOptionId,
          selectedOptionLabel: attempt.selectedOption.label,
          outcome: attempt.outcome,
          pointsAwarded: attempt.pointsAwarded,
          feedback: attempt.feedback as unknown as ChallengeFeedback,
          createdAt: attempt.createdAt,
        })),
        pointsLedger: ledger.map((entry) => ({
          ...entry,
          sourceType: entry.sourceType as PointSourceType,
        })),
      };
    },

    async getAchievements(userId: string): Promise<LumeAchievementItem[]> {
      const [badges, earnedBadges] = await Promise.all([
        prisma.lumeBadge.findMany({ orderBy: { code: 'asc' } }),
        prisma.userBadge.findMany({
          where: { userId },
          select: { badgeId: true, earnedAt: true },
        }),
      ]);

      const earnedMap = new Map(earnedBadges.map((item) => [item.badgeId, item.earnedAt]));

      return badges.map((badge) => {
        const earnedAt = earnedMap.get(badge.id) ?? null;
        return {
          id: badge.id,
          code: badge.code,
          name: badge.name,
          description: badge.description,
          criteriaDescription: badge.criteriaDescription,
          pointsBonus: badge.pointsBonus,
          earned: earnedAt !== null,
          earnedAt,
        };
      });
    },

    async getCertificates(userId: string): Promise<LumeIssuedCertificateSummary[]> {
      const certificates = await prisma.lumeCertificate.findMany({
        where: { userId },
        orderBy: { issuedAt: 'desc' },
        select: {
          id: true,
          trackId: true,
          avatarNameSnapshot: true,
          trackTitleSnapshot: true,
          estimatedHours: true,
          validationCode: true,
          status: true,
          completedAt: true,
          issuedAt: true,
        },
      });

      return certificates.map((cert) => ({
        id: cert.id,
        trackId: cert.trackId,
        avatarName: cert.avatarNameSnapshot,
        trackTitle: cert.trackTitleSnapshot,
        estimatedHours: cert.estimatedHours,
        validationCode: cert.validationCode,
        status: cert.status,
        completedAt: cert.completedAt,
        issuedAt: cert.issuedAt,
      }));
    },

    async validateCertificateByCode(code: string): Promise<PublicCertificateValidation> {
      const normalized = normalizeCertificateCode(code);

      const cert = await prisma.lumeCertificate.findUnique({
        where: { validationCode: normalized },
        select: {
          validationCode: true,
          status: true,
          avatarNameSnapshot: true,
          trackTitleSnapshot: true,
          estimatedHours: true,
          completedAt: true,
          issuedAt: true,
        },
      });

      if (!cert) {
        throw new NotFoundError('Certificado não encontrado para o código informado.');
      }

      return {
        valid: cert.status === 'issued',
        validationCode: cert.validationCode,
        status: cert.status,
        avatarName: cert.avatarNameSnapshot,
        trackTitle: cert.trackTitleSnapshot,
        estimatedHours: cert.estimatedHours,
        completedAt: cert.completedAt,
        issuedAt: cert.issuedAt,
      };
    },

    async getDashboardSummary(userId: string): Promise<LumeDashboardSummary> {
      const progress = await this.getProgress(userId);
      return {
        points: progress.totalPoints,
        completedLessons: progress.completedLessons,
        activeTracks: progress.activeTracks,
        completedTracks: progress.completedTracks,
        earnedBadges: progress.earnedBadges,
        earnedCertificates: progress.earnedCertificates,
        publishedTracksCount: progress.tracks.length,
      };
    },
  };
}
