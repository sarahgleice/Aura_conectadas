import type { Prisma, PrismaClient } from '@prisma/client';
import {
  AppError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
} from '../../shared/errors/app-error.js';
import type { PreferencesService } from '../preferences/preferences.service.js';
import {
  assessMessageUrgency,
  buildAgentSystemInstructions,
  detectPromptInjection,
} from './agent.safety.js';
import type {
  AgentConversationSummary,
  AgentExecutionMetadata,
  AgentMessageItem,
  AgentModuleAvailability,
  RecommendedKnowledgePill,
  RecommendedLumeLesson,
  SendMessageAttachmentInput,
  SendMessageResult,
  UrgencyAssessment,
} from './agent.types.js';
import {
  buildAuraKnowledgeContext,
  matchTracksByPillCategories,
} from './knowledge-grounding.js';
import { maskPersonalDataForExternalAI } from './privacy-sanitizer.js';
import type { AIProvider } from './providers/ai-provider.types.js';
import { SIMULATION_NOTICE, SimulatedAIProvider } from './providers/simulated-ai.provider.js';
import {
  analyzeSituationContext,
  DEMO_SAFETY_SCENARIOS,
  findCorroboratedThreatMatches,
  validateImageAttachment,
  type DemoSafetyScenario,
  type SituationAnalysisResult,
} from './situation-analyzer.js';

const MAX_CONTEXT_MESSAGES = 12;

export interface AgentServiceDeps {
  prisma: PrismaClient;
  preferencesService: PreferencesService;
  aiProvider: AIProvider;
}

export interface AgentService {
  createConversation(userId: string, title?: string): Promise<AgentConversationSummary>;
  listConversations(userId: string): Promise<AgentConversationSummary[]>;
  getConversation(
    userId: string,
    conversationId: string
  ): Promise<{ conversation: AgentConversationSummary; messages: AgentMessageItem[] }>;
  sendMessage(
    userId: string,
    conversationId: string,
    content: string,
    attachment?: SendMessageAttachmentInput,
    options?: { allowExternalAi?: boolean }
  ): Promise<SendMessageResult>;
  closeConversation(userId: string, conversationId: string): Promise<AgentConversationSummary>;
  deleteConversation(userId: string, conversationId: string): Promise<void>;
  countUserConversations(userId: string): Promise<number>;
  getModuleAvailability(): AgentModuleAvailability;
  getDemoScenarios(): DemoSafetyScenario[];
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const LUME_TOPIC_MATCHERS: Array<{
  pattern: RegExp;
  slugs: string[];
  reason: string;
}> = [
  {
    pattern: /\b(codigo|autenticacao|2fa|verificacao|senha|senhas)\b/,
    slugs: ['autonomia-senhas-e-mfa', 'protecao-desafio-entre-linhas'],
    reason: 'Aborda proteção de senhas, códigos de verificação e prevenção contra pedidos suspeitos.',
  },
  {
    pattern: /\b(phishing|link|sms|banco|atualizacao|apk)\b/,
    slugs: ['protecao-missao-seguranca-conta', 'autonomia-desafio-decisao-sob-pressao'],
    reason: 'Ajuda a identificar links suspeitos, mensagens alarmistas e downloads fora de lojas oficiais.',
  },
  {
    pattern: /\b(manipulacao|segredo|afastar|intimidade|engenharia social|emocional)\b/,
    slugs: ['protecao-sinais-engenharia-social', 'protecao-desafio-entre-linhas'],
    reason: 'Explora sinais de engenharia social, urgência emocional e análise de contexto.',
  },
  {
    pattern: /\b(golpe|dinheiro|deposito|taxa|renda|emprego|vaga)\b/,
    slugs: ['inteligencia-tecnologia-e-renda', 'inteligencia-desafio-proposta-renda'],
    reason: 'Apresenta critérios para avaliar propostas digitais de renda e pedidos de pagamento prévio.',
  },
  {
    pattern: /\b(acessibilidade|leitor de tela|contraste|teclado|privacidade)\b/,
    slugs: ['autonomia-acessibilidade-assistiva', 'autonomia-privacidade-redes'],
    reason: 'Explica configurações de privacidade e recursos de acessibilidade digital.',
  },
];

async function findRelevantLumeLessons(
  prisma: PrismaClient,
  message: string,
  urgency: UrgencyAssessment
): Promise<RecommendedLumeLesson[]> {
  if (urgency.level === 'urgent') {
    return [];
  }

  const normalized = normalizeText(message);
  const candidateSlugs = new Map<string, string>();

  for (const matcher of LUME_TOPIC_MATCHERS) {
    if (matcher.pattern.test(normalized)) {
      for (const slug of matcher.slugs) {
        if (!candidateSlugs.has(slug)) {
          candidateSlugs.set(slug, matcher.reason);
        }
      }
    }
  }

  if (candidateSlugs.size === 0) {
    return [];
  }

  const lessons = await prisma.lumeLesson.findMany({
    where: {
      slug: { in: Array.from(candidateSlugs.keys()) },
      status: 'published',
      module: {
        status: 'published',
        track: { status: 'published' },
      },
    },
    take: 2,
    select: {
      id: true,
      slug: true,
      title: true,
      module: {
        select: {
          track: {
            select: { title: true },
          },
        },
      },
    },
  });

  return lessons.map((lesson) => ({
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    trackTitle: lesson.module.track.title,
    reason: candidateSlugs.get(lesson.slug) ?? 'Conteúdo educativo relacionado ao tema.',
  }));
}

async function findRecommendedKnowledgePills(
  prisma: PrismaClient,
  analysis: SituationAnalysisResult,
  urgency: UrgencyAssessment
): Promise<RecommendedKnowledgePill[]> {
  if (analysis.signals.length === 0 && urgency.level === 'routine') {
    return [];
  }

  const slugs = analysis.recommendedPillSlugs;
  if (slugs.length === 0) {
    return [];
  }

  const pills = await prisma.knowledgePill.findMany({
    where: {
      slug: { in: slugs },
      status: 'published',
    },
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
    },
  });

