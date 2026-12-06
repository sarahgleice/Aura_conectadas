import { describe, expect, it } from 'vitest';
import {
  updatePreferencesBodySchema,
  userPreferencesSchema,
} from '../src/modules/preferences/preferences.schema.js';
import { HIERARCHY_LEVELS } from '../src/modules/knowledge/knowledge.service.js';
import { DEFAULT_USER_PREFERENCES } from '../src/modules/preferences/preferences.types.js';
import { dashboardResponseSchema } from '../src/modules/dashboard/dashboard.schema.js';
import { MODULE_STATUS_LEGEND } from '../src/modules/dashboard/dashboard.service.js';

describe('AURA Inclusive — Validação unitária de Preferências e Contratos do Dashboard', () => {
  it('deve manter padrões confortáveis e independentes entre si', () => {
    expect(DEFAULT_USER_PREFERENCES).toEqual({
      fontSize: 'medium',
      contrastMode: 'normal',
      themeMode: 'light',
      reducedMotion: false,
      lineSpacing: 'normal',
      letterSpacing: 'normal',
      paragraphSpacing: 'normal',
      simplifiedLanguage: false,
      captionsEnabled: false,
      screenReaderOptimized: false,
      keyboardNavigation: false,
      enhancedFocus: false,
    });

    const parsed = userPreferencesSchema.parse({
      ...DEFAULT_USER_PREFERENCES,
      contrastMode: 'high',
      themeMode: 'high_contrast_light',
      updatedAt: new Date(),
    });

    expect(parsed.contrastMode).toBe('high');
    expect(parsed.themeMode).toBe('high_contrast_light');
    expect(parsed.fontSize).toBe('medium');
    expect(parsed.reducedMotion).toBe(false);
  });

  it('deve aceitar todos os quatro temas e preferências independentes de espaçamento e foco', () => {
    for (const themeMode of [
      'light',
      'dark',
      'high_contrast_light',
      'high_contrast_dark',
    ] as const) {
      const res = updatePreferencesBodySchema.safeParse({ themeMode });
      expect(res.success).toBe(true);
    }

    const spacingAndFocus = updatePreferencesBodySchema.safeParse({
      paragraphSpacing: 'expanded',
      enhancedFocus: true,
    });
    expect(spacingAndFocus.success).toBe(true);

    const invalidTheme = updatePreferencesBodySchema.safeParse({
      themeMode: 'sepia',
    });
    expect(invalidTheme.success).toBe(false);
  });

  it('deve aceitar atualização parcial com uma ou várias preferências válidas', () => {
    const singleUpdate = updatePreferencesBodySchema.safeParse({
      fontSize: 'extra_large',
    });
    expect(singleUpdate.success).toBe(true);

    const multiUpdate = updatePreferencesBodySchema.safeParse({
      contrastMode: 'high',
      reducedMotion: true,
      lineSpacing: 'expanded',
      letterSpacing: 'increased',
      simplifiedLanguage: true,
      captionsEnabled: true,
      screenReaderOptimized: true,
      keyboardNavigation: true,
    });
    expect(multiUpdate.success).toBe(true);
  });

  it('deve rejeitar payload vazio, valores inválidos e campos não permitidos', () => {
    const emptyPayload = updatePreferencesBodySchema.safeParse({});
    expect(emptyPayload.success).toBe(false);

    const invalidFontSize = updatePreferencesBodySchema.safeParse({
      fontSize: 'gigantic',
    });
    expect(invalidFontSize.success).toBe(false);

    const invalidBoolean = updatePreferencesBodySchema.safeParse({
      reducedMotion: 'yes',
    });
    expect(invalidBoolean.success).toBe(false);

    const extraField = updatePreferencesBodySchema.safeParse({
      fontSize: 'large',
      userId: '00000000-0000-0000-0000-000000000000',
    });
    expect(extraField.success).toBe(false);

    const diagnosisField = updatePreferencesBodySchema.safeParse({
      simplifiedLanguage: true,
      diagnosis: 'any',
    });
    expect(diagnosisField.success).toBe(false);
  });

  it('deve validar o contrato e legenda de status dos módulos no Dashboard', () => {
    expect(MODULE_STATUS_LEGEND.planned).toBeTruthy();
    expect(MODULE_STATUS_LEGEND.in_development).toBeTruthy();
    expect(MODULE_STATUS_LEGEND.available).toBeTruthy();

    const parsed = dashboardResponseSchema.safeParse({
      greeting: 'Olá, aurora. Bem-vinda à AURA.',
      profile: {
        id: '11111111-1111-4111-8111-111111111111',
        avatarName: 'aurora',
        createdAt: new Date(),
      },
      preferences: {
        ...DEFAULT_USER_PREFERENCES,
        updatedAt: new Date(),
      },
      hierarchy: {
        currentLevel: HIERARCHY_LEVELS[0]!,
        nextLevel: HIERARCHY_LEVELS[1]!,
        progressPercentToNext: 0,
        metrics: {
          pillsRead: 0,
          quizzesPassed: 0,
          categoriesExplored: 0,
          totalPoints: 0,
        },
        nextCriteriaBreakdown: [],
        competencyFeedback: 'Comece sua jornada.',
        levels: HIERARCHY_LEVELS.map((l) => ({
          ...l,
          achieved: l.order === 1,
          achievedAt: l.order === 1 ? new Date() : null,
        })),
        history: [
          {
            level: 'exploradora',
            title: 'Exploradora',
            achievedAt: new Date(),
            reason: 'Ingresso',
          },
        ],
      },
      progress: {
        points: 0,
        pillsRead: 0,
        totalPills: 10,
        quizzesPassed: 0,
        categoriesExplored: 0,
        totalCategories: 10,
        earnedBadges: 0,
        totalBadges: 30,
      },
      recentBadges: [],
      recommendedPills: [],
      recentHistory: [],
      alerts: [],
      moduleStatusLegend: MODULE_STATUS_LEGEND,
      modules: [
        {
          key: 'knowledge_pills',
          name: 'Pílulas do Conhecimento',
          description: 'Leituras e quiz',
          path: '/pills',
          status: 'available',
          metrics: { itemsCount: 10, pendingAlertsCount: 0 },
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });
});
