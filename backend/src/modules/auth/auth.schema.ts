import { z } from 'zod';

/**
 * Normaliza o nome de avatar para garantir unicidade insensível a maiúsculas/minúsculas.
 */
export function normalizeAvatarName(value: string): string {
  return value.trim().toLowerCase();
}

export const avatarNameSchema = z
  .string()
  .transform((value) => normalizeAvatarName(value))
  .pipe(
    z
      .string()
      .min(3, 'Nome de avatar deve ter ao menos 3 caracteres.')
      .max(30, 'Nome de avatar deve ter no máximo 30 caracteres.')
      .regex(
        /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/,
        'Nome de avatar deve iniciar e terminar com letra ou número e usar apenas letras, números, ".", "_" ou "-".'
      )
  );

export const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres.')
  .max(128, 'A senha deve ter no máximo 128 caracteres.')
  .refine((value) => /[A-Za-z]/.test(value), 'A senha deve conter ao menos uma letra.')
  .refine((value) => /[0-9]/.test(value), 'A senha deve conter ao menos um número.');

export const recoveryKeySchema = z
  .string()
  .trim()
  .min(1, 'Chave de recuperação é obrigatória.')
  .max(128, 'Chave de recuperação inválida.');

export const publicUserSchema = z.object({
  id: z.string().uuid(),
  avatarName: z.string(),
  role: z.enum(['participant', 'analyst', 'admin']),
  createdAt: z.date(),
});

export const errorResponseSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
  issues: z
    .array(
      z.object({
        path: z.string(),
        message: z.string(),
      })
    )
    .optional(),
});

export const registerBodySchema = z
  .object({
    avatarName: avatarNameSchema,
    password: passwordSchema,
  })
  .strict();

export const registerResponseSchema = z.object({
  user: publicUserSchema,
  recoveryKey: z.string(),
  message: z.string(),
});

export const loginBodySchema = z
  .object({
    avatarName: avatarNameSchema,
    password: z.string().min(1, 'Senha é obrigatória.').max(128),
  })
  .strict();

export const loginResponseSchema = z.object({
  user: publicUserSchema,
});

export const meResponseSchema = z.object({
  user: publicUserSchema,
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const recoveryBodySchema = z
  .object({
    avatarName: avatarNameSchema,
    recoveryKey: recoveryKeySchema,
    newPassword: passwordSchema,
  })
  .strict();
