import type { FastifyInstance } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import { AppError } from './app-error.js';

interface ValidationIssue {
  path: string;
  message: string;
}

function formatZodIssues(error: {
  validation: Array<{ instancePath?: string; message?: string; params?: { issue?: { path?: Array<string | number>; message?: string } } }>;
}): ValidationIssue[] {
  return error.validation.map((item) => {
    const issuePath = item.params?.issue?.path?.join('.') ?? item.instancePath?.replace(/^\//, '') ?? '';
    const issueMessage = item.params?.issue?.message ?? item.message ?? 'Valor inválido.';

    return {
      path: issuePath || 'body',
      message: issueMessage,
    };
  });
}

/**
 * Registra manipuladores centralizados para rotas inexistentes e erros da aplicação.
 */
export function registerErrorHandlers(app: FastifyInstance): void {
  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send({
      statusCode: 404,
      error: 'Not Found',
      message: 'Rota não encontrada.',
    });
  });

  app.setErrorHandler((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de entrada inválidos.',
        issues: formatZodIssues(error),
      });
    }

    const fastifyError = error as {
      statusCode?: number;
      code?: string;
      validation?: unknown;
    };

    if (Array.isArray(fastifyError.validation)) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de entrada inválidos.',
      });
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        error: error.code,
        message: error.message,
      });
    }

    if (fastifyError.statusCode === 429) {
      return reply.status(429).send({
        statusCode: 429,
        error: 'Too Many Requests',
        message: 'Muitas requisições. Tente novamente em instantes.',
      });
    }

    if (fastifyError.code === 'FST_ERR_CTP_INVALID_JSON_BODY') {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Corpo JSON inválido.',
      });
    }

    request.log.error({ err: error }, 'Unhandled application error');

    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Erro interno do servidor.',
    });
  });
}
