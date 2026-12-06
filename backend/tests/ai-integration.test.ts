import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { maskPersonalDataForExternalAI } from '../src/modules/agent/privacy-sanitizer.js';
import { createAIProvider } from '../src/modules/agent/providers/ai-provider.factory.js';
import { GeminiAIProvider } from '../src/modules/agent/providers/gemini-ai.provider.js';
import { OpenAICompatibleAIProvider } from '../src/modules/agent/providers/openai-compatible-ai.provider.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';

const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function createTestEnv(overrides: Partial<Record<string, string>> = {}): Env {
  return loadEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3333',
    DATABASE_URL:
      process.env.DATABASE_URL ??
      'postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
    RATE_LIMIT_MAX: '400',
    RATE_LIMIT_TIME_WINDOW: '1 minute',
    LOG_LEVEL: 'silent',
    SESSION_COOKIE_NAME: 'aura_session',
    CSRF_COOKIE_NAME: 'aura_csrf',
    SESSION_TTL_HOURS: '168',
    COOKIE_SAME_SITE: 'lax',
    AUTH_RATE_LIMIT_MAX: '100',
    AUTH_RATE_LIMIT_TIME_WINDOW: '1 minute',
    AI_PROVIDER: 'simulated',
    AI_MODEL: 'aura-simulated-v1',
    AI_MAX_RETRIES: '1',
    AGENT_RATE_LIMIT_MAX: '50',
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

describe('Integração de Inteligência Artificial Real (Gemini, OpenAI-Compatible, Multimodal, Consentimento e Fallback)', () => {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  if (!databaseUrl.includes('aura_test')) {
    throw new Error(`Banco de testes deve ser aura_test. Atual: ${databaseUrl}`);
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });

  const apps: FastifyInstance[] = [];

  async function createTestApp(
    aiProvider?: ReturnType<typeof createAIProvider>,
    envOverrides?: Partial<Record<string, string>>
  ) {
    const app = await buildApp({
      env: createTestEnv(envOverrides),
      prismaClient: prisma,
      aiProvider,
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
    await prisma.safetyCheck.deleteMany();
    await prisma.agentMessage.deleteMany();
    await prisma.agentConversation.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    await seedKnowledgeContent(prisma);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    while (apps.length > 0) {
      const app = apps.pop();
      if (app) await app.close();
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('deve selecionar corretamente os provedores por variável de ambiente e mascarar PII antes de enviar ao provedor externo', () => {
    const sim = createAIProvider(createTestEnv({ AI_PROVIDER: 'simulated' }));
    expect(sim.mode).toBe('simulated');

    const gem = createAIProvider(
      createTestEnv({ AI_PROVIDER: 'gemini', GEMINI_API_KEY: 'gem-secret-test' })
    );
    expect(gem.mode).toBe('live');
    expect(gem.name).toBe('google-gemini-provider');
    expect(gem.model).toBe('gemini-2.5-flash');
    expect(gem.isAvailable()).toBe(true);

    const oai = createAIProvider(
      createTestEnv({ AI_PROVIDER: 'openai_compatible', AI_API_KEY: 'sk-test-secret' })
    );
    expect(oai.mode).toBe('live');
    expect(oai.name).toBe('openai-compatible-provider');
    expect(oai.model).toBe('gpt-4o-mini');

    const sanitized = maskPersonalDataForExternalAI(
      'Meu CPF é 123.456.789-00, email ana@example.com e telefone (11) 99876-5432.'
    );
    expect(sanitized.maskedFieldsCount).toBe(3);
    expect(sanitized.maskedText).not.toContain('123.456.789-00');
    expect(sanitized.maskedText).not.toContain('ana@example.com');
    expect(sanitized.maskedText).not.toContain('99876-5432');
  });

  it('deve integrar Google Gemini (texto + visão multimodal), aplicar grounding do LUME, mascarar PII e respeitar consentimento externo', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const bodyStr = String(init?.body ?? '');
      // Nunca envia CPF/email originais ao provedor externo
      expect(bodyStr).not.toContain('123.456.789-00');
      expect(bodyStr).not.toContain('vitima@example.com');
      expect(url).toContain('gemini-2.5-flash:generateContent');

      // Analise multimodal das Lombadas de Segurança
      if (bodyStr.includes('"responseMimeType":"application/json"')) {
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        aiSummary:
                          'A captura mostra pedido urgente de código e link fora do canal oficial.',
                        imageInterpretation:
                          'Imagem contém janela solicitando código SMS de 6 dígitos.',
                        additionalSignals: [
                          {
                            code: 'ia_captura_codigo',
                            label: 'Solicitação visual de código de verificação',
                            whyItMatters:
                              'Pedidos visuais de código costumam tentar sequestrar sessões.',
                          },
                        ],
                        suggestedCategoryCodes: ['fraudes_golpes_digitais'],
                        practicalActions: ['Não informe códigos de verificação.'],
                        recommendedPillSlugs: [
                          'pilula-seguranca-digital-camadas',
                          'pilula-inexistente-alucinada',
                        ],
                        attentionLevelHint: 'high',
                        recommendProtectionCenter: false,
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Resposta conversacional da Mentoria AURA
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: 'Recebi sua dúvida com acolhimento. Recomendo revisar a pílula pilula-golpes-e-fraudes-urgencia para identificar sinais de urgência artificial.',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    vi.stubGlobal('fetch', fetchMock);

    const geminiProvider = new GeminiAIProvider({
      apiKey: 'secret-gemini-key-never-leak',
      model: 'gemini-2.5-flash',
      timeoutMs: 5000,
      maxRetries: 1,
    });

    const app = await createTestApp(geminiProvider);
    const userA = await registerUser(app, 'ia.gemini.a');
    const userB = await registerUser(app, 'ia.gemini.b');

    // Status informa IA real conectada sem expor chave
    const statusRes = await app.inject({
      method: 'GET',
      url: '/agent/status',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json()).toMatchObject({
      status: 'available',
      providerMode: 'live',
      providerName: 'google-gemini-provider',
      model: 'gemini-2.5-flash',
      supportsImageAnalysis: true,
    });
    expect(statusRes.body).not.toContain('secret-gemini-key-never-leak');

    // Lombadas com IA multimodal + mascaramento de PII + filtro contra slug alucinado
    const bumpRes = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        situationText:
          'Recebi print pedindo meu CPF 123.456.789-00 e email vitima@example.com com código.',
        attachment: {
          fileName: 'print-sms.png',
          mimeType: 'image/png',
          dataBase64: VALID_PNG_BASE64,
        },
        allowExternalAi: true,
      },
    });
    expect(bumpRes.statusCode).toBe(201);
    const bumpJson = bumpRes.json() as {
      check: {
        analysisMode: string;
        aiSummary: string;
        imageInterpretation: string;
        maskedFieldsCount: number;
        recommendedPills: Array<{ slug: string }>;
      };
    };
    expect(bumpJson.check.analysisMode).toBe('live_ai');
    expect(bumpJson.check.imageInterpretation).toContain('6 dígitos');
    expect(bumpJson.check.maskedFieldsCount).toBe(2);
    expect(bumpJson.check.recommendedPills.map((p) => p.slug)).toContain(
      'pilula-seguranca-digital-camadas'
    );
    expect(bumpJson.check.recommendedPills.map((p) => p.slug)).not.toContain(
      'pilula-inexistente-alucinada'
    );

    // Mentoria AURA com IA real (contexto + grounding LUME + imagem)
    const convRes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { title: 'Mentoria Gemini' },
    });
    const convId = (convRes.json() as { conversation: { id: string } }).conversation.id;

    const msgLive = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        content: 'Mandaram meu CPF 123.456.789-00 pedindo dinheiro urgente.',
        attachment: {
          fileName: 'anexo.png',
          mimeType: 'image/png',
          dataBase64: VALID_PNG_BASE64,
        },
        allowExternalAi: true,
      },
    });
    expect(msgLive.statusCode).toBe(201);
    const liveBody = msgLive.json() as {
      assistantMessage: {
        content: string;
        metadata: {
          isSimulated: boolean;
          maskedFieldsCount: number;
          recommendedPills: Array<{ slug: string }>;
        };
      };
    };
    expect(liveBody.assistantMessage.metadata.isSimulated).toBe(false);
    expect(liveBody.assistantMessage.metadata.maskedFieldsCount).toBe(1);
    expect(
      liveBody.assistantMessage.metadata.recommendedPills.map((p) => p.slug)
    ).toContain('pilula-golpes-e-fraudes-urgencia');
    expect(msgLive.body).not.toContain('secret-gemini-key-never-leak');

    // Consentimento allowExternalAi: false NÃO chama fetch externo
    const callsBeforeOptOut = fetchMock.mock.calls.length;
    const msgOptOut = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        content: 'Quero manter esta mensagem apenas localmente.',
        allowExternalAi: false,
      },
    });
    expect(msgOptOut.statusCode).toBe(201);
    expect(fetchMock.mock.calls.length).toBe(callsBeforeOptOut);
    expect(
      (
        msgOptOut.json() as {
          assistantMessage: { metadata: { externalAiSkippedByConsent: boolean } };
        }
      ).assistantMessage.metadata.externalAiSkippedByConsent
    ).toBe(true);

    // Isolamento: usuária B não acessa conversa da usuária A
    const crossGet = await app.inject({
      method: 'GET',
      url: `/agent/conversations/${convId}`,
      cookies: { aura_session: userB.sessionCookie },
    });
    expect(crossGet.statusCode).toBe(404);
  });

  it('deve suportar provedor OpenAI-compatible, executar fallback seguro nas Lombadas em falha e proteger contra vazamento em 503', async () => {
    const fetchMock = vi
      .fn()
      // 1a chamada (Lombadas): 503 transitório + retry falha -> fallback local seguro!
      .mockResolvedValueOnce(new Response('upstream error secret-key-oai', { status: 503 }))
      .mockResolvedValueOnce(new Response('upstream error secret-key-oai', { status: 503 }))
      // 2a chamada (Lombadas ok): sucesso multimodal
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    aiSummary: 'Análise multimodal OpenAI-compatible concluída.',
                    imageInterpretation: 'Captura analisada com sucesso.',
                    additionalSignals: [],
                    suggestedCategoryCodes: ['fraudes_golpes_digitais'],
                    practicalActions: ['Confirme pelo aplicativo oficial.'],
                    recommendedPillSlugs: ['pilula-golpes-e-fraudes-urgencia'],
                    attentionLevelHint: 'moderate',
                    recommendProtectionCenter: false,
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    vi.stubGlobal('fetch', fetchMock);

    const oaiProvider = new OpenAICompatibleAIProvider({
      apiKey: 'secret-key-oai',
      model: 'gpt-4o-mini',
      timeoutMs: 3000,
      maxRetries: 1,
    });

    const app = await createTestApp(oaiProvider);
    const auth = await registerUser(app, 'ia.openai.teste');

    // Falha no provedor -> fallback seguro (201, local_fallback, sem vazar chave)
    const fallbackRes = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: {
        situationText:
          'Ligaram da central do banco pedindo para confirmar código de 6 dígitos recebido por SMS com urgência.',
        allowExternalAi: true,
      },
    });
    expect(fallbackRes.statusCode).toBe(201);
    const fallbackBody = fallbackRes.json() as {
      check: { analysisMode: string; fallbackNotice: string; signals: unknown[] };
    };
    expect(fallbackBody.check.analysisMode).toBe('local_fallback');
    expect(fallbackBody.check.fallbackNotice).toBeTruthy();
    expect(fallbackBody.check.signals.length).toBeGreaterThan(0);
    expect(fallbackRes.body).not.toContain('secret-key-oai');

    // Sucesso após recuperação
    const okRes = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: auth.sessionCookie, aura_csrf: auth.csrfCookie },
      headers: { 'x-csrf-token': auth.csrfCookie },
      payload: {
        situationText: 'Mensagem suspeita com anexo.',
        attachment: {
          fileName: 'ok.png',
          mimeType: 'image/png',
          dataBase64: VALID_PNG_BASE64,
        },
        allowExternalAi: true,
      },
    });
    expect(okRes.statusCode).toBe(201);
    expect(
      (okRes.json() as { check: { analysisMode: string; imageInterpretation: string } }).check
    ).toMatchObject({
      analysisMode: 'live_ai',
      imageInterpretation: 'Captura analisada com sucesso.',
    });
  });
});
