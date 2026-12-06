import type {
  CourseAvailabilityStatus,
  CourseModality,
  CoursePricingModel,
  DifficultyLevel,
  KnowledgeCategory,
  Prisma,
  PrismaClient,
  UserCourseProgressStatus,
} from '@prisma/client';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import {
  sanitizeEditorialText,
  sanitizeOptionalEditorialText,
  sanitizeStringArray,
  validateExternalUrl,
} from './content-sanitizer.js';

const EXTERNAL_COURSE_COMPLETED_POINTS = 25;
const LEARNING_TRACK_COMPLETED_POINTS = 40;

export const PRICING_MODEL_LABELS: Record<CoursePricingModel, string> = {
  free_with_certificate: 'Gratuito, inclusive certificado',
  free_paid_certificate: 'Curso gratuito, certificado pago',
  free_with_conditions: 'Gratuito com condições ou limitações',
  paid: 'Pago',
};

export const LEVEL_LABELS: Record<DifficultyLevel, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
};

export const MODALITY_LABELS: Record<CourseModality, string> = {
  online_self_paced: 'Online autoinstrucional',
  online_live: 'Online ao vivo',
  hybrid: 'Híbrido',
  in_person: 'Presencial',
};

const AVAILABILITY_LABELS: Record<CourseAvailabilityStatus, string> = {
  available: 'Disponível',
  temporarily_unavailable: 'Temporariamente indisponível',
  archived: 'Arquivado',
  unverified: 'Não verificado',
};

function assertPricingIntegrity(pricingModel: CoursePricingModel, isFreeVerified: boolean): void {
  const claimsFree =
    pricingModel === 'free_with_certificate' ||
    pricingModel === 'free_paid_certificate' ||
    pricingModel === 'free_with_conditions';

  if (claimsFree && !isFreeVerified) {
    throw new BadRequestError(
      'Nunca classifique um curso como gratuito sem confirmar a verificação da gratuidade (isFreeVerified).'
    );
  }
}

export interface CourseUserProgressDto {
  saved: boolean;
  status: UserCourseProgressStatus;
  personalNotes: string | null;
  certificateObtained: boolean;
  interestTag: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
}

export interface ExternalCourseDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverImageUrl: string | null;
  officialUrl: string;
  externalHostingNotice: string;
  platform: {
    id: string;
    slug: string;
    name: string;
    officialUrl: string;
    trusted: boolean;
  };
  category: {
    id: string;
    slug: string;
    name: string;
  };
  track: {
    id: string;
    slug: string;
    title: string;
  } | null;
  trackModule: {
    id: string;
    title: string;
  } | null;
  workloadHours: number | null;
  level: DifficultyLevel;
  levelLabel: string;
  language: string;
  modality: CourseModality;
  modalityLabel: string;
  prerequisites: string | null;
  availabilityStatus: CourseAvailabilityStatus;
  availabilityLabel: string;
  lastVerifiedAt: Date | null;
  pricingModel: CoursePricingModel;
  pricingLabel: string;
  isFreeVerified: boolean;
  certificateInfo: string;
  additionalCostsInfo: string | null;
  featured: boolean;
  userProgress: CourseUserProgressDto | null;
}

export interface LearningTrackDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  objective: string;
  level: DifficultyLevel;
  levelLabel: string;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  category: {
    id: string;
    slug: string;
    name: string;
  };
  coursesCount: number;
  completedCoursesCount: number;
  progressPercent: number;
  relatedPillCategories: string[];
  complementaryResources: Array<{ title: string; type: string; description: string }>;
  legacyLumeTrackSlug: string | null;
}

function mapCourse(
  c: {
    id: string;
    slug: string;
    title: string;
    description: string;
    coverImageUrl: string | null;
    officialUrl: string;
    workloadHours: number | null;
    level: DifficultyLevel;
    language: string;
    modality: CourseModality;
    prerequisites: string | null;
    availabilityStatus: CourseAvailabilityStatus;
    lastVerifiedAt: Date | null;
    pricingModel: CoursePricingModel;
    isFreeVerified: boolean;
    certificateInfo: string;
    additionalCostsInfo: string | null;
    featured: boolean;
    platform: { id: string; slug: string; name: string; officialUrl: string; trusted: boolean };
    category: { id: string; slug: string; name: string };
    track: { id: string; slug: string; title: string } | null;
    trackModule: { id: string; title: string } | null;
    userProgress?: Array<{
      saved: boolean;
      status: UserCourseProgressStatus;
      personalNotes: string | null;
      certificateObtained: boolean;
      interestTag: string | null;
      startedAt: Date | null;
      completedAt: Date | null;
    }>;
  }
): ExternalCourseDto {
  const prog = c.userProgress?.[0] ?? null;
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    description: c.description,
    coverImageUrl: c.coverImageUrl,
    officialUrl: c.officialUrl,
    externalHostingNotice: `Curso hospedado e ministrado externamente por ${c.platform.name}. Ao acessar, você sairá da AURA e o progresso na plataforma externa é informado manualmente por você.`,
    platform: c.platform,
    category: c.category,
    track: c.track,
    trackModule: c.trackModule,
    workloadHours: c.workloadHours,
    level: c.level,
    levelLabel: LEVEL_LABELS[c.level],
    language: c.language,
    modality: c.modality,
    modalityLabel: MODALITY_LABELS[c.modality],
    prerequisites: c.prerequisites,
    availabilityStatus: c.availabilityStatus,
    availabilityLabel: AVAILABILITY_LABELS[c.availabilityStatus],
    lastVerifiedAt: c.lastVerifiedAt,
    pricingModel: c.pricingModel,
    pricingLabel: PRICING_MODEL_LABELS[c.pricingModel],
    isFreeVerified: c.isFreeVerified,
    certificateInfo: c.certificateInfo,
    additionalCostsInfo: c.additionalCostsInfo,
    featured: c.featured,
    userProgress: prog
      ? {
          saved: prog.saved,
          status: prog.status,
          personalNotes: prog.personalNotes,
          certificateObtained: prog.certificateObtained,
          interestTag: prog.interestTag,
          startedAt: prog.startedAt,
          completedAt: prog.completedAt,
        }
      : null,
  };
}

