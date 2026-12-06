import type { UserRole } from '@prisma/client';
import type {} from '@fastify/cookie';
import type { FastifyRequest, preHandlerHookHandler } from 'fastify';
import { parseCorsOrigins, type Env } from '../../config/env.js';
import type { SessionsService } from '../../modules/sessions/sessions.service.js';
import type {
  AuthenticatedSession,
  AuthenticatedUser,
} from '../../modules/sessions/sessions.types.js';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import { safeEqualStrings } from '../utils/crypto.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthenticatedUser;
    authSession?: AuthenticatedSession;
  }
}

export interface AuthMiddlewareDeps {
  sessionsService: SessionsService;
  env: Env;
}

export interface AuthMiddlewares {
  requireAuth: preHandlerHookHandler;
  requireCsrf: preHandlerHookHandler;
  requireRole: (allowedRoles: UserRole[]) => preHandlerHookHandler;
}

/**
 * Cria os middlewares reutilizáveis de autenticação por cookie de sessão, proteção CSRF e RBAC.
 */
export function createAuthMiddlewares(deps: AuthMiddlewareDeps): AuthMiddlewares {
  const allowedOrigins = parseCorsOrigins(deps.env.CORS_ORIGIN);

  const requireAuth: preHandlerHookHandler = async (request: FastifyRequest) => {
    const rawToken = request.cookies[deps.env.SESSION_COOKIE_NAME];

    if (!rawToken) {
      throw new UnauthorizedError('Autenticação necessária.');
    }

    const { session, user } = await deps.sessionsService.validateSession(rawToken);
    request.authSession = session;
    request.authUser = user;
  };

  const requireCsrf: preHandlerHookHandler = async (request: FastifyRequest) => {
    const originHeader = request.headers.origin;
    if (originHeader && !allowedOrigins.includes('*') && !allowedOrigins.includes(originHeader)) {
      throw new ForbiddenError('Origem da requisição não autorizada.');
    }

    const csrfCookie = request.cookies[deps.env.CSRF_COOKIE_NAME];
    const csrfHeader = request.headers['x-csrf-token'];

    if (
      typeof csrfCookie !== 'string' ||
      csrfCookie.length === 0 ||
      typeof csrfHeader !== 'string' ||
      csrfHeader.length === 0 ||
      !safeEqualStrings(csrfHeader, csrfCookie)
    ) {
      throw new ForbiddenError('Token CSRF inválido ou ausente.');
    }
  };

  const requireRole =
    (allowedRoles: UserRole[]): preHandlerHookHandler =>
    async (request: FastifyRequest) => {
      if (!request.authUser) {
        throw new UnauthorizedError('Autenticação necessária.');
      }

      if (!allowedRoles.includes(request.authUser.role)) {
        throw new ForbiddenError(
          'Acesso restrito. Seu perfil não possui permissão para esta operação.'
        );
      }
    };

  return {
    requireAuth,
    requireCsrf,
    requireRole,
  };
}
