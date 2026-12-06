import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  errorResponseSchema,
  updateProfileBodySchema,
  userProfileDetailsResponseSchema,
  userProfileResponseSchema,
} from './users.schema.js';
import type { UsersService } from './users.service.js';

export interface RegisterUsersRoutesOptions {
  usersService: UsersService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas de perfil da usuária autenticada.
 */
export async function registerUsersRoutes(
  app: FastifyInstance,
  options: RegisterUsersRoutesOptions
): Promise<void> {
  const { usersService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/users/me',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Users'],
        summary: 'Consulta o perfil completo da usuária autenticada',
        description:
          'Retorna UUID, nome de avatar, datas de registro, preferências da AURA Inclusive e resumo básico de progresso sem expor hashes, tokens ou chave de recuperação.',
        security: [{ cookieAuth: [] }],
        response: {
          200: userProfileDetailsResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const profileDetails = await usersService.getProfileDetails(request.authUser.id);

      return reply.status(200).send(profileDetails);
    }
  );

  typedApp.patch(
    '/users/me',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Users'],
        summary: 'Atualiza o nome de avatar da usuária autenticada',
        description:
          'Permite alterar apenas o nome de avatar (único e normalizado), mantendo UUID e senha inalterados.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: updateProfileBodySchema,
        response: {
          200: userProfileResponseSchema,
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

      const user = await usersService.updateAvatarName({
        userId: request.authUser.id,
        avatarName: request.body.avatarName,
      });

      return reply.status(200).send({ user });
    }
  );
}
