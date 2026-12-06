import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  badgesResponseSchema,
  errorResponseSchema,
  hierarchyResponseSchema,
  listPillsQuerySchema,
  listPillsResponseSchema,
  markReadResponseSchema,
  pillDetailResponseSchema,
  pillIdParamsSchema,
  quizHistoryResponseSchema,
  quizSubmitResponseSchema,
  rankingOverviewResponseSchema,
  rankingVisibilityBodySchema,
  rankingVisibilityResponseSchema,
  recordAccessBodySchema,
  saveReflectionBodySchema,
  submitQuizBodySchema,
} from './knowledge.schema.js';
import type { KnowledgeService } from './knowledge.service.js';

export interface RegisterKnowledgeRoutesOptions {
  knowledgeService: KnowledgeService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas de Pílulas do Conhecimento, Quiz, Hierarquia, Medalhas e Ranking.
 */
export async function registerKnowledgeRoutes(
  app: FastifyInstance,
  options: RegisterKnowledgeRoutesOptions
): Promise<void> {
  const { knowledgeService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/knowledge/editorial/home',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Página inicial editorial das Pílulas do Conhecimento (destaque, recentes, categorias, favoritos e histórico)',
        security: [{ cookieAuth: [] }],
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const home = await knowledgeService.getEditorialHome(request.authUser.id);
      return reply.status(200).send(home);
    }
  );

  typedApp.get(
    '/knowledge/pills',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Lista as Pílulas do Conhecimento publicadas',
        security: [{ cookieAuth: [] }],
        querystring: listPillsQuerySchema,
        response: {
          200: listPillsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await knowledgeService.listPills(request.authUser.id, request.query);
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/knowledge/pills/:pillId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Consulta o conteúdo completo de uma pílula e perguntas do quiz sem gabarito',
        security: [{ cookieAuth: [] }],
        params: pillIdParamsSchema,
        response: {
          200: pillDetailResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const pill = await knowledgeService.getPillById(request.authUser.id, request.params.pillId);
      return reply.status(200).send({ pill });
    }
  );

  typedApp.post(
    '/knowledge/pills/:pillId/read',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Knowledge'],
        summary: 'Marca uma pílula como lida pela participante autenticada',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdParamsSchema,
        response: {
          200: markReadResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await knowledgeService.markPillAsRead(
        request.authUser.id,
        request.params.pillId
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.post(
    '/knowledge/pills/:pillId/favorite',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Knowledge'],
        summary: 'Adiciona ou remove uma pílula editorial dos favoritos',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdParamsSchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }
      const res = await knowledgeService.toggleFavorite(request.authUser.id, request.params.pillId);
      return reply.status(200).send(res);
    }
  );

  typedApp.put(
    '/knowledge/pills/:pillId/reflection',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Knowledge'],
        summary: 'Salva reflexão privada e avaliação de utilidade sem expor nem classificar a usuária',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdParamsSchema,
        body: saveReflectionBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }
      const res = await knowledgeService.savePrivateReflection(
        request.authUser.id,
        request.params.pillId,
        request.body
      );
      return reply.status(200).send(res);
    }
  );

  typedApp.post(
    '/knowledge/pills/:pillId/access',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Knowledge'],
        summary: 'Registra progresso de leitura e histórico de acesso editorial',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdParamsSchema,
        body: recordAccessBodySchema,
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }
      const res = await knowledgeService.recordAccess(
        request.authUser.id,
        request.params.pillId,
        request.body.readProgressPercent
      );
      return reply.status(200).send(res);
    }
  );

  typedApp.post(
    '/knowledge/pills/:pillId/quiz/submit',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Knowledge'],
        summary: 'Envia respostas do quiz de 5 perguntas (opcional) e recebe feedback educativo',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: pillIdParamsSchema,
        body: submitQuizBodySchema,
        response: {
          200: quizSubmitResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await knowledgeService.submitQuiz(
        request.authUser.id,
        request.params.pillId,
        request.body.answers
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/knowledge/quiz/history',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Consulta o histórico de tentativas de quiz da participante',
        security: [{ cookieAuth: [] }],
        response: {
          200: quizHistoryResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const attempts = await knowledgeService.getQuizHistory(request.authUser.id);
      return reply.status(200).send({ attempts });
    }
  );

  typedApp.get(
    '/knowledge/hierarchy',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Consulta o nível de hierarquia, critérios e histórico de evolução',
        security: [{ cookieAuth: [] }],
        response: {
          200: hierarchyResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const hierarchy = await knowledgeService.getHierarchyOverview(request.authUser.id);
      return reply.status(200).send({ hierarchy });
    }
  );

  typedApp.get(
    '/knowledge/badges',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Knowledge'],
        summary: 'Consulta o catálogo das 30 medalhas com status e progresso individual',
        security: [{ cookieAuth: [] }],
        response: {
          200: badgesResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await knowledgeService.getBadges(request.authUser.id);
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/knowledge/ranking',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Ranking'],
        summary: 'Consulta o ranking geral por avatar respeitando privacidade',
        security: [{ cookieAuth: [] }],
        response: {
          200: rankingOverviewResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const ranking = await knowledgeService.getRanking(request.authUser.id);
      return reply.status(200).send(ranking);
    }
  );

  typedApp.patch(
    '/knowledge/ranking/visibility',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Ranking'],
        summary: 'Oculta ou exibe o avatar da participante no ranking geral',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: rankingVisibilityBodySchema,
        response: {
          200: rankingVisibilityResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await knowledgeService.setRankingVisibility(
        request.authUser.id,
        request.body.hidden
      );
      return reply.status(200).send(result);
    }
  );
}
