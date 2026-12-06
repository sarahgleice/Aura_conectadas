import { ServiceUnavailableError } from '../../../shared/errors/app-error.js';

const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

export interface RetryFetchOptions {
  url: string;
  init: RequestInit;
  timeoutMs: number;
  maxRetries: number;
}

/**
 * Executa fetch HTTP com AbortController por tentativa e retry controlado apenas para erros transitórios.
 * Nunca propaga cabeçalhos ou credenciais na mensagem de erro.
 */
export async function fetchJsonWithRetry<T>(options: RetryFetchOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= options.maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const response = await fetch(options.url, {
        ...options.init,
        signal: controller.signal,
      });

      if (!response.ok) {
        if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < options.maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
          continue;
        }

        throw new ServiceUnavailableError(
          'O provedor de inteligência artificial está temporariamente indisponível.'
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if (error instanceof ServiceUnavailableError) {
        throw error;
      }

      if (attempt < options.maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastError instanceof ServiceUnavailableError) {
    throw lastError;
  }

  throw new ServiceUnavailableError(
    'O provedor de inteligência artificial está temporariamente indisponível.'
  );
}

export function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  const candidate = fencedMatch?.[1] ?? trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    return null;
  }

  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
  } catch {
    return null;
  }
}
