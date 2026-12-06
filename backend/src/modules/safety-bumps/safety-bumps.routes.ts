import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  analyzeSafetyResponseSchema,
  analyzeSafetySituationBodySchema,
  errorResponseSchema,
  safetyHistoryResponseSchema,
  safetyScenariosResponseSchema,
} from './safety-bumps.schema.js';
import type { SafetyBumpsService } from './safety-bumps.service.js';

export interface RegisterSafetyBumpsRoutesOptions {
  safetyBumpsService: SafetyBumpsService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas das Lombadas de Segurança.
 */
export async function registerSafetyBumpsRoutes(
  app: FastifyInstance,
  options: RegisterSafetyBumpsRoutesOptions
): Promise<void> {
  const { safetyBumpsService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/safety-bumps/scenarios',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['SafetyBumps'],
        summary: 'Lista cenários fictícios de demonstração para pausa preventiva',
        security: [{ cookieAuth: [] }],
        response: {
          200: safetyScenariosResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send({
        isDemoContent: true,
        scenarios: safetyBumpsService.getScenarios(),
      });
    }
  );

  typedApp.post(
    '/safety-bumps/analyze',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['SafetyBumps'],
        summary: 'Analisa texto ou captura de tela antes de uma decisão sensível',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: analyzeSafetySituationBodySchema,
        response: {
          201: analyzeSafetyResponseSchema,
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

      const check = await safetyBumpsService.analyzeSituation(request.authUser.id, request.body);
      return reply.status(201).send({ check });
    }
  );

  typedApp.get(
    '/safety-bumps/history',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['SafetyBumps'],
        summary: 'Consulta o histórico de checagens da participante autenticada',
        security: [{ cookieAuth: [] }],
        response: {
          200: safetyHistoryResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const checks = await safetyBumpsService.getHistory(request.authUser.id);
      return reply.status(200).send({ checks });
    }
  );
}