  const reasonBySignal =
    analysis.signals[0]?.label ??
    'Conteúdo prático da AURA alinhado aos sinais identificados na situação.';

  return pills.map((pill) => ({
    id: pill.id,
    slug: pill.slug,
    title: pill.title,
    category: pill.category,
    reason: reasonBySignal,
  }));
}

function mapConversationSummary(record: {
  id: string;
  title: string;
  status: 'active' | 'closed';
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { messages: number };
}): AgentConversationSummary {
  return {
    id: record.id,
    title: record.title,
    status: record.status,
    closedAt: record.closedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    messagesCount: record._count.messages,
  };
}

function mapMessageItem(record: {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  urgencyLevel: 'routine' | 'attention' | 'urgent';
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
}): AgentMessageItem {
  return {
    id: record.id,
    conversationId: record.conversationId,
    role: record.role,
    content: record.content,
    urgencyLevel: record.urgencyLevel,
    metadata: record.metadata as unknown as AgentExecutionMetadata | null,
    createdAt: record.createdAt,
  };
}

/**
 * Cria o serviço conversacional da Mentoria AURA com IA generativa configurável,
 * grounding no LUME/Central, sanitização de PII e consentimento explícito.
 */
export function createAgentService(deps: AgentServiceDeps): AgentService {
  const { prisma, preferencesService, aiProvider } = deps;
  const localFallbackProvider = new SimulatedAIProvider('aura-simulated-v1');

  return {
    async createConversation(userId: string, title?: string): Promise<AgentConversationSummary> {
      const conversation = await prisma.agentConversation.create({
        data: {
          userId,
          title: title?.trim() || 'Conversa com a AURA',
        },
        select: {
          id: true,
          title: true,
          status: true,
          closedAt: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { messages: true } },
        },
      });

      return mapConversationSummary(conversation);
    },

    async listConversations(userId: string): Promise<AgentConversationSummary[]> {
      const conversations = await prisma.agentConversation.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          status: true,
          closedAt: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { messages: true } },
        },
      });

      return conversations.map(mapConversationSummary);
    },

    async getConversation(userId: string, conversationId: string) {
      const conversation = await prisma.agentConversation.findFirst({
        where: { id: conversationId, userId },
        select: {
          id: true,
          title: true,
          status: true,
          closedAt: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { messages: true } },
          messages: {
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              conversationId: true,
              role: true,
              content: true,
              urgencyLevel: true,
              metadata: true,
              createdAt: true,
            },
          },
        },
      });

      if (!conversation) {
        throw new NotFoundError('Conversa não encontrada.');
      }

      return {
        conversation: mapConversationSummary(conversation),
        messages: conversation.messages.map(mapMessageItem),
      };
    },

    async sendMessage(
      userId: string,
      conversationId: string,
      content: string,
      attachment?: SendMessageAttachmentInput,
      options?: { allowExternalAi?: boolean }
    ): Promise<SendMessageResult> {
      const conversation = await prisma.agentConversation.findFirst({
        where: { id: conversationId, userId },
        select: {
          id: true,
          title: true,
          status: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError('Conversa não encontrada.');
      }

      if (conversation.status === 'closed') {
        throw new ConflictError('Esta conversa já foi encerrada e não aceita novas mensagens.');
      }

      const validatedAttachment = attachment ? validateImageAttachment(attachment) : null;

      const [preferences, recentMessages, behavioralConsent, grounding] = await Promise.all([
        preferencesService.getOrCreatePreferences(userId),
        prisma.agentMessage.findMany({
          where: { conversationId },
          orderBy: { createdAt: 'desc' },
          take: MAX_CONTEXT_MESSAGES,
          select: {
            role: true,
            content: true,
          },
        }),
        prisma.behavioralConsent.findUnique({
          where: { userId },
          select: {
            consented: true,
            trackAgentInteractions: true,
          },
        }),
        buildAuraKnowledgeContext(prisma, userId),
      ]);

      const history = [...recentMessages].reverse();
      const baseUrgency = assessMessageUrgency(content);
      const promptInjectionDetected = detectPromptInjection(content);
      const situationAnalysis = analyzeSituationContext({
        text: content,
        hasAttachment: Boolean(validatedAttachment),
      });

      const urgency: UrgencyAssessment =
        baseUrgency.level === 'routine' && situationAnalysis.signals.length > 0
          ? {
              level: situationAnalysis.attentionLevel === 'urgent' ? 'urgent' : 'attention',
              signals: situationAnalysis.signals.map((s) => s.code),
              disclaimer: baseUrgency.disclaimer,
            }
          : baseUrgency;

      const [recommendedLessons, baseRecommendedPills, matchedThreatPatterns] = await Promise.all([
        findRelevantLumeLessons(prisma, content, urgency),
        findRecommendedKnowledgePills(prisma, situationAnalysis, urgency),
        findCorroboratedThreatMatches(prisma, content),
      ]);

      const systemInstructions = buildAgentSystemInstructions({ preferences, urgency });

      const useExternalLive =
        aiProvider.mode === 'live' && options?.allowExternalAi !== false;
      const skippedByConsent =
        aiProvider.mode === 'live' && options?.allowExternalAi === false;

      let maskedFieldsCount = 0;
      let providerOutput;
      try {
        if (skippedByConsent) {
          providerOutput = await localFallbackProvider.generateReply({
            systemInstructions,
            history,
            userMessage: content,
            preferences,
            urgency,
            promptInjectionDetected,
            recommendedLessons,
            recommendedPills: baseRecommendedPills,
            situationAnalysis,
            matchedThreatPatterns,
            attachment: validatedAttachment,
            knowledgeContext: grounding.promptBlock,
          });
        } else if (useExternalLive) {
          const sanitizedUser = maskPersonalDataForExternalAI(content);
          maskedFieldsCount = sanitizedUser.maskedFieldsCount;
          const sanitizedHistory = history.map((msg) => ({
            role: msg.role,
            content: maskPersonalDataForExternalAI(msg.content).maskedText,
          }));

          providerOutput = await aiProvider.generateReply({
            systemInstructions,
            history: sanitizedHistory,
            userMessage: sanitizedUser.maskedText,
            preferences,
            urgency,
            promptInjectionDetected,
            recommendedLessons,
            recommendedPills: baseRecommendedPills,
            situationAnalysis,
            matchedThreatPatterns,
            attachment: validatedAttachment,
            knowledgeContext: grounding.promptBlock,
          });
        } else {
          providerOutput = await aiProvider.generateReply({
            systemInstructions,
            history,
            userMessage: content,
            preferences,
            urgency,
            promptInjectionDetected,
            recommendedLessons,
            recommendedPills: baseRecommendedPills,
            situationAnalysis,
            matchedThreatPatterns,
            attachment: validatedAttachment,
            knowledgeContext: grounding.promptBlock,
          });
        }
      } catch (error) {
        if (error instanceof AppError) {
          throw error;
        }
        throw new ServiceUnavailableError(
          'O serviço do Agente AURA está temporariamente indisponível.'
        );
      }

      // Garante que qualquer slug de pílula citado pelo LLM seja resolvido contra o banco real (zero alucinação)
      const recommendedPillsMap = new Map(baseRecommendedPills.map((p) => [p.slug, p]));
      for (const [slug, pillRef] of grounding.pillsBySlug.entries()) {
        if (providerOutput.replyText.includes(slug) && !recommendedPillsMap.has(slug)) {
          recommendedPillsMap.set(slug, {
            ...pillRef,
            reason: 'Recomendada com base no diálogo e no seu contexto no LUME.',
          });
        }
      }
      const recommendedPills = Array.from(recommendedPillsMap.values()).slice(0, 3);
      const recommendedTracks =
        urgency.level !== 'urgent' && recommendedPills.length > 0
          ? matchTracksByPillCategories(
              grounding.availableTracks,
              recommendedPills.map((p) => p.category)
            )
          : [];

      const canRecordBehavioral =
        Boolean(behavioralConsent?.consented && behavioralConsent.trackAgentInteractions) &&
        situationAnalysis.signals.length > 0 &&
        !promptInjectionDetected;

      const storedUserContent = validatedAttachment
        ? `${content}\n[Anexo de imagem validado: ${validatedAttachment.meta.fileName}]`
        : content;

      const assistantMetadata: AgentExecutionMetadata = {
        ...providerOutput.metadata,
        urgency,
        promptInjectionDetected,
        recommendedLessons,
        recommendedPills,
        recommendedTracks,
        identifiedSignals: situationAnalysis.signals,
        matchedThreatPatterns,
        attachmentMeta: validatedAttachment?.meta ?? null,
        behavioralRecorded: canRecordBehavioral,
        externalAiSkippedByConsent: skippedByConsent,
        maskedFieldsCount,
        sourcesUsed: grounding.sourcesUsed,
        situationAnalysis,
        structuredGuidance: providerOutput.structuredGuidance,
      };

      const saved = await prisma.$transaction(async (tx) => {
        const userMessage = await tx.agentMessage.create({
          data: {
            conversationId,
            role: 'user',
            content: storedUserContent,
            urgencyLevel: urgency.level,
          },
          select: {
            id: true,
            conversationId: true,
            role: true,
            content: true,
            urgencyLevel: true,
            metadata: true,
            createdAt: true,
          },
        });

        const assistantMessage = await tx.agentMessage.create({
          data: {
            conversationId,
            role: 'assistant',
            content: providerOutput.replyText,
            urgencyLevel: urgency.level,
            metadata: assistantMetadata as unknown as Prisma.InputJsonValue,
          },
          select: {
            id: true,
            conversationId: true,
            role: true,
            content: true,
            urgencyLevel: true,
            metadata: true,
            createdAt: true,
          },
        });

        if (canRecordBehavioral && situationAnalysis.signals[0]) {
          const primarySignal = situationAnalysis.signals[0];
          await tx.behavioralEvent.create({
            data: {
              userId,
              sourceType: 'agent_interaction',
              sourceRefId: assistantMessage.id,
              patternCode: primarySignal.patternCode,
              severity: situationAnalysis.attentionLevel,
              contextSummary: `${primarySignal.label} (registrado mediante consentimento ativo em diálogo com o Agente AURA).`,
              evidenceNotes: {
                signalCodes: situationAnalysis.signals.map((s) => s.code),
                hadAttachment: Boolean(validatedAttachment),
              } as Prisma.InputJsonValue,
              isDemo: false,
            },
          });
        }

        const updatedConversation = await tx.agentConversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
          select: {
            id: true,
            title: true,
            status: true,
            closedAt: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { messages: true } },
          },
        });

        return {
          conversation: mapConversationSummary(updatedConversation),
          userMessage: mapMessageItem(userMessage),
          assistantMessage: mapMessageItem(assistantMessage),
        };
      });

      return saved;
    },

    async closeConversation(userId: string, conversationId: string) {
      const existing = await prisma.agentConversation.findFirst({
        where: { id: conversationId, userId },
        select: { id: true, closedAt: true },
      });

      if (!existing) {
        throw new NotFoundError('Conversa não encontrada.');
      }

      const closed = await prisma.agentConversation.update({
        where: { id: existing.id },
        data: {
          status: 'closed',
          closedAt: existing.closedAt ?? new Date(),
        },
        select: {
          id: true,
          title: true,
          status: true,
          closedAt: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { messages: true } },
        },
      });

      return mapConversationSummary(closed);
    },

    async deleteConversation(userId: string, conversationId: string): Promise<void> {
      const deleted = await prisma.agentConversation.deleteMany({
        where: { id: conversationId, userId },
      });

      if (deleted.count === 0) {
        throw new NotFoundError('Conversa não encontrada.');
      }
    },

    async countUserConversations(userId: string): Promise<number> {
      return prisma.agentConversation.count({
        where: { userId },
      });
    },

    getModuleAvailability(): AgentModuleAvailability {
      if (aiProvider.mode === 'simulated') {
        return {
          status: 'in_development',
          providerName: aiProvider.name,
          providerMode: aiProvider.mode,
          model: aiProvider.model ?? 'aura-simulated-v1',
          supportsImageAnalysis: false,
          simulationNotice: SIMULATION_NOTICE,
        };
      }

      return {
        status: aiProvider.isAvailable() ? 'available' : 'unavailable',
        providerName: aiProvider.name,
        providerMode: aiProvider.mode,
        model: aiProvider.model ?? 'external-model',
        supportsImageAnalysis: aiProvider.isAvailable(),
        simulationNotice: null,
      };
    },

    getDemoScenarios(): DemoSafetyScenario[] {
      return DEMO_SAFETY_SCENARIOS;
    },
  };
}
