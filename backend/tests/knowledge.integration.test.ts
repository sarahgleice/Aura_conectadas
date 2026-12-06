import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';
import type { QuizQuestionOptionStored } from '../src/modules/knowledge/knowledge.types.js';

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

describe('Prompt 2 — Pílulas do Conhecimento, Quiz, Hierarquia, 30 Medalhas e Ranking (Integração)', () => {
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

  async function registerUser(app: FastifyInstance, avatarName: string) {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { avatarName, password: 'AuraPassword123' },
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

  async function getCorrectAnswersForPill(pillId: string) {
    const questions = await prisma.pillQuizQuestion.findMany({
      where: { pillId },
      orderBy: { orderIndex: 'asc' },
    });

    return questions.map((q) => {
      const options = q.options as unknown as QuizQuestionOptionStored[];
      const correct = options.find((o) => o.isCorrect)!;
      const wrong = options.find((o) => !o.isCorrect)!;
      return {
        questionId: q.id,
        correctKey: correct.key,
        wrongKey: wrong.key,
      };
    });
  }

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.userHierarchyHistory.deleteMany();
    await prisma.userKnowledgeBadge.deleteMany();
    await prisma.userPillQuizAttempt.deleteMany();
    await prisma.userPillRead.deleteMany();
    await prisma.pillQuizQuestion.deleteMany();
    await prisma.knowledgePill.deleteMany();
    await prisma.knowledgeBadge.deleteMany();
    await prisma.userPointLedger.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    await seedKnowledgeContent(prisma);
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
    await prisma.userHierarchyHistory.deleteMany();
    await prisma.userKnowledgeBadge.deleteMany();
    await prisma.userPillQuizAttempt.deleteMany();
    await prisma.userPillRead.deleteMany();
    await prisma.userPointLedger.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('deve semear 10 pílulas, 50 questões e 30 medalhas de forma idempotente', async () => {
    await seedKnowledgeContent(prisma);

    const [pills, questions, badges] = await Promise.all([
      prisma.knowledgePill.count(),
      prisma.pillQuizQuestion.count(),
      prisma.knowledgeBadge.count(),
    ]);

    expect(pills).toBe(10);
    expect(questions).toBe(50);
    expect(badges).toBe(30);
  });

  it('deve listar pílulas, filtrar por categoria, consultar detalhe sem gabarito e marcar leitura sem duplicar pontos', async () => {
    const app = await createTestApp();
    const auth = await registerUser(app, 'pilula.leitora');

    const unauth = await app.inject({ method: 'GET', url: '/knowledge/pills' });
    expect(unauth.statusCode).toBe(401);

    const listRes = await app.inject({
      method: 'GET',
      url: '/knowledge/pills',
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(listRes.statusCode).toBe(200);
    const listBody = listRes.json() as {
      pills: Array<{ id: string; category: string }>;
      categories: Array<{ key: string; label: string }>;
    };
    expect(listBody.pills).toHaveLength(10);
    expect(listBody.categories).toHaveLength(10);

    const filteredRes = await app.inject({
      method: 'GET',
      url: '/knowledge/pills?category=golpes_e_fraudes',
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(filteredRes.statusCode).toBe(200);
    expect((filteredRes.json() as { pills: unknown[] }).pills).toHaveLength(1);

    const pillId = listBody.pills[0]!.id;
    const detailRes = await app.inject({
      method: 'GET',
      url: `/knowledge/pills/${pillId}`,
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body).not.toContain('isCorrect');
    expect(detailRes.body).not.toContain('"feedback"');

    const detailBody = detailRes.json() as {
      pill: {
        questions: Array<{ id: string }>;
        relatedPills: unknown[];
      };
    };
    expect(detailBody.pill.questions).toHaveLength(5);
    expect(detailBody.pill.relatedPills.length).toBeGreaterThan(0);

    // Leitura sem CSRF deve falhar
    const noCsrf = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pillId}/read`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
    });
    expect(noCsrf.statusCode).toBe(403);

    // Leitura válida: 15 pts + 10 pts da medalha Primeira Leitura = 25 pts
    const readRes = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pillId}/read`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
    });
    expect(readRes.statusCode).toBe(200);
    const readBody = readRes.json() as {
      pointsAwarded: number;
      totalUserPoints: number;
      newlyEarnedBadges: Array<{ code: string }>;
    };
    expect(readBody.pointsAwarded).toBe(25);
    expect(readBody.totalUserPoints).toBe(25);
    expect(readBody.newlyEarnedBadges.map((b) => b.code)).toContain(
      'descoberta_primeira_leitura'
    );

    // Releitura não duplica pontos
    const repeatRead = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pillId}/read`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
    });
    expect((repeatRead.json() as { pointsAwarded: number }).pointsAwarded).toBe(0);
  });

  it('deve validar quiz de 3 perguntas, recomendar revisão quando reprovado, pontuar ao aprovar, avançar hierarquia e atualizar ranking', async () => {
    const app = await createTestApp();
    const userA = await registerUser(app, 'estrategista.a');
    const userB = await registerUser(app, 'exploradora.b');

    const pillsRes = await app.inject({
      method: 'GET',
      url: '/knowledge/pills',
      cookies: { aura_session: userA.sessionCookie },
    });
    const pills = (pillsRes.json() as { pills: Array<{ id: string }> }).pills;

    const pill1Id = pills[0]!.id;
    const pill2Id = pills[1]!.id;

    const q1 = await getCorrectAnswersForPill(pill1Id);
    const q2 = await getCorrectAnswersForPill(pill2Id);

    // Quiz incompleto (< 3 respostas) retorna 400
    const incompleteQuiz = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pill1Id}/quiz/submit`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        answers: [{ questionId: q1[0]!.questionId, selectedOptionKey: q1[0]!.correctKey }],
      },
    });
    expect(incompleteQuiz.statusCode).toBe(400);

    // Tentativa reprovada (0/3): sem pontos, com recomendação de revisão e feedback por pergunta
    const failQuiz = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pill1Id}/quiz/submit`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        answers: q1.map((q) => ({ questionId: q.questionId, selectedOptionKey: q.wrongKey })),
      },
    });
    expect(failQuiz.statusCode).toBe(200);
    const failBody = failQuiz.json() as {
      passed: boolean;
      correctCount: number;
      pointsAwarded: number;
      reviewRecommendation: string | null;
      adaptiveRecommendation: { tier: string; recommendMentoria: boolean };
      questionFeedback: Array<{ isCorrect: boolean; feedback: string }>;
    };
    expect(failBody.passed).toBe(false);
    expect(failBody.correctCount).toBe(0);
    expect(failBody.pointsAwarded).toBe(0);
    expect(failBody.reviewRecommendation).toBeTruthy();
    expect(failBody.adaptiveRecommendation.tier).toBe('guided');
    expect(failBody.adaptiveRecommendation.recommendMentoria).toBe(true);
    expect(failBody.questionFeedback).toHaveLength(5);

    // Tentativa intermediária (2/5): recomenda Mentoria AURA
    const midQuiz = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pill1Id}/quiz/submit`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        answers: q1.map((q, idx) => ({
          questionId: q.questionId,
          selectedOptionKey: idx < 2 ? q.correctKey : q.wrongKey,
        })),
      },
    });
    expect(midQuiz.statusCode).toBe(200);
    const midBody = midQuiz.json() as {
      passed: boolean;
      adaptiveRecommendation: { tier: string; recommendMentoria: boolean };
    };
    expect(midBody.passed).toBe(false);
    expect(midBody.adaptiveRecommendation.tier).toBe('mentoria');
    expect(midBody.adaptiveRecommendation.recommendMentoria).toBe(true);

    // Ler 2 pílulas e passar nos 2 quizzes -> evolui de Exploradora para Investigadora
    for (const pId of [pill1Id, pill2Id]) {
      await app.inject({
        method: 'POST',
        url: `/knowledge/pills/${pId}/read`,
        cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
        headers: { 'x-csrf-token': userA.csrfCookie },
      });
    }

    const passQuiz1 = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pill1Id}/quiz/submit`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        answers: q1.map((q) => ({ questionId: q.questionId, selectedOptionKey: q.correctKey })),
      },
    });
    expect(passQuiz1.statusCode).toBe(200);
    expect((passQuiz1.json() as { passed: boolean; scorePercent: number }).scorePercent).toBe(100);

    const passQuiz2 = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${pill2Id}/quiz/submit`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        answers: q2.map((q) => ({ questionId: q.questionId, selectedOptionKey: q.correctKey })),
      },
    });
    expect(passQuiz2.statusCode).toBe(200);
    const pass2Body = passQuiz2.json() as {
      currentHierarchy: { code: string; title: string };
      newlyEarnedBadges: Array<{ code: string }>;
    };
    expect(pass2Body.currentHierarchy.code).toBe('investigadora');
    expect(pass2Body.newlyEarnedBadges.map((b) => b.code)).toContain(
      'autonomia_nivel_investigadora'
    );

    const hierarchyRes = await app.inject({
      method: 'GET',
      url: '/knowledge/hierarchy',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(hierarchyRes.statusCode).toBe(200);
    const hierarchyBody = hierarchyRes.json() as {
      hierarchy: {
        currentLevel: { code: string };
        history: Array<{ level: string }>;
      };
    };
    expect(hierarchyBody.hierarchy.currentLevel.code).toBe('investigadora');
    expect(hierarchyBody.hierarchy.history.map((h) => h.level)).toEqual([
      'exploradora',
      'investigadora',
    ]);

    const badgesRes = await app.inject({
      method: 'GET',
      url: '/knowledge/badges',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(badgesRes.statusCode).toBe(200);
    const badgesBody = badgesRes.json() as {
      summary: { earnedCount: number; totalCount: number };
    };
    expect(badgesBody.summary.totalCount).toBe(30);
    expect(badgesBody.summary.earnedCount).toBeGreaterThanOrEqual(5);

    // Ranking visível lista Usuária A em 1o lugar sem expor UUID
    const ranking1 = await app.inject({
      method: 'GET',
      url: '/knowledge/ranking',
      cookies: { aura_session: userB.sessionCookie },
    });
    expect(ranking1.statusCode).toBe(200);
    const r1Body = ranking1.json() as {
      totalVisibleParticipants: number;
      entries: Array<{ position: number; avatarName: string; isCurrentUser: boolean }>;
    };
    expect(r1Body.totalVisibleParticipants).toBe(2);
    expect(r1Body.entries[0]?.avatarName).toBe('estrategista.a');
    expect(ranking1.body).not.toContain(userA.user.id);

    // Usuária A se oculta do ranking
    const hideRes = await app.inject({
      method: 'PATCH',
      url: '/knowledge/ranking/visibility',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { hidden: true },
    });
    expect(hideRes.statusCode).toBe(200);

    const ranking2 = await app.inject({
      method: 'GET',
      url: '/knowledge/ranking',
      cookies: { aura_session: userA.sessionCookie },
    });
    const r2Body = ranking2.json() as {
      currentUserHidden: boolean;
      currentUserPosition: number | null;
      totalVisibleParticipants: number;
      entries: Array<{ avatarName: string }>;
    };
    expect(r2Body.currentUserHidden).toBe(true);
    expect(r2Body.currentUserPosition).toBeNull();
    expect(r2Body.totalVisibleParticipants).toBe(1);
    expect(r2Body.entries.map((e) => e.avatarName)).toEqual(['exploradora.b']);

    // Dashboard consolidado de A reflete progresso real e módulos atualizados
    const dashRes = await app.inject({
      method: 'GET',
      url: '/dashboard',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(dashRes.statusCode).toBe(200);
    const dashBody = dashRes.json() as {
      greeting: string;
      hierarchy: { currentLevel: { code: string } };
      progress: { pillsRead: number; quizzesPassed: number; totalBadges: number };
      recentBadges: unknown[];
      recommendedPills: unknown[];
      recentHistory: unknown[];
    };
    expect(dashBody.greeting).toContain('estrategista.a');
    expect(dashBody.hierarchy.currentLevel.code).toBe('investigadora');
    expect(dashBody.progress.pillsRead).toBe(2);
    expect(dashBody.progress.quizzesPassed).toBe(2);
    expect(dashBody.progress.totalBadges).toBe(30);
    expect(dashBody.recentBadges.length).toBeGreaterThan(0);
    expect(dashBody.recommendedPills.length).toBeGreaterThan(0);
    expect(dashBody.recentHistory.length).toBeGreaterThan(0);
  });
});
