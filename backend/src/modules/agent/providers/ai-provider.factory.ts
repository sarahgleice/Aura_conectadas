import type { Env } from '../../../config/env.js';
import type { AIProvider } from './ai-provider.types.js';
import { OpenAICompatibleAIProvider } from './openai-compatible-ai.provider.js';
import { SimulatedAIProvider } from './simulated-ai.provider.js';

/**
 * Seleciona o provedor de IA conforme configuração segura de variáveis de ambiente.
 */
export function createAIProvider(env: Env): AIProvider {
  if (env.AI_PROVIDER === 'openai_compatible') {
    return new OpenAICompatibleAIProvider({
      apiKey: env.AI_API_KEY,
      baseUrl: env.AI_API_BASE_URL,
      model: env.AI_MODEL,
      timeoutMs: env.AI_TIMEOUT_MS,
    });
  }

  return new SimulatedAIProvider(env.AI_MODEL);
}
