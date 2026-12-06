import type { FastifyServerOptions } from 'fastify';
import type { Env } from '../../config/env.js';

export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.newPassword',
  '*.passwordHash',
  '*.recoveryKey',
  '*.recoveryKeyHash',
  '*.token',
  '*.sessionToken',
  '*.tokenHash',
  '*.csrfToken',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.apiKey',
  '*.aiApiKey',
  '*.AI_API_KEY',
  '*.geminiApiKey',
  '*.GEMINI_API_KEY',
  '*.content',
  '*.message',
  '*.messages',
  '*.userMessage',
  '*.assistantMessage',
  '*.reply',
  '*.dataBase64',
  '*.situationText',
];

/**
 * Cria a configuração do logger estruturado com redação de dados sensíveis.
 */
export function createLoggerOptions(env: Env): FastifyServerOptions['logger'] {
  return {
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    redact: {
      paths: REDACTED_PATHS,
      censor: '[REDACTED]',
    },
  };
}
