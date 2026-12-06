import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import { dashboardResponseSchema, errorResponseSchema } from './dashboard.schema.js';
import type { DashboardService } from './dashboard.service.js';

export interface RegisterDashboardRoutesOptions {
  dashboardService: DashboardService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra o endpoint centralizado de resumo do Dashboard da usuária autenticada.
 */
export async function registerDashboardRoutes(
  app: FastifyInstance,
  options: RegisterDashboardRoutesOptions
): Promise<void> {
  const { dashboardService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/dashboard',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Dashboard'],
        summary: 'Retorna o resumo consolidado do Dashboard da usuária autenticada',
        description:
          'Consolida perfil básico, preferências da AURA Inclusive, progresso atual (zerado enquanto os módulos de aprendizagem não forem implementados) e status real dos módulos da plataforma.',
        security: [{ cookieAuth: [] }],
        response: {
          200: dashboardResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const dashboard = await dashboardService.getDashboard(request.authUser.id);

      return reply.status(200).send(dashboard);
    }
  );
}
