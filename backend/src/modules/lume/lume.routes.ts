import type {} from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from '../../config/env.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import {
  achievementsResponseSchema,
  certificateCodeParamsSchema,
  certificatesListResponseSchema,
  challengeIdParamsSchema,
  completeLessonResponseSchema,
  errorResponseSchema,
  historyResponseSchema,
  lessonIdParamsSchema,
  listTracksResponseSchema,
  lumeLessonDetailResponseSchema,
  lumeTrackDetailResponseSchema,
  progressResponseSchema,
  publicCertificateValidationResponseSchema,
  startLessonResponseSchema,
  submitChallengeBodySchema,
  submitChallengeResponseSchema,
  trackIdParamsSchema,
} from './lume.schema.js';
import type { LumeService } from './lume.service.js';

export interface RegisterLumeRoutesOptions {
  lumeService: LumeService;
  authMiddlewares: AuthMiddlewares;
  env: Env;
}

/**
 * Registra as rotas do motor de aprendizagem LUME.
 */
export async function registerLumeRoutes(
  app: FastifyInstance,
  options: RegisterLumeRoutesOptions
): Promise<void> {
  const { lumeService, authMiddlewares, env } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.get(
    '/lume/tracks',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Lista as trilhas de aprendizagem publicadas no LUME',
        description:
          'Retorna as trilhas publicadas com contagem de lições, evolução percentual da usuária autenticada e status de certificação.',
        security: [{ cookieAuth: [] }],
        response: {
          200: listTracksResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const tracks = await lumeService.listTracks(request.authUser.id);
      return reply.status(200).send({ tracks });
    }
  );

  typedApp.get(
    '/lume/tracks/:trackId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta os detalhes de uma trilha e seus módulos',
        description:
          'Retorna os módulos e lições publicados da trilha junto com o progresso individual da usuária.',
        security: [{ cookieAuth: [] }],
        params: trackIdParamsSchema,
        response: {
          200: lumeTrackDetailResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const track = await lumeService.getTrackById(request.authUser.id, request.params.trackId);
      return reply.status(200).send({ track });
    }
  );

  typedApp.get(
    '/lume/lessons/:lessonId',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta detalhes, conteúdo educativo e desafios de uma lição',
        description:
          'Retorna o conteúdo publicado da lição e as alternativas de desafios sem expor respostas recomendadas ou feedback antes da submissão.',
        security: [{ cookieAuth: [] }],
        params: lessonIdParamsSchema,
        response: {
          200: lumeLessonDetailResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const lesson = await lumeService.getLessonById(request.authUser.id, request.params.lessonId);
      return reply.status(200).send({ lesson });
    }
  );

  typedApp.post(
    '/lume/lessons/:lessonId/start',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['LUME'],
        summary: 'Inicia uma lição publicada',
        description:
          'Registra o início da lição para a usuária autenticada sem conceder pontos ou medalhas antecipadamente.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: lessonIdParamsSchema,
        response: {
          200: startLessonResponseSchema,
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

      const result = await lumeService.startLesson(request.authUser.id, request.params.lessonId);
      return reply.status(200).send(result);
    }
  );

  typedApp.post(
    '/lume/lessons/:lessonId/complete',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['LUME'],
        summary: 'Conclui uma lição sem desafio interativo obrigatório',
        description:
          'Registra a conclusão da lição, credita pontuação sem duplicidade, avalia medalhas e emite certificado se a trilha for completada.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: lessonIdParamsSchema,
        response: {
          200: completeLessonResponseSchema,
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

      const result = await lumeService.completeLesson(
        request.authUser.id,
        request.params.lessonId
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.post(
    '/lume/challenges/:challengeId/submit',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['LUME'],
        summary: 'Envia uma decisão em um desafio do LUME',
        description:
          'Avalia a escolha no backend, registra o histórico da tentativa, retorna feedback educativo estruturado, atualiza pontos sem duplicidade e verifica medalhas e certificados.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        params: challengeIdParamsSchema,
        body: submitChallengeBodySchema,
        response: {
          200: submitChallengeResponseSchema,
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

      const result = await lumeService.submitChallenge(
        request.authUser.id,
        request.params.challengeId,
        request.body.selectedOptionId
      );
      return reply.status(200).send(result);
    }
  );

  typedApp.get(
    '/lume/progress',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta o progresso individual consolidado no LUME',
        security: [{ cookieAuth: [] }],
        response: {
          200: progressResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const progress = await lumeService.getProgress(request.authUser.id);
      return reply.status(200).send({ progress });
    }
  );

  typedApp.get(
    '/lume/history',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta o histórico de tentativas e extrato de pontos no LUME',
        security: [{ cookieAuth: [] }],
        response: {
          200: historyResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const history = await lumeService.getHistory(request.authUser.id);
      return reply.status(200).send(history);
    }
  );

  typedApp.get(
    '/lume/achievements',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta medalhas disponíveis e conquistadas no LUME',
        security: [{ cookieAuth: [] }],
        response: {
          200: achievementsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const achievements = await lumeService.getAchievements(request.authUser.id);
      return reply.status(200).send({ achievements });
    }
  );

  typedApp.get(
    '/lume/certificates',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['LUME'],
        summary: 'Consulta os certificados emitidos para a usuária autenticada',
        security: [{ cookieAuth: [] }],
        response: {
          200: certificatesListResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      const certificates = await lumeService.getCertificates(request.authUser.id);
      return reply.status(200).send({ certificates });
    }
  );

  typedApp.get(
    '/lume/certificates/validate/:code',
    {
      config: {
        rateLimit: {
          max: env.AUTH_RATE_LIMIT_MAX,
          timeWindow: env.AUTH_RATE_LIMIT_TIME_WINDOW,
        },
      },
      schema: {
        tags: ['LUME'],
        summary: 'Valida publicamente um certificado do LUME pelo código',
        description:
          'Endpoint público protegido por rate limit para confirmar autenticidade de um certificado pelo código sem expor UUID ou dados pessoais.',
        params: certificateCodeParamsSchema,
        response: {
          200: publicCertificateValidationResponseSchema,
          400: errorResponseSchema,
          404: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const validation = await lumeService.validateCertificateByCode(request.params.code);
      return reply.status(200).send(validation);
    }
  );
}
