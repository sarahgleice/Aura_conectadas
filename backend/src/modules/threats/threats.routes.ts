import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  createCorrelationBodySchema,
  createCorrelationResponseSchema,
  createRadarItemBodySchema,
  errorResponseSchema,
  indicatorIdParamsSchema,
  listIndicatorsQuerySchema,
  listIndicatorsResponseSchema,
  radarIdParamsSchema,
  radarListQuerySchema,
  submitThreatReportBodySchema,
  submitThreatReportResponseSchema,
  threatAuditListResponseSchema,
  threatOverviewResponseSchema,
  threatRadarDetailResponseSchema,
  threatRadarListResponseSchema,
  updateIndicatorResponseSchema,
  updateIndicatorStatusBodySchema,
  updateRadarItemBodySchema,
} from './threats.schema.js';
import type { ThreatsService } from './threats.service.js';

export interface RegisterThreatsRoutesOptions {
  threatsService: ThreatsService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas da Inteligência de Ameaças (base restrita) e do Radar de Ameaças.
 */
export async function registerThreatsRoutes(
  app: FastifyInstance,
  options: RegisterThreatsRoutesOptions
): Promise<void> {
  const { threatsService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();
  const analystOrAdmin = authMiddlewares.requireRole(['analyst', 'admin']);

  // === RADAR DE AMEAÇAS ===
  typedApp.get(
    '/threats/radar',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['ThreatRadar'],
        summary: 'Lista ameaças digitais do Radar com filtros e busca',
        security: [{ cookieAuth: [] }],
        querystring: radarListQuerySchema,
        response: {
          200: threatRadarListResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await threatsService.listRadarItems(request.query);
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/threats/radar/:radarId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['ThreatRadar'],
        summary: 'Consulta detalhes de uma ameaça no Radar',
        security: [{ cookieAuth: [] }],
        params: radarIdParamsSchema,
        response: {
          200: threatRadarDetailResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const item = await threatsService.getRadarItem(request.params.radarId);
      return reply.status(200).send({ item });
    }
  );

  typedApp.post(
    '/threats/radar',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, analystOrAdmin],
      schema: {
        tags: ['ThreatRadar'],
        summary: 'Cadastra novo alerta no Radar de Ameaças (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createRadarItemBodySchema,
        response: {
          201: threatRadarDetailResponseSchema,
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

      const item = await threatsService.createRadarItem(
        { id: request.authUser.id, role: request.authUser.role },
        request.body
      );
      return reply.status(201).send({ item });
    }
  );

  typedApp.patch(
    '/threats/radar/:radarId',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, analystOrAdmin],
      schema: {
        tags: ['ThreatRadar'],
        summary: 'Atualiza item do Radar de Ameaças (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: radarIdParamsSchema,
        body: updateRadarItemBodySchema,
        response: {
          200: threatRadarDetailResponseSchema,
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

      const item = await threatsService.updateRadarItem(
        { id: request.authUser.id, role: request.authUser.role },
        request.params.radarId,
        request.body
      );
      return reply.status(200).send({ item });
    }
  );

  // === INTELIGÊNCIA DE AMEAÇAS (BASE RESTRITA) ===
  typedApp.get(
    '/threats/intelligence/overview',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Resumo sanitizado de campanhas e padrões corroborados conforme perfil de acesso',
        security: [{ cookieAuth: [] }],
        response: {
          200: threatOverviewResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const overview = await threatsService.getIntelligenceOverview(request.authUser.role);
      return reply.status(200).send(overview);
    }
  );

  typedApp.post(
    '/threats/intelligence/reports',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Registra ocorrência sanitizada para análise (status inicial: reportado)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: submitThreatReportBodySchema,
        response: {
          201: submitThreatReportResponseSchema,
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

      const indicator = await threatsService.submitThreatReport(
        { id: request.authUser.id, role: request.authUser.role },
        request.body
      );
      return reply.status(201).send({
        message:
          'Ocorrência registrada com dados pessoais removidos e status inicial "reportado" para análise responsável.',
        indicator,
      });
    }
  );

  typedApp.get(
    '/threats/intelligence/indicators',
    {
      preHandler: [authMiddlewares.requireAuth, analystOrAdmin],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Consulta base restrita de indicadores de ameaça (restrito a analista/admin)',
        security: [{ cookieAuth: [] }],
        querystring: listIndicatorsQuerySchema,
        response: {
          200: listIndicatorsResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const indicators = await threatsService.listRestrictedIndicators(
        { id: request.authUser.id, role: request.authUser.role },
        request.query
      );
      return reply.status(200).send({ indicators });
    }
  );

  typedApp.patch(
    '/threats/intelligence/indicators/:indicatorId/status',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, analystOrAdmin],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Atualiza status de verificação de indicador (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: indicatorIdParamsSchema,
        body: updateIndicatorStatusBodySchema,
        response: {
          200: updateIndicatorResponseSchema,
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

      const indicator = await threatsService.updateIndicatorStatus(
        { id: request.authUser.id, role: request.authUser.role },
        request.params.indicatorId,
        request.body
      );
      return reply.status(200).send({ indicator });
    }
  );

  typedApp.post(
    '/threats/intelligence/correlations',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf, analystOrAdmin],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Registra correlação entre dois indicadores (restrito a analista/admin)',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: createCorrelationBodySchema,
        response: {
          201: createCorrelationResponseSchema,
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

      const relation = await threatsService.createCorrelation(
        { id: request.authUser.id, role: request.authUser.role },
        request.body
      );
      return reply.status(201).send({ relation });
    }
  );

  typedApp.get(
    '/threats/intelligence/audit',
    {
      preHandler: [authMiddlewares.requireAuth, analystOrAdmin],
      schema: {
        tags: ['ThreatIntelligence'],
        summary: 'Consulta trilha de auditoria da base de ameaças (restrito a analista/admin)',
        security: [{ cookieAuth: [] }],
        response: {
          200: threatAuditListResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      const logs = await threatsService.listAuditLogs();
      return reply.status(200).send({ logs });
    }
  );
}
