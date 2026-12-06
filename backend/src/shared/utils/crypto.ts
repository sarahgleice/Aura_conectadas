import crypto from 'node:crypto';
import argon2 from 'argon2';

const ARGON2_OPTIONS: argon2.HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

let cachedDummyHashPromise: Promise<string> | null = null;

async function getDummyArgon2Hash(): Promise<string> {
  if (!cachedDummyHashPromise) {
    cachedDummyHashPromise = argon2.hash('aura-constant-time-dummy-secret', ARGON2_OPTIONS);
  }

  return cachedDummyHashPromise;
}

/**
 * Gera o hash Argon2id de uma senha em texto puro.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

/**
 * Verifica uma senha contra um hash Argon2id armazenado.
 */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/**
 * Executa uma verificação Argon2id fictícia para mitigar enumeração por tempo de resposta.
 */
export async function verifyDummyArgon2(secret: string): Promise<void> {
  const dummyHash = await getDummyArgon2Hash();
  try {
    await argon2.verify(dummyHash, secret);
  } catch {
    // Ignora resultado; o objetivo é manter custo computacional equivalente.
  }
}

/**
 * Gera uma chave pessoal de recuperação criptograficamente aleatória (128 bits de entropia).
 */
export function generateRecoveryKey(): string {
  const hex = crypto.randomBytes(16).toString('hex').toUpperCase();
  const groups = hex.match(/.{1,4}/g) ?? [];
  return `AURA-${groups.join('-')}`;
}

/**
 * Normaliza a chave de recuperação para comparação consistente.
 */
export function normalizeRecoveryKey(key: string): string {
  return key.trim().toUpperCase();
}

/**
 * Gera o hash Argon2id da chave de recuperação normalizada.
 */
export async function hashRecoveryKey(key: string): Promise<string> {
  return argon2.hash(normalizeRecoveryKey(key), ARGON2_OPTIONS);
}

/**
 * Verifica se a chave de recuperação informada corresponde ao hash armazenado.
 */
export async function verifyRecoveryKey(hash: string, key: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, normalizeRecoveryKey(key));
  } catch {
    return false;
  }
}

/**
 * Gera token aleatório de sessão com 256 bits de entropia.
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Gera token CSRF aleatório com 256 bits de entropia.
 */
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Calcula o hash SHA-256 hexadecimal do token de sessão para persistência.
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Compara duas strings em tempo constante para evitar ataques de temporização.
 */
export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');

  if (bufA.length !== bufB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}
