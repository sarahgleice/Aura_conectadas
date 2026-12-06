import type { UserRole } from '@prisma/client';

export interface PublicUser {
  id: string;
  avatarName: string;
  role: UserRole;
  createdAt: Date;
}

export interface RegisterInput {
  avatarName: string;
  password: string;
}

export interface RegisterResult {
  user: PublicUser;
  recoveryKey: string;
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
}

export interface LoginInput {
  avatarName: string;
  password: string;
}

export interface LoginResult {
  user: PublicUser;
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
}

export interface RecoveryInput {
  avatarName: string;
  recoveryKey: string;
  newPassword: string;
}
