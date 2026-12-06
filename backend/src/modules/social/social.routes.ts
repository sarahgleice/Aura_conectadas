import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import { errorResponseSchema, socialOverviewResponseSchema } from './social.schema.js';
import type { SocialService } from './social.service.js';

export interface RegisterSocialRoutesOptions {
  socialService: SocialService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas do painel agregado da Inteligência Social.
 */
export async function registerSocialRoutes(
  app: FastifyInstance,
  options: RegisterSocialRoutesOptions
): Promise<void> {
  const { socialService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/social/overview',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Social'],
        summary: 'Consulta tendências agregadas, dúvidas frequentes e sugestões coletivas sem exposição pessoal',
        security: [{ cookieAuth: [] }],
        response: {
          200: socialOverviewResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      const overview = await socialService.getOverview();
      return reply.status(200).send(overview);
    }
  );
}
