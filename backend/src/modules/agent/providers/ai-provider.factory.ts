import type { Env } from '../../../config/env.js';
import type { AIProvider } from './ai-provider.types.js';
import { GeminiAIProvider } from './gemini-ai.provider.js';
import { OpenAICompatibleAIProvider } from './openai-compatible-ai.provider.js';
import { SimulatedAIProvider } from './simulated-ai.provider.js';

/**
 * Seleciona o provedor de IA conforme configuração segura de variáveis de ambiente.
 */
export function createAIProvider(env: Env): AIProvider {
  if (env.AI_PROVIDER === 'gemini') {
    const model = env.AI_MODEL === 'aura-simulated-v1' ? 'gemini-2.5-flash' : env.AI_MODEL;
    return new GeminiAIProvider({
      apiKey: env.GEMINI_API_KEY ?? env.AI_API_KEY,
      model,
      timeoutMs: env.AI_TIMEOUT_MS,
      maxRetries: env.AI_MAX_RETRIES,
    });
  }

  if (env.AI_PROVIDER === 'openai_compatible') {
    const model = env.AI_MODEL === 'aura-simulated-v1' ? 'gpt-4o-mini' : env.AI_MODEL;
    return new OpenAICompatibleAIProvider({
      apiKey: env.AI_API_KEY,
      baseUrl: env.AI_API_BASE_URL,
      model,
      timeoutMs: env.AI_TIMEOUT_MS,
      maxRetries: env.AI_MAX_RETRIES,
    });
  }

  return new SimulatedAIProvider(env.AI_MODEL);
}
