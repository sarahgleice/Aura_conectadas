import { Prisma, type PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../shared/errors/app-error.js';
import {
  DEFAULT_USER_PREFERENCES,
  type UpdateUserPreferencesInput,
  type UserPreferencesData,
} from './preferences.types.js';

export const PREFERENCES_SELECT = {
  fontSize: true,
  contrastMode: true,
  themeMode: true,
  reducedMotion: true,
  lineSpacing: true,
  letterSpacing: true,
  paragraphSpacing: true,
  simplifiedLanguage: true,
  captionsEnabled: true,
  screenReaderOptimized: true,
  keyboardNavigation: true,
  enhancedFocus: true,
  hideFromRanking: true,
  updatedAt: true,
} as const;

export type SelectedPreferencesRecord = {
  fontSize: UserPreferencesData['fontSize'];
  contrastMode: UserPreferencesData['contrastMode'];
  themeMode: UserPreferencesData['themeMode'];
  reducedMotion: boolean;
  lineSpacing: UserPreferencesData['lineSpacing'];
  letterSpacing: UserPreferencesData['letterSpacing'];
  paragraphSpacing: UserPreferencesData['paragraphSpacing'];
  simplifiedLanguage: boolean;
  captionsEnabled: boolean;
  screenReaderOptimized: boolean;
  keyboardNavigation: boolean;
  enhancedFocus: boolean;
  hideFromRanking: boolean;
  updatedAt: Date;
};

export function toPreferencesData(record: SelectedPreferencesRecord): UserPreferencesData {
  return {
    fontSize: record.fontSize,
    contrastMode: record.contrastMode,
    themeMode: record.themeMode,
    reducedMotion: record.reducedMotion,
    lineSpacing: record.lineSpacing,
    letterSpacing: record.letterSpacing,
    paragraphSpacing: record.paragraphSpacing,
    simplifiedLanguage: record.simplifiedLanguage,
    captionsEnabled: record.captionsEnabled,
    screenReaderOptimized: record.screenReaderOptimized,
    keyboardNavigation: record.keyboardNavigation,
    enhancedFocus: record.enhancedFocus,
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
  resetPreferences(userId: string): Promise<UserPreferencesData>;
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

      // Mantém consistência bidirecional entre themeMode (4 modos) e contrastMode (normal|high)
      if (updates.themeMode !== undefined && updates.contrastMode === undefined) {
        updates.contrastMode =
          updates.themeMode === 'high_contrast_light' ||
          updates.themeMode === 'high_contrast_dark'
            ? 'high'
            : 'normal';
      } else if (updates.contrastMode !== undefined && updates.themeMode === undefined) {
        const existing = await prisma.userPreferences.findUnique({
          where: { userId },
          select: { themeMode: true },
        });
        const currentTheme = existing?.themeMode ?? 'light';
        if (updates.contrastMode === 'high') {
          updates.themeMode =
            currentTheme === 'high_contrast_light' ? 'high_contrast_light' : 'high_contrast_dark';
        } else {
          updates.themeMode = currentTheme === 'dark' ? 'dark' : 'light';
        }
      }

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

    async resetPreferences(userId: string): Promise<UserPreferencesData> {
      try {
        const record = await prisma.userPreferences.upsert({
          where: { userId },
          create: {
            userId,
            ...DEFAULT_USER_PREFERENCES,
          },
          update: {
            ...DEFAULT_USER_PREFERENCES,
          },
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
