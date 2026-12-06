import type { UserRole } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  avatarName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthenticatedSession {
  id: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt: Date;
}

export interface CreateSessionResult {
  session: AuthenticatedSession;
  sessionToken: string;
  csrfToken: string;
}

export interface ValidatedSessionResult {
  session: AuthenticatedSession;
  user: AuthenticatedUser;
}
