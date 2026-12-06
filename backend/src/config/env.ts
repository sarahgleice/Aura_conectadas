import 'dotenv/config';
import { z } from 'zod';

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, 'DATABASE_URL é obrigatória.')
    .refine(
      (value) => value.startsWith('postgres://') || value.startsWith('postgresql://'),
      'DATABASE_URL deve utilizar o esquema postgres:// ou postgresql://.'
    ),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:3000'),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_TIME_WINDOW: z.string().trim().min(1).default('1 minute'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  SESSION_COOKIE_NAME: z.string().trim().min(1).default('aura_session'),
  CSRF_COOKIE_NAME: z.string().trim().min(1).default('aura_csrf'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  AUTH_RATE_LIMIT_TIME_WINDOW: z.string().trim().min(1).default('1 minute'),
  AI_PROVIDER: z.enum(['simulated', 'gemini', 'openai_compatible']).default('simulated'),
  AI_API_KEY: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).optional()
  ),
  GEMINI_API_KEY: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).optional()
  ),
  AI_API_BASE_URL: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().url().optional()
  ),
  AI_MODEL: z.string().trim().min(1).default('aura-simulated-v1'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
  AGENT_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  AGENT_RATE_LIMIT_TIME_WINDOW: z.string().trim().min(1).default('1 minute'),
});

const envSchema = rawEnvSchema.transform((data, ctx) => {
  const cookieSecure = data.COOKIE_SECURE ?? data.NODE_ENV === 'production';

  if (data.COOKIE_SAME_SITE === 'none' && !cookieSecure) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['COOKIE_SECURE'],
      message: 'COOKIE_SECURE deve ser true quando COOKIE_SAME_SITE for none.',
    });
    return z.NEVER;
  }

  return {
    ...data,
    COOKIE_SECURE: cookieSecure,
  };
});

export type Env = z.infer<typeof envSchema>;

/**
 * Converte a string de origens CORS separadas por vírgula em uma lista normalizada.
 */
export function parseCorsOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/**
 * Valida e carrega as variáveis de ambiente sem expor valores sensíveis em caso de erro.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');

    throw new Error(`Configuração de ambiente inválida (${details}).`);
  }

  return parsed.data;
}

export const env: Env = loadEnv();