async function awardLedgerPointsOnce(
  tx: Prisma.TransactionClient,
  userId: string,
  sourceType: 'external_course_completed' | 'learning_track_completed',
  sourceId: string,
  points: number,
  description: string
): Promise<number> {
  const res = await tx.userPointLedger.createMany({
    data: [{ userId, sourceType, sourceId, points, description }],
    skipDuplicates: true,
  });
  return res.count > 0 ? points : 0;
}

export function createTracksService(prisma: PrismaClient) {
  return {
    async getOverview(userId: string) {
      const [categories, tracks, courses, userProgress, eduPref, relatedPills] = await Promise.all([
        prisma.learningCategory.findMany({
          where: { active: true },
          orderBy: { orderIndex: 'asc' },
        }),
        prisma.learningTrack.findMany({
          where: { status: 'published' },
          orderBy: { orderIndex: 'asc' },
          include: {
            category: { select: { id: true, slug: true, name: true } },
            courses: {
              where: { availabilityStatus: 'available' },
              select: { id: true },
            },
          },
        }),
        prisma.externalCourse.findMany({
          where: { availabilityStatus: 'available' },
          orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
          include: {
            platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
            category: { select: { id: true, slug: true, name: true } },
            track: { select: { id: true, slug: true, title: true } },
            trackModule: { select: { id: true, title: true } },
            userProgress: { where: { userId } },
          },
        }),
        prisma.userCourseProgress.findMany({ where: { userId } }),
        prisma.userEducationPreference.findUnique({ where: { userId } }),
        prisma.knowledgePill.findMany({
          where: { status: 'published' },
          take: 4,
          orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }],
          select: { id: true, slug: true, title: true, description: true, estimatedReadMinutes: true },
        }),
      ]);

      const completedSet = new Set(
        userProgress.filter((p) => p.status === 'completed').map((p) => p.courseId)
      );

      const mappedTracks: LearningTrackDto[] = tracks.map((t) => {
        const total = t.courses.length;
        const completed = t.courses.filter((c) => completedSet.has(c.id)).length;
        return {
          id: t.id,
          slug: t.slug,
          title: t.title,
          description: t.description,
          objective: t.objective,
          level: t.level,
          levelLabel: LEVEL_LABELS[t.level],
          featured: t.featured,
          status: t.status,
          category: t.category,
          coursesCount: total,
          completedCoursesCount: completed,
          progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
          relatedPillCategories: (t.relatedPillCategories as string[]) ?? [],
          complementaryResources:
            (t.complementaryResources as Array<{ title: string; type: string; description: string }>) ?? [],
          legacyLumeTrackSlug: t.legacyLumeTrackSlug,
        };
      });

      const mappedCourses = courses.map(mapCourse);

      return {
        personalizationEnabled: eduPref?.personalizationEnabled ?? true,
        categories,
        tracks: mappedTracks,
        featuredCourses: mappedCourses.filter((c) => c.featured).slice(0, 6),
        recentCourses: mappedCourses.slice(0, 6),
        myProgressSummary: {
          savedCount: userProgress.filter((p) => p.saved).length,
          inProgressCount: userProgress.filter((p) => p.status === 'in_progress').length,
          completedCount: userProgress.filter((p) => p.status === 'completed').length,
        },
        recommendedPills: relatedPills,
      };
    },

    async listCourses(
      userId: string,
      filters: {
        search?: string;
        categorySlug?: string;
        trackId?: string;
        level?: DifficultyLevel;
        pricingModel?: CoursePricingModel;
        workloadBucket?: 'short' | 'medium' | 'long';
        progressFilter?: 'saved' | 'in_progress' | 'completed';
        featured?: 'true' | 'false';
      }
    ) {
      const searchLower = filters.search?.trim().toLowerCase();

      const courses = await prisma.externalCourse.findMany({
        where: {
          availabilityStatus: 'available',
          ...(filters.categorySlug ? { category: { slug: filters.categorySlug } } : {}),
          ...(filters.trackId ? { trackId: filters.trackId } : {}),
          ...(filters.level ? { level: filters.level } : {}),
          ...(filters.pricingModel ? { pricingModel: filters.pricingModel } : {}),
          ...(filters.featured ? { featured: filters.featured === 'true' } : {}),
        },
        orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { createdAt: 'desc' }],
        include: {
          platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
          category: { select: { id: true, slug: true, name: true } },
          track: { select: { id: true, slug: true, title: true } },
          trackModule: { select: { id: true, title: true } },
          userProgress: { where: { userId } },
        },
      });

      const filtered = courses.filter((c) => {
        if (searchLower) {
          const hay = `${c.title} ${c.description} ${c.platform.name} ${c.category.name}`.toLowerCase();
          if (!hay.includes(searchLower)) return false;
        }
        if (filters.workloadBucket) {
          const h = c.workloadHours ?? 0;
          if (filters.workloadBucket === 'short' && (h === 0 || h > 5)) return false;
          if (filters.workloadBucket === 'medium' && (h <= 5 || h > 15)) return false;
          if (filters.workloadBucket === 'long' && h <= 15) return false;
        }
        if (filters.progressFilter) {
          const prog = c.userProgress[0];
          if (!prog) return false;
          if (filters.progressFilter === 'saved' && !prog.saved) return false;
          if (filters.progressFilter === 'in_progress' && prog.status !== 'in_progress') return false;
          if (filters.progressFilter === 'completed' && prog.status !== 'completed') return false;
        }
        return true;
      });

      return { courses: filtered.map(mapCourse) };
    },

    async getTrackDetail(userId: string, trackIdOrSlug: string) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        trackIdOrSlug
      );
      const track = await prisma.learningTrack.findFirst({
        where: {
          status: 'published',
          ...(isUuid ? { id: trackIdOrSlug } : { slug: trackIdOrSlug }),
        },
        include: {
          category: { select: { id: true, slug: true, name: true } },
          modules: {
            orderBy: { orderIndex: 'asc' },
            include: {
              courses: {
                where: { availabilityStatus: 'available' },
                orderBy: { orderIndex: 'asc' },
                include: {
                  platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
                  category: { select: { id: true, slug: true, name: true } },
                  track: { select: { id: true, slug: true, title: true } },
                  trackModule: { select: { id: true, title: true } },
                  userProgress: { where: { userId } },
                },
              },
            },
          },
          courses: {
            where: { availabilityStatus: 'available', trackModuleId: null },
            orderBy: { orderIndex: 'asc' },
            include: {
              platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
              category: { select: { id: true, slug: true, name: true } },
              track: { select: { id: true, slug: true, title: true } },
              trackModule: { select: { id: true, title: true } },
              userProgress: { where: { userId } },
            },
          },
        },
      });

      if (!track) {
        throw new NotFoundError('Trilha de aprendizado não encontrada.');
      }

      const pillCategories = (track.relatedPillCategories as KnowledgeCategory[]) ?? [];
      const relatedPills = await prisma.knowledgePill.findMany({
        where: {
          status: 'published',
          OR: [
            { relatedTrackId: track.id },
            ...(pillCategories.length > 0 ? [{ category: { in: pillCategories } }] : []),
          ],
        },
        take: 4,
        orderBy: { orderIndex: 'asc' },
        select: { id: true, slug: true, title: true, description: true, estimatedReadMinutes: true },
      });

      const allCourses = [
        ...track.modules.flatMap((m) => m.courses),
        ...track.courses,
      ];
      const completedCount = allCourses.filter((c) => c.userProgress[0]?.status === 'completed').length;

      return {
        track: {
          id: track.id,
          slug: track.slug,
          title: track.title,
          description: track.description,
          objective: track.objective,
          level: track.level,
          levelLabel: LEVEL_LABELS[track.level],
          featured: track.featured,
          status: track.status,
          category: track.category,
          coursesCount: allCourses.length,
          completedCoursesCount: completedCount,
          progressPercent: allCourses.length > 0 ? Math.round((completedCount / allCourses.length) * 100) : 0,
          relatedPillCategories: pillCategories,
          complementaryResources:
            (track.complementaryResources as Array<{ title: string; type: string; description: string }>) ?? [],
          legacyLumeTrackSlug: track.legacyLumeTrackSlug,
          modules: track.modules.map((m) => ({
            id: m.id,
            slug: m.slug,
            title: m.title,
            description: m.description,
            courses: m.courses.map(mapCourse),
          })),
          unassignedCourses: track.courses.map(mapCourse),
        },
        relatedPills,
      };
    },

    async getCourseDetail(userId: string, courseId: string) {
      const course = await prisma.externalCourse.findFirst({
        where: { id: courseId, availabilityStatus: 'available' },
        include: {
          platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
          category: { select: { id: true, slug: true, name: true } },
          track: { select: { id: true, slug: true, title: true, relatedPillCategories: true } },
          trackModule: { select: { id: true, title: true } },
          userProgress: { where: { userId } },
        },
      });

      if (!course) {
        throw new NotFoundError('Curso não encontrado ou indisponível no momento.');
      }

      const pillCats = (course.track?.relatedPillCategories as KnowledgeCategory[] | undefined) ?? [];
      const relatedPills = await prisma.knowledgePill.findMany({
        where: {
          status: 'published',
          OR: [
            ...(course.trackId ? [{ relatedTrackId: course.trackId }] : []),
            ...(pillCats.length > 0 ? [{ category: { in: pillCats } }] : []),
          ],
        },
        take: 3,
        orderBy: { orderIndex: 'asc' },
        select: { id: true, slug: true, title: true, description: true, estimatedReadMinutes: true },
      });

      return {
        course: mapCourse(course),
        relatedPills,
      };
    },

    async updateCourseProgress(
      userId: string,
      courseId: string,
      input: {
        saved?: boolean;
        status?: UserCourseProgressStatus;
        personalNotes?: string | null;
        certificateObtained?: boolean;
        interestTag?: string | null;
      }
    ) {
      return prisma.$transaction(async (tx) => {
        const course = await tx.externalCourse.findFirst({
          where: { id: courseId, availabilityStatus: 'available' },
          select: { id: true, title: true, trackId: true },
        });
        if (!course) {
          throw new NotFoundError('Curso não encontrado ou indisponível.');
        }

        const existing = await tx.userCourseProgress.findUnique({
          where: { userId_courseId: { userId, courseId } },
        });

        const nextStatus = input.status ?? existing?.status ?? 'saved';
        const now = new Date();
        const nextStartedAt =
          nextStatus === 'in_progress' || nextStatus === 'completed'
            ? existing?.startedAt ?? now
            : existing?.startedAt ?? null;
        const nextCompletedAt =
          nextStatus === 'completed' ? existing?.completedAt ?? now : null;

        const saved = await tx.userCourseProgress.upsert({
          where: { userId_courseId: { userId, courseId } },
          create: {
            userId,
            courseId,
            saved: input.saved ?? true,
            status: nextStatus,
            personalNotes:
              input.personalNotes !== undefined
                ? sanitizeOptionalEditorialText(input.personalNotes)
                : null,
            certificateObtained: input.certificateObtained ?? false,
            interestTag:
              input.interestTag !== undefined
                ? sanitizeOptionalEditorialText(input.interestTag)
                : null,
            startedAt: nextStartedAt,
            completedAt: nextCompletedAt,
          },
          update: {
            ...(input.saved !== undefined ? { saved: input.saved } : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.personalNotes !== undefined
              ? { personalNotes: sanitizeOptionalEditorialText(input.personalNotes) }
              : {}),
            ...(input.certificateObtained !== undefined
              ? { certificateObtained: input.certificateObtained }
              : {}),
            ...(input.interestTag !== undefined
              ? { interestTag: sanitizeOptionalEditorialText(input.interestTag) }
              : {}),
            startedAt: nextStartedAt,
            completedAt: nextCompletedAt,
          },
        });

        let pointsAwarded = 0;
        if (saved.status === 'completed') {
          pointsAwarded += await awardLedgerPointsOnce(
            tx,
            userId,
            'external_course_completed',
            course.id,
            EXTERNAL_COURSE_COMPLETED_POINTS,
            `Curso concluído: ${course.title}`
          );

          if (course.trackId) {
            const trackCourses = await tx.externalCourse.findMany({
              where: { trackId: course.trackId, availabilityStatus: 'available' },
              select: { id: true },
            });
            if (trackCourses.length > 0) {
              const completedCount = await tx.userCourseProgress.count({
                where: {
                  userId,
                  courseId: { in: trackCourses.map((c) => c.id) },
                  status: 'completed',
                },
              });
              if (completedCount >= trackCourses.length) {
                const track = await tx.learningTrack.findUnique({
                  where: { id: course.trackId },
                  select: { title: true },
                });
                pointsAwarded += await awardLedgerPointsOnce(
                  tx,
                  userId,
                  'learning_track_completed',
                  course.trackId,
                  LEARNING_TRACK_COMPLETED_POINTS,
                  `Trilha concluída: ${track?.title ?? 'Trilha AURA'}`
                );
              }
            }
          }
        }

        return {
          progress: {
            saved: saved.saved,
            status: saved.status,
            personalNotes: saved.personalNotes,
            certificateObtained: saved.certificateObtained,
            interestTag: saved.interestTag,
            startedAt: saved.startedAt,
            completedAt: saved.completedAt,
          },
          pointsAwarded,
        };
      });
    },

    async getMyProgress(userId: string) {
      const entries = await prisma.userCourseProgress.findMany({
        where: { userId, course: { availabilityStatus: 'available' } },
        orderBy: { updatedAt: 'desc' },
        include: {
          course: {
            include: {
              platform: { select: { id: true, slug: true, name: true, officialUrl: true, trusted: true } },
              category: { select: { id: true, slug: true, name: true } },
              track: { select: { id: true, slug: true, title: true } },
              trackModule: { select: { id: true, title: true } },
              userProgress: { where: { userId } },
            },
          },
        },
      });

      const courses = entries.map((e) => mapCourse(e.course));
      return {
        saved: courses.filter((c) => c.userProgress?.saved),
        inProgress: courses.filter((c) => c.userProgress?.status === 'in_progress'),
        completed: courses.filter((c) => c.userProgress?.status === 'completed'),
      };
    },

    async updatePersonalization(
      userId: string,
      input: { personalizationEnabled: boolean; preferredCategorySlugs?: string[] }
    ) {
      const pref = await prisma.userEducationPreference.upsert({
        where: { userId },
        create: {
          userId,
          personalizationEnabled: input.personalizationEnabled,
          preferredCategorySlugs: (input.preferredCategorySlugs ?? []) as unknown as Prisma.InputJsonValue,
        },
        update: {
          personalizationEnabled: input.personalizationEnabled,
          ...(input.preferredCategorySlugs !== undefined
            ? {
                preferredCategorySlugs: input.preferredCategorySlugs as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
      });
      return {
        personalizationEnabled: pref.personalizationEnabled,
        preferredCategorySlugs: (pref.preferredCategorySlugs as string[] | null) ?? [],
      };
    },

    async getRecommendations(userId: string) {
      const eduPref = await prisma.userEducationPreference.findUnique({ where: { userId } });
      const personalizationEnabled = eduPref?.personalizationEnabled ?? true;

      if (!personalizationEnabled) {
        const [featuredTracks, featuredPills] = await Promise.all([
          prisma.learningTrack.findMany({
            where: { status: 'published', featured: true },
            take: 3,
            orderBy: { orderIndex: 'asc' },
            select: { id: true, slug: true, title: true, description: true },
          }),
          prisma.knowledgePill.findMany({
            where: { status: 'published', featured: true },
            take: 3,
            orderBy: { orderIndex: 'asc' },
            select: { id: true, slug: true, title: true, description: true },
          }),
        ]);
        return {
          personalizationEnabled: false,
          reason: 'Personalização desativada pela usuária; exibindo apenas destaques gerais.',
          tracks: featuredTracks,
          pills: featuredPills,
        };
      }

      const [courseProg, pillFavs, pillReads] = await Promise.all([
        prisma.userCourseProgress.findMany({
          where: { userId },
          include: { course: { select: { categoryId: true, trackId: true } } },
        }),
        prisma.userPillFavorite.findMany({
          where: { userId },
          include: { pill: { select: { category: true, relatedTrackId: true } } },
        }),
        prisma.userPillRead.findMany({
          where: { userId },
          include: { pill: { select: { category: true, relatedTrackId: true } } },
        }),
      ]);

      const preferredTrackIds = new Set<string>();
      const interestPillCategories = new Set<KnowledgeCategory>();

      for (const p of courseProg) {
        if (p.course.trackId) preferredTrackIds.add(p.course.trackId);
      }
      for (const f of pillFavs) {
        interestPillCategories.add(f.pill.category);
        if (f.pill.relatedTrackId) preferredTrackIds.add(f.pill.relatedTrackId);
      }
      for (const r of pillReads) {
        interestPillCategories.add(r.pill.category);
        if (r.pill.relatedTrackId) preferredTrackIds.add(r.pill.relatedTrackId);
      }

      const [tracks, pills] = await Promise.all([
        prisma.learningTrack.findMany({
          where: {
            status: 'published',
            ...(preferredTrackIds.size > 0
              ? { id: { in: Array.from(preferredTrackIds) } }
              : { featured: true }),
          },
          take: 4,
          orderBy: { orderIndex: 'asc' },
          select: { id: true, slug: true, title: true, description: true },
        }),
        prisma.knowledgePill.findMany({
          where: {
            status: 'published',
            ...(interestPillCategories.size > 0
              ? { category: { in: Array.from(interestPillCategories) } }
              : { featured: true }),
          },
          take: 4,
          orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }],
          select: { id: true, slug: true, title: true, description: true },
        }),
      ]);

      return {
        personalizationEnabled: true,
        reason:
          preferredTrackIds.size > 0 || interestPillCategories.size > 0
            ? 'Baseado voluntariamente nas categorias, conteúdos salvos e progresso informado por você.'
            : 'Sugestões iniciais da AURA por tema.',
        tracks,
        pills,
      };
    },

    // === ADMINISTRAÇÃO & CURADORIA (RBAC: analyst/admin) ===
    async adminListWorkspace() {
      const [categories, platforms, tracks, courses, editorialCategories, pills] = await Promise.all([
        prisma.learningCategory.findMany({ orderBy: { orderIndex: 'asc' } }),
        prisma.externalPlatform.findMany({ orderBy: { name: 'asc' } }),
        prisma.learningTrack.findMany({
          orderBy: { orderIndex: 'asc' },
          include: { category: { select: { id: true, name: true, slug: true } } },
        }),
        prisma.externalCourse.findMany({
          orderBy: [{ createdAt: 'desc' }],
          include: {
            platform: { select: { id: true, name: true, slug: true } },
            category: { select: { id: true, name: true, slug: true } },
            track: { select: { id: true, title: true, slug: true } },
          },
        }),
        prisma.editorialCategory.findMany({ orderBy: { orderIndex: 'asc' } }),
        prisma.knowledgePill.findMany({
          orderBy: [{ orderIndex: 'asc' }],
          include: {
            editorialCategory: { select: { id: true, name: true, slug: true } },
            relatedTrack: { select: { id: true, title: true, slug: true } },
          },
        }),
      ]);
      return { categories, platforms, tracks, courses, editorialCategories, pills };
    },

    async adminCreateCategory(input: {
      slug: string;
      name: string;
      description: string;
      orderIndex: number;
      active: boolean;
    }) {
      try {
        return await prisma.learningCategory.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            name: sanitizeEditorialText(input.name),
            description: sanitizeEditorialText(input.description),
            orderIndex: input.orderIndex,
            active: input.active,
          },
        });
      } catch {
        throw new ConflictError('Já existe uma categoria com esse slug.');
      }
    },

    async adminUpdateCategory(
      categoryId: string,
      input: Partial<{ slug: string; name: string; description: string; orderIndex: number; active: boolean }>
    ) {
      const exists = await prisma.learningCategory.findUnique({ where: { id: categoryId } });
      if (!exists) throw new NotFoundError('Categoria não encontrada.');
      return prisma.learningCategory.update({
        where: { id: categoryId },
        data: {
          ...(input.slug !== undefined ? { slug: sanitizeEditorialText(input.slug).toLowerCase() } : {}),
          ...(input.name !== undefined ? { name: sanitizeEditorialText(input.name) } : {}),
          ...(input.description !== undefined ? { description: sanitizeEditorialText(input.description) } : {}),
          ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
        },
      });
    },

    async adminCreatePlatform(input: {
      slug: string;
      name: string;
      officialUrl: string;
      description: string;
      trusted: boolean;
    }) {
      const safeUrl = validateExternalUrl(input.officialUrl);
      try {
        return await prisma.externalPlatform.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            name: sanitizeEditorialText(input.name),
            officialUrl: safeUrl,
            description: sanitizeEditorialText(input.description),
            trusted: input.trusted,
          },
        });
      } catch {
        throw new ConflictError('Já existe uma plataforma com esse slug.');
      }
    },

    async adminCreateTrack(
      actorId: string,
      input: {
        slug: string;
        title: string;
        description: string;
        objective: string;
        categoryId: string;
        level: DifficultyLevel;
        featured: boolean;
        status: 'draft' | 'published' | 'archived';
        orderIndex: number;
        relatedPillCategories: string[];
        complementaryResources?: Array<{ title: string; type: string; description: string }>;
      }
    ) {
      try {
        return await prisma.learningTrack.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            title: sanitizeEditorialText(input.title),
            description: sanitizeEditorialText(input.description),
            objective: sanitizeEditorialText(input.objective),
            categoryId: input.categoryId,
            level: input.level,
            featured: input.featured,
            status: input.status,
            orderIndex: input.orderIndex,
            relatedPillCategories: input.relatedPillCategories as unknown as Prisma.InputJsonValue,
            complementaryResources: (input.complementaryResources ?? []) as unknown as Prisma.InputJsonValue,
            updatedById: actorId,
          },
        });
      } catch {
        throw new ConflictError('Não foi possível criar a trilha (verifique slug e categoria).');
      }
    },

    async adminUpdateTrack(
      actorId: string,
      trackId: string,
      input: Partial<{
        title: string;
        description: string;
        objective: string;
        categoryId: string;
        level: DifficultyLevel;
        featured: boolean;
        status: 'draft' | 'published' | 'archived';
        orderIndex: number;
        relatedPillCategories: string[];
      }>
    ) {
      const exists = await prisma.learningTrack.findUnique({ where: { id: trackId } });
      if (!exists) throw new NotFoundError('Trilha não encontrada.');
      return prisma.learningTrack.update({
        where: { id: trackId },
        data: {
          ...(input.title !== undefined ? { title: sanitizeEditorialText(input.title) } : {}),
          ...(input.description !== undefined ? { description: sanitizeEditorialText(input.description) } : {}),
          ...(input.objective !== undefined ? { objective: sanitizeEditorialText(input.objective) } : {}),
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.level !== undefined ? { level: input.level } : {}),
          ...(input.featured !== undefined ? { featured: input.featured } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
          ...(input.relatedPillCategories !== undefined
            ? { relatedPillCategories: input.relatedPillCategories as unknown as Prisma.InputJsonValue }
            : {}),
          updatedById: actorId,
        },
      });
    },

    async adminCreateCourse(
      actorId: string,
      input: {
        slug: string;
        title: string;
        description: string;
        coverImageUrl?: string | null;
        platformId: string;
        officialUrl: string;
        categoryId: string;
        trackId?: string | null;
        trackModuleId?: string | null;
        workloadHours?: number | null;
        level: DifficultyLevel;
        language: string;
        modality: CourseModality;
        prerequisites?: string | null;
        availabilityStatus: CourseAvailabilityStatus;
        pricingModel: CoursePricingModel;
        isFreeVerified: boolean;
        certificateInfo: string;
        additionalCostsInfo?: string | null;
        featured: boolean;
        orderIndex: number;
      }
    ) {
      assertPricingIntegrity(input.pricingModel, input.isFreeVerified);
      const safeUrl = validateExternalUrl(input.officialUrl);
      const safeCover = input.coverImageUrl ? validateExternalUrl(input.coverImageUrl) : null;

      try {
        return await prisma.externalCourse.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            title: sanitizeEditorialText(input.title),
            description: sanitizeEditorialText(input.description),
            coverImageUrl: safeCover,
            platformId: input.platformId,
            officialUrl: safeUrl,
            categoryId: input.categoryId,
            trackId: input.trackId ?? null,
            trackModuleId: input.trackModuleId ?? null,
            workloadHours: input.workloadHours ?? null,
            level: input.level,
            language: sanitizeEditorialText(input.language),
            modality: input.modality,
            prerequisites: sanitizeOptionalEditorialText(input.prerequisites),
            availabilityStatus: input.availabilityStatus,
            lastVerifiedAt: input.isFreeVerified ? new Date() : null,
            pricingModel: input.pricingModel,
            isFreeVerified: input.isFreeVerified,
            certificateInfo: sanitizeEditorialText(input.certificateInfo),
            additionalCostsInfo: sanitizeOptionalEditorialText(input.additionalCostsInfo),
            featured: input.featured,
            orderIndex: input.orderIndex,
            updatedById: actorId,
          },
        });
      } catch (err) {
        if (err instanceof BadRequestError) throw err;
        throw new ConflictError('Não foi possível cadastrar o curso (verifique slug, plataforma e categoria).');
      }
    },

    async adminUpdateCourse(
      actorId: string,
      courseId: string,
      input: Partial<{
        title: string;
        description: string;
        coverImageUrl: string | null;
        platformId: string;
        officialUrl: string;
        categoryId: string;
        trackId: string | null;
        workloadHours: number | null;
        level: DifficultyLevel;
        language: string;
        modality: CourseModality;
        prerequisites: string | null;
        availabilityStatus: CourseAvailabilityStatus;
        pricingModel: CoursePricingModel;
        isFreeVerified: boolean;
        certificateInfo: string;
        additionalCostsInfo: string | null;
        featured: boolean;
        orderIndex: number;
      }>
    ) {
      const existing = await prisma.externalCourse.findUnique({ where: { id: courseId } });
      if (!existing) throw new NotFoundError('Curso não encontrado.');

      const nextPricing = input.pricingModel ?? existing.pricingModel;
      const nextVerified = input.isFreeVerified ?? existing.isFreeVerified;
      assertPricingIntegrity(nextPricing, nextVerified);

      const safeUrl = input.officialUrl ? validateExternalUrl(input.officialUrl) : undefined;
      const safeCover =
        input.coverImageUrl === null
          ? null
          : input.coverImageUrl !== undefined
            ? validateExternalUrl(input.coverImageUrl)
            : undefined;

      return prisma.externalCourse.update({
        where: { id: courseId },
        data: {
          ...(input.title !== undefined ? { title: sanitizeEditorialText(input.title) } : {}),
          ...(input.description !== undefined ? { description: sanitizeEditorialText(input.description) } : {}),
          ...(safeCover !== undefined ? { coverImageUrl: safeCover } : {}),
          ...(input.platformId !== undefined ? { platformId: input.platformId } : {}),
          ...(safeUrl !== undefined ? { officialUrl: safeUrl } : {}),
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.trackId !== undefined ? { trackId: input.trackId } : {}),
          ...(input.workloadHours !== undefined ? { workloadHours: input.workloadHours } : {}),
          ...(input.level !== undefined ? { level: input.level } : {}),
          ...(input.language !== undefined ? { language: sanitizeEditorialText(input.language) } : {}),
          ...(input.modality !== undefined ? { modality: input.modality } : {}),
          ...(input.prerequisites !== undefined
            ? { prerequisites: sanitizeOptionalEditorialText(input.prerequisites) }
            : {}),
          ...(input.availabilityStatus !== undefined ? { availabilityStatus: input.availabilityStatus } : {}),
          ...(input.pricingModel !== undefined ? { pricingModel: input.pricingModel } : {}),
          ...(input.isFreeVerified !== undefined ? { isFreeVerified: input.isFreeVerified } : {}),
          ...(input.certificateInfo !== undefined
            ? { certificateInfo: sanitizeEditorialText(input.certificateInfo) }
            : {}),
          ...(input.additionalCostsInfo !== undefined
            ? { additionalCostsInfo: sanitizeOptionalEditorialText(input.additionalCostsInfo) }
            : {}),
          ...(input.featured !== undefined ? { featured: input.featured } : {}),
          ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
          lastVerifiedAt: nextVerified ? new Date() : existing.lastVerifiedAt,
          updatedById: actorId,
        },
      });
    },

    async adminVerifyCourse(
      actorId: string,
      courseId: string,
      input: {
        availabilityStatus: CourseAvailabilityStatus;
        isFreeVerified?: boolean;
        pricingModel?: CoursePricingModel;
        officialUrl?: string;
      }
    ) {
      const existing = await prisma.externalCourse.findUnique({ where: { id: courseId } });
      if (!existing) throw new NotFoundError('Curso não encontrado.');

      const nextPricing = input.pricingModel ?? existing.pricingModel;
      const nextVerified = input.isFreeVerified ?? existing.isFreeVerified;
      assertPricingIntegrity(nextPricing, nextVerified);
      const safeUrl = input.officialUrl ? validateExternalUrl(input.officialUrl) : undefined;

      return prisma.externalCourse.update({
        where: { id: courseId },
        data: {
          availabilityStatus: input.availabilityStatus,
          pricingModel: nextPricing,
          isFreeVerified: nextVerified,
          ...(safeUrl ? { officialUrl: safeUrl } : {}),
          lastVerifiedAt: new Date(),
          updatedById: actorId,
        },
      });
    },

    async adminCreateEditorialCategory(input: {
      slug: string;
      name: string;
      description: string;
      orderIndex: number;
      active: boolean;
    }) {
      try {
        return await prisma.editorialCategory.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            name: sanitizeEditorialText(input.name),
            description: sanitizeEditorialText(input.description),
            orderIndex: input.orderIndex,
            active: input.active,
          },
        });
      } catch {
        throw new ConflictError('Já existe uma categoria editorial com esse slug.');
      }
    },

    async adminCreateEditorialPill(
      actorId: string,
      input: {
        slug: string;
        title: string;
        subtitle?: string | null;
        description: string;
        category: KnowledgeCategory;
        editorialFormat:
          | 'artigo'
          | 'reflexao'
          | 'historia'
          | 'pergunta_provocadora'
          | 'guia_pratico'
          | 'lista_educativa'
          | 'mitos_e_verdades'
          | 'analise_digital'
          | 'conscientizacao'
          | 'entrevista_relato'
          | 'serie';
        editorialCategoryId?: string | null;
        imageUrl?: string | null;
        estimatedReadMinutes: number;
        content: { summary: string; sections: Array<{ heading: string; body: string }> };
        highlights?: string[];
        attentionSignals: string[];
        everydayExamples: string[];
        practicalGuidance: string[];
        reflectionQuestion?: string | null;
        practicalSituation?: string | null;
        practicalAction?: string | null;
        references: string[];
        featured: boolean;
        quizOptional: boolean;
        authorName: string;
        status: 'draft' | 'published' | 'archived';
        scheduledPublishAt?: string | null;
        relatedTrackId?: string | null;
        orderIndex: number;
      }
    ) {
      const safeImage = input.imageUrl ? validateExternalUrl(input.imageUrl) : null;
      const sanitizedContent = {
        summary: sanitizeEditorialText(input.content.summary),
        sections: input.content.sections.map((s) => ({
          heading: sanitizeEditorialText(s.heading),
          body: sanitizeEditorialText(s.body),
        })),
      };

      try {
        return await prisma.knowledgePill.create({
          data: {
            slug: sanitizeEditorialText(input.slug).toLowerCase(),
            title: sanitizeEditorialText(input.title),
            subtitle: sanitizeOptionalEditorialText(input.subtitle),
            description: sanitizeEditorialText(input.description),
            category: input.category,
            editorialFormat: input.editorialFormat,
            editorialCategoryId: input.editorialCategoryId ?? null,
            imageUrl: safeImage,
            estimatedReadMinutes: input.estimatedReadMinutes,
            content: sanitizedContent as unknown as Prisma.InputJsonValue,
            highlights: sanitizeStringArray(input.highlights) as unknown as Prisma.InputJsonValue,
            attentionSignals: sanitizeStringArray(input.attentionSignals) as unknown as Prisma.InputJsonValue,
            everydayExamples: sanitizeStringArray(input.everydayExamples) as unknown as Prisma.InputJsonValue,
            practicalGuidance: sanitizeStringArray(input.practicalGuidance) as unknown as Prisma.InputJsonValue,
            reflectionQuestion: sanitizeOptionalEditorialText(input.reflectionQuestion),
            practicalSituation: sanitizeOptionalEditorialText(input.practicalSituation),
            practicalAction: sanitizeOptionalEditorialText(input.practicalAction),
            references: sanitizeStringArray(input.references) as unknown as Prisma.InputJsonValue,
            featured: input.featured,
            quizOptional: input.quizOptional,
            authorName: sanitizeEditorialText(input.authorName),
            status: input.status,
            publishedAt: input.status === 'published' ? new Date() : null,
            scheduledPublishAt: input.scheduledPublishAt ? new Date(input.scheduledPublishAt) : null,
            relatedTrackId: input.relatedTrackId ?? null,
            isDemoContent: false,
            orderIndex: input.orderIndex,
            updatedById: actorId,
          },
        });
      } catch (err) {
        if (err instanceof BadRequestError) throw err;
        throw new ConflictError('Já existe uma publicação com esse slug.');
      }
    },

    async adminUpdateEditorialPill(
      actorId: string,
      pillId: string,
      input: Record<string, unknown>
    ) {
      const existing = await prisma.knowledgePill.findUnique({ where: { id: pillId } });
      if (!existing) throw new NotFoundError('Publicação editorial não encontrada.');

      const data: Prisma.KnowledgePillUpdateInput = {
        updatedBy: { connect: { id: actorId } },
      };

      if (typeof input.title === 'string') data.title = sanitizeEditorialText(input.title);
      if (input.subtitle !== undefined) {
        data.subtitle = sanitizeOptionalEditorialText(input.subtitle as string | null);
      }
      if (typeof input.description === 'string') {
        data.description = sanitizeEditorialText(input.description);
      }
      if (typeof input.editorialFormat === 'string') {
        data.editorialFormat = input.editorialFormat as never;
      }
      if (input.editorialCategoryId !== undefined) {
        data.editorialCategory = input.editorialCategoryId
          ? { connect: { id: input.editorialCategoryId as string } }
          : { disconnect: true };
      }
      if (input.relatedTrackId !== undefined) {
        data.relatedTrack = input.relatedTrackId
          ? { connect: { id: input.relatedTrackId as string } }
          : { disconnect: true };
      }
      if (input.content && typeof input.content === 'object') {
        const raw = input.content as { summary: string; sections: Array<{ heading: string; body: string }> };
        data.content = {
          summary: sanitizeEditorialText(raw.summary),
          sections: raw.sections.map((s) => ({
            heading: sanitizeEditorialText(s.heading),
            body: sanitizeEditorialText(s.body),
          })),
        } as unknown as Prisma.InputJsonValue;
      }
      if (Array.isArray(input.highlights)) {
        data.highlights = sanitizeStringArray(input.highlights as string[]) as unknown as Prisma.InputJsonValue;
      }
      if (input.reflectionQuestion !== undefined) {
        data.reflectionQuestion = sanitizeOptionalEditorialText(input.reflectionQuestion as string | null);
      }
      if (input.practicalAction !== undefined) {
        data.practicalAction = sanitizeOptionalEditorialText(input.practicalAction as string | null);
      }
      if (typeof input.featured === 'boolean') data.featured = input.featured;
      if (typeof input.authorName === 'string') data.authorName = sanitizeEditorialText(input.authorName);
      if (typeof input.status === 'string') {
        data.status = input.status as 'draft' | 'published' | 'archived';
        if (input.status === 'published' && !existing.publishedAt) {
          data.publishedAt = new Date();
        }
      }

      return prisma.knowledgePill.update({
        where: { id: pillId },
        data,
      });
    },

    async adminSetEditorialPillStatus(
      actorId: string,
      pillId: string,
      input: { status: 'draft' | 'published' | 'archived'; scheduledPublishAt?: string | null }
    ) {
      const existing = await prisma.knowledgePill.findUnique({ where: { id: pillId } });
      if (!existing) throw new NotFoundError('Publicação editorial não encontrada.');

      return prisma.knowledgePill.update({
        where: { id: pillId },
        data: {
          status: input.status,
          publishedAt:
            input.status === 'published' ? existing.publishedAt ?? new Date() : existing.publishedAt,
          ...(input.scheduledPublishAt !== undefined
            ? {
                scheduledPublishAt: input.scheduledPublishAt
                  ? new Date(input.scheduledPublishAt)
                  : null,
              }
            : {}),
          updatedById: actorId,
        },
      });
    },
  };
}

export type TracksService = ReturnType<typeof createTracksService>;
