import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import type { AIProvider } from '../src/modules/agent/providers/ai-provider.types.js';
import { seedLumeContent } from '../src/modules/lume/lume.seed.js';

function createTestEnv(overrides: Partial<Record<string, string>> = {}): Env {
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
    AI_PROVIDER: 'simulated',
    AI_MODEL: 'aura-simulated-v1',
    AGENT_RATE_LIMIT_MAX: '20',
    AGENT_RATE_LIMIT_TIME_WINDOW: '1 minute',
    ...overrides,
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

describe('Passo 5 — Agente AURA (Integração)', () => {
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

  async function createTestApp(options?: {
    envOverrides?: Partial<Record<string, string>>;
    aiProvider?: AIProvider;
  }) {
    const app = await buildApp({
      env: createTestEnv(options?.envOverrides),
      prismaClient: prisma,
      aiProvider: options?.aiProvider,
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

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.agentMessage.deleteMany();
    await prisma.agentConversation.deleteMany();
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
    await prisma.agentMessage.deleteMany();
    await prisma.agentConversation.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('deve criar conversa, manter contexto em múltiplas mensagens, sugerir LUME quando pertinente e recuperar histórico', async () => {
    const app = await createTestApp();
    const auth = await registerUser(app, 'clara.agente');

    const unauthCreate = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      payload: { title: 'Dúvida' },
    });
    expect(unauthCreate.statusCode).toBe(401);

    const createRes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: { title: 'Apoio sobre mensagem recebida' },
    });
    expect(createRes.statusCode).toBe(201);
    const createdConv = (createRes.json() as { conversation: { id: string; status: string } })
      .conversation;
    expect(createdConv.status).toBe('active');

    // Primeira mensagem genérica: não força aula do LUME
    const msg1 = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${createdConv.id}/messages`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: { content: 'Oi, quero conversar sobre uma situação que me deixou desconfortável.' },
    });
    expect(msg1.statusCode).toBe(201);
    const body1 = msg1.json() as {
      assistantMessage: {
        content: string;
        urgencyLevel: string;
        metadata: {
          isSimulated: boolean;
          providerMode: string;
          recommendedLessons: unknown[];
        };
      };
    };
    expect(body1.assistantMessage.urgencyLevel).toBe('routine');
    expect(body1.assistantMessage.metadata.isSimulated).toBe(true);
    expect(body1.assistantMessage.metadata.providerMode).toBe('simulated');
    expect(body1.assistantMessage.metadata.recommendedLessons).toHaveLength(0);

    // Segunda mensagem com código de autenticação: mantém contexto e sugere LUME pertinente
    const msg2 = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${createdConv.id}/messages`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: {
        content: 'Essa pessoa me pediu o código de 6 dígitos que chegou por SMS e pediu segredo.',
      },
    });
    expect(msg2.statusCode).toBe(201);
    const body2 = msg2.json() as {
      conversation: { messagesCount: number };
      assistantMessage: {
        content: string;
        urgencyLevel: string;
        metadata: {
          recommendedLessons: Array<{ slug: string; title: string }>;
        };
      };
    };
    expect(body2.conversation.messagesCount).toBe(4);
    expect(body2.assistantMessage.urgencyLevel).toBe('attention');
    expect(body2.assistantMessage.metadata.recommendedLessons.length).toBeGreaterThan(0);

    const listRes = await app.inject({
      method: 'GET',
      url: '/agent/conversations',
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(listRes.statusCode).toBe(200);
    expect((listRes.json() as { conversations: unknown[] }).conversations).toHaveLength(1);

    const historyRes = await app.inject({
      method: 'GET',
      url: `/agent/conversations/${createdConv.id}`,
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(historyRes.statusCode).toBe(200);
    expect((historyRes.json() as { messages: unknown[] }).messages).toHaveLength(4);
  });

  it('deve priorizar segurança em situação urgente e respeitar preferências da AURA Inclusive', async () => {
    const app = await createTestApp();
    const auth = await registerUser(app, 'helena.urgencia');

    await app.inject({
      method: 'PATCH',
      url: '/users/me/preferences',
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: { simplifiedLanguage: true },
    });

    const convRes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: {},
    });
    const convId = (convRes.json() as { conversation: { id: string } }).conversation.id;

    const urgentMsg = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: {
        content:
          'Estão fazendo chantagem ameaçando divulgar fotos íntimas minhas se eu não pagar hoje!',
      },
    });

    expect(urgentMsg.statusCode).toBe(201);
    const body = urgentMsg.json() as {
      assistantMessage: {
        urgencyLevel: string;
        metadata: {
          urgency: { level: string; signals: string[] };
          structuredGuidance: {
            immediateActions: string[];
            reflectionQuestions: string[];
            officialChannels: string[];
            simplifiedLanguageApplied: boolean;
          };
        };
      };
    };

    expect(body.assistantMessage.urgencyLevel).toBe('urgent');
    expect(body.assistantMessage.metadata.urgency.level).toBe('urgent');
    expect(body.assistantMessage.metadata.urgency.signals).toContain(
      'relato_de_extorsao_ou_chantagem_com_imagens'
    );
    expect(body.assistantMessage.metadata.structuredGuidance.simplifiedLanguageApplied).toBe(true);
    expect(body.assistantMessage.metadata.structuredGuidance.reflectionQuestions).toHaveLength(0);
    expect(
      body.assistantMessage.metadata.structuredGuidance.immediateActions.length
    ).toBeGreaterThan(0);
    expect(
      body.assistantMessage.metadata.structuredGuidance.officialChannels.some((c) =>
        c.includes('180')
      )
    ).toBe(true);
  });

  it('deve isolar conversas entre usuárias, permitir encerramento e exclusão em cascata', async () => {
    const app = await createTestApp();
    const userA = await registerUser(app, 'agente.ana');
    const userB = await registerUser(app, 'agente.bia');

    const convARes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { title: 'Conversa Privada Ana' },
    });
    const convAId = (convARes.json() as { conversation: { id: string } }).conversation.id;

    await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convAId}/messages`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { content: 'Relato sensível da Ana.' },
    });

    // Usuária B não vê nem altera conversa da Usuária A
    const listB = await app.inject({
      method: 'GET',
      url: '/agent/conversations',
      cookies: { aura_session: userB.sessionCookie },
    });
    expect((listB.json() as { conversations: unknown[] }).conversations).toHaveLength(0);

    const getB = await app.inject({
      method: 'GET',
      url: `/agent/conversations/${convAId}`,
      cookies: { aura_session: userB.sessionCookie },
    });
    expect(getB.statusCode).toBe(404);

    const postMsgB = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convAId}/messages`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
      payload: { content: 'Tentativa indevida' },
    });
    expect(postMsgB.statusCode).toBe(404);

    const closeB = await app.inject({
      method: 'PATCH',
      url: `/agent/conversations/${convAId}/close`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
    });
    expect(closeB.statusCode).toBe(404);

    const deleteB = await app.inject({
      method: 'DELETE',
      url: `/agent/conversations/${convAId}`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
    });
    expect(deleteB.statusCode).toBe(404);

    // Encerramento pela dona bloqueia novas mensagens
    const closeA = await app.inject({
      method: 'PATCH',
      url: `/agent/conversations/${convAId}/close`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
    });
    expect(closeA.statusCode).toBe(200);
    expect((closeA.json() as { conversation: { status: string } }).conversation.status).toBe(
      'closed'
    );

    const postAfterClose = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convAId}/messages`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { content: 'Mensagem após encerrar' },
    });
    expect(postAfterClose.statusCode).toBe(409);

    // Exclusão remove conversa e mensagens
    const deleteA = await app.inject({
      method: 'DELETE',
      url: `/agent/conversations/${convAId}`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
    });
    expect(deleteA.statusCode).toBe(200);

    const remainingMessages = await prisma.agentMessage.count({
      where: { conversationId: convAId },
    });
    expect(remainingMessages).toBe(0);
  });

  it('deve aplicar limites de tamanho, rate limit e tratar falha do provedor sem expor detalhes internos', async () => {
    const failingProvider: AIProvider = {
      name: 'failing-live-provider',
      mode: 'live',
      isAvailable: () => false,
      generateReply: vi
        .fn()
        .mockRejectedValue(new Error('Upstream timeout with secret bearer sk-secret-123')),
    };

    const appFail = await createTestApp({ aiProvider: failingProvider });
    const authFail = await registerUser(appFail, 'agente.falha');

    const dashFail = await appFail.inject({
      method: 'GET',
      url: '/dashboard',
      cookies: { aura_session: authFail.sessionCookie },
    });
    expect(dashFail.statusCode).toBe(200);
    const agentModuleFail = (dashFail.json() as {
      modules: Array<{ key: string; status: string }>;
    }).modules.find((m) => m.key === 'aura_agent');
    expect(agentModuleFail?.status).toBe('unavailable');

    const convRes = await appFail.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: authFail.sessionCookie, aura_csrf: authFail.csrfCookie },
      headers: { 'x-csrf-token': authFail.csrfCookie },
      payload: {},
    });
    const convId = (convRes.json() as { conversation: { id: string } }).conversation.id;

    const oversized = await appFail.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: authFail.sessionCookie, aura_csrf: authFail.csrfCookie },
      headers: { 'x-csrf-token': authFail.csrfCookie },
      payload: { content: 'x'.repeat(2001) },
    });
    expect(oversized.statusCode).toBe(400);

    const providerFailRes = await appFail.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: authFail.sessionCookie, aura_csrf: authFail.csrfCookie },
      headers: { 'x-csrf-token': authFail.csrfCookie },
      payload: { content: 'Olá, preciso de ajuda.' },
    });
    expect(providerFailRes.statusCode).toBe(503);
    expect(providerFailRes.body).not.toContain('sk-secret-123');
    expect(providerFailRes.body).not.toContain('Upstream timeout');

    // Rate limit por frequência de mensagens
    const appRate = await createTestApp({ envOverrides: { AGENT_RATE_LIMIT_MAX: '2' } });
    const authRate = await registerUser(appRate, 'agente.ratelimit');
    const convRateRes = await appRate.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: authRate.sessionCookie, aura_csrf: authRate.csrfCookie },
      headers: { 'x-csrf-token': authRate.csrfCookie },
      payload: {},
    });
    const convRateId = (convRateRes.json() as { conversation: { id: string } }).conversation.id;

    for (let i = 0; i < 2; i++) {
      const ok = await appRate.inject({
        method: 'POST',
        url: `/agent/conversations/${convRateId}/messages`,
        cookies: { aura_session: authRate.sessionCookie, aura_csrf: authRate.csrfCookie },
        headers: { 'x-csrf-token': authRate.csrfCookie },
        payload: { content: `Mensagem ${i + 1}` },
      });
      expect(ok.statusCode).toBe(201);
    }

    const blocked = await appRate.inject({
      method: 'POST',
      url: `/agent/conversations/${convRateId}/messages`,
      cookies: { aura_session: authRate.sessionCookie, aura_csrf: authRate.csrfCookie },
      headers: { 'x-csrf-token': authRate.csrfCookie },
      payload: { content: 'Mensagem 3 bloqueada' },
    });
    expect(blocked.statusCode).toBe(429);
  });

  it('deve marcar aura_agent como in_development no Dashboard em modo simulado e documentar rotas no Swagger', async () => {
    const app = await createTestApp();
    const auth = await registerUser(app, 'agente.dashboard');

    const dashRes = await app.inject({
      method: 'GET',
      url: '/dashboard',
      cookies: { aura_session: auth.sessionCookie },
    });
    expect(dashRes.statusCode).toBe(200);
    const dash = dashRes.json() as {
      modules: Array<{ key: string; status: string }>;
    };
    const agentModule = dash.modules.find((m) => m.key === 'aura_agent');
    expect(agentModule?.status).toBe('in_development');

    const specRes = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(specRes.statusCode).toBe(200);
    const spec = specRes.json() as { paths?: Record<string, unknown> };
    expect(spec.paths).toHaveProperty('/agent/conversations');
    expect(spec.paths).toHaveProperty('/agent/conversations/{conversationId}');
    expect(spec.paths).toHaveProperty('/agent/conversations/{conversationId}/messages');
    expect(spec.paths).toHaveProperty('/agent/conversations/{conversationId}/close');
  });
});
