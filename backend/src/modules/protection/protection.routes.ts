import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import { errorResponseSchema } from '../auth/auth.schema.js';
import { OFFICIAL_PROTECTION_CHANNELS, PROTECTION_GUIDES } from './protection.data.js';

const protectionResponseSchema = z.object({
  emergencyDisclaimer: z.string(),
  officialChannels: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
      contact: z.string(),
      description: z.string(),
      availability: z.string(),
      whenToUse: z.string(),
    })
  ),
  guides: z.array(
    z.object({
      code: z.string(),
      title: z.string(),
      urgencyTag: z.enum(['urgente', 'preventivo', 'orientacao']),
      summary: z.string(),
      steps: z.array(z.string()),
      whatNotToDo: z.array(z.string()),
    })
  ),
});

export interface RegisterProtectionRoutesOptions {
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas da Central de Ajuda e Proteção com canais oficiais verificáveis.
 */
export async function registerProtectionRoutes(
  app: FastifyInstance,
  options: RegisterProtectionRoutesOptions
): Promise<void> {
  const { authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/protection/guides',
    {
      schema: {
        tags: ['Protection'],
        summary: 'Lista guias práticos de proteção digital e canais oficiais verificáveis (acesso público)',
        response: {
          200: protectionResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send({
        emergencyDisclaimer:
          'A AURA oferece apoio informativo e preventivo, sem substituir serviços policiais, médicos ou jurídicos. Um registro ou orientação na AURA não equivale a Boletim de Ocorrência nem substitui denúncia formal perante autoridades competentes. Em perigo imediato, ligue 190 ou 180.',
        officialChannels: OFFICIAL_PROTECTION_CHANNELS,
        guides: PROTECTION_GUIDES,
      });
    }
  );
}
