import { ServiceUnavailableError } from '../../../shared/errors/app-error.js';
import type {
  AIProvider,
  AIProviderGenerateInput,
  AIProviderGenerateOutput,
  AIProviderSituationInput,
  AIProviderSituationOutput,
} from './ai-provider.types.js';
import { extractJsonObject, fetchJsonWithRetry } from './retry.js';

export interface GeminiProviderConfig {
  apiKey?: string;
  model: string;
  timeoutMs: number;
  maxRetries: number;
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

interface GeminiAnalysisPayload {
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

function splitBase64FromDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([a-z0-9/+.-]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match?.[1] || !match[2]) {
    return null;
  }
  return { mimeType: match[1], data: match[2] };
}

/**
 * Adaptador real para Google Gemini (texto conversacional e visão multimodal).
 */
export class GeminiAIProvider implements AIProvider {
  public readonly name = 'google-gemini-provider';
  public readonly mode = 'live' as const;
  public readonly model: string;

  private readonly apiKey: string | undefined;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;

  constructor(config: GeminiProviderConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.timeoutMs = config.timeoutMs;
    this.maxRetries = config.maxRetries;
  }

  isAvailable(): boolean {
    return typeof this.apiKey === 'string' && this.apiKey.trim().length > 0;
  }

  private endpointUrl(): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;
  }

  async generateReply(input: AIProviderGenerateInput): Promise<AIProviderGenerateOutput> {
    if (!this.isAvailable()) {
      throw new ServiceUnavailableError(
        'O provedor de inteligência artificial está temporariamente indisponível.'
      );
    }

    const systemParts = [input.systemInstructions];
    if (input.knowledgeContext) {
      systemParts.push(input.knowledgeContext);
    }
    if (input.situationAnalysis && input.situationAnalysis.signals.length > 0) {
      systemParts.push(
        `Sinais contextuais prévios: ${input.situationAnalysis.signals
          .map((s) => `${s.label} (${s.whyItMatters})`)
          .join('; ')}.`
      );
    }
    if (input.matchedThreatPatterns && input.matchedThreatPatterns.length > 0) {
      systemParts.push(
        `Padrões corroborados na base autorizada: ${input.matchedThreatPatterns
          .map((t) => t.summary)
          .join('; ')}.`
      );
    }
    systemParts.push(
      'Responda em português brasileiro claro e acolhedor, sem repetir perguntas já respondidas no histórico, sem declarar culpabilidade e citando apenas slugs/canais reais da base.'
    );

    type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };
    const contents: Array<{ role: string; parts: GeminiPart[] }> = input.history.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const currentParts: GeminiPart[] = [{ text: input.userMessage }];
    if (input.attachment) {
      const inline = splitBase64FromDataUrl(input.attachment.dataUrl);
      if (inline) {
        currentParts.push({ inlineData: inline });
      }
    }
    contents.push({ role: 'user', parts: currentParts });

    const payload = await fetchJsonWithRetry<GeminiGenerateContentResponse>({
      url: this.endpointUrl(),
      timeoutMs: this.timeoutMs,
      maxRetries: this.maxRetries,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey!,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemParts.join('\n\n') }],
          },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 2048,
          },
        }),
      },
    });

    const replyText = payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!replyText) {
      throw new ServiceUnavailableError(
        'O provedor de inteligência artificial não retornou uma resposta válida.'
      );
    }

    return {
      replyText,
      structuredGuidance: {
        summary: replyText.split('\n')[0] ?? replyText,
        immediateActions: input.situationAnalysis?.practicalActions ?? [],
        reflectionQuestions: [],
        safetyNotes: [
          'Resposta gerada por IA com finalidade educativa e preventiva; não substitui autoridades competentes e não afirma culpabilidade.',
        ],
        officialChannels:
          input.urgency.level === 'urgent'
            ? [
                '190 — Polícia Militar (emergência física)',
                '180 — Central de Atendimento à Mulher',
                'DEAM ou Delegacia de Crimes Cibernéticos',
              ]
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

    const prompt = [
      'Você é o motor contextual multimodal das Lombadas de Segurança da AURA.',
      'Avalie o relato (e a imagem anexa, se presente) de forma indicativa e preventiva.',
      'Regras obrigatórias:',
      '1) Nunca afirme que alguém é criminoso ou agressor nem que uma situação sem sinais é garantidamente segura.',
      '2) Não presuma que uma captura de tela seja completa ou autêntica; informe limitações quando não for legível.',
      '3) Escolha recommendedPillSlugs EXCLUSIVAMENTE dentre os slugs listados na BASE REAL DA AURA.',
      '4) Responda estritamente em JSON válido no formato:',
      '{"aiSummary":"string","imageInterpretation":"string ou null","additionalSignals":[{"code":"string","label":"string","whyItMatters":"string"}],"suggestedCategoryCodes":["string"],"practicalActions":["string"],"recommendedPillSlugs":["string"],"attentionLevelHint":"low|moderate|high|urgent","recommendProtectionCenter":true}',
      '',
      input.knowledgeContext,
      '',
      `Relato da usuária: ${input.situationText || '(usuária enviou apenas imagem)'}`,
    ].join('\n');

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
      { text: prompt },
    ];
    if (input.attachment) {
      const inline = splitBase64FromDataUrl(input.attachment.dataUrl);
      if (inline) {
        parts.push({ inlineData: inline });
      }
    }

    const payload = await fetchJsonWithRetry<GeminiGenerateContentResponse>({
      url: this.endpointUrl(),
      timeoutMs: this.timeoutMs,
      maxRetries: this.maxRetries,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey!,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
          },
        }),
      },
    });

    const rawText = payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();

    const parsed = rawText ? extractJsonObject<GeminiAnalysisPayload>(rawText) : null;
    if (!parsed || !parsed.aiSummary) {
      throw new ServiceUnavailableError(
        'Não foi possível interpretar o retorno estruturado do provedor de IA.'
      );
    }

    const allowedSlugs = new Set(input.availablePillSlugs);
    const validSlugs = (parsed.recommendedPillSlugs ?? []).filter((s) => allowedSlugs.has(s));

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
      recommendedPillSlugs: validSlugs.slice(0, 3),
      attentionLevelHint: parsed.attentionLevelHint ?? input.deterministicBaseline.attentionLevel,
      recommendProtectionCenter: Boolean(parsed.recommendProtectionCenter),
      providerName: this.name,
      model: this.model,
    };
  }
}
