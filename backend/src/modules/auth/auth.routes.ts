import type {} from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from '../../config/env.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import type { AuthMiddlewares } from '../../shared/middlewares/authenticate.js';
import { clearSessionCookies, setSessionCookies } from '../sessions/sessions.service.js';
import {
  errorResponseSchema,
  loginBodySchema,
  loginResponseSchema,
  meResponseSchema,
  messageResponseSchema,
  recoveryBodySchema,
  registerBodySchema,
  registerResponseSchema,
} from './auth.schema.js';
import type { AuthService } from './auth.service.js';

export interface RegisterAuthRoutesOptions {
  authService: AuthService;
  authMiddlewares: AuthMiddlewares;
  env: Env;
}

/**
 * Registra as rotas de identidade e autenticação da AURA.
 */
export async function registerAuthRoutes(
  app: FastifyInstance,
  options: RegisterAuthRoutesOptions
): Promise<void> {
  const { authService, authMiddlewares, env } = options;
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  const authRateLimitConfig = {
    rateLimit: {
      max: env.AUTH_RATE_LIMIT_MAX,
      timeWindow: env.AUTH_RATE_LIMIT_TIME_WINDOW,
    },
  };

  typedApp.post(
    '/auth/register',
    {
      config: authRateLimitConfig,
      schema: {
        tags: ['Auth'],
        summary: 'Cadastra uma nova usuária com avatar único',
        description:
          'Cria a conta usando apenas nome de avatar e senha, emite cookies seguros de sessão e CSRF, e retorna a chave pessoal de recuperação uma única vez.',
        body: registerBodySchema,
        response: {
          201: registerResponseSchema,
          400: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await authService.register(request.body);
      setSessionCookies(reply, env, result.sessionToken, result.csrfToken, result.expiresAt);

      return reply.status(201).send({
        user: result.user,
        recoveryKey: result.recoveryKey,
        message:
          'Guarde sua chave de recuperação em local seguro. Ela não será exibida novamente.',
      });
    }
  );

  typedApp.post(
    '/auth/login',
    {
      config: authRateLimitConfig,
      schema: {
        tags: ['Auth'],
        summary: 'Autentica uma usuária existente',
        description:
          'Valida avatar e senha (com proteção contra força bruta) e emite cookies de sessão HttpOnly e CSRF.',
        body: loginBodySchema,
        response: {
          200: loginResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await authService.login(request.body);
      setSessionCookies(reply, env, result.sessionToken, result.csrfToken, result.expiresAt);

      return reply.status(200).send({
        user: result.user,
      });
    }
  );

  typedApp.post(
    '/auth/logout',
    {
      preHandler: [authMiddlewares.requireAuth, authMiddlewares.requireCsrf],
      schema: {
        tags: ['Auth'],
        summary: 'Encerra a sessão autenticada atual',
        description:
          'Invalida a sessão ativa no banco de dados e remove os cookies de sessão e CSRF.',
        security: [{ cookieAuth: [], csrfToken: [] }],
        response: {
          200: messageResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authSession) {
        throw new UnauthorizedError('Sessão não autenticada.');
      }

      await authService.logout(request.authSession.id);
      clearSessionCookies(reply, env);

      return reply.status(200).send({
        message: 'Sessão encerrada com sucesso.',
      });
    }
  );

  typedApp.get(
    '/auth/me',
    {
      preHandler: [authMiddlewares.requireAuth],
      schema: {
        tags: ['Auth'],
        summary: 'Retorna os dados públicos da usuária autenticada',
        description: 'Identifica a usuária a partir do cookie HttpOnly de sessão ativa.',
        security: [{ cookieAuth: [] }],
        response: {
          200: meResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Usuária não autenticada.');
      }

      return reply.status(200).send({
        user: {
          id: request.authUser.id,
          avatarName: request.authUser.avatarName,
          role: request.authUser.role,
          createdAt: request.authUser.createdAt,
        },
      });
    }
  );

  typedApp.post(
    '/auth/recovery',
    {
      config: authRateLimitConfig,
      schema: {
        tags: ['Auth'],
        summary: 'Redefine a senha utilizando avatar e chave de recuperação',
        description:
          'Valida a chave pessoal de recuperação, atualiza o hash da senha e invalida todas as sessões anteriores da conta.',
        body: recoveryBodySchema,
        response: {
          200: messageResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await authService.recoverPassword(request.body);
      clearSessionCookies(reply, env);

      return reply.status(200).send({
        message: 'Senha redefinida com sucesso. Todas as sessões anteriores foram encerradas.',
      });
    }
  );
}
