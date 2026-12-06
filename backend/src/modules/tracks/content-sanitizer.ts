import { BadRequestError } from '../../shared/errors/app-error.js';

/**
 * Remove tags HTML, payloads de scripts e URIs perigosas de textos editoriais ou de curadoria.
 * Mantém acentuação e pontuação natural em português.
 */
export function sanitizeEditorialText(value: string): string {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

export function sanitizeOptionalEditorialText(value?: string | null): string | null {
  if (value === undefined || value === null) return null;
  const cleaned = sanitizeEditorialText(value);
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeStringArray(items?: string[] | null): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => sanitizeEditorialText(item))
    .filter((item) => item.length > 0);
}

/**
 * Valida URLs externas permitindo exclusivamente protocolos seguros http/https e host válido.
 */
export function validateExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestError('A URL externa informada é inválida.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new BadRequestError('Apenas URLs com protocolo http:// ou https:// são permitidas.');
  }

  if (!parsed.hostname || parsed.hostname.length < 3) {
    throw new BadRequestError('A URL externa deve apontar para um domínio válido.');
  }

  return parsed.toString();
}
