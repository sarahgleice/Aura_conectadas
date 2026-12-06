import type {} from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from '../../config/env.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  agentStatusResponseSchema,
  closeConversationResponseSchema,
  conversationIdParamsSchema,
  createConversationBodySchema,
  createConversationResponseSchema,
  deleteConversationResponseSchema,
  demoScenariosResponseSchema,
  errorResponseSchema,
  getConversationResponseSchema,
  listConversationsResponseSchema,
  sendMessageBodySchema,
  sendMessageResponseSchema,
} from './agent.schema.js';
import type { AgentService } from './agent.service.js';

export interface RegisterAgentRoutesOptions {
  agentService: AgentService;
  authMiddlewares: AuthMiddlewares;
  env: Env;
}

/**
 * Registra as rotas do núcleo conversacional do Agente AURA.
 */
export async function registerAgentRoutes(
  app: FastifyInstance,
  options: RegisterAgentRoutesOptions
): Promise<void> {
  const { agentService, authMiddlewares, env } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/agent/status',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Agent'],
        summary: 'Informa o status atual e o modo do provedor de IA do Agente AURA',
        security: [{ cookieAuth: [] }],
        response: {
          200: agentStatusResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send(agentService.getModuleAvailability());
    }
  );

  typedApp.get(
    '/agent/scenarios',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Agent'],
        summary: 'Lista cenários fictícios de demonstração para o Agente AURA',
        security: [{ cookieAuth: [] }],
        response: {
          200: demoScenariosResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send({
        isDemoContent: true,
        scenarios: agentService.getDemoScenarios(),
      });
    }
  );

  typedApp.post(
    '/agent/conversations',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Agent'],
        summary: 'Cria uma nova conversa com o Agente AURA',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createConversationBodySchema,
        response: {
          201: createConversationResponseSchema,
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

      const conversation = await agentService.createConversation(
        request.authUser.id,
        request.body.title
      );
      return reply.status(201).send({ conversation });
    }
  );

  typedApp.get(
    '/agent/conversations',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Agent'],
        summary: 'Lista as conversas da usuária autenticada',
        security: [{ cookieAuth: [] }],
        response: {
          200: listConversationsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const conversations = await agentService.listConversations(request.authUser.id);
      return reply.status(200).send({ conversations });
    }
  );

  typedApp.get(
    '/agent/conversations/:conversationId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Agent'],
        summary: 'Consulta uma conversa e seu histórico de mensagens',
        security: [{ cookieAuth: [] }],
        params: conversationIdParamsSchema,
        response: {
          200: getConversationResponseSchema,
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

      const result = await agentService.getConversation(
        request.authUser.id,
        request.params.conversationId
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.post(
    '/agent/conversations/:conversationId/messages',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      config: {
        rateLimit: {
          max: env.AGENT_RATE_LIMIT_MAX,
          timeWindow: env.AGENT_RATE_LIMIT_TIME_WINDOW,
        },
      },
      schema: {
        tags: ['Agent'],
        summary: 'Envia mensagem (e captura de tela opcional) para o Agente AURA',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: conversationIdParamsSchema,
        body: sendMessageBodySchema,
        response: {
          201: sendMessageResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await agentService.sendMessage(
        request.authUser.id,
        request.params.conversationId,
        request.body.content,
        request.body.attachment,
        { allowExternalAi: request.body.allowExternalAi }
      );
      return reply.status(201).send(result);
    }
  );

  typedApp.patch(
    '/agent/conversations/:conversationId/close',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Agent'],
        summary: 'Encerra/arquiva uma conversa ativa',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: conversationIdParamsSchema,
        response: {
          200: closeConversationResponseSchema,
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

      const conversation = await agentService.closeConversation(
        request.authUser.id,
        request.params.conversationId
      );
      return reply.status(200).send({ conversation });
    }
  );

  typedApp.patch(
    '/agent/conversations/:conversationId/archive',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Agent'],
        summary: 'Arquiva uma conversa ativa',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: conversationIdParamsSchema,
        response: {
          200: closeConversationResponseSchema,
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

      const conversation = await agentService.closeConversation(
        request.authUser.id,
        request.params.conversationId
      );
      return reply.status(200).send({ conversation });
    }
  );

  typedApp.delete(
    '/agent/conversations/:conversationId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Agent'],
        summary: 'Exclui permanentemente uma conversa e suas mensagens',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: conversationIdParamsSchema,
        response: {
          200: deleteConversationResponseSchema,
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

      await agentService.deleteConversation(request.authUser.id, request.params.conversationId);
      return reply.status(200).send({
        message: 'Conversa e mensagens excluídas com sucesso.',
      });
    }
  );
}
