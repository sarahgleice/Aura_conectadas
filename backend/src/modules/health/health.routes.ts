import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { createHealthService } from './health.service.js';

export interface RegisterHealthRoutesOptions {
  checkDatabase: () => Promise<boolean>;
}

const livenessResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('aura-api'),
});

const readinessOkResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('aura-api'),
  database: z.literal('connected'),
});

const readinessUnavailableResponseSchema = z.object({
  status: z.literal('unavailable'),
  service: z.literal('aura-api'),
  database: z.literal('unavailable'),
});

/**
 * Registra os endpoints de verificação de saúde e prontidão da API.
 */
export async function registerHealthRoutes(
  app: FastifyInstance,
  options: RegisterHealthRoutesOptions
): Promise<void> {
  const healthService = createHealthService({
    checkDatabase: options.checkDatabase,
  });

  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Verifica se o servidor está ativo',
        description: 'Retorna o status operacional básico da API AURA.',
        response: {
          200: livenessResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send(healthService.getLiveness());
    }
  );

  typedApp.get(
    '/health/ready',
    {
      schema: {
        tags: ['Health'],
        summary: 'Verifica se o servidor e o PostgreSQL estão prontos',
        description:
          'Executa verificação de conectividade com o PostgreSQL sem expor detalhes internos.',
        response: {
          200: readinessOkResponseSchema,
          503: readinessUnavailableResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      const readiness = await healthService.getReadiness();
      const statusCode = readiness.ready ? 200 : 503;

      return reply.status(statusCode).send(readiness.body);
    }
  );
}
