import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  behavioralConsentResponseSchema,
  behavioralOverviewResponseSchema,
  createBehavioralEventBodySchema,
  createBehavioralEventResponseSchema,
  errorResponseSchema,
  generateAssessmentResponseSchema,
  revokeBehavioralConsentBodySchema,
  updateBehavioralConsentBodySchema,
} from './behavioral.schema.js';
import type { BehavioralService } from './behavioral.service.js';

export interface RegisterBehavioralRoutesOptions {
  behavioralService: BehavioralService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas da Inteligência Comportamental consentida da AURA.
 */
export async function registerBehavioralRoutes(
  app: FastifyInstance,
  options: RegisterBehavioralRoutesOptions
): Promise<void> {
  const { behavioralService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/behavioral/overview',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Behavioral'],
        summary: 'Consulta consentimento, padrões identificados, competências e recomendações da usuária',
        security: [{ cookieAuth: [] }],
        response: {
          200: behavioralOverviewResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const overview = await behavioralService.getOverview(request.authUser.id);
      return reply.status(200).send(overview);
    }
  );

  typedApp.put(
    '/behavioral/consent',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Behavioral'],
        summary: 'Autoriza ou atualiza preferências de acompanhamento da Inteligência Comportamental',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: updateBehavioralConsentBodySchema,
        response: {
          200: behavioralConsentResponseSchema,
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

      const consent = await behavioralService.updateConsent(request.authUser.id, request.body);
      return reply.status(200).send({
        consent,
        message: consent.consented
          ? 'Consentimento registrado. O acompanhamento usa apenas suas interações autorizadas dentro da AURA.'
          : 'Preferências salvas com acompanhamento desativado.',
      });
    }
  );

  typedApp.post(
    '/behavioral/consent/revoke',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Behavioral'],
        summary: 'Revoga o consentimento da Inteligência Comportamental com opção de apagar histórico',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: revokeBehavioralConsentBodySchema,
        response: {
          200: behavioralConsentResponseSchema,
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

      const consent = await behavioralService.revokeConsent(
        request.authUser.id,
        request.body.purgeHistory
      );
      return reply.status(200).send({
        consent,
        message: request.body.purgeHistory
          ? 'Consentimento revogado e histórico comportamental excluído com segurança.'
          : 'Consentimento revogado. Novos eventos não serão registrados.',
      });
    }
  );

  typedApp.post(
    '/behavioral/events',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Behavioral'],
        summary: 'Registra voluntariamente uma situação na Inteligência Comportamental (exige consentimento)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createBehavioralEventBodySchema,
        response: {
          201: createBehavioralEventResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const result = await behavioralService.recordVoluntaryEvent(
        request.authUser.id,
        request.body
      );
      return reply.status(201).send(result);
    }
  );

  typedApp.post(
    '/behavioral/assessments/generate',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Behavioral'],
        summary: 'Gera uma avaliação contextual consolidada mediante consentimento ativo',
        security: [{ cookieAuth: [], csrfToken: [] }],
        response: {
          201: generateAssessmentResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const assessment = await behavioralService.generateAssessment(request.authUser.id);
      return reply.status(201).send({ assessment });
    }
  );
}
