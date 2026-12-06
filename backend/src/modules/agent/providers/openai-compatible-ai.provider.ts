import { ServiceUnavailableError } from '../../../shared/errors/app-error.js';
import type {
  AIProvider,
  AIProviderGenerateInput,
  AIProviderGenerateOutput,
  AIProviderSituationInput,
  AIProviderSituationOutput,
} from './ai-provider.types.js';
import { extractJsonObject, fetchJsonWithRetry } from './retry.js';

export interface OpenAICompatibleProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model: string;
  timeoutMs: number;
  maxRetries?: number;
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

interface OpenAISituationPayload {
  aiSummary?: string;
  imageInterpretation?: string | null;
  additionalSignals?: Array<{
    code?: string;
    label?: string;
    whyItMatters?: string;
  }>;
  suggestedCategoryCodes?: string[];
  practicalActions?: string[];
  recommendedPillSlugs?: string[];
  attentionLevelHint?: 'low' | 'moderate' | 'high' | 'urgent';
  recommendProtectionCenter?: boolean;
}

/**
 * Adaptador real para APIs compatíveis com Chat Completions, com suporte a texto, visão multimodal e grounding.
 */
export class OpenAICompatibleAIProvider implements AIProvider {
  public readonly name = 'openai-compatible-provider';
  public readonly mode = 'live' as const;
  public readonly model: string;

  private readonly apiKey: string | undefined;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;

  constructor(config: OpenAICompatibleProviderConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.model = config.model;
    this.timeoutMs = config.timeoutMs;
    this.maxRetries = config.maxRetries ?? 1;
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

    const contextualNotes: string[] = [];
    if (input.knowledgeContext) {
      contextualNotes.push(input.knowledgeContext);
    }
    if (input.situationAnalysis && input.situationAnalysis.signals.length > 0) {
      contextualNotes.push(
        `Sinais contextuais detectados previamente: ${input.situationAnalysis.signals
          .map((s) => `${s.label} (${s.whyItMatters})`)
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
        ? `${input.systemInstructions}\n\n${contextualNotes.join('\n\n')}`
        : input.systemInstructions;

    const payload = await fetchJsonWithRetry<ChatCompletionResponse>({
      url: `${this.baseUrl}/chat/completions`,
      timeoutMs: this.timeoutMs,
      maxRetries: this.maxRetries,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.35,
          max_tokens: 900,
          messages: [
            { role: 'system', content: systemContent },
            ...input.history.map((msg) => ({
              role: msg.role,
              content: msg.content,
            })),
            { role: 'user', content: userContent },
          ],
        }),
      },
    });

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
        safetyNotes: [
          'Resposta gerada por IA com finalidade educativa e preventiva; não substitui autoridades competentes e não afirma culpabilidade.',
        ],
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
  }

  async analyzeSituation(input: AIProviderSituationInput): Promise<AIProviderSituationOutput> {
    if (!this.isAvailable()) {
      throw new ServiceUnavailableError(
        'O provedor de inteligência artificial está temporariamente indisponível.'
      );
    }

    const systemPrompt = [
      'Você é o analisador contextual multimodal das Lombadas de Segurança da AURA.',
      'Responda exclusivamente em JSON válido com os campos: aiSummary, imageInterpretation, additionalSignals, suggestedCategoryCodes, practicalActions, recommendedPillSlugs, attentionLevelHint, recommendProtectionCenter.',
      'Use apenas recommendedPillSlugs existentes na BASE REAL DA AURA.',
      input.knowledgeContext,
    ].join('\n\n');

    const userContent = input.attachment
      ? [
          {
            type: 'text',
            text: `Relato da usuária: ${input.situationText || '(apenas imagem enviada)'}`,
          },
          { type: 'image_url', image_url: { url: input.attachment.dataUrl } },
        ]
      : `Relato da usuária: ${input.situationText}`;

    const payload = await fetchJsonWithRetry<ChatCompletionResponse>({
      url: `${this.baseUrl}/chat/completions`,
      timeoutMs: this.timeoutMs,
      maxRetries: this.maxRetries,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.2,
          max_tokens: 900,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      },
    });

    const content = payload.choices?.[0]?.message?.content?.trim();
    const parsed = content ? extractJsonObject<OpenAISituationPayload>(content) : null;
    if (!parsed || !parsed.aiSummary) {
      throw new ServiceUnavailableError(
        'Não foi possível interpretar o retorno estruturado do provedor de IA.'
      );
    }

    const allowedSlugs = new Set(input.availablePillSlugs);

    return {
      aiSummary: parsed.aiSummary,
      imageInterpretation: parsed.imageInterpretation ?? null,
      additionalSignals: (parsed.additionalSignals ?? [])
        .filter((s) => s.label && s.whyItMatters)
        .slice(0, 4)
        .map((s, idx) => ({
          code: s.code || `ai_signal_${idx + 1}`,
          label: s.label!,
          whyItMatters: s.whyItMatters!,
        })),
      suggestedCategoryCodes: parsed.suggestedCategoryCodes ?? [],
      practicalActions: (parsed.practicalActions ?? []).slice(0, 5),
      recommendedPillSlugs: (parsed.recommendedPillSlugs ?? [])
        .filter((s) => allowedSlugs.has(s))
        .slice(0, 3),
      attentionLevelHint: parsed.attentionLevelHint ?? input.deterministicBaseline.attentionLevel,
      recommendProtectionCenter: Boolean(parsed.recommendProtectionCenter),
      providerName: this.name,
      model: this.model,
    };
  }
}
