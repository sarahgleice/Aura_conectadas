import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  categoryIdParamsSchema,
  courseIdParamsSchema,
  createCourseBodySchema,
  createEditorialPillBodySchema,
  createLearningCategoryBodySchema,
  createPlatformBodySchema,
  createTrackBodySchema,
  listCoursesQuerySchema,
  pillIdAdminParamsSchema,
  trackIdOrSlugParamsSchema,
  trackIdParamsSchema,
  updateCourseBodySchema,
  updateCourseProgressBodySchema,
  updateEditorialPillBodySchema,
  updateEditorialPillStatusBodySchema,
  updateLearningCategoryBodySchema,
  updatePersonalizationBodySchema,
  updateTrackBodySchema,
  verifyCourseBodySchema,
} from './tracks.schema.js';
import type { TracksService } from './tracks.service.js';

export interface RegisterTracksRoutesOptions {
  tracksService: TracksService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas do módulo Trilhas de Aprendizado e do painel RBAC de Curadoria/Editorial.
 */
export async function registerTracksRoutes(
  app: FastifyInstance,
  options: RegisterTracksRoutesOptions
): Promise<void> {
  const { tracksService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();
  const curatorOrAdmin = authMiddlewares.requireRole(['analyst', 'admin']);

  // === ÁREA DA USUÁRIA — TRILHAS & CURSOS EXTERNOS ===
  typedApp.get(
    '/tracks/overview',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Visão geral das Trilhas de Aprendizado, categorias, destaques e progresso manual',
        security: [{ cookieAuth: [] }],
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const overview = await tracksService.getOverview(request.authUser.id);
      return reply.status(200).send(overview);
    }
  );

  typedApp.get(
    '/tracks/courses',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Busca e filtra cursos externos verificados e disponíveis',
        security: [{ cookieAuth: [] }],
        querystring: listCoursesQuerySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const result = await tracksService.listCourses(request.authUser.id, request.query);
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/tracks/courses/:courseId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Detalhes completos de um curso externo e recomendações de pílulas',
        security: [{ cookieAuth: [] }],
        params: courseIdParamsSchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const detail = await tracksService.getCourseDetail(
        request.authUser.id,
        request.params.courseId
      );
      return reply.status(200).send(detail);
    }
  );

  typedApp.put(
    '/tracks/courses/:courseId/progress',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Tracks'],
        summary: 'Salva curso ou registra progresso manual informado pela usuária',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: courseIdParamsSchema,
        body: updateCourseProgressBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const result = await tracksService.updateCourseProgress(
        request.authUser.id,
        request.params.courseId,
        request.body
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/tracks/my-progress',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Lista cursos salvos, iniciados e concluídos manualmente pela usuária',
        security: [{ cookieAuth: [] }],
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const progress = await tracksService.getMyProgress(request.authUser.id);
      return reply.status(200).send(progress);
    }
  );

