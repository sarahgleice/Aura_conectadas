import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  errorResponseSchema,
  updatePreferencesBodySchema,
  userPreferencesResponseSchema,
} from './preferences.schema.js';
import type { PreferencesService } from './preferences.service.js';

export interface RegisterPreferencesRoutesOptions {
  preferencesService: PreferencesService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas de preferências individuais e acessibilidade (AURA Inclusive).
 */
export async function registerPreferencesRoutes(
  app: FastifyInstance,
  options: RegisterPreferencesRoutesOptions
): Promise<void> {
  const { preferencesService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/users/me/preferences',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Preferences'],
        summary: 'Consulta as preferências individuais e de acessibilidade da usuária autenticada',
        description:
          'Retorna as preferências persistidas da AURA Inclusive (criando os padrões seguros no primeiro acesso) sem inferir diagnósticos ou classificações pessoais.',
        security: [{ cookieAuth: [] }],
        response: {
          200: userPreferencesResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const preferences = await preferencesService.getOrCreatePreferences(request.authUser.id);

      return reply.status(200).send({ preferences });
    }
  );

  typedApp.patch(
    '/users/me/preferences',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Preferences'],
        summary: 'Atualiza parcialmente as preferências da usuária autenticada',
        description:
          'Permite alterar uma ou várias preferências de forma independente, preservando os demais campos não enviados.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: updatePreferencesBodySchema,
        response: {
          200: userPreferencesResponseSchema,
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

      const preferences = await preferencesService.updatePreferences(
        request.authUser.id,
        request.body
      );

      return reply.status(200).send({ preferences });
    }
  );

  typedApp.post(
    '/users/me/preferences/reset',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Preferences'],
        summary: 'Restaura as preferências visuais e de acessibilidade para os valores padrão',
        description:
          'Restaura tema, tipografia, espaçamento e recursos da AURA Inclusive para os padrões seguros da plataforma.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        response: {
          200: userPreferencesResponseSchema,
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

      const preferences = await preferencesService.resetPreferences(request.authUser.id);

      return reply.status(200).send({ preferences });
    }
  );
}
