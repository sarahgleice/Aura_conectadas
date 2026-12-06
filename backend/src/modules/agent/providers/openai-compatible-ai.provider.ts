import { ServiceUnavailableError } from '../../../shared/errors/app-error.js';
import type {
  AIProvider,
  AIProviderGenerateInput,
  AIProviderGenerateOutput,
} from './ai-provider.types.js';

export interface OpenAICompatibleProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model: string;
  timeoutMs: number;
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

/**
 * Adaptador real para APIs compatíveis com Chat Completions, com suporte opcional a imagem quando configurado.
 * Nunca envia chaves ao frontend nem expõe segredos internos em falhas.
 */
export class OpenAICompatibleAIProvider implements AIProvider {
  public readonly name = 'openai-compatible-provider';
  public readonly mode = 'live' as const;

  private readonly apiKey: string | undefined;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(config: OpenAICompatibleProviderConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.model = config.model;
    this.timeoutMs = config.timeoutMs;
  }

  isAvailable(): boolean {
    return typeof this.apiKey === 'string' && this.apiKey.trim().length > 0;
  }

  async generateReply(input: AIProviderGenerateInput): Promise<AIProviderGenerateOutput> {
    if (!this.isAvailable()) {
      throw new ServiceUnavailableError(
        'O provedor de inteligência artificial está temporariamente indisponível.'
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    const contextualNotes: string[] = [];
    if (input.situationAnalysis && input.situationAnalysis.signals.length > 0) {
      contextualNotes.push(
        `Sinais contextuais detectados previamente: ${input.situationAnalysis.signals
          .map((s) => s.label)
          .join('; ')}.`
      );
    }
    if (input.matchedThreatPatterns && input.matchedThreatPatterns.length > 0) {
      contextualNotes.push(
        `Padrões corroborados na base autorizada: ${input.matchedThreatPatterns
          .map((t) => t.summary)
          .join('; ')}.`
      );
    }

    const userContent = input.attachment
      ? [
          { type: 'text', text: input.userMessage },
          { type: 'image_url', image_url: { url: input.attachment.dataUrl } },
        ]
      : input.userMessage;

    const systemContent =
      contextualNotes.length > 0
        ? `${input.systemInstructions}\n\nContexto técnico sanitizado:\n${contextualNotes.join('\n')}`
        : input.systemInstructions;

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.4,
          max_tokens: 700,
          messages: [
            { role: 'system', content: systemContent },
            ...input.history.map((msg) => ({
              role: msg.role,
              content: msg.content,
            })),
            { role: 'user', content: userContent },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new ServiceUnavailableError(
          'O provedor de inteligência artificial está temporariamente indisponível.'
        );
      }

      const payload = (await response.json()) as ChatCompletionResponse;
      const content = payload.choices?.[0]?.message?.content?.trim();

      if (!content) {
        throw new ServiceUnavailableError(
          'O provedor de inteligência artificial não retornou uma resposta válida.'
        );
      }

      return {
        replyText: content,
        structuredGuidance: {
          summary: content.split('\n')[0] ?? content,
          immediateActions: input.situationAnalysis?.practicalActions ?? [],
          reflectionQuestions: [],
          safetyNotes:
            input.urgency.level === 'urgent'
              ? ['Em risco imediato, priorize sua segurança e acione canais oficiais (190 / 180).']
              : [],
          officialChannels:
            input.urgency.level === 'urgent'
              ? ['190 — Polícia Militar', '180 — Central de Atendimento à Mulher']
              : [],
          simplifiedLanguageApplied: input.preferences.simplifiedLanguage,
        },
        metadata: {
          providerName: this.name,
          providerMode: this.mode,
          model: this.model,
          isSimulated: false,
          simulationNotice: null,
        },
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableError) {
        throw error;
      }

      throw new ServiceUnavailableError(
        'O provedor de inteligência artificial está temporariamente indisponível.'
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
