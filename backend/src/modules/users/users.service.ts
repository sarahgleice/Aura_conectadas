import { Prisma, type PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import type { KnowledgeService } from '../knowledge/knowledge.service.js';
import {
  PREFERENCES_SELECT,
  toPreferencesData,
  type PreferencesService,
} from '../preferences/preferences.service.js';
import type {
  UpdateAvatarInput,
  UserProfile,
  UserProfileDetails,
} from './users.types.js';

export interface UsersService {
  getProfile(userId: string): Promise<UserProfile>;
  getProfileDetails(userId: string): Promise<UserProfileDetails>;
  updateAvatarName(input: UpdateAvatarInput): Promise<UserProfile>;
}

/**
 * Cria o serviço de consulta e edição segura do perfil da usuária.
 */
export function createUsersService(
  prisma: PrismaClient,
  preferencesService: PreferencesService,
  knowledgeService: KnowledgeService
): UsersService {
  return {
    async getProfile(userId: string): Promise<UserProfile> {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          avatarName: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new NotFoundError('Usuária não encontrada.');
      }

      return user;
    },

    async getProfileDetails(userId: string): Promise<UserProfileDetails> {
      const [user, knowledgeSummary] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            avatarName: true,
            role: true,
            createdAt: true,
            updatedAt: true,
            preferences: {
              select: PREFERENCES_SELECT,
            },
          },
        }),
        knowledgeService.getDashboardSummary(userId),
      ]);

      if (!user) {
        throw new NotFoundError('Usuária não encontrada.');
      }

      const preferences = user.preferences
        ? toPreferencesData(user.preferences)
        : await preferencesService.getOrCreatePreferences(user.id);

      return {
        user: {
          id: user.id,
          avatarName: user.avatarName,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        preferences,
        progress: {
          points: knowledgeSummary.totalPoints,
          completedLessons: knowledgeSummary.pillsRead,
          activeTracks: knowledgeSummary.categoriesExplored,
          earnedCertificates: knowledgeSummary.earnedBadges,
        },
      };
    },

    async updateAvatarName(input: UpdateAvatarInput): Promise<UserProfile> {
      const existing = await prisma.user.findFirst({
        where: {
          avatarName: input.avatarName,
          id: { not: input.userId },
        },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictError('Nome de avatar já está em uso.');
      }

      try {
        return await prisma.user.update({
          where: { id: input.userId },
          data: { avatarName: input.avatarName },
          select: {
            id: true,
            avatarName: true,
            role: true,
            createdAt: true,
            updatedAt: true,
          },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictError('Nome de avatar já está em uso.');
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          throw new NotFoundError('Usuária não encontrada.');
        }
        throw error;
      }
    },
  };
}
