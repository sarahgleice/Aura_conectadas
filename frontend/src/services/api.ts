const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly issues?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    statusCode: number,
    issues?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.issues = issues;
  }
}

function readCookie(name: string): string | null {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const cookie of cookies) {
    const eqIndex = cookie.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = cookie.slice(0, eqIndex);
    if (key === name) {
      return decodeURIComponent(cookie.slice(eqIndex + 1));
    }
  }
  return null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = readCookie('aura_csrf');
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor da AURA. Verifique se o backend está em execução.',
      0
    );
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? ((await response.json()) as Record<string, unknown>) : null;

  if (!response.ok) {
    const fallbackMessage =
      !payload && response.status >= 500
        ? 'O servidor da AURA está indisponível no momento. Verifique se o backend está em execução.'
        : 'Não foi possível concluir a solicitação. Tente novamente.';
    const message = (payload?.message as string | undefined) ?? fallbackMessage;
    const issues = payload?.issues as Array<{ path: string; message: string }> | undefined;
    throw new ApiError(message, response.status, issues);
  }

  return payload as T;
}
