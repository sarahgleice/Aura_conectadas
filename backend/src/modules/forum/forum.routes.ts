import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  contestModerationBodySchema,
  contestModerationResponseSchema,
  createForumCommentBodySchema,
  createForumPostBodySchema,
  createForumReportBodySchema,
  errorResponseSchema,
  forumCommentResponseSchema,
  forumMyActivityResponseSchema,
  forumPostIdParamsSchema,
  forumPostResponseSchema,
  forumReportResponseSchema,
  listForumPostsQuerySchema,
  listForumPostsResponseSchema,
  moderationEventIdParamsSchema,
  updateForumPostBodySchema,
} from './forum.schema.js';
import type { ForumService } from './forum.service.js';

export interface RegisterForumRoutesOptions {
  forumService: ForumService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas do Fórum de Apoio anônimo por avatar.
 */
export async function registerForumRoutes(
  app: FastifyInstance,
  options: RegisterForumRoutesOptions
): Promise<void> {
  const { forumService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/forum/posts',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Forum'],
        summary: 'Lista publicações do Fórum de Apoio por categoria ou busca (somente avatares)',
        security: [{ cookieAuth: [] }],
        querystring: listForumPostsQuerySchema,
        response: {
          200: listForumPostsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await forumService.listPosts(request.authUser.id, request.query);
      return reply.status(200).send(result);
    }
  );

  typedApp.post(
    '/forum/posts',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Cria nova publicação no Fórum (com verificação automática anti-exposição/abuso)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createForumPostBodySchema,
        response: {
          201: forumPostResponseSchema,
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

      const post = await forumService.createPost(request.authUser.id, request.body);
      return reply.status(201).send({ post });
    }
  );

  typedApp.patch(
    '/forum/posts/:postId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Edita a própria publicação no Fórum',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: forumPostIdParamsSchema,
        body: updateForumPostBodySchema,
        response: {
          200: forumPostResponseSchema,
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

      const post = await forumService.updatePost(
        request.authUser.id,
        request.params.postId,
        request.body
      );
      return reply.status(200).send({ post });
    }
  );

  typedApp.delete(
    '/forum/posts/:postId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Exclui a própria publicação no Fórum',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: forumPostIdParamsSchema,
        response: {
          200: errorResponseSchema.pick({ message: true }),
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

      await forumService.deletePost(request.authUser.id, request.params.postId);
      return reply.status(200).send({ message: 'Publicação excluída com sucesso.' });
    }
  );

  typedApp.post(
    '/forum/posts/:postId/comments',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Adiciona comentário a uma publicação do Fórum',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: forumPostIdParamsSchema,
        body: createForumCommentBodySchema,
        response: {
          201: forumCommentResponseSchema,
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

      const comment = await forumService.createComment(
        request.authUser.id,
        request.params.postId,
        request.body.content
      );
      return reply.status(201).send({ comment });
    }
  );

  typedApp.post(
    '/forum/reports',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Registra denúncia de publicação ou comentário do Fórum',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createForumReportBodySchema,
        response: {
          201: forumReportResponseSchema,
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

      const result = await forumService.reportContent(request.authUser.id, request.body);
      return reply.status(201).send({
        reportId: result.reportId,
        message: 'Denúncia registrada para revisão responsável.',
      });
    }
  );

  typedApp.get(
    '/forum/my-activity',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Forum'],
        summary: 'Consulta histórico próprio de publicações, denúncias e eventos de moderação',
        security: [{ cookieAuth: [] }],
        response: {
          200: forumMyActivityResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const activity = await forumService.getMyActivity(request.authUser.id);
      return reply.status(200).send(activity);
    }
  );

  typedApp.post(
    '/forum/moderation/:eventId/contest',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Forum'],
        summary: 'Permite contestar um evento de moderação automática',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: moderationEventIdParamsSchema,
        body: contestModerationBodySchema,
        response: {
          200: contestModerationResponseSchema,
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

      const result = await forumService.contestModeration(
        request.authUser.id,
        request.params.eventId,
        request.body.contestMessage
      );
      return reply.status(200).send({
        message: 'Contestação registrada na trilha de auditoria da comunidade.',
        eventId: result.eventId,
        contestedAt: result.contestedAt,
      });
    }
  );
}
