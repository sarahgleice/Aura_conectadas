import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { seedForumDemoPosts } from '../src/modules/forum/forum.seed.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';
import { seedReminderContents } from '../src/modules/reminders/reminders.seed.js';
import { seedThreatsData } from '../src/modules/threats/threats.seed.js';

// 1x1 PNG transparente válido (magic bytes 89 50 4E 47)
const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function createTestEnv(): Env {
  return loadEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3333',
    DATABASE_URL:
      process.env.DATABASE_URL ??
      'postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public',
    CORS_ORIGIN: 'http://localhost:3000',
    RATE_LIMIT_MAX: '500',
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
    AGENT_RATE_LIMIT_MAX: '50',
    AGENT_RATE_LIMIT_TIME_WINDOW: '1 minute',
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

describe('Prompt 3 — Inteligências, Agente AURA, Lombadas, Lembretes, Radar, Fórum e Central', () => {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  if (!databaseUrl.includes('aura_test')) {
    throw new Error(
      `Os testes de integração devem executar apenas contra o banco isolado aura_test. Atual: ${databaseUrl}`
    );
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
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
    const body = res.json() as { user: { id: string; avatarName: string; role: string } };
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
    await prisma.forumModerationEvent.deleteMany();
    await prisma.forumReport.deleteMany();
    await prisma.forumComment.deleteMany();
    await prisma.forumPost.deleteMany();
    await prisma.userReminderLog.deleteMany();
    await prisma.userReminderPreference.deleteMany();
    await prisma.reminderContent.deleteMany();
    await prisma.safetyCheck.deleteMany();
    await prisma.threatAuditLog.deleteMany();
    await prisma.threatIndicatorRelation.deleteMany();
    await prisma.threatOccurrence.deleteMany();
    await prisma.threatIndicator.deleteMany();
    await prisma.threatCampaign.deleteMany();
    await prisma.threatRadarItem.deleteMany();
    await prisma.behavioralAssessment.deleteMany();
    await prisma.behavioralEvent.deleteMany();
    await prisma.behavioralConsent.deleteMany();
    await prisma.agentMessage.deleteMany();
    await prisma.agentConversation.deleteMany();
    await prisma.userPreferences.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    await seedKnowledgeContent(prisma);
    await seedThreatsData(prisma);
    await seedReminderContents(prisma);
    await seedForumDemoPosts(prisma);
  });

  afterEach(async () => {
    while (apps.length > 0) {
      const app = apps.pop();
      if (app) await app.close();
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Agente AURA + Upload + Lombadas + Inteligência Comportamental (consentimento, revogação e isolamento)', async () => {
    const app = await createTestApp();
    const userA = await registerUser(app, 'camila.p3');
    const userB = await registerUser(app, 'bruna.p3');

    // Sem consentimento, registro voluntário na Comportamental deve falhar (409)
    const deniedEvent = await app.inject({
      method: 'POST',
      url: '/behavioral/events',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        situationText: 'Alguém pediu segredo e minha senha do celular.',
      },
    });
    expect(deniedEvent.statusCode).toBe(409);

    // Ativar consentimento da usuária A
    const consentRes = await app.inject({
      method: 'PUT',
      url: '/behavioral/consent',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        consented: true,
        trackAgentInteractions: true,
        trackSafetyChecks: true,
        trackLearningProgress: true,
      },
    });
    expect(consentRes.statusCode).toBe(200);

    // Lombada de Segurança com texto + imagem PNG válida
    const bumpRes = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        situationText:
          'Recebi link https://atualizacao-cadastral-urgente.example.com pedindo código de 6 dígitos agora mesmo!',
        attachment: {
          fileName: 'print.png',
          mimeType: 'image/png',
          dataBase64: VALID_PNG_BASE64,
        },
      },
    });
    expect(bumpRes.statusCode).toBe(201);
    const bumpBody = bumpRes.json() as {
      check: {
        attentionLevel: string;
        signals: Array<{ code: string; whyItMatters: string }>;
        recommendedPills: Array<{ slug: string }>;
        matchedThreatPatterns: Array<{ indicatorId: string }>;
        behavioralRecorded: boolean;
      };
    };
    expect(['high', 'urgent']).toContain(bumpBody.check.attentionLevel);
    expect(bumpBody.check.signals.length).toBeGreaterThan(0);
    expect(bumpBody.check.recommendedPills.length).toBeGreaterThan(0);
    expect(bumpBody.check.matchedThreatPatterns.length).toBeGreaterThan(0);
    expect(bumpBody.check.behavioralRecorded).toBe(true);

    // Upload inválido (magic bytes falsos) deve ser rejeitado (400)
    const badUpload = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        situationText: 'Teste com arquivo forjado',
        attachment: {
          fileName: 'falso.png',
          mimeType: 'image/png',
          dataBase64: Buffer.from('NOT_A_PNG_CONTENT').toString('base64'),
        },
      },
    });
    expect(badUpload.statusCode).toBe(400);

    // Agente AURA com anexo válido + pílulas recomendadas
    const convRes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { title: 'Análise integrada' },
    });
    const convId = (convRes.json() as { conversation: { id: string } }).conversation.id;

    const agentMsgRes = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        content: 'Estão insistindo para eu enviar foto íntima senão não confio neles.',
        attachment: {
          fileName: 'conversa.png',
          mimeType: 'image/png',
          dataBase64: VALID_PNG_BASE64,
        },
      },
    });
    expect(agentMsgRes.statusCode).toBe(201);
    const agentBody = agentMsgRes.json() as {
      assistantMessage: {
        metadata: {
          recommendedPills: Array<{ slug: string }>;
          identifiedSignals: Array<{ label: string }>;
          attachmentMeta: { fileName: string; mimeType: string };
          behavioralRecorded: boolean;
        };
      };
    };
    expect(agentBody.assistantMessage.metadata.attachmentMeta.fileName).toBe('conversa.png');
    expect(agentBody.assistantMessage.metadata.identifiedSignals.length).toBeGreaterThan(0);
    expect(agentBody.assistantMessage.metadata.recommendedPills.length).toBeGreaterThan(0);
    expect(agentBody.assistantMessage.metadata.behavioralRecorded).toBe(true);

    // Gerar avaliação na Inteligência Comportamental
    const assessRes = await app.inject({
      method: 'POST',
      url: '/behavioral/assessments/generate',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {},
    });
    expect(assessRes.statusCode).toBe(201);

    // Isolamento: usuária B não vê eventos nem checagens de A
    const behB = await app.inject({
      method: 'GET',
      url: '/behavioral/overview',
      cookies: { aura_session: userB.sessionCookie },
    });
    expect((behB.json() as { events: unknown[]; assessments: unknown[] }).events).toHaveLength(0);
    expect((behB.json() as { assessments: unknown[] }).assessments).toHaveLength(0);

    const bumpsB = await app.inject({
      method: 'GET',
      url: '/safety-bumps/history',
      cookies: { aura_session: userB.sessionCookie },
    });
    expect((bumpsB.json() as { checks: unknown[] }).checks).toHaveLength(0);

    // Revogação com limpeza de histórico apaga eventos e avaliações de A
    const revokeRes = await app.inject({
      method: 'POST',
      url: '/behavioral/consent/revoke',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { purgeHistory: true },
    });
    expect(revokeRes.statusCode).toBe(200);

    const behAAfter = await app.inject({
      method: 'GET',
      url: '/behavioral/overview',
      cookies: { aura_session: userA.sessionCookie },
    });
    const behBodyAfter = behAAfter.json() as {
      consent: { consented: boolean };
      events: unknown[];
      assessments: unknown[];
    };
    expect(behBodyAfter.consent.consented).toBe(false);
    expect(behBodyAfter.events).toHaveLength(0);
    expect(behBodyAfter.assessments).toHaveLength(0);
  });

  it('Inteligência de Ameaças e Radar: deve exigir permissão analista/admin (RBAC 403), sanitizar relatos e registrar auditoria', async () => {
    const app = await createTestApp();
    const participant = await registerUser(app, 'participante.sec');
    const analyst = await registerUser(app, 'analista.sec');

    await prisma.user.update({
      where: { id: analyst.user.id },
      data: { role: 'analyst' },
    });

    // Participante envia relato contendo CPF/email (deve sanitizar e iniciar como reported)
    const reportRes = await app.inject({
      method: 'POST',
      url: '/threats/intelligence/reports',
      cookies: {
        aura_session: participant.sessionCookie,
        aura_csrf: participant.csrfCookie,
      },
      headers: { 'x-csrf-token': participant.csrfCookie },
      payload: {
        indicatorType: 'url_domain',
        value: 'https://golpe-novo.example.org/login?cpf=123.456.789-00',
        category: 'phishing_link',
        channel: 'SMS',
        contextNote:
          'Recebi SMS pedindo meu email maria@example.com e CPF 123.456.789-00 para evitar bloqueio.',
      },
    });
    expect(reportRes.statusCode).toBe(201);
    const createdIndicatorId = (
      reportRes.json() as { indicator: { id: string; verificationStatus: string } }
    ).indicator.id;
    expect(
      (reportRes.json() as { indicator: { verificationStatus: string } }).indicator
        .verificationStatus
    ).toBe('reported');

    // Participante NÃO acessa base restrita nem cria item no Radar (403)
    const forbiddenIndicators = await app.inject({
      method: 'GET',
      url: '/threats/intelligence/indicators',
      cookies: { aura_session: participant.sessionCookie },
    });
    expect(forbiddenIndicators.statusCode).toBe(403);

    const forbiddenAudit = await app.inject({
      method: 'GET',
      url: '/threats/intelligence/audit',
      cookies: { aura_session: participant.sessionCookie },
    });
    expect(forbiddenAudit.statusCode).toBe(403);

    const forbiddenRadarPost = await app.inject({
      method: 'POST',
      url: '/threats/radar',
      cookies: {
        aura_session: participant.sessionCookie,
        aura_csrf: participant.csrfCookie,
      },
      headers: { 'x-csrf-token': participant.csrfCookie },
      payload: {
        title: 'Tentativa não autorizada',
        category: 'phishing_link',
        attentionLevel: 'moderate',
        summary: 'Resumo qualquer suficientemente longo.',
        howItWorks: 'Explicação suficientemente longa do golpe.',
        attentionSignals: ['Sinal'],
        howToProtect: ['Proteção'],
        source: 'Teste',
      },
    });
    expect(forbiddenRadarPost.statusCode).toBe(403);

    // Analista acessa base restrita, confirma que PII foi sanitizado e altera status
    const analystList = await app.inject({
      method: 'GET',
      url: '/threats/intelligence/indicators',
      cookies: { aura_session: analyst.sessionCookie },
    });
    expect(analystList.statusCode).toBe(200);
    expect(analystList.body).not.toContain('123.456.789-00');
    expect(analystList.body).not.toContain('maria@example.com');

    const statusUpdate = await app.inject({
      method: 'PATCH',
      url: `/threats/intelligence/indicators/${createdIndicatorId}/status`,
      cookies: { aura_session: analyst.sessionCookie, aura_csrf: analyst.csrfCookie },
      headers: { 'x-csrf-token': analyst.csrfCookie },
      payload: {
        verificationStatus: 'corroborated',
        rationale: 'Corroborado por múltiplas ocorrências semelhantes.',
      },
    });
    expect(statusUpdate.statusCode).toBe(200);

    // Analista cadastra alerta no Radar
    const radarPost = await app.inject({
      method: 'POST',
      url: '/threats/radar',
      cookies: { aura_session: analyst.sessionCookie, aura_csrf: analyst.csrfCookie },
      headers: { 'x-csrf-token': analyst.csrfCookie },
      payload: {
        title: 'Novo golpe demonstrativo cadastrado por analista',
        category: 'phishing_link',
        attentionLevel: 'high',
        summary: 'Resumo demonstrativo sobre links encurtados falsos.',
        howItWorks: 'Usa domínio similar ao oficial para capturar credenciais.',
        attentionSignals: ['Domínio recém-registrado', 'Urgência extrema'],
        howToProtect: ['Acessar sempre pelo app oficial'],
        source: 'Curadoria Analista AURA',
        isDemoContent: true,
        published: true,
      },
    });
    expect(radarPost.statusCode).toBe(201);

    const auditRes = await app.inject({
      method: 'GET',
      url: '/threats/intelligence/audit',
      cookies: { aura_session: analyst.sessionCookie },
    });
    expect(auditRes.statusCode).toBe(200);
    const auditActions = (auditRes.json() as { logs: Array<{ action: string }> }).logs.map(
      (l) => l.action
    );
    expect(auditActions).toContain('indicator_status_updated');
    expect(auditActions).toContain('radar_item_created');
  });

  it('Inteligência Social, Lembretes, Fórum (com proteção anti-PII/contestação) e Central de Proteção', async () => {
    const app = await createTestApp();
    const userA = await registerUser(app, 'flora.forum');
    const userB = await registerUser(app, 'diana.forum');

    // Inteligência Social sem PII
    const socialRes = await app.inject({
      method: 'GET',
      url: '/social/overview',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(socialRes.statusCode).toBe(200);
    const socialBody = socialRes.json() as {
      mostConsultedCategories: unknown[];
      sampleStatus: { includesDemoBaseline: boolean };
    };
    expect(socialBody.mostConsultedCategories).toHaveLength(10);
    expect(socialBody.sampleStatus.includesDemoBaseline).toBe(true);

    // Lembretes: salvar preferências, gerar interno, aparecer no Dashboard e isolar
    const remPref = await app.inject({
      method: 'PUT',
      url: '/reminders/preferences',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        morningEnabled: true,
        morningTime: '08:30',
        afternoonEnabled: true,
        afternoonTime: '15:00',
        eveningEnabled: false,
        eveningTime: '21:00',
        frequency: 'weekdays',
        quietHoursStart: '22:30',
        quietHoursEnd: '06:30',
        paused: false,
      },
    });
    expect(remPref.statusCode).toBe(200);

    const remGen = await app.inject({
      method: 'POST',
      url: '/reminders/generate',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { period: 'morning' },
    });
    expect(remGen.statusCode).toBe(201);
    const remId = (remGen.json() as { reminder: { id: string } }).reminder.id;

    // Usuária B não marca lembrete de A como visto (404)
    const remMarkB = await app.inject({
      method: 'PATCH',
      url: `/reminders/logs/${remId}/view`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
      payload: {},
    });
    expect(remMarkB.statusCode).toBe(404);

    // Dashboard de A mostra alerta de lembrete pendente
    const dashA = await app.inject({
      method: 'GET',
      url: '/dashboard',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(
      (dashA.json() as { alerts: Array<{ id: string }> }).alerts.some(
        (a) => a.id === 'unread-internal-reminders'
      )
    ).toBe(true);

    // Fórum: criar publicação segura, editar, impedir edição por B, proteção automática + contestação
    const postRes = await app.inject({
      method: 'POST',
      url: '/forum/posts',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        category: 'duvidas_seguranca',
        title: 'Dica prática sobre autenticação em duas etapas',
        content: 'Comecei a usar aplicativo autenticador em vez de SMS e me sinto mais segura.',
      },
    });
    expect(postRes.statusCode).toBe(201);
    const postId = (postRes.json() as { post: { id: string; authorAvatar: string } }).post.id;
    expect((postRes.json() as { post: { authorAvatar: string } }).post.authorAvatar).toBe(
      'flora.forum'
    );

    const editForbidden = await app.inject({
      method: 'PATCH',
      url: `/forum/posts/${postId}`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
      payload: { title: 'Tentativa de alteração indevida' },
    });
    expect(editForbidden.statusCode).toBe(403);

    // Proteção automática contra exposição de CPF -> bloqueia (403) e gera evento contestável
    const blockedPii = await app.inject({
      method: 'POST',
      url: '/forum/posts',
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
      payload: {
        category: 'privacidade',
        title: 'Post com dado pessoal indevido',
        content: 'Meu CPF é 123.456.789-00 e quero ajuda urgente sobre uma cobrança.',
      },
    });
    expect(blockedPii.statusCode).toBe(403);

    const activityB = await app.inject({
      method: 'GET',
      url: '/forum/my-activity',
      cookies: { aura_session: userB.sessionCookie },
    });
    const modEvents = (
      activityB.json() as { moderationEvents: Array<{ id: string; triggerCode: string }> }
    ).moderationEvents;
    expect(modEvents).toHaveLength(1);
    expect(modEvents[0]!.triggerCode).toBe('personal_data_cpf');

    const contestRes = await app.inject({
      method: 'POST',
      url: `/forum/moderation/${modEvents[0]!.id}/contest`,
      cookies: { aura_session: userB.sessionCookie, aura_csrf: userB.csrfCookie },
      headers: { 'x-csrf-token': userB.csrfCookie },
      payload: {
        contestMessage: 'Era apenas um exemplo fictício, gostaria de revisão humana.',
      },
    });
    expect(contestRes.statusCode).toBe(200);

    // Central de Proteção retorna 8 guias e canais oficiais reais MESMO SEM LOGIN (acesso público)
    const publicProtectionRes = await app.inject({
      method: 'GET',
      url: '/protection/guides',
    });
    expect(publicProtectionRes.statusCode).toBe(200);
    const protBody = publicProtectionRes.json() as {
      emergencyDisclaimer: string;
      guides: Array<{ code: string }>;
      officialChannels: Array<{ contact: string }>;
    };
    expect(protBody.guides).toHaveLength(8);
    expect(protBody.officialChannels.some((c) => c.contact.includes('180'))).toBe(true);
    expect(protBody.officialChannels.some((c) => c.contact.includes('190'))).toBe(true);
    expect(protBody.emergencyDisclaimer).toContain('Boletim de Ocorrência');

    // Cenários 5 e 6 da Seção 15 (assédio profissional e exposição de dados pessoais)
    const scenariosRes = await app.inject({
      method: 'GET',
      url: '/safety-bumps/scenarios',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(scenariosRes.statusCode).toBe(200);
    const scList = (scenariosRes.json() as { scenarios: Array<{ code: string; sampleText: string }> })
      .scenarios;
    expect(scList).toHaveLength(6);

    const doxScenario = scList.find((s) => s.code === 'cenario-6-exposicao-dados')!;
    const doxAnalysis = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        situationText: doxScenario.sampleText,
        scenarioCode: doxScenario.code,
      },
    });
    expect(doxAnalysis.statusCode).toBe(201);
    const doxBody = doxAnalysis.json() as {
      check: {
        attentionLevel: string;
        detectedCategories: Array<{ code: string }>;
        recommendProtectionCenter: boolean;
      };
    };
    expect(doxBody.check.attentionLevel).toBe('urgent');
    expect(doxBody.check.recommendProtectionCenter).toBe(true);
    expect(doxBody.check.detectedCategories.map((c) => c.code)).toContain(
      'violacao_privacidade_dados'
    );
  });
});
