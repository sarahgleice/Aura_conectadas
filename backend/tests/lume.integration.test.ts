import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { seedLumeContent } from '../src/modules/lume/lume.seed.js';

function createTestEnv(): Env {
  return loadEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3333',
    DATABASE_URL:
      process.env.DATABASE_URL ??
      'postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
    RATE_LIMIT_MAX: '300',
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

describe('Passo 4 — LUME: Trilhas, Lições, Desafios, Gamificação, Certificados e Dashboard (Integração)', () => {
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

  async function registerAndLoginUser(
    app: FastifyInstance,
    avatarName: string,
    password = 'AuraPassword123'
  ) {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { avatarName, password },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { user: { id: string; avatarName: string } };
    const cookies = extractCookies(res.headers['set-cookie']);

    return {
      user: body.user,
      sessionCookie: cookies.aura_session!,
      csrfCookie: cookies.aura_csrf!,
    };
  }

  async function completeTrackForUser(
    app: FastifyInstance,
    auth: { sessionCookie: string; csrfCookie: string },
    trackId: string
  ) {
    const trackRes = await app.inject({
      method: 'GET',
      url: `/lume/tracks/${trackId}`,
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(trackRes.statusCode).toBe(200);
    const trackDetail = trackRes.json() as {
      track: {
        modules: Array<{
          lessons: Array<{ id: string }>;
        }>;
      };
    };

    const lessons = trackDetail.track.modules.flatMap((mod) => mod.lessons);
    let lastCertificate: { validationCode: string } | null = null;

    for (const lessonItem of lessons) {
      const lessonRes = await app.inject({
        method: 'GET',
        url: `/lume/lessons/${lessonItem.id}`,
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(lessonRes.statusCode).toBe(200);
      const lessonBody = lessonRes.json() as {
        lesson: {
          challenges: Array<{
            id: string;
            options: Array<{ id: string; optionKey: string }>;
          }>;
        };
      };

      const startRes = await app.inject({
        method: 'POST',
        url: `/lume/lessons/${lessonItem.id}/start`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
      });
      expect(startRes.statusCode).toBe(200);

      if (lessonBody.lesson.challenges.length > 0) {
        for (const challenge of lessonBody.lesson.challenges) {
          const safeOption = challenge.options.find((opt) => opt.optionKey === 'C');
          expect(safeOption).toBeDefined();

          const submitRes = await app.inject({
            method: 'POST',
            url: `/lume/challenges/${challenge.id}/submit`,
            cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
            headers: { 'x-csrf-token': auth.csrfCookie },
            payload: { selectedOptionId: safeOption!.id },
          });
          expect(submitRes.statusCode).toBe(200);
          const submitBody = submitRes.json() as {
            issuedCertificate: { validationCode: string } | null;
          };
          if (submitBody.issuedCertificate) {
            lastCertificate = submitBody.issuedCertificate;
          }
        }
      } else {
        const completeRes = await app.inject({
          method: 'POST',
          url: `/lume/lessons/${lessonItem.id}/complete`,
          cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
          headers: { 'x-csrf-token': auth.csrfCookie },
        });
        expect(completeRes.statusCode).toBe(200);
        const completeBody = completeRes.json() as {
          issuedCertificate: { validationCode: string } | null;
        };
        if (completeBody.issuedCertificate) {
          lastCertificate = completeBody.issuedCertificate;
        }
      }
    }

    return lastCertificate;
  }

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.lumeCertificate.deleteMany();
    await prisma.userBadge.deleteMany();
    await prisma.userPointLedger.deleteMany();
    await prisma.userChallengeAttempt.deleteMany();
    await prisma.userLessonProgress.deleteMany();
    await prisma.lumeChallengeOption.deleteMany();
    await prisma.lumeChallenge.deleteMany();
    await prisma.lumeLesson.deleteMany();
    await prisma.lumeModule.deleteMany();
    await prisma.lumeTrack.deleteMany();
    await prisma.lumeBadge.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    await seedLumeContent(prisma);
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
    await prisma.lumeCertificate.deleteMany();
    await prisma.userBadge.deleteMany();
    await prisma.userPointLedger.deleteMany();
    await prisma.userChallengeAttempt.deleteMany();
    await prisma.userLessonProgress.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('Seed, Trilhas e Lições', () => {
    it('deve executar seed de forma idempotente sem duplicar conteúdo', async () => {
      await seedLumeContent(prisma);

      const [tracks, modules, lessons, challenges, badges] = await Promise.all([
        prisma.lumeTrack.count(),
        prisma.lumeModule.count(),
        prisma.lumeLesson.count(),
        prisma.lumeChallenge.count(),
        prisma.lumeBadge.count(),
      ]);

      expect(tracks).toBe(3);
      expect(modules).toBe(6);
      expect(lessons).toBe(12);
      expect(challenges).toBe(4);
      expect(badges).toBe(6);
    });

    it('deve exigir autenticação e listar trilhas e detalhes sem expor gabarito nem conteúdos draft', async () => {
      const app = await createTestApp();

      const unauthTracks = await app.inject({ method: 'GET', url: '/lume/tracks' });
      expect(unauthTracks.statusCode).toBe(401);

      const auth = await registerAndLoginUser(app, 'lume.exploradora');

      const tracksRes = await app.inject({
        method: 'GET',
        url: '/lume/tracks',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(tracksRes.statusCode).toBe(200);
      const tracksBody = tracksRes.json() as {
        tracks: Array<{ id: string; slug: string; totalLessons: number; progressPercent: number }>;
      };
      expect(tracksBody.tracks).toHaveLength(3);
      expect(tracksBody.tracks.map((t) => t.slug)).toEqual([
        'protecao-digital',
        'autonomia-tecnologica',
        'inteligencia-e-desenvolvimento',
      ]);

      const trackDetailRes = await app.inject({
        method: 'GET',
        url: `/lume/tracks/${tracksBody.tracks[0]!.id}`,
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(trackDetailRes.statusCode).toBe(200);
      const trackDetail = trackDetailRes.json() as {
        track: {
          modules: Array<{ id: string; lessons: Array<{ id: string }> }>;
        };
      };
      expect(trackDetail.track.modules).toHaveLength(2);

      const challengeLessonId = trackDetail.track.modules[0]!.lessons[1]!.id;
      const lessonRes = await app.inject({
        method: 'GET',
        url: `/lume/lessons/${challengeLessonId}`,
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(lessonRes.statusCode).toBe(200);
      expect(lessonRes.body).not.toContain('isRecommended');
      expect(lessonRes.body).not.toContain('safe_decision');
      expect(lessonRes.body).not.toContain('pointsAwarded');

      const notFoundLesson = await app.inject({
        method: 'GET',
        url: '/lume/lessons/00000000-0000-4000-8000-000000000000',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(notFoundLesson.statusCode).toBe(404);

      const draftLesson = await prisma.lumeLesson.create({
        data: {
          moduleId: trackDetail.track.modules[0]!.id,
          slug: 'licao-rascunho-oculta',
          title: 'Rascunho Interno',
          description: 'Não publicada',
          learningObjective: 'Teste',
          content: { summary: 'Rascunho', blocks: [] },
          orderIndex: 99,
          estimatedMinutes: 5,
          difficulty: 'beginner',
          activityType: 'educational_text',
          pointsPossible: 10,
          completionCriteria: 'Teste',
          status: 'draft',
        },
      });

      const draftRes = await app.inject({
        method: 'GET',
        url: `/lume/lessons/${draftLesson.id}`,
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(draftRes.statusCode).toBe(404);
    });
  });

  describe('Desafios, Feedback Educativo e Gamificação', () => {
    it('deve avaliar decisão no backend, retornar feedback educativo e impedir pontuação duplicada ou manipulada', async () => {
      const app = await createTestApp();
      const auth = await registerAndLoginUser(app, 'lume.decisao');

      const challenge = await prisma.lumeChallenge.findUniqueOrThrow({
        where: { slug: 'entre-linhas-codigo-e-pressao' },
        include: { options: { orderBy: { orderIndex: 'asc' } } },
      });

      const optionNeedsCare = challenge.options.find((o) => o.optionKey === 'A')!;
      const optionSafe = challenge.options.find((o) => o.optionKey === 'C')!;

      const startRes = await app.inject({
        method: 'POST',
        url: `/lume/lessons/${challenge.lessonId}/start`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
      });
      expect(startRes.statusCode).toBe(200);

      // Apenas iniciar não deve dar pontos nem medalhas
      const progressAfterStart = await app.inject({
        method: 'GET',
        url: '/lume/progress',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect((progressAfterStart.json() as { progress: { totalPoints: number; earnedBadges: number } }).progress).toMatchObject({
        totalPoints: 0,
        earnedBadges: 0,
      });

      // Tentativa com campo points injetado deve falhar com 400
      const tamperedPayload = await app.inject({
        method: 'POST',
        url: `/lume/challenges/${challenge.id}/submit`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { selectedOptionId: optionSafe.id, points: 5000 },
      });
      expect(tamperedPayload.statusCode).toBe(400);

      // Tentativa com opção inexistente no desafio deve falhar com 400
      const invalidOption = await app.inject({
        method: 'POST',
        url: `/lume/challenges/${challenge.id}/submit`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { selectedOptionId: '00000000-0000-4000-8000-000000000000' },
      });
      expect(invalidOption.statusCode).toBe(400);

      // Escolha needs_care retorna feedback acolhedor e não conclui a lição
      const riskySubmit = await app.inject({
        method: 'POST',
        url: `/lume/challenges/${challenge.id}/submit`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { selectedOptionId: optionNeedsCare.id },
      });
      expect(riskySubmit.statusCode).toBe(200);
      const riskyBody = riskySubmit.json() as {
        outcome: string;
        pointsAwarded: number;
        lessonCompleted: boolean;
        feedback: {
          evaluationSummary: string;
          missedSignals: string[];
          protectionAlternatives: string[];
        };
      };
      expect(riskyBody.outcome).toBe('needs_care');
      expect(riskyBody.pointsAwarded).toBe(0);
      expect(riskyBody.lessonCompleted).toBe(false);
      expect(riskyBody.feedback.missedSignals.length).toBeGreaterThan(0);
      expect(riskyBody.feedback.protectionAlternatives.length).toBeGreaterThan(0);

      // Escolha safe_decision: 30 (desafio) + 25 (lição) + 10 (first_steps) + 15 (attentive_eye) = 80 pts
      const safeSubmit = await app.inject({
        method: 'POST',
        url: `/lume/challenges/${challenge.id}/submit`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { selectedOptionId: optionSafe.id },
      });
      expect(safeSubmit.statusCode).toBe(200);
      const safeBody = safeSubmit.json() as {
        outcome: string;
        pointsAwarded: number;
        totalUserPoints: number;
        lessonCompleted: boolean;
        newlyEarnedBadges: Array<{ code: string }>;
      };
      expect(safeBody.outcome).toBe('safe_decision');
      expect(safeBody.pointsAwarded).toBe(55);
      expect(safeBody.lessonCompleted).toBe(true);
      expect(safeBody.totalUserPoints).toBe(80);
      expect(safeBody.newlyEarnedBadges.map((b) => b.code).sort()).toEqual([
        'attentive_eye',
        'first_steps',
      ]);

      // Repetir a mesma submissão não deve duplicar pontos nem medalhas
      const repeatedSubmit = await app.inject({
        method: 'POST',
        url: `/lume/challenges/${challenge.id}/submit`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
        payload: { selectedOptionId: optionSafe.id },
      });
      expect(repeatedSubmit.statusCode).toBe(200);
      const repeatedBody = repeatedSubmit.json() as {
        pointsAwarded: number;
        totalUserPoints: number;
        newlyEarnedBadges: unknown[];
      };
      expect(repeatedBody.pointsAwarded).toBe(0);
      expect(repeatedBody.totalUserPoints).toBe(80);
      expect(repeatedBody.newlyEarnedBadges).toHaveLength(0);

      // Histórico e conquistas refletem todas as tentativas e o ledger sem duplicidade
      const historyRes = await app.inject({
        method: 'GET',
        url: '/lume/history',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(historyRes.statusCode).toBe(200);
      const history = historyRes.json() as {
        attempts: unknown[];
        pointsLedger: Array<{ points: number }>;
      };
      expect(history.attempts).toHaveLength(3);
      expect(history.pointsLedger.reduce((sum, entry) => sum + entry.points, 0)).toBe(80);

      const achievementsRes = await app.inject({
        method: 'GET',
        url: '/lume/achievements',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(achievementsRes.statusCode).toBe(200);
      const achievements = (achievementsRes.json() as {
        achievements: Array<{ code: string; earned: boolean }>;
      }).achievements;
      expect(achievements.filter((a) => a.earned).map((a) => a.code).sort()).toEqual([
        'attentive_eye',
        'first_steps',
      ]);
    });

    it('deve manter progresso persistido após novo login e isolar completamente entre usuárias', async () => {
      const app = await createTestApp();
      const userA = await registerAndLoginUser(app, 'lume.ana', 'AuraPassword123');
      const userB = await registerAndLoginUser(app, 'lume.bia', 'AuraPassword123');

      const lesson = await prisma.lumeLesson.findUniqueOrThrow({
        where: { slug: 'protecao-sinais-engenharia-social' },
      });

      const completeA = await app.inject({
        method: 'POST',
        url: `/lume/lessons/${lesson.id}/complete`,
        cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
        headers: { 'x-csrf-token': userA.csrfCookie },
      });
      expect(completeA.statusCode).toBe(200);

      // Novo login da Usuária A mantém progresso
      const reloginA = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'lume.ana', password: 'AuraPassword123' },
      });
      const newCookiesA = extractCookies(reloginA.headers['set-cookie']);

      const progressA = await app.inject({
        method: 'GET',
        url: '/lume/progress',
        cookies: { aura_session: newCookiesA.aura_session! },
      });
      expect((progressA.json() as { progress: { completedLessons: number; totalPoints: number } }).progress).toMatchObject({
        completedLessons: 1,
        totalPoints: 30,
      });

      // Usuária B continua zerada
      const progressB = await app.inject({
        method: 'GET',
        url: '/lume/progress',
        cookies: { aura_session: userB.sessionCookie },
      });
      expect((progressB.json() as { progress: { completedLessons: number; totalPoints: number } }).progress).toMatchObject({
        completedLessons: 0,
        totalPoints: 0,
      });
    });
  });

  describe('Certificados, Validação Pública e Integração com Dashboard', () => {
    it('não deve emitir certificado antes da conclusão, deve emitir uma única vez ao concluir trilha e validar publicamente sem dados pessoais', async () => {
      const app = await createTestApp();
      const auth = await registerAndLoginUser(app, 'lume.certificada');

      const track = await prisma.lumeTrack.findUniqueOrThrow({
        where: { slug: 'protecao-digital' },
      });

      // Antes de concluir, lista de certificados vazia
      const emptyCerts = await app.inject({
        method: 'GET',
        url: '/lume/certificates',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(emptyCerts.statusCode).toBe(200);
      expect((emptyCerts.json() as { certificates: unknown[] }).certificates).toHaveLength(0);

      // Conclui integralmente a trilha Proteção Digital
      const issued = await completeTrackForUser(app, auth, track.id);
      expect(issued).not.toBeNull();
      expect(issued?.validationCode).toMatch(/^AURA-CERT(-[0-9A-F]{4}){6}$/);

      // Reexecutar conclusão de lição da mesma trilha não gera segundo certificado
      const firstLesson = await prisma.lumeLesson.findUniqueOrThrow({
        where: { slug: 'protecao-sinais-engenharia-social' },
      });
      const repeatComplete = await app.inject({
        method: 'POST',
        url: `/lume/lessons/${firstLesson.id}/complete`,
        cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
        headers: { 'x-csrf-token': auth.csrfCookie },
      });
      expect(repeatComplete.statusCode).toBe(200);
      expect((repeatComplete.json() as { issuedCertificate: unknown }).issuedCertificate).toBeNull();

      const certsList = await app.inject({
        method: 'GET',
        url: '/lume/certificates',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect((certsList.json() as { certificates: unknown[] }).certificates).toHaveLength(1);

      // Validação pública por código (sem autenticação)
      const publicValidate = await app.inject({
        method: 'GET',
        url: `/lume/certificates/validate/${issued!.validationCode.toLowerCase()}`,
      });
      expect(publicValidate.statusCode).toBe(200);
      const valBody = publicValidate.json() as {
        valid: boolean;
        avatarName: string;
        trackTitle: string;
        estimatedHours: number;
      };
      expect(valBody.valid).toBe(true);
      expect(valBody.avatarName).toBe('lume.certificada');
      expect(valBody.trackTitle).toBe('Proteção Digital');
      expect(valBody.estimatedHours).toBe(4);
      expect(publicValidate.body).not.toContain(auth.user.id);
      expect(publicValidate.body).not.toContain('userId');

      const invalidValidate = await app.inject({
        method: 'GET',
        url: '/lume/certificates/validate/AURA-CERT-0000-0000-0000-0000-0000-0000',
      });
      expect(invalidValidate.statusCode).toBe(404);

      // Dashboard reflete dados reais do LUME e preserva demais módulos como planned
      const lumeProgressRes = await app.inject({
        method: 'GET',
        url: '/lume/progress',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(lumeProgressRes.statusCode).toBe(200);
      const lumeProgress = (lumeProgressRes.json() as {
        progress: {
          completedLessons: number;
          completedTracks: number;
          activeTracks: number;
          earnedCertificates: number;
          earnedBadges: number;
          totalPoints: number;
        };
      }).progress;

      expect(lumeProgress.completedLessons).toBe(4);
      expect(lumeProgress.completedTracks).toBe(1);
      expect(lumeProgress.activeTracks).toBe(0);
      expect(lumeProgress.earnedCertificates).toBe(1);
      expect(lumeProgress.earnedBadges).toBe(4);
      expect(lumeProgress.totalPoints).toBe(225);

      const dashRes = await app.inject({
        method: 'GET',
        url: '/dashboard',
        cookies: { aura_session: auth.sessionCookie },
      });
      expect(dashRes.statusCode).toBe(200);
      const dash = dashRes.json() as {
        modules: Array<{
          key: string;
          status: string;
          metrics: { itemsCount: number; pendingAlertsCount: number };
        }>;
      };

      const knowledgeModule = dash.modules.find((m) => m.key === 'knowledge_pills');
      expect(knowledgeModule?.status).toBe('available');

      const agentModule = dash.modules.find((m) => m.key === 'aura_agent');
      expect(agentModule?.status).toBe('in_development');

      const integratedModules = dash.modules.filter(
        (m) => m.key !== 'knowledge_pills' && m.key !== 'aura_agent'
      );
      expect(integratedModules).toHaveLength(8);
      for (const mod of integratedModules) {
        expect(mod.status).toBe('available');
        expect(mod.metrics.itemsCount).toBeGreaterThanOrEqual(0);
      }
    });

    it('deve documentar os endpoints do LUME no Swagger /docs/json', async () => {
      const app = await createTestApp();
      const res = await app.inject({ method: 'GET', url: '/docs/json' });
      expect(res.statusCode).toBe(200);
      const spec = res.json() as { paths?: Record<string, unknown> };

      expect(spec.paths).toHaveProperty('/lume/tracks');
      expect(spec.paths).toHaveProperty('/lume/tracks/{trackId}');
      expect(spec.paths).toHaveProperty('/lume/lessons/{lessonId}');
      expect(spec.paths).toHaveProperty('/lume/lessons/{lessonId}/start');
      expect(spec.paths).toHaveProperty('/lume/lessons/{lessonId}/complete');
      expect(spec.paths).toHaveProperty('/lume/challenges/{challengeId}/submit');
      expect(spec.paths).toHaveProperty('/lume/progress');
      expect(spec.paths).toHaveProperty('/lume/history');
      expect(spec.paths).toHaveProperty('/lume/achievements');
      expect(spec.paths).toHaveProperty('/lume/certificates');
      expect(spec.paths).toHaveProperty('/lume/certificates/validate/{code}');
    });
  });
});
