import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { BadRequestError } from '../src/shared/errors/app-error.js';

function createTestEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3333',
    DATABASE_URL: 'postgresql://aura:aura@localhost:5432/aura_test?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
    RATE_LIMIT_MAX: '100',
    RATE_LIMIT_TIME_WINDOW: '1 minute',
    LOG_LEVEL: 'silent',
  });
}

describe('Fundação do Backend AURA', () => {
  const apps: FastifyInstance[] = [];

  afterEach(async () => {
    while (apps.length > 0) {
      const app = apps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  it('deve iniciar o servidor HTTP e encerrá-lo sem erros', async () => {
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase: vi.fn().mockResolvedValue(true),
    });
    apps.push(app);

    const address = await app.listen({ port: 0, host: '127.0.0.1' });

    expect(address).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('deve retornar HTTP 200 e o payload esperado em GET /health', async () => {
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase: vi.fn().mockResolvedValue(true),
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      service: 'aura-api',
    });
  });

  it('deve retornar HTTP 200 em GET /health/ready quando o banco estiver disponível', async () => {
    const checkDatabase = vi.fn().mockResolvedValue(true);
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase,
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(checkDatabase).toHaveBeenCalledTimes(1);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      service: 'aura-api',
      database: 'connected',
    });
  });

  it('deve retornar HTTP 503 em GET /health/ready quando o banco estiver indisponível', async () => {
    const checkDatabase = vi.fn().mockResolvedValue(false);
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase,
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(checkDatabase).toHaveBeenCalledTimes(1);
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'unavailable',
      service: 'aura-api',
      database: 'unavailable',
    });
  });

  it('não deve expor detalhes internos quando a verificação do banco lançar exceção', async () => {
    const checkDatabase = vi
      .fn()
      .mockRejectedValue(
        new Error('P1001: Can\'t reach database server at secret-host:5432 with password=super_secret')
      );
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase,
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'unavailable',
      service: 'aura-api',
      database: 'unavailable',
    });
    expect(response.body).not.toContain('secret-host');
    expect(response.body).not.toContain('super_secret');
    expect(response.body).not.toContain('P1001');
  });

  it('deve tratar erros inesperados, erros de aplicação e rotas inexistentes sem vazar dados internos', async () => {
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase: vi.fn().mockResolvedValue(true),
    });
    apps.push(app);

    app.get('/test-unexpected-error', async () => {
      throw new Error('Detalhes internos sensíveis: token=xyz123');
    });

    app.get('/test-app-error', async () => {
      throw new BadRequestError('Parâmetro inválido na requisição.');
    });

    const unexpectedResponse = await app.inject({
      method: 'GET',
      url: '/test-unexpected-error',
    });

    expect(unexpectedResponse.statusCode).toBe(500);
    expect(unexpectedResponse.json()).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Erro interno do servidor.',
    });
    expect(unexpectedResponse.body).not.toContain('xyz123');
    expect(unexpectedResponse.body).not.toContain('stack');

    const appErrorResponse = await app.inject({
      method: 'GET',
      url: '/test-app-error',
    });

    expect(appErrorResponse.statusCode).toBe(400);
    expect(appErrorResponse.json()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Parâmetro inválido na requisição.',
    });

    const notFoundResponse = await app.inject({
      method: 'GET',
      url: '/rota-inexistente',
    });

    expect(notFoundResponse.statusCode).toBe(404);
    expect(notFoundResponse.json()).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Rota não encontrada.',
    });
  });

  it('deve disponibilizar a especificação OpenAPI com os endpoints de saúde em /docs/json', async () => {
    const app = await buildApp({
      env: createTestEnv(),
      checkDatabase: vi.fn().mockResolvedValue(true),
    });
    apps.push(app);

    const specResponse = await app.inject({
      method: 'GET',
      url: '/docs/json',
    });

    expect(specResponse.statusCode).toBe(200);
    const spec = specResponse.json() as {
      info?: { title?: string };
      paths?: Record<string, unknown>;
    };
    expect(spec.info?.title).toBe('AURA API');
    expect(spec.paths).toHaveProperty('/health');
    expect(spec.paths).toHaveProperty('/health/ready');

    const docsUiResponse = await app.inject({
      method: 'GET',
      url: '/docs',
    });
    expect([200, 302]).toContain(docsUiResponse.statusCode);
  });
});
