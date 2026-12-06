import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';

function createTestEnv(): Env {
  return loadEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3333',
    DATABASE_URL:
      process.env.DATABASE_URL ??
      'postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
    RATE_LIMIT_MAX: '200',
    RATE_LIMIT_TIME_WINDOW: '1 minute',
    LOG_LEVEL: 'silent',
    SESSION_COOKIE_NAME: 'aura_session',
    CSRF_COOKIE_NAME: 'aura_csrf',
    SESSION_TTL_HOURS: '168',
    COOKIE_SAME_SITE: 'lax',
    AUTH_RATE_LIMIT_MAX: '50',
    AUTH_RATE_LIMIT_TIME_WINDOW: '1 minute',
  });
}

function extractCookies(setCookieHeader: string | string[] | undefined): Record<string, string> {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];

  const result: Record<string, string> = {};
  for (const entry of list) {
    const firstPart = entry.split(';')[0];
    if (!firstPart) continue;
    const eqIndex = firstPart.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = firstPart.slice(0, eqIndex).trim();
    const value = decodeURIComponent(firstPart.slice(eqIndex + 1).trim());
    result[name] = value;
  }

  return result;
}

describe('Passo 3 — Perfil, Preferências (AURA Inclusive) e Dashboard (Integração)', () => {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  if (!databaseUrl.includes('aura_test')) {
    throw new Error(
      `Os testes de integração devem executar apenas contra o banco isolado aura_test. DATABASE_URL atual: ${databaseUrl}`
    );
  }

  const prisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });

  const apps: FastifyInstance[] = [];

  async function createTestApp() {
    const app = await buildApp({
      env: createTestEnv(),
      prismaClient: prisma,
    });
    apps.push(app);
    return app;
  }

  async function registerAndGetAuth(
    app: FastifyInstance,
    avatarName: string,
    password = 'AuraPassword123'
  ) {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { avatarName, password },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json() as {
      user: { id: string; avatarName: string; createdAt: string };
    };
    const cookies = extractCookies(response.headers['set-cookie']);

    return {
      user: body.user,
      sessionCookie: cookies.aura_session!,
      csrfCookie: cookies.aura_csrf!,
    };
  }

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  });

  afterEach(async () => {
    while (apps.length > 0) {
      const app = apps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  afterAll(async () => {
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('Preferências da Usuária (/users/me/preferences)', () => {
    it('deve consultar preferências padrão para usuária autenticada', async () => {
      const app = await createTestApp();
      const auth = await registerAndGetAuth(app, 'clara.inclusive');

      const res = await app.inject({
        method: 'GET',
        url: '/users/me/preferences',
        cookies: { aura_session: auth.sessionCookie },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json() as {
        preferences: Record<string, unknown>;
      };

      expect(body.preferences).toMatchObject({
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
      expect(typeof body.preferences.updatedAt).toBe('string');
    });

    it('deve atualizar uma única preferência e depois várias, preservando campos não enviados', async () => {
      const app = await createTestApp();
      const auth = await registerAndGetAuth(app, 'sofia.inclusive');

      const patchSingle = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: {
          contrastMode: 'high',
        },
      });

      expect(patchSingle.statusCode).toBe(200);
      const afterSingle = patchSingle.json() as { preferences: Record<string, unknown> };
      expect(afterSingle.preferences).toMatchObject({
        fontSize: 'medium',
        contrastMode: 'high',
        reducedMotion: false,
      });

      const patchMultiple = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: {
          fontSize: 'large',
          reducedMotion: true,
          simplifiedLanguage: true,
          keyboardNavigation: true,
        },
      });

      expect(patchMultiple.statusCode).toBe(200);
      const afterMultiple = patchMultiple.json() as { preferences: Record<string, unknown> };
      expect(afterMultiple.preferences).toMatchObject({
        fontSize: 'large',
        contrastMode: 'high',
        reducedMotion: true,
        lineSpacing: 'normal',
        letterSpacing: 'normal',
        simplifiedLanguage: true,
        captionsEnabled: false,
        screenReaderOptimized: false,
        keyboardNavigation: true,
      });

      const getAfter = await app.inject({
        method: 'GET',
        url: '/users/me/preferences',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(getAfter.statusCode).toBe(200);
      expect((getAfter.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject({
        fontSize: 'large',
        contrastMode: 'high',
        reducedMotion: true,
        simplifiedLanguage: true,
        keyboardNavigation: true,
      });
    });

    it('deve rejeitar valores inválidos, acesso sem autenticação e PATCH sem CSRF', async () => {
      const app = await createTestApp();
      const auth = await registerAndGetAuth(app, 'alice.inclusive');

      const unauthGet = await app.inject({
        method: 'GET',
        url: '/users/me/preferences',
      });
      expect(unauthGet.statusCode).toBe(401);

      const unauthPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        payload: { fontSize: 'large' },
      });
      expect(unauthPatch.statusCode).toBe(401);

      const missingCsrf = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        payload: { fontSize: 'large' },
      });
      expect(missingCsrf.statusCode).toBe(403);

      const invalidValue = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { fontSize: 'invalido' },
      });
      expect(invalidValue.statusCode).toBe(400);

      const emptyPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: {},
      });
      expect(emptyPatch.statusCode).toBe(400);
    });

    it('deve isolar preferências entre usuárias diferentes', async () => {
      const app = await createTestApp();
      const userA = await registerAndGetAuth(app, 'usuaria.a');
      const userB = await registerAndGetAuth(app, 'usuaria.b');

      const updateA = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        headers: { 'x-csrf-token': userA.csrfCookie },
        payload: {
          fontSize: 'extra_large',
          contrastMode: 'high',
          captionsEnabled: true,
        },
      });
      expect(updateA.statusCode).toBe(200);

      const getB = await app.inject({
        method: 'GET',
        url: '/users/me/preferences',
        cookies: { aura_session: userB.sessionCookie },
      });
      expect(getB.statusCode).toBe(200);
      expect((getB.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject({
        fontSize: 'medium',
        contrastMode: 'normal',
        captionsEnabled: false,
      });

      const attemptCrossUserField = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: userB.sessionCookie,
          aura_csrf: userB.csrfCookie,
        },
        headers: { 'x-csrf-token': userB.csrfCookie },
        payload: {
          userId: userA.user.id,
          fontSize: 'small',
        },
      });
      expect(attemptCrossUserField.statusCode).toBe(400);

      const getA = await app.inject({
        method: 'GET',
        url: '/users/me/preferences',
        cookies: { aura_session: userA.sessionCookie },
      });
      expect((getA.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject({
        fontSize: 'extra_large',
        contrastMode: 'high',
        captionsEnabled: true,
      });
    });

    it('deve persistir os quatro temas, sincronizar contrastMode, manter após logout/login e restaurar padrões', async () => {
      const app = await createTestApp();
      const auth = await registerAndGetAuth(app, 'tema.persistencia');

      for (const expected of [
        { themeMode: 'dark', contrastMode: 'normal' },
        { themeMode: 'high_contrast_light', contrastMode: 'high' },
        { themeMode: 'high_contrast_dark', contrastMode: 'high' },
        { themeMode: 'light', contrastMode: 'normal' },
      ] as const) {
        const res = await app.inject({
          method: 'PATCH',
          url: '/users/me/preferences',
          cookies: {
            aura_session: auth.sessionCookie,
            aura_csrf: auth.csrfCookie,
          },
          headers: { 'x-csrf-token': auth.csrfCookie },
          payload: { themeMode: expected.themeMode },
        });
        expect(res.statusCode).toBe(200);
        expect((res.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject(
          expected
        );
      }

      const customPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: {
          themeMode: 'high_contrast_light',
          paragraphSpacing: 'expanded',
          enhancedFocus: true,
        },
      });
      expect(customPatch.statusCode).toBe(200);

      // Logout e novo login devem preservar tema e acessibilidade no banco
      await app.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies: {
          aura_session: auth.sessionCookie,
          aura_csrf: auth.csrfCookie,
        },
        headers: { 'x-csrf-token': auth.csrfCookie },
      });

      const relogin = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'tema.persistencia', password: 'AuraPassword123' },
      });
      expect(relogin.statusCode).toBe(200);
      const newCookies = extractCookies(relogin.headers['set-cookie']);

      const dashRes = await app.inject({
        method: 'GET',
        url: '/dashboard',
        cookies: { aura_session: newCookies.aura_session! },
      });
      expect(dashRes.statusCode).toBe(200);
      expect((dashRes.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject({
        themeMode: 'high_contrast_light',
        contrastMode: 'high',
        paragraphSpacing: 'expanded',
        enhancedFocus: true,
      });

      // Reset para padrão
      const resetRes = await app.inject({
        method: 'POST',
        url: '/users/me/preferences/reset',
        cookies: {
          aura_session: newCookies.aura_session!,
          aura_csrf: newCookies.aura_csrf!,
        },
        headers: { 'x-csrf-token': newCookies.aura_csrf! },
      });
      expect(resetRes.statusCode).toBe(200);
      expect((resetRes.json() as { preferences: Record<string, unknown> }).preferences).toMatchObject({
        themeMode: 'light',
        contrastMode: 'normal',
        fontSize: 'medium',
        lineSpacing: 'normal',
        letterSpacing: 'normal',
        paragraphSpacing: 'normal',
        reducedMotion: false,
        enhancedFocus: false,
      });
    });
  });

  describe('Perfil Completo e Atualização (/users/me)', () => {
    it('deve consultar perfil com preferências e progresso zerado, atualizar avatar e validar unicidade/CSRF', async () => {
      const app = await createTestApp();
      const userA = await registerAndGetAuth(app, 'mariana.aura');
      await registerAndGetAuth(app, 'avatar.ocupado');

      const profileRes = await app.inject({
        method: 'GET',
        url: '/users/me',
        cookies: { aura_session: userA.sessionCookie },
      });

      expect(profileRes.statusCode).toBe(200);
      const profileBody = profileRes.json() as {
        user: { id: string; avatarName: string };
        preferences: Record<string, unknown>;
        progress: Record<string, number>;
      };

      expect(profileBody.user.id).toBe(userA.user.id);
      expect(profileBody.user.avatarName).toBe('mariana.aura');
      expect(profileBody.preferences).toMatchObject({
        fontSize: 'medium',
        contrastMode: 'normal',
      });
      expect(profileBody.progress).toEqual({
        points: 0,
        completedLessons: 0,
        activeTracks: 0,
        earnedCertificates: 0,
      });
      expect(profileRes.body).not.toContain('passwordHash');
      expect(profileRes.body).not.toContain('recoveryKey');

      const unauthPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        payload: { avatarName: 'mariana.novo' },
      });
      expect(unauthPatch.statusCode).toBe(401);

      const noCsrfPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        payload: { avatarName: 'mariana.novo' },
      });
      expect(noCsrfPatch.statusCode).toBe(403);

      const conflictPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        headers: { 'x-csrf-token': userA.csrfCookie },
        payload: { avatarName: 'AVATAR.OCUPADO' },
      });
      expect(conflictPatch.statusCode).toBe(409);

      const validPatch = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        headers: { 'x-csrf-token': userA.csrfCookie },
        payload: { avatarName: 'Mariana.Nova' },
      });
      expect(validPatch.statusCode).toBe(200);
      expect((validPatch.json() as { user: { avatarName: string } }).user.avatarName).toBe(
        'mariana.nova'
      );
    });
  });

  describe('Dashboard Consolidado (GET /dashboard)', () => {
    it('deve exigir autenticação e retornar perfil, preferências, progresso zerado e módulos planejados', async () => {
      const app = await createTestApp();

      const unauthenticated = await app.inject({
        method: 'GET',
        url: '/dashboard',
      });
      expect(unauthenticated.statusCode).toBe(401);

      const userA = await registerAndGetAuth(app, 'helena.dash');
      await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        headers: { 'x-csrf-token': userA.csrfCookie },
        payload: {
          lineSpacing: 'expanded',
          screenReaderOptimized: true,
        },
      });

      const dashRes = await app.inject({
        method: 'GET',
        url: '/dashboard',
        cookies: { aura_session: userA.sessionCookie },
      });

      expect(dashRes.statusCode).toBe(200);
      const dash = dashRes.json() as {
        profile: { id: string; avatarName: string; createdAt: string };
        preferences: Record<string, unknown>;
        progress: {
          points: number;
          completedLessons: number;
          activeTracks: number;
          earnedCertificates: number;
        };
        moduleStatusLegend: Record<string, string>;
        modules: Array<{
          key: string;
          name: string;
          status: string;
          metrics: { itemsCount: number; pendingAlertsCount: number };
        }>;
      };

      expect(dash.profile.id).toBe(userA.user.id);
      expect(dash.profile.avatarName).toBe('helena.dash');
      expect(dash.preferences).toMatchObject({
        lineSpacing: 'expanded',
        screenReaderOptimized: true,
        fontSize: 'medium',
      });
      expect(dash.progress.pillsRead).toBe(0);
      expect(dash.progress.quizzesPassed).toBe(0);
      expect(dash.progress.categoriesExplored).toBe(0);
      expect(dash.progress.totalCategories).toBe(10);
      expect(dash.progress.totalPills).toBeGreaterThanOrEqual(0);
      expect(dash.progress.totalBadges).toBeGreaterThanOrEqual(0);
      expect(dash.moduleStatusLegend).toHaveProperty('planned');
      expect(dash.moduleStatusLegend).toHaveProperty('in_development');
      expect(dash.moduleStatusLegend).toHaveProperty('available');
      expect(dash.moduleStatusLegend).toHaveProperty('unavailable');

      const keys = dash.modules.map((m) => m.key);
      expect(keys).toEqual([
        'learning_tracks',
        'knowledge_pills',
        'aura_agent',
        'behavioral_intelligence',
        'social_intelligence',
        'threat_intelligence',
        'safety_bumps',
        'reminders',
        'threat_radar',
        'support_forum',
        'help_protection_center',
      ]);

      const knowledgeModule = dash.modules.find((m) => m.key === 'knowledge_pills');
      expect(knowledgeModule?.status).toBe('available');

      const agentModule = dash.modules.find((m) => m.key === 'aura_agent');
      expect(agentModule?.status).toBe('in_development');

      for (const moduleItem of dash.modules.filter(
        (m) => m.key !== 'knowledge_pills' && m.key !== 'aura_agent'
      )) {
        expect(moduleItem.status).toBe('available');
        expect(moduleItem.metrics.pendingAlertsCount).toBeGreaterThanOrEqual(0);
      }

      expect(dashRes.body).not.toContain('passwordHash');
      expect(dashRes.body).not.toContain('recoveryKey');
    });

    it('não deve retornar dados de outra usuária no Dashboard', async () => {
      const app = await createTestApp();
      const userA = await registerAndGetAuth(app, 'dashboard.um');
      const userB = await registerAndGetAuth(app, 'dashboard.dois');

      await app.inject({
        method: 'PATCH',
        url: '/users/me/preferences',
        cookies: {
          aura_session: userA.sessionCookie,
          aura_csrf: userA.csrfCookie,
        },
        headers: { 'x-csrf-token': userA.csrfCookie },
        payload: { fontSize: 'extra_large' },
      });

      const dashB = await app.inject({
        method: 'GET',
        url: '/dashboard',
        cookies: { aura_session: userB.sessionCookie },
      });

      expect(dashB.statusCode).toBe(200);
      const bodyB = dashB.json() as {
        profile: { id: string; avatarName: string };
        preferences: { fontSize: string };
      };
      expect(bodyB.profile.id).toBe(userB.user.id);
      expect(bodyB.profile.avatarName).toBe('dashboard.dois');
      expect(bodyB.preferences.fontSize).toBe('medium');
      expect(dashB.body).not.toContain(userA.user.id);
      expect(dashB.body).not.toContain('dashboard.um');
    });
  });

  describe('Swagger OpenAPI', () => {
    it('deve documentar /users/me/preferences e /dashboard no /docs/json', async () => {
      const app = await createTestApp();
      const res = await app.inject({ method: 'GET', url: '/docs/json' });

      expect(res.statusCode).toBe(200);
      const spec = res.json() as {
        paths?: Record<string, unknown>;
      };

      expect(spec.paths).toHaveProperty('/users/me/preferences');
      expect(spec.paths).toHaveProperty('/dashboard');
    });
  });
});
