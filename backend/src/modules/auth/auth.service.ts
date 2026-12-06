import { Prisma, type PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../../shared/errors/app-error.js';
import {
  generateRecoveryKey,
  hashPassword,
  hashRecoveryKey,
  normalizeRecoveryKey,
  verifyDummyArgon2,
  verifyPassword,
  verifyRecoveryKey,
} from '../../shared/utils/crypto.js';
import type { SessionsService } from '../sessions/sessions.service.js';
import type {
  LoginInput,
  LoginResult,
  PublicUser,
  RecoveryInput,
  RegisterInput,
  RegisterResult,
} from './auth.types.js';

export interface AuthServiceDeps {
  prisma: PrismaClient;
  sessionsService: SessionsService;
}

export interface AuthService {
  register(input: RegisterInput): Promise<RegisterResult>;
  login(input: LoginInput): Promise<LoginResult>;
  logout(sessionId: string): Promise<void>;
  recoverPassword(input: RecoveryInput): Promise<void>;
}

function toPublicUser(user: {
  id: string;
  avatarName: string;
  role: 'participant' | 'analyst' | 'admin';
  createdAt: Date;
}): PublicUser {
  return {
    id: user.id,
    avatarName: user.avatarName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Cria o serviço de autenticação, cadastro, sessão e recuperação de conta.
 */
export function createAuthService(deps: AuthServiceDeps): AuthService {
  const { prisma, sessionsService } = deps;

  return {
    async register(input: RegisterInput): Promise<RegisterResult> {
      const existing = await prisma.user.findUnique({
        where: { avatarName: input.avatarName },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictError('Nome de avatar já está em uso.');
      }

      const passwordHash = await hashPassword(input.password);
      const recoveryKey = generateRecoveryKey();
      const recoveryKeyHash = await hashRecoveryKey(recoveryKey);

      let createdUser: PublicUser;
      try {
        const user = await prisma.user.create({
          data: {
            avatarName: input.avatarName,
            passwordHash,
            recoveryKeyHash,
          },
          select: {
            id: true,
            avatarName: true,
            role: true,
            createdAt: true,
          },
        });
        createdUser = toPublicUser(user);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictError('Nome de avatar já está em uso.');
        }
        throw error;
      }

      const { session, sessionToken, csrfToken } = await sessionsService.createSession(
        createdUser.id
      );

      return {
        user: createdUser,
        recoveryKey,
        sessionToken,
        csrfToken,
        expiresAt: session.expiresAt,
      };
    },

    async login(input: LoginInput): Promise<LoginResult> {
      const user = await prisma.user.findUnique({
        where: { avatarName: input.avatarName },
        select: {
          id: true,
          avatarName: true,
          role: true,
          passwordHash: true,
          createdAt: true,
        },
      });

      if (!user) {
        await verifyDummyArgon2(input.password);
        throw new UnauthorizedError('Credenciais inválidas.');
      }

      const isPasswordValid = await verifyPassword(user.passwordHash, input.password);
      if (!isPasswordValid) {
        throw new UnauthorizedError('Credenciais inválidas.');
      }

      const { session, sessionToken, csrfToken } = await sessionsService.createSession(user.id);

      return {
        user: toPublicUser(user),
        sessionToken,
        csrfToken,
        expiresAt: session.expiresAt,
      };
    },

    async logout(sessionId: string): Promise<void> {
      await sessionsService.revokeSession(sessionId);
    },

    async recoverPassword(input: RecoveryInput): Promise<void> {
      if (input.newPassword.trim().toUpperCase() === normalizeRecoveryKey(input.recoveryKey)) {
        throw new BadRequestError('A nova senha não pode ser igual à chave de recuperação.');
      }

      const user = await prisma.user.findUnique({
        where: { avatarName: input.avatarName },
        select: {
          id: true,
          recoveryKeyHash: true,
        },
      });

      if (!user) {
        await verifyDummyArgon2(input.recoveryKey);
        throw new UnauthorizedError('Não foi possível validar os dados de recuperação.');
      }

      const isKeyValid = await verifyRecoveryKey(user.recoveryKeyHash, input.recoveryKey);
      if (!isKeyValid) {
        throw new UnauthorizedError('Não foi possível validar os dados de recuperação.');
      }

      const newPasswordHash = await hashPassword(input.newPassword);

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { passwordHash: newPasswordHash },
        });

        await sessionsService.revokeAllUserSessions(user.id, tx);
      });
    },
  };
}
