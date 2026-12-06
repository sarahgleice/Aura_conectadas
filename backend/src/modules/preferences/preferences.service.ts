import { Prisma, type PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../shared/errors/app-error.js';
import type { UpdateUserPreferencesInput, UserPreferencesData } from './preferences.types.js';

export const PREFERENCES_SELECT = {
  fontSize: true,
  contrastMode: true,
  reducedMotion: true,
  lineSpacing: true,
  letterSpacing: true,
  simplifiedLanguage: true,
  captionsEnabled: true,
  screenReaderOptimized: true,
  keyboardNavigation: true,
  hideFromRanking: true,
  updatedAt: true,
} as const;

export type SelectedPreferencesRecord = {
  fontSize: UserPreferencesData['fontSize'];
  contrastMode: UserPreferencesData['contrastMode'];
  reducedMotion: boolean;
  lineSpacing: UserPreferencesData['lineSpacing'];
  letterSpacing: UserPreferencesData['letterSpacing'];
  simplifiedLanguage: boolean;
  captionsEnabled: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigation: boolean;
  hideFromRanking: boolean;
  updatedAt: Date;
};

export function toPreferencesData(record: SelectedPreferencesRecord): UserPreferencesData {
  return {
    fontSize: record.fontSize,
    contrastMode: record.contrastMode,
    reducedMotion: record.reducedMotion,
    lineSpacing: record.lineSpacing,
    letterSpacing: record.letterSpacing,
    simplifiedLanguage: record.simplifiedLanguage,
    captionsEnabled: record.captionsEnabled,
    screenReaderOptimized: record.screenReaderOptimized,
    keyboardNavigation: record.keyboardNavigation,
    hideFromRanking: record.hideFromRanking,
    updatedAt: record.updatedAt,
  };
}

export interface PreferencesService {
  getOrCreatePreferences(userId: string): Promise<UserPreferencesData>;
  updatePreferences(
    userId: string,
    input: UpdateUserPreferencesInput
  ): Promise<UserPreferencesData>;
}

/**
 * Cria o serviço de preferências individuais e de acessibilidade (AURA Inclusive).
 */
export function createPreferencesService(prisma: PrismaClient): PreferencesService {
  return {
    async getOrCreatePreferences(userId: string): Promise<UserPreferencesData> {
      try {
        const record = await prisma.userPreferences.upsert({
          where: { userId },
          create: { userId },
          update: {},
          select: PREFERENCES_SELECT,
        });

        return toPreferencesData(record);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          (error.code === 'P2003' || error.code === 'P2025')
        ) {
          throw new NotFoundError('Usuária não encontrada.');
        }
        throw error;
      }
    },

    async updatePreferences(
      userId: string,
      input: UpdateUserPreferencesInput
    ): Promise<UserPreferencesData> {
      const updates = Object.fromEntries(
        Object.entries(input).filter(([, value]) => value !== undefined)
      ) as UpdateUserPreferencesInput;

      try {
        const record = await prisma.userPreferences.upsert({
          where: { userId },
          create: {
            userId,
            ...updates,
          },
          update: updates,
          select: PREFERENCES_SELECT,
        });

        return toPreferencesData(record);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          (error.code === 'P2003' || error.code === 'P2025')
        ) {
          throw new NotFoundError('Usuária não encontrada.');
        }
        throw error;
      }
    },
  };
}