  typedApp.put(
    '/tracks/personalization',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Tracks'],
        summary: 'Ativa ou desativa personalização de recomendações educacionais',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: updatePersonalizationBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const pref = await tracksService.updatePersonalization(request.authUser.id, request.body);
      return reply.status(200).send(pref);
    }
  );

  typedApp.get(
    '/tracks/recommendations',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Recomendações contextuais entre Trilhas e Pílulas respeitando opt-out',
        security: [{ cookieAuth: [] }],
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const recs = await tracksService.getRecommendations(request.authUser.id);
      return reply.status(200).send(recs);
    }
  );

  typedApp.get(
    '/tracks/:trackIdOrSlug',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Tracks'],
        summary: 'Consulta detalhes, módulos, cursos e pílulas relacionadas de uma trilha',
        security: [{ cookieAuth: [] }],
        params: trackIdOrSlugParamsSchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const detail = await tracksService.getTrackDetail(
        request.authUser.id,
        request.params.trackIdOrSlug
      );
      return reply.status(200).send(detail);
    }
  );

  // === PAINEL ADMINISTRATIVO & CURADORIA (RBAC: analyst / admin) ===
  typedApp.get(
    '/admin/education/workspace',
    {
      preHandler: [authMiddlewares.requireAuth, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Lista catálogo completo de curadoria (restrito a analista/admin)',
        security: [{ cookieAuth: [] }],
      },
    },
    async (_request, reply) => {
      const workspace = await tracksService.adminListWorkspace();
      return reply.status(200).send(workspace);
    }
  );

  typedApp.post(
    '/admin/tracks/categories',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cria categoria de trilha (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createLearningCategoryBodySchema,
      },
    },
    async (request, reply) => {
      const category = await tracksService.adminCreateCategory(request.body);
      return reply.status(201).send({ category });
    }
  );

  typedApp.patch(
    '/admin/tracks/categories/:categoryId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Edita categoria de trilha (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: categoryIdParamsSchema,
        body: updateLearningCategoryBodySchema,
      },
    },
    async (request, reply) => {
      const category = await tracksService.adminUpdateCategory(
        request.params.categoryId,
        request.body
      );
      return reply.status(200).send({ category });
    }
  );

  typedApp.post(
    '/admin/tracks/platforms',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cadastra plataforma parceira/externa confiável (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createPlatformBodySchema,
      },
    },
    async (request, reply) => {
      const platform = await tracksService.adminCreatePlatform(request.body);
      return reply.status(201).send({ platform });
    }
  );

  typedApp.post(
    '/admin/tracks',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cria trilha de aprendizado (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createTrackBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const track = await tracksService.adminCreateTrack(request.authUser.id, request.body);
      return reply.status(201).send({ track });
    }
  );

  typedApp.patch(
    '/admin/tracks/:trackId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Atualiza trilha de aprendizado (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: trackIdParamsSchema,
        body: updateTrackBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const track = await tracksService.adminUpdateTrack(
        request.authUser.id,
        request.params.trackId,
        request.body
      );
      return reply.status(200).send({ track });
    }
  );

  typedApp.post(
    '/admin/tracks/courses',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cadastra curso externo com validação de URL e gratuidade (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createCourseBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const course = await tracksService.adminCreateCourse(request.authUser.id, request.body);
      return reply.status(201).send({ course });
    }
  );

  typedApp.patch(
    '/admin/tracks/courses/:courseId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Edita curso externo (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: courseIdParamsSchema,
        body: updateCourseBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const course = await tracksService.adminUpdateCourse(
        request.authUser.id,
        request.params.courseId,
        request.body
      );
      return reply.status(200).send({ course });
    }
  );

  typedApp.patch(
    '/admin/tracks/courses/:courseId/verify',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Atualiza disponibilidade, gratuidade e data de verificação do curso',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: courseIdParamsSchema,
        body: verifyCourseBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const course = await tracksService.adminVerifyCourse(
        request.authUser.id,
        request.params.courseId,
        request.body
      );
      return reply.status(200).send({ course });
    }
  );

  typedApp.post(
    '/admin/pills/categories',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cria categoria editorial para Pílulas do Conhecimento',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createLearningCategoryBodySchema,
      },
    },
    async (request, reply) => {
      const category = await tracksService.adminCreateEditorialCategory(request.body);
      return reply.status(201).send({ category });
    }
  );

  typedApp.post(
    '/admin/pills',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Cria publicação editorial nas Pílulas do Conhecimento',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createEditorialPillBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const pill = await tracksService.adminCreateEditorialPill(request.authUser.id, request.body);
      return reply.status(201).send({ pill });
    }
  );

  typedApp.patch(
    '/admin/pills/:pillId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Edita publicação editorial existente',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdAdminParamsSchema,
        body: updateEditorialPillBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const pill = await tracksService.adminUpdateEditorialPill(
        request.authUser.id,
        request.params.pillId,
        request.body
      );
      return reply.status(200).send({ pill });
    }
  );

  typedApp.patch(
    '/admin/pills/:pillId/status',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, curatorOrAdmin],
      schema: {
        tags: ['EducationAdmin'],
        summary: 'Publica, salva como rascunho ou arquiva publicação editorial',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdAdminParamsSchema,
        body: updateEditorialPillStatusBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) throw new UnauthorizedError('Usuária não autenticada.');
      const pill = await tracksService.adminSetEditorialPillStatus(
        request.authUser.id,
        request.params.pillId,
        request.body
      );
      return reply.status(200).send({ pill });
    }
  );
}
