import type {} from '@fastify/cookie';
import type { Prisma, PrismaClient } from '@prisma/client';
import type { FastifyReply } from 'fastify';
import type { Env } from '../../config/env.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import {
  generateCsrfToken,
  generateSessionToken,
  hashSessionToken,
  safeEqualStrings,
} from '../../shared/utils/crypto.js';
import type { CreateSessionResult, ValidatedSessionResult } from './sessions.types.js';

export const MAX_ACTIVE_SESSIONS_PER_USER = 5;

export interface SessionsService {
  createSession(userId: string): Promise<CreateSessionResult>;
  validateSession(rawToken: string): Promise<ValidatedSessionResult>;
  revokeSession(sessionId: string): Promise<void>;
  revokeAllUserSessions(userId: string, client?: Prisma.TransactionClient): Promise<void>;
}

/**
 * Cria o serviço responsável pelo ciclo de vida das sessões autenticadas.
 */
export function createSessionsService(prisma: PrismaClient, env: Env): SessionsService {
  return {
    async createSession(userId: string): Promise<CreateSessionResult> {
      const sessionToken = generateSessionToken();
      const csrfToken = generateCsrfToken();
      const tokenHash = hashSessionToken(sessionToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

      const session = await prisma.$transaction(async (tx) => {
        await tx.session.deleteMany({
          where: {
            userId,
            expiresAt: { lte: now },
          },
        });

        const activeSessions = await tx.session.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
        });

        if (activeSessions.length >= MAX_ACTIVE_SESSIONS_PER_USER) {
          const idsToRemove = activeSessions
            .slice(MAX_ACTIVE_SESSIONS_PER_USER - 1)
            .map((item) => item.id);

          if (idsToRemove.length > 0) {
            await tx.session.deleteMany({
              where: {
                id: { in: idsToRemove },
              },
            });
          }
        }

        return tx.session.create({
          data: {
            userId,
            tokenHash,
            expiresAt,
            lastUsedAt: now,
          },
          select: {
            id: true,
            userId: true,
            expiresAt: true,
            createdAt: true,
            lastUsedAt: true,
          },
        });
      });

      return {
        session,
        sessionToken,
        csrfToken,
      };
    },

    async validateSession(rawToken: string): Promise<ValidatedSessionResult> {
      if (!rawToken || rawToken.trim().length === 0) {
        throw new UnauthorizedError('Sessão não informada.');
      }

      const tokenHash = hashSessionToken(rawToken);
      const record = await prisma.session.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: {
              id: true,
              avatarName: true,
              role: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });

      if (!record || !safeEqualStrings(record.tokenHash, tokenHash)) {
        throw new UnauthorizedError('Sessão inválida.');
      }

      const now = new Date();
      if (record.expiresAt <= now) {
        await prisma.session.deleteMany({
          where: { id: record.id },
        });
        throw new UnauthorizedError('Sessão expirada.');
      }

      const updated = await prisma.session.update({
        where: { id: record.id },
        data: { lastUsedAt: now },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          createdAt: true,
          lastUsedAt: true,
        },
      });

      return {
        session: updated,
        user: record.user,
      };
    },

    async revokeSession(sessionId: string): Promise<void> {
      await prisma.session.deleteMany({
        where: { id: sessionId },
      });
    },

    async revokeAllUserSessions(
      userId: string,
      client: Prisma.TransactionClient = prisma
    ): Promise<void> {
      await client.session.deleteMany({
        where: { userId },
      });
    },
  };
}

/**
 * Define os cookies de sessão (HttpOnly) e CSRF na resposta HTTP.
 */
export function setSessionCookies(
  reply: FastifyReply,
  env: Env,
  sessionToken: string,
  csrfToken: string,
  expiresAt: Date
): void {
  reply.setCookie(env.SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    expires: expiresAt,
  });

  reply.setCookie(env.CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    expires: expiresAt,
  });
}

/**
 * Remove os cookies de sessão e CSRF na resposta HTTP.
 */
export function clearSessionCookies(reply: FastifyReply, env: Env): void {
  reply.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });

  reply.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });
}
