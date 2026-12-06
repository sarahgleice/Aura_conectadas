import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  errorResponseSchema,
  generateReminderBodySchema,
  generateReminderResponseSchema,
  markReminderViewedResponseSchema,
  reminderLogIdParamsSchema,
  remindersOverviewResponseSchema,
  updateReminderPreferencesBodySchema,
  updateReminderPreferencesResponseSchema,
} from './reminders.schema.js';
import type { RemindersService } from './reminders.service.js';

export interface RegisterRemindersRoutesOptions {
  remindersService: RemindersService;
  authMiddlewares: AuthMiddlewares;
}

/**
 * Registra as rotas do módulo de Lembretes programados e histórico interno.
 */
export async function registerRemindersRoutes(
  app: FastifyInstance,
  options: RegisterRemindersRoutesOptions
): Promise<void> {
  const { remindersService, authMiddlewares } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/reminders/overview',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Reminders'],
        summary: 'Consulta preferências de horários/períodos e histórico interno de lembretes',
        security: [{ cookieAuth: [] }],
        response: {
          200: remindersOverviewResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const overview = await remindersService.getOverview(request.authUser.id);
      return reply.status(200).send(overview);
    }
  );

  typedApp.put(
    '/reminders/preferences',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Reminders'],
        summary: 'Atualiza períodos, horários, frequência e horário silencioso dos lembretes',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: updateReminderPreferencesBodySchema,
        response: {
          200: updateReminderPreferencesResponseSchema,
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

      const preferences = await remindersService.updatePreferences(
        request.authUser.id,
        request.body
      );
      return reply.status(200).send({
        preferences,
        message: 'Preferências de lembretes salvas com sucesso.',
      });
    }
  );

  typedApp.post(
    '/reminders/generate',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Reminders'],
        summary: 'Dispara um lembrete interno pré-cadastrado para demonstração imediata no dashboard',
        security: [{ cookieAuth: [], csrfToken: [] }],
        body: generateReminderBodySchema,
        response: {
          201: generateReminderResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const reminder = await remindersService.generateInternalReminder(
        request.authUser.id,
        request.body.period
      );
      return reply.status(201).send({
        reminder,
        message: 'Lembrete interno registrado no seu histórico e sinalizado no Dashboard.',
      });
    }
  );

  typedApp.patch(
    '/reminders/logs/:logId/view',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Reminders'],
        summary: 'Marca um lembrete interno como visualizado',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: reminderLogIdParamsSchema,
        response: {
          200: markReminderViewedResponseSchema,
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

      const reminder = await remindersService.markAsViewed(
        request.authUser.id,
        request.params.logId
      );
      return reply.status(200).send({ reminder });
    }
  );
}
