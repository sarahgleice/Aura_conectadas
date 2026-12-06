import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { hashSessionToken } from '../src/shared/utils/crypto.js';

function createIntegrationEnv(overrides: Partial<Record<string, string>> = {}): Env {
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

function findRawCookieHeader(
  setCookieHeader: string | string[] | undefined,
  cookieName: string
): string | undefined {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];

  return list.find((entry) => entry.startsWith(`${cookieName}=`));
}

describe('Etapa 2 — Identidade, Autenticação e Gestão de Contas (Integração)', () => {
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

  async function createTestApp(overrides: Partial<Record<string, string>> = {}) {
    const app = await buildApp({
      env: createIntegrationEnv(overrides),
      prismaClient: prisma,
    });
    apps.push(app);
    return app;
  }

  async function registerUser(
    app: FastifyInstance,
    avatarName = 'aurora.aura',
    password = 'AuraPassword123'
  ) {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { avatarName, password },
    });

    const cookies = extractCookies(response.headers['set-cookie']);
    return { response, cookies };
  }

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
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
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('Cadastro (POST /auth/register)', () => {
    it('deve cadastrar usuária válida, persistir hashes Argon2id, exibir chave única e emitir cookies', async () => {
      const app = await createTestApp();
      const password = 'AuraPassword123';

      const { response, cookies } = await registerUser(app, '  Sarah.Dev  ', password);

      expect(response.statusCode).toBe(201);
      const body = response.json() as {
        user: { id: string; avatarName: string; createdAt: string };
        recoveryKey: string;
        message: string;
      };

      expect(body.user.avatarName).toBe('sarah.dev');
      expect(body.user.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );
      expect(body.recoveryKey).toMatch(/^AURA(-[0-9A-F]{4}){8}$/);
      expect(response.body).not.toContain('passwordHash');
      expect(response.body).not.toContain('recoveryKeyHash');

      const sessionHeader = findRawCookieHeader(response.headers['set-cookie'], 'aura_session');
      expect(sessionHeader).toBeDefined();
      expect(sessionHeader).toContain('HttpOnly');
      expect(sessionHeader).toContain('Path=/');
      expect(sessionHeader).toContain('SameSite=Lax');
      expect(cookies.aura_session).toBeTruthy();
      expect(cookies.aura_csrf).toBeTruthy();

      const savedUser = await prisma.user.findUnique({
        where: { id: body.user.id },
        include: { sessions: true },
      });

      expect(savedUser).not.toBeNull();
      expect(savedUser?.avatarName).toBe('sarah.dev');
      expect(savedUser?.passwordHash.startsWith('$argon2id$')).toBe(true);
      expect(savedUser?.passwordHash).not.toBe(password);
      expect(savedUser?.recoveryKeyHash.startsWith('$argon2id$')).toBe(true);
      expect(savedUser?.recoveryKeyHash).not.toBe(body.recoveryKey);
      expect(savedUser?.sessions).toHaveLength(1);
      expect(savedUser?.sessions[0]?.tokenHash).toBe(hashSessionToken(cookies.aura_session!));
      expect(savedUser?.sessions[0]?.tokenHash).not.toBe(cookies.aura_session);
    });

    it('deve rejeitar avatar duplicado e diferenças apenas de maiúsculas/minúsculas', async () => {
      const app = await createTestApp();

      const first = await registerUser(app, 'Sarah', 'AuraPassword123');
      expect(first.response.statusCode).toBe(201);

      const exactDuplicate = await registerUser(app, 'Sarah', 'OutraSenha123');
      expect(exactDuplicate.response.statusCode).toBe(409);

      const caseVariant1 = await registerUser(app, 'sarah', 'OutraSenha123');
      expect(caseVariant1.response.statusCode).toBe(409);

      const caseVariant2 = await registerUser(app, 'SARAH', 'OutraSenha123');
      expect(caseVariant2.response.statusCode).toBe(409);
    });

    it('deve rejeitar dados inválidos no cadastro com HTTP 400', async () => {
      const app = await createTestApp();

      const shortAvatar = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { avatarName: 'ab', password: 'AuraPassword123' },
      });
      expect(shortAvatar.statusCode).toBe(400);

      const invalidCharsAvatar = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { avatarName: 'sarah@email.com', password: 'AuraPassword123' },
      });
      expect(invalidCharsAvatar.statusCode).toBe(400);

      const weakPassword = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { avatarName: 'aurora', password: 'apenasletras' },
      });
      expect(weakPassword.statusCode).toBe(400);

      const missingBody = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { avatarName: 'aurora' },
      });
      expect(missingBody.statusCode).toBe(400);
    });

    it('não deve exibir novamente a chave de recuperação após o cadastro', async () => {
      const app = await createTestApp();
      const { response, cookies } = await registerUser(app, 'clara.aura', 'AuraPassword123');
      const { recoveryKey } = response.json() as { recoveryKey: string };

      const meRes = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: cookies.aura_session! },
      });
      expect(meRes.statusCode).toBe(200);
      expect(meRes.body).not.toContain(recoveryKey);
      expect(meRes.body).not.toContain('recoveryKey');

      const profileRes = await app.inject({
        method: 'GET',
        url: '/users/me',
        cookies: { aura_session: cookies.aura_session! },
      });
      expect(profileRes.statusCode).toBe(200);
      expect(profileRes.body).not.toContain(recoveryKey);
      expect(profileRes.body).not.toContain('recoveryKey');
    });
  });

  describe('Login (POST /auth/login)', () => {
    it('deve autenticar com credenciais válidas (case-insensitive no avatar) e emitir cookie', async () => {
      const app = await createTestApp();
      await registerUser(app, 'Marina.Tech', 'AuraPassword123');

      const loginRes = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          avatarName: 'MARINA.TECH',
          password: 'AuraPassword123',
        },
      });

      expect(loginRes.statusCode).toBe(200);
      const body = loginRes.json() as { user: { avatarName: string } };
      expect(body.user.avatarName).toBe('marina.tech');
      expect(loginRes.body).not.toContain('passwordHash');
      expect(loginRes.body).not.toContain('recoveryKey');

      const cookies = extractCookies(loginRes.headers['set-cookie']);
      expect(cookies.aura_session).toBeTruthy();
      expect(cookies.aura_csrf).toBeTruthy();
    });

    it('deve retornar respostas genéricas idênticas para senha incorreta e avatar inexistente', async () => {
      const app = await createTestApp();
      await registerUser(app, 'livia', 'AuraPassword123');

      const wrongPassword = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'livia', password: 'SenhaErrada999' },
      });

      const unknownAvatar = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'naoexiste', password: 'SenhaErrada999' },
      });

      expect(wrongPassword.statusCode).toBe(401);
      expect(unknownAvatar.statusCode).toBe(401);
      expect(wrongPassword.json()).toEqual(unknownAvatar.json());
      expect(wrongPassword.json()).toEqual({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Credenciais inválidas.',
      });
    });

    it('deve bloquear excesso de tentativas de login com HTTP 429', async () => {
      const app = await createTestApp({ AUTH_RATE_LIMIT_MAX: '3' });
      await registerUser(app, 'helena', 'AuraPassword123');

      for (let i = 0; i < 3; i++) {
        const res = await app.inject({
          method: 'POST',
          url: '/auth/login',
          payload: { avatarName: 'helena', password: 'WrongPassword1' },
        });
        expect(res.statusCode).toBe(401);
      }

      const blocked = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'helena', password: 'WrongPassword1' },
      });

      expect(blocked.statusCode).toBe(429);
    });
  });

  describe('Sessões e Logout (GET /auth/me, POST /auth/logout)', () => {
    it('deve permitir acesso autenticado e negar acesso sem cookie ou com cookie inválido', async () => {
      const app = await createTestApp();
      const { cookies } = await registerUser(app, 'beatriz', 'AuraPassword123');

      const unauthenticated = await app.inject({
        method: 'GET',
        url: '/auth/me',
      });
      expect(unauthenticated.statusCode).toBe(401);

      const invalidToken = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: 'token-invalido-123' },
      });
      expect(invalidToken.statusCode).toBe(401);

      const authenticated = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: cookies.aura_session! },
      });
      expect(authenticated.statusCode).toBe(200);
      expect((authenticated.json() as { user: { avatarName: string } }).user.avatarName).toBe(
        'beatriz'
      );
    });

    it('deve rejeitar sessão expirada e removê-la do banco', async () => {
      const app = await createTestApp();
      const { cookies } = await registerUser(app, 'camila', 'AuraPassword123');

      await prisma.session.updateMany({
        where: { tokenHash: hashSessionToken(cookies.aura_session!) },
        data: { expiresAt: new Date(Date.now() - 60_000) },
      });

      const expiredRes = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: cookies.aura_session! },
      });

      expect(expiredRes.statusCode).toBe(401);
      const remainingSessions = await prisma.session.count();
      expect(remainingSessions).toBe(0);
    });

    it('deve exigir CSRF no logout e impedir reutilização de sessão após logout', async () => {
      const app = await createTestApp();
      const { cookies } = await registerUser(app, 'daniela', 'AuraPassword123');

      const logoutWithoutCsrf = await app.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies: {
          aura_session: cookies.aura_session!,
          aura_csrf: cookies.aura_csrf!,
        },
      });
      expect(logoutWithoutCsrf.statusCode).toBe(403);

      const logoutValid = await app.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies: {
          aura_session: cookies.aura_session!,
          aura_csrf: cookies.aura_csrf!,
        },
        headers: {
          'x-csrf-token': cookies.aura_csrf!,
        },
      });
      expect(logoutValid.statusCode).toBe(200);

      const reuseAfterLogout = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: cookies.aura_session! },
      });
      expect(reuseAfterLogout.statusCode).toBe(401);
    });
  });

  describe('Recuperação de Senha (POST /auth/recovery)', () => {
    it('deve redefinir a senha com chave válida e invalidar todas as sessões anteriores', async () => {
      const app = await createTestApp();
      const { response: registerRes, cookies: session1 } = await registerUser(
        app,
        'fernanda',
        'SenhaAntiga123'
      );
      const { recoveryKey } = registerRes.json() as { recoveryKey: string };

      const login2 = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'fernanda', password: 'SenhaAntiga123' },
      });
      const session2 = extractCookies(login2.headers['set-cookie']);

      const recoveryRes = await app.inject({
        method: 'POST',
        url: '/auth/recovery',
        payload: {
          avatarName: 'FERNANDA',
          recoveryKey,
          newPassword: 'NovaSenhaForte456',
        },
      });
      expect(recoveryRes.statusCode).toBe(200);

      const oldSession1 = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: session1.aura_session! },
      });
      expect(oldSession1.statusCode).toBe(401);

      const oldSession2 = await app.inject({
        method: 'GET',
        url: '/users/me',
        cookies: { aura_session: session2.aura_session! },
      });
      expect(oldSession2.statusCode).toBe(401);

      const oldPasswordLogin = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'fernanda', password: 'SenhaAntiga123' },
      });
      expect(oldPasswordLogin.statusCode).toBe(401);

      const newPasswordLogin = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { avatarName: 'fernanda', password: 'NovaSenhaForte456' },
      });
      expect(newPasswordLogin.statusCode).toBe(200);
    });

    it('deve retornar resposta genérica para chave inválida ou avatar inexistente', async () => {
      const app = await createTestApp();
      await registerUser(app, 'gabriela', 'AuraPassword123');

      const invalidKey = await app.inject({
        method: 'POST',
        url: '/auth/recovery',
        payload: {
          avatarName: 'gabriela',
          recoveryKey: 'AURA-0000-0000-0000-0000-0000-0000-0000-0000',
          newPassword: 'NovaSenhaForte456',
        },
      });

      const unknownAvatar = await app.inject({
        method: 'POST',
        url: '/auth/recovery',
        payload: {
          avatarName: 'avatar_inexistente',
          recoveryKey: 'AURA-0000-0000-0000-0000-0000-0000-0000-0000',
          newPassword: 'NovaSenhaForte456',
        },
      });

      expect(invalidKey.statusCode).toBe(401);
      expect(unknownAvatar.statusCode).toBe(401);
      expect(invalidKey.json()).toEqual(unknownAvatar.json());
    });

    it('deve impedir reutilização da chave de recuperação como senha ou token de sessão', async () => {
      const app = await createTestApp();
      const { response: registerRes } = await registerUser(app, 'julia', 'AuraPassword123');
      const { recoveryKey } = registerRes.json() as { recoveryKey: string };

      const keyAsNewPassword = await app.inject({
        method: 'POST',
        url: '/auth/recovery',
        payload: {
          avatarName: 'julia',
          recoveryKey,
          newPassword: recoveryKey,
        },
      });
      expect(keyAsNewPassword.statusCode).toBe(400);

      const keyAsLoginPassword = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          avatarName: 'julia',
          password: recoveryKey,
        },
      });
      expect(keyAsLoginPassword.statusCode).toBe(401);

      const keyAsSessionCookie = await app.inject({
        method: 'GET',
        url: '/auth/me',
        cookies: { aura_session: recoveryKey },
      });
      expect(keyAsSessionCookie.statusCode).toBe(401);
    });
  });

  describe('Perfil da Usuária (GET /users/me, PATCH /users/me)', () => {
    it('deve consultar e atualizar o avatar mantendo UUID e impedindo conflitos e campos proibidos', async () => {
      const app = await createTestApp();
      const { response: reg1, cookies: cookies1 } = await registerUser(
        app,
        'paula',
        'AuraPassword123'
      );
      const user1Id = (reg1.json() as { user: { id: string } }).user.id;

      await registerUser(app, 'renata', 'AuraPassword123');

      const getProfile = await app.inject({
        method: 'GET',
        url: '/users/me',
        cookies: { aura_session: cookies1.aura_session! },
      });
      expect(getProfile.statusCode).toBe(200);
      const profileBody = getProfile.json() as {
        user: { id: string; avatarName: string; createdAt: string; updatedAt: string };
      };
      expect(profileBody.user.id).toBe(user1Id);
      expect(profileBody.user.avatarName).toBe('paula');
      expect(getProfile.body).not.toContain('passwordHash');
      expect(getProfile.body).not.toContain('recoveryKey');

      const duplicateUpdate = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: cookies1.aura_session!,
          aura_csrf: cookies1.aura_csrf!,
        },
        headers: { 'x-csrf-token': cookies1.aura_csrf! },
        payload: { avatarName: 'RENATA' },
      });
      expect(duplicateUpdate.statusCode).toBe(409);

      const forbiddenFieldUpdate = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: cookies1.aura_session!,
          aura_csrf: cookies1.aura_csrf!,
        },
        headers: { 'x-csrf-token': cookies1.aura_csrf! },
        payload: {
          avatarName: 'paula.nova',
          id: '00000000-0000-0000-0000-000000000000',
        },
      });
      expect(forbiddenFieldUpdate.statusCode).toBe(400);

      const validUpdate = await app.inject({
        method: 'PATCH',
        url: '/users/me',
        cookies: {
          aura_session: cookies1.aura_session!,
          aura_csrf: cookies1.aura_csrf!,
        },
        headers: { 'x-csrf-token': cookies1.aura_csrf! },
        payload: { avatarName: '  Paula.Segura  ' },
      });
      expect(validUpdate.statusCode).toBe(200);
      const updatedBody = validUpdate.json() as {
        user: { id: string; avatarName: string };
      };
      expect(updatedBody.user.id).toBe(user1Id);
      expect(updatedBody.user.avatarName).toBe('paula.segura');
      expect(validUpdate.body).not.toContain('passwordHash');
      expect(validUpdate.body).not.toContain('recoveryKey');
    });
  });

  describe('Documentação Swagger', () => {
    it('deve expor todos os endpoints de Auth e Users sem expor hashes', async () => {
      const app = await createTestApp();
      const res = await app.inject({ method: 'GET', url: '/docs/json' });

      expect(res.statusCode).toBe(200);
      const spec = res.json() as {
        paths?: Record<string, unknown>;
        components?: { securitySchemes?: Record<string, unknown> };
      };

      expect(spec.paths).toHaveProperty('/auth/register');
      expect(spec.paths).toHaveProperty('/auth/login');
      expect(spec.paths).toHaveProperty('/auth/logout');
      expect(spec.paths).toHaveProperty('/auth/me');
      expect(spec.paths).toHaveProperty('/auth/recovery');
      expect(spec.paths).toHaveProperty('/users/me');
      expect(spec.components?.securitySchemes).toHaveProperty('cookieAuth');
      expect(spec.components?.securitySchemes).toHaveProperty('csrfToken');
      expect(res.body).not.toContain('passwordHash');
      expect(res.body).not.toContain('recoveryKeyHash');
    });
  });
});
