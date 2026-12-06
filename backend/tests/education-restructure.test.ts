import { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv, type Env } from '../src/config/env.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';
import { seedLumeContent } from '../src/modules/lume/lume.seed.js';
import {
  sanitizeEditorialText,
  validateExternalUrl,
} from '../src/modules/tracks/content-sanitizer.js';
import { seedEducationContent } from '../src/modules/tracks/tracks.seed.js';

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
    AUTH_RATE_LIMIT_MAX: '50',
    AUTH_RATE_LIMIT_TIME_WINDOW: '1 minute',
    AI_PROVIDER: 'simulated',
    AI_MODEL: 'aura-simulated-v1',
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

describe('Reestruturação Educacional — Trilhas de Aprendizado + Pílulas Editoriais (20 Requisitos)', () => {
  const databaseUrl = process.env.DATABASE_URL ?? '';
  if (!databaseUrl.includes('aura_test')) {
    throw new Error(`DATABASE_URL de teste inválida: ${databaseUrl}`);
  }

  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  const apps: FastifyInstance[] = [];

  async function createTestApp() {
    const app = await buildApp({ env: createTestEnv(), prismaClient: prisma });
    apps.push(app);
    return app;
  }

  async function registerUser(
    app: FastifyInstance,
    avatarName: string,
    role: 'participant' | 'analyst' | 'admin' = 'participant'
  ) {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { avatarName, password: 'AuraPassword123' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { user: { id: string; avatarName: string } };
    if (role !== 'participant') {
      await prisma.user.update({ where: { id: body.user.id }, data: { role } });
    }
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
    await prisma.behavioralEvent.deleteMany();
    await prisma.agentMessage.deleteMany();
    await prisma.agentConversation.deleteMany();
    await prisma.safetyCheck.deleteMany();
    await prisma.userEducationPreference.deleteMany();
    await prisma.userPillAccessHistory.deleteMany();
    await prisma.userPillReflection.deleteMany();
    await prisma.userPillFavorite.deleteMany();
    await prisma.userCourseProgress.deleteMany();
    await prisma.externalCourse.deleteMany();
    await prisma.learningTrackModule.deleteMany();
    await prisma.userPillQuizAttempt.deleteMany();
    await prisma.userPillRead.deleteMany();
    await prisma.userKnowledgeBadge.deleteMany();
    await prisma.pillQuizQuestion.deleteMany();
    await prisma.knowledgePill.deleteMany();
    await prisma.knowledgeBadge.deleteMany();
    await prisma.learningTrack.deleteMany();
    await prisma.externalPlatform.deleteMany();
    await prisma.learningCategory.deleteMany();
    await prisma.editorialCategory.deleteMany();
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
    await seedKnowledgeContent(prisma);
    await seedEducationContent(prisma);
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

  it('1-5. deve listar seed completo (8 categorias, 5 plataformas, 8 trilhas, 12 cursos), executar CRUD admin, barrar gratuidade falsa, validar URLs externas e filtrar cursos', async () => {
    const app = await createTestApp();
    const learner = await registerUser(app, 'aprendiz.trilhas');
    const admin = await registerUser(app, 'curadora.admin', 'admin');

    // Overview das trilhas e cursos
    const ovRes = await app.inject({
      method: 'GET',
      url: '/tracks/overview',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(ovRes.statusCode).toBe(200);
    const ovBody = ovRes.json() as {
      categories: unknown[];
      tracks: Array<{ id: string; slug: string; title: string }>;
      featuredCourses: unknown[];
    };
    expect(ovBody.categories).toHaveLength(8);
    expect(ovBody.tracks).toHaveLength(8);

    // Catálogo de 12 cursos verificados + busca e filtros
    const allCoursesRes = await app.inject({
      method: 'GET',
      url: '/tracks/courses',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(allCoursesRes.statusCode).toBe(200);
    const allCoursesBody = allCoursesRes.json() as {
      courses: Array<{ id: string; title: string; pricingModel: string; officialUrl: string }>;
    };
    expect(allCoursesBody.courses).toHaveLength(12);

    const searchRes = await app.inject({
      method: 'GET',
      url: '/tracks/courses?search=LGPD&level=beginner',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(searchRes.statusCode).toBe(200);
    expect(
      (searchRes.json() as { courses: Array<{ title: string }> }).courses.length
    ).toBeGreaterThanOrEqual(1);

    // Workspace Admin + criação de categoria & trilha
    const wsRes = await app.inject({
      method: 'GET',
      url: '/admin/education/workspace',
      cookies: { aura_session: admin.sessionCookie },
    });
    expect(wsRes.statusCode).toBe(200);
    const ws = wsRes.json() as {
      categories: Array<{ id: string; slug: string }>;
      platforms: Array<{ id: string; slug: string }>;
      tracks: Array<{ id: string; slug: string }>;
    };
    expect(ws.platforms.length).toBeGreaterThanOrEqual(5);

    const catRes = await app.inject({
      method: 'POST',
      url: '/admin/tracks/categories',
      cookies: { aura_session: admin.sessionCookie, aura_csrf: admin.csrfCookie },
      headers: { 'x-csrf-token': admin.csrfCookie },
      payload: {
        slug: 'ciberseguranca-comunitaria',
        name: 'Cibersegurança Comunitária',
        description: 'Formação prática em redes de apoio digital.',
        orderIndex: 9,
        active: true,
      },
    });
    expect(catRes.statusCode).toBe(201);
    const newCatId = (catRes.json() as { category: { id: string } }).category.id;

    // Guardrail 1: curso gratuito sem isFreeVerified=true deve falhar (400)
    const fakeFreeRes = await app.inject({
      method: 'POST',
      url: '/admin/tracks/courses',
      cookies: { aura_session: admin.sessionCookie, aura_csrf: admin.csrfCookie },
      headers: { 'x-csrf-token': admin.csrfCookie },
      payload: {
        slug: 'curso-sem-verificacao',
        title: 'Curso Não Verificado',
        description: 'Descrição mínima válida para curso sem verificação.',
        platformId: ws.platforms[0]!.id,
        officialUrl: 'https://www.escolavirtual.gov.br/curso/teste',
        categoryId: newCatId,
        pricingModel: 'free_with_certificate',
        isFreeVerified: false,
        certificateInfo: 'Certificado gratuito.',
      },
    });
    expect(fakeFreeRes.statusCode).toBe(400);

    // Guardrail 2: URL externa perigosa (javascript:) deve falhar (400)
    const badUrlRes = await app.inject({
      method: 'POST',
      url: '/admin/tracks/courses',
      cookies: { aura_session: admin.sessionCookie, aura_csrf: admin.csrfCookie },
      headers: { 'x-csrf-token': admin.csrfCookie },
      payload: {
        slug: 'curso-url-maliciosa',
        title: 'Curso URL Inválida',
        description: 'Descrição válida para teste de rejeição de javascript URI.',
        platformId: ws.platforms[0]!.id,
        officialUrl: 'javascript:alert(1)',
        categoryId: newCatId,
        pricingModel: 'free_with_certificate',
        isFreeVerified: true,
        certificateInfo: 'Certificado gratuito.',
      },
    });
    expect(badUrlRes.statusCode).toBe(400);

    // Criação válida + arquivamento remove do catálogo da aprendiz
    const createValidRes = await app.inject({
      method: 'POST',
      url: '/admin/tracks/courses',
      cookies: { aura_session: admin.sessionCookie, aura_csrf: admin.csrfCookie },
      headers: { 'x-csrf-token': admin.csrfCookie },
      payload: {
        slug: 'curso-comunitario-verificado',
        title: 'Oficina de Autoproteção Digital',
        description: 'Curso prático com certificado gratuito verificado pela curadoria.',
        platformId: ws.platforms[0]!.id,
        officialUrl: 'https://www.escolavirtual.gov.br/curso/autoprotecao-teste',
        categoryId: newCatId,
        trackId: ovBody.tracks[0]!.id,
        workloadHours: 6,
        availabilityStatus: 'available',
        pricingModel: 'free_with_certificate',
        isFreeVerified: true,
        certificateInfo: 'Certificado gratuito emitido pela plataforma externa.',
      },
    });
    expect(createValidRes.statusCode).toBe(201);
    const createdCourseId = (createValidRes.json() as { course: { id: string } }).course.id;

    const verifyUnavailRes = await app.inject({
      method: 'PATCH',
      url: `/admin/tracks/courses/${createdCourseId}/verify`,
      cookies: { aura_session: admin.sessionCookie, aura_csrf: admin.csrfCookie },
      headers: { 'x-csrf-token': admin.csrfCookie },
      payload: { availabilityStatus: 'temporarily_unavailable' },
    });
    expect(verifyUnavailRes.statusCode).toBe(200);

    const catalogAfterHide = await app.inject({
      method: 'GET',
      url: '/tracks/courses',
      cookies: { aura_session: learner.sessionCookie },
    });
    const visibleIds = (catalogAfterHide.json() as { courses: Array<{ id: string }> }).courses.map(
      (c) => c.id
    );
    expect(visibleIds).not.toContain(createdCourseId);
  });

  it('6. deve salvar progresso manual em cursos externos, conceder pontos idempotentemente e calcular progresso da trilha', async () => {
    const app = await createTestApp();
    const learner = await registerUser(app, 'progresso.manual');

    const coursesRes = await app.inject({
      method: 'GET',
      url: '/tracks/courses',
      cookies: { aura_session: learner.sessionCookie },
    });
    const courses = (coursesRes.json() as { courses: Array<{ id: string; track: { slug: string } | null }> }).courses;
    const course = courses[0]!;

    // Salvar + marcar em andamento
    const saveRes = await app.inject({
      method: 'PUT',
      url: `/tracks/courses/${course.id}/progress`,
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: {
        saved: true,
        status: 'in_progress',
        personalNotes: 'Revisando o módulo 1 no fim de semana.',
      },
    });
    expect(saveRes.statusCode).toBe(200);
    expect((saveRes.json() as { pointsAwarded: number }).pointsAwarded).toBe(0);

    // Concluir curso manualmente -> pontua uma única vez
    const completeRes = await app.inject({
      method: 'PUT',
      url: `/tracks/courses/${course.id}/progress`,
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: {
        saved: true,
        status: 'completed',
        certificateObtained: true,
      },
    });
    expect(completeRes.statusCode).toBe(200);
    const completeBody = completeRes.json() as { pointsAwarded: number };
    expect(completeBody.pointsAwarded).toBeGreaterThanOrEqual(25);

    // Reenviar conclusão não duplica pontos
    const repeatRes = await app.inject({
      method: 'PUT',
      url: `/tracks/courses/${course.id}/progress`,
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: { status: 'completed', certificateObtained: true },
    });
    expect((repeatRes.json() as { pointsAwarded: number }).pointsAwarded).toBe(0);

    const myProgressRes = await app.inject({
      method: 'GET',
      url: '/tracks/my-progress',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(myProgressRes.statusCode).toBe(200);
    const myProgress = myProgressRes.json() as { completed: Array<{ id: string }> };
    expect(myProgress.completed.some((c) => c.id === course.id)).toBe(true);
  });

  it('7-11. deve gerir Pílulas Editoriais (incluindo QUANDO O CUIDADO VIRA CONTROLE?), manter reflexões 100% privadas sem BehavioralEvent e manter quiz opcional', async () => {
    const app = await createTestApp();
    const userA = await registerUser(app, 'leitora.a');
    const userB = await registerUser(app, 'leitora.b');
    const analyst = await registerUser(app, 'editora.analyst', 'analyst');

    // Home editorial da revista
    const homeRes = await app.inject({
      method: 'GET',
      url: '/knowledge/editorial/home',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(homeRes.statusCode).toBe(200);
    const homeBody = homeRes.json() as {
      featuredPill: { id: string; slug: string; title: string } | null;
      editorialCategories: Array<{ slug: string; name: string }>;
      recommendedTracks: unknown[];
    };
    expect(homeBody.editorialCategories.length).toBeGreaterThanOrEqual(10);
    expect(homeBody.featuredPill?.slug).toBe('quando-o-cuidado-vira-controle');
    expect(homeBody.featuredPill?.title).toContain('QUANDO O CUIDADO VIRA CONTROLE');

    const featuredPillId = homeBody.featuredPill!.id;

    // Favoritar + histórico de acesso + marcar leitura sem responder quiz
    const favRes = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${featuredPillId}/favorite`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {},
    });
    expect(favRes.statusCode).toBe(200);
    expect((favRes.json() as { isFavorite: boolean }).isFavorite).toBe(true);

    const accessRes = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${featuredPillId}/access`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: { readProgressPercent: 80 },
    });
    expect(accessRes.statusCode).toBe(200);

    const readNoQuizRes = await app.inject({
      method: 'POST',
      url: `/knowledge/pills/${featuredPillId}/read`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {},
    });
    expect(readNoQuizRes.statusCode).toBe(200);

    // Garantir que reflexão privada NUNCA gera BehavioralEvent e nunca vaza para outra usuária
    const behavioralCountBefore = await prisma.behavioralEvent.count();
    const reflRes = await app.inject({
      method: 'PUT',
      url: `/knowledge/pills/${featuredPillId}/reflection`,
      cookies: { aura_session: userA.sessionCookie, aura_csrf: userA.csrfCookie },
      headers: { 'x-csrf-token': userA.csrfCookie },
      payload: {
        reflection: 'Percebi sinais importantes de controle na minha relação <script>alert(1)</script>.',
        useful: true,
      },
    });
    expect(reflRes.statusCode).toBe(200);
    const reflBody = reflRes.json() as { reflection: string; privacyNotice: string };
    expect(reflBody.reflection).not.toContain('<script>');
    expect(reflBody.privacyNotice).toContain('privada');

    const behavioralCountAfter = await prisma.behavioralEvent.count();
    expect(behavioralCountAfter).toBe(behavioralCountBefore);

    // Outra usuária (userB) não vê a reflexão de userA
    const userBDetailRes = await app.inject({
      method: 'GET',
      url: `/knowledge/pills/${featuredPillId}`,
      cookies: { aura_session: userB.sessionCookie },
    });
    expect(userBDetailRes.statusCode).toBe(200);
    const userBDetail = userBDetailRes.json() as {
      pill: { privateReflection?: string | null; quizOptional?: boolean };
    };
    expect(userBDetail.pill.privateReflection ?? null).toBeNull();
    expect(userBDetail.pill.quizOptional).toBe(true);

    // Filtros editoriais
    const filteredPillsRes = await app.inject({
      method: 'GET',
      url: '/knowledge/pills?search=controle&favoritesOnly=true',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect(filteredPillsRes.statusCode).toBe(200);
    expect((filteredPillsRes.json() as { pills: unknown[] }).pills.length).toBeGreaterThanOrEqual(1);

    // Analista cria pílula em rascunho -> invisível à aprendiz até publicar -> depois arquiva
    const draftRes = await app.inject({
      method: 'POST',
      url: '/admin/pills',
      cookies: { aura_session: analyst.sessionCookie, aura_csrf: analyst.csrfCookie },
      headers: { 'x-csrf-token': analyst.csrfCookie },
      payload: {
        slug: 'rascunho-editorial-privacidade',
        title: 'Rascunho Sobre Limites Digitais',
        description: 'Texto editorial em construção antes da publicação.',
        category: 'privacidade_e_protecao_de_dados',
        editorialFormat: 'reflexao',
        estimatedReadMinutes: 3,
        content: {
          summary: 'Síntese inicial sobre privacidade cotidiana.',
          sections: [{ heading: 'Abertura', body: 'Conteúdo editorial completo para revisão.' }],
        },
        status: 'draft',
      },
    });
    expect(draftRes.statusCode).toBe(201);
    const draftPillId = (draftRes.json() as { pill: { id: string } }).pill.id;

    const listWhileDraft = await app.inject({
      method: 'GET',
      url: '/knowledge/pills?search=Rascunho',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect((listWhileDraft.json() as { pills: unknown[] }).pills).toHaveLength(0);

    const publishRes = await app.inject({
      method: 'PATCH',
      url: `/admin/pills/${draftPillId}/status`,
      cookies: { aura_session: analyst.sessionCookie, aura_csrf: analyst.csrfCookie },
      headers: { 'x-csrf-token': analyst.csrfCookie },
      payload: { status: 'published' },
    });
    expect(publishRes.statusCode).toBe(200);

    const listAfterPublish = await app.inject({
      method: 'GET',
      url: '/knowledge/pills?search=Rascunho',
      cookies: { aura_session: userA.sessionCookie },
    });
    expect((listAfterPublish.json() as { pills: unknown[] }).pills).toHaveLength(1);
  });

  it('12-18. deve integrar recomendações cruzadas, opt-out, Mentoria AURA, Lombadas, Dashboard, RBAC 403, compatibilidade LUME, 4 temas e sanitização XSS', async () => {
    const app = await createTestApp();
    const learner = await registerUser(app, 'integracao.completa');
    const admin = await registerUser(app, 'admin.rbac', 'admin');

    // RBAC: participante recebe 403 no painel admin
    const forbiddenRes = await app.inject({
      method: 'GET',
      url: '/admin/education/workspace',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(forbiddenRes.statusCode).toBe(403);

    const allowedRes = await app.inject({
      method: 'GET',
      url: '/admin/education/workspace',
      cookies: { aura_session: admin.sessionCookie },
    });
    expect(allowedRes.statusCode).toBe(200);

    // Recomendações + opt-out de personalização
    const recOn = await app.inject({
      method: 'GET',
      url: '/tracks/recommendations',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(recOn.statusCode).toBe(200);
    expect((recOn.json() as { personalizationEnabled: boolean }).personalizationEnabled).toBe(true);

    const optOut = await app.inject({
      method: 'PUT',
      url: '/tracks/personalization',
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: { personalizationEnabled: false },
    });
    expect(optOut.statusCode).toBe(200);

    const recOff = await app.inject({
      method: 'GET',
      url: '/tracks/recommendations',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect((recOff.json() as { personalizationEnabled: boolean }).personalizationEnabled).toBe(false);

    // Mentoria AURA retorna recommendedTracks
    const convRes = await app.inject({
      method: 'POST',
      url: '/agent/conversations',
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: { title: 'Dúvida sobre senha compartilhada' },
    });
    const convId = (convRes.json() as { conversation: { id: string } }).conversation.id;

    const msgRes = await app.inject({
      method: 'POST',
      url: `/agent/conversations/${convId}/messages`,
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: { content: 'Meu parceiro exige minha senha do banco e do celular. Isso é seguro?' },
    });
    expect(msgRes.statusCode).toBe(201);
    const msgBody = msgRes.json() as {
      assistantMessage: { metadata?: { recommendedTracks?: Array<{ slug: string }> } };
    };
    expect(Array.isArray(msgBody.assistantMessage.metadata?.recommendedTracks)).toBe(true);

    // Lombadas de Segurança retorna recommendedTracks
    const bumpRes = await app.inject({
      method: 'POST',
      url: '/safety-bumps/analyze',
      cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
      headers: { 'x-csrf-token': learner.csrfCookie },
      payload: {
        situationText: 'Recebi mensagem urgente pedindo transferência PIX e código de confirmação.',
      },
    });
    expect(bumpRes.statusCode).toBe(201);
    const bumpBody = bumpRes.json() as { check: { recommendedTracks?: unknown[] } };
    expect(Array.isArray(bumpBody.check.recommendedTracks)).toBe(true);

    // Dashboard inclui card Trilhas de Aprendizado (/trilhas)
    const dashRes = await app.inject({
      method: 'GET',
      url: '/dashboard',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(dashRes.statusCode).toBe(200);
    const dashBody = dashRes.json() as { modules: Array<{ key: string; path: string }> };
    expect(dashBody.modules.some((m) => m.key === 'learning_tracks' && m.path === '/trilhas')).toBe(
      true
    );

    // Compatibilidade LUME legado + 4 temas AURA Inclusive
    const lumeRes = await app.inject({
      method: 'GET',
      url: '/lume/overview',
      cookies: { aura_session: learner.sessionCookie },
    });
    expect(lumeRes.statusCode).toBe(200);

    for (const theme of ['light', 'dark', 'high_contrast_light', 'high_contrast_dark'] as const) {
      const prefRes = await app.inject({
        method: 'PUT',
        url: '/preferences',
        cookies: { aura_session: learner.sessionCookie, aura_csrf: learner.csrfCookie },
        headers: { 'x-csrf-token': learner.csrfCookie },
        payload: { themeMode: theme },
      });
      expect(prefRes.statusCode).toBe(200);
    }

    // Unitários de sanitização XSS e validação de URL
    expect(sanitizeEditorialText('<script>alert(1)</script>Texto <b>limpo</b> onclick=x')).toBe(
      'Texto limpo x'
    );
    expect(() => validateExternalUrl('javascript:alert(1)')).toThrow();
    expect(validateExternalUrl('https://www.ev.org.br/cursos')).toBe('https://www.ev.org.br/cursos');
  });
});
