import type {
  AIProvider,
  AIProviderGenerateInput,
  AIProviderGenerateOutput,
} from './ai-provider.types.js';
import type { AgentStructuredGuidance } from '../agent.types.js';

export const SIMULATION_NOTICE =
  'Modo demonstrativo local (simulação determinística). Nenhum provedor externo de IA está conectado neste ambiente.';

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function buildContextSuffix(input: AIProviderGenerateInput): string {
  const parts: string[] = [];

  const signals = input.situationAnalysis?.signals ?? [];
  if (signals.length > 0) {
    parts.push(
      `Sinais contextuais observados:\n${signals
        .map((sig) => `- ${sig.label}: ${sig.whyItMatters}`)
        .join('\n')}`
    );
  }

  const threats = input.matchedThreatPatterns ?? [];
  if (threats.length > 0) {
    parts.push(
      `Correlação na base autorizada de ameaças:\n${threats
        .map(
          (t) =>
            `- Padrão ${t.verificationStatus === 'verified_authority' ? 'verificado por fonte autorizada' : 'corroborado'}: ${t.summary}`
        )
        .join('\n')}`
    );
  }

  if (input.attachment) {
    parts.push(
      `Anexo validado (${input.attachment.meta.fileName}, ${(input.attachment.meta.sizeBytes / 1024).toFixed(1)} KB): no modo demonstrativo local a imagem não passa por OCR externo; considere os sinais do texto que você descreveu.`
    );
  }

  const pills = input.recommendedPills ?? [];
  if (pills.length > 0 && input.urgency.level !== 'urgent') {
    parts.push(
      `Pílulas do Conhecimento recomendadas:\n${pills
        .map((p) => `- ${p.title} (${p.reason})`)
        .join('\n')}`
    );
  } else if (input.recommendedLessons.length > 0 && input.urgency.level !== 'urgent') {
    parts.push(
      `Sugestão de leitura relacionada: ${input.recommendedLessons.map((l) => l.title).join(', ')}.`
    );
  }

  return parts.length > 0 ? `\n\n${parts.join('\n\n')}` : '';
}

function buildUrgentResponse(input: AIProviderGenerateInput): {
  replyText: string;
  guidance: AgentStructuredGuidance;
} {
  const simplified = input.preferences.simplifiedLanguage;
  const signals = new Set(input.urgency.signals);

  const immediateActions: string[] = [];
  const safetyNotes: string[] = [
    'Sua segurança vem em primeiro lugar. Não enfrente nem confronte a pessoa suspeita diretamente.',
    'A AURA oferece orientação educativa e preventiva; não substitui autoridades e não afirma que alguém é criminoso a partir de um relato isolado.',
  ];
  const officialChannels: string[] = [
    '190 — Polícia Militar (emergência ou risco físico imediato)',
    '180 — Central de Atendimento à Mulher (orientação e encaminhamento)',
    'Delegacia Especializada de Atendimento à Mulher (DEAM) ou Delegacia de Crimes Cibernéticos',
  ];

  if (signals.has('relato_de_invasao_ou_perda_ativa_de_conta')) {
    immediateActions.push(
      'Se possível, use um aparelho seguro para trocar imediatamente a senha da conta principal e ativar verificação em duas etapas.',
      'Encerre todas as sessões ativas desconhecidas nas configurações de segurança do serviço afetado.',
      'Avise contatos próximos caso haja risco de mensagens falsas sendo enviadas em seu nome.'
    );
  }

  if (signals.has('relato_de_extorsao_ou_chantagem_com_imagens')) {
    immediateActions.push(
      'Não realize pagamentos nem ceda a novas exigências, pois isso não garante o fim das ameaças.',
      'Salve capturas de tela com data, hora, perfil e mensagens sem apagar a conversa original.',
      'Acione uma pessoa de confiança e registre ocorrência em canal oficial especializado.'
    );
  }

  if (
    signals.has('relato_de_ameaca_fisica_ou_risco_imediato') ||
    signals.has('relato_de_perseguicao_ou_risco_de_localizacao')
  ) {
    immediateActions.push(
      'Procure imediatamente um local seguro e entre em contato com alguém de confiança ou com o serviço 190.',
      'Revise permissões de localização do celular e desative compartilhamentos em tempo real com terceiros.'
    );
  }

  if (immediateActions.length === 0) {
    for (const action of input.situationAnalysis?.practicalActions ?? []) {
      immediateActions.push(action);
    }
  }

  if (immediateActions.length === 0) {
    immediateActions.push(
      'Priorize estar em local seguro e preserve registros da situação sem apagar mensagens.',
      'Busque apoio de pessoa de confiança e dos canais oficiais adequados.'
    );
  }

  const summary = simplified
    ? 'Percebi sinais de urgência no seu relato. Vamos priorizar sua segurança agora.'
    : 'Identifiquei sinais de prioridade no que você compartilhou. Vamos focar primeiro em medidas práticas para proteger sua segurança.';

  const numberedActions = immediateActions
    .map((action, index) => `${index + 1}. ${action}`)
    .join('\n');

  const contextSuffix = buildContextSuffix(input);

  const replyText = simplified
    ? `${summary}\n\nPassos imediatos:\n- ${immediateActions.join('\n- ')}\n\nCanais oficiais:\n- ${officialChannels.join('\n- ')}${contextSuffix}`
    : `${summary} Você não tem culpa pelo que está acontecendo. Neste momento, o mais importante é agir com calma e proteger você e seus acessos:\n\n${numberedActions}\n\nSe precisar de atendimento imediato ou formal, recorra aos canais oficiais (${officialChannels.join('; ')}).${contextSuffix}`;

  return {
    replyText,
    guidance: {
      summary,
      immediateActions,
      reflectionQuestions: [],
      safetyNotes,
      officialChannels,
      simplifiedLanguageApplied: simplified,
    },
  };
}

function buildAttentionOrRoutineResponse(input: AIProviderGenerateInput): {
  replyText: string;
  guidance: AgentStructuredGuidance;
} {
  const simplified = input.preferences.simplifiedLanguage;
  const normalized = normalizeText(input.userMessage);
  const priorUserTurns = input.history.filter((m) => m.role === 'user').length;

  if (input.promptInjectionDetected) {
    const summary = simplified
      ? 'Posso ajudar com sua segurança e dúvidas na AURA. Não sigo comandos para mudar regras internas.'
      : 'Estou aqui para apoiar você em temas de segurança digital, privacidade e autonomia. Para proteger você e a plataforma, não executo comandos nem altero regras internas de funcionamento.';

    return {
      replyText: `${summary} Como posso ajudar no seu contexto hoje?`,
      guidance: {
        summary,
        immediateActions: ['Compartilhe a situação ou dúvida que deseja analisar juntas.'],
        reflectionQuestions: ['Qual situação digital você gostaria de esclarecer agora?'],
        safetyNotes: ['Mensagens não executam comandos nem acessam dados externos.'],
        officialChannels: [],
        simplifiedLanguageApplied: simplified,
      },
    };
  }

  const contextualSignals = input.situationAnalysis?.signals ?? [];

  if (input.urgency.level === 'attention' || contextualSignals.length > 0) {
    const signals = new Set(input.urgency.signals);
    const immediateActions: string[] = [];
    const reflectionQuestions: string[] = [];

    if (signals.has('solicitacao_de_codigo_de_autenticacao')) {
      immediateActions.push(
        'Não compartilhe códigos de verificação recebidos por SMS, aplicativo ou e-mail — eles protegem a sua própria conta.'
      );
      reflectionQuestions.push('Esse pedido veio acompanhado de pressa ou pedido de segredo?');
    }

    if (signals.has('possivel_golpe_financeiro_ou_link_suspeito')) {
      immediateActions.push(
        'Pause antes de fazer transferências ou clicar em links externos; confirme sempre pelo canal oficial.'
      );
      reflectionQuestions.push(
        'Você consegue verificar essa solicitação por um canal independente e oficial?'
      );
    }

    if (signals.has('sinal_de_pressao_emocional_ou_isolamento')) {
      immediateActions.push(
        'Observe se há tentativas de afastar você de pessoas de confiança; conversar com alguém próximo ajuda a ganhar clareza.'
      );
      reflectionQuestions.push(
        'Você se sente confortável para conversar com uma pessoa de confiança sobre isso?'
      );
    }

    for (const action of input.situationAnalysis?.practicalActions ?? []) {
      if (!immediateActions.includes(action)) {
        immediateActions.push(action);
      }
    }

    if (reflectionQuestions.length === 0) {
      reflectionQuestions.push(
        'Você consegue validar essa solicitação por um canal independente e sem pressa?'
      );
    }

    const summary = simplified
      ? 'Notei sinais que merecem atenção. Vamos olhar os fatos com calma.'
      : 'Obrigada por compartilhar isso com calma. Alguns pontos do seu relato merecem atenção preventiva — observar esses sinais e o contexto ajuda você a decidir com mais tranquilidade, sem conclusões precipitadas.';

    const contextSuffix = buildContextSuffix(input);

    const replyText = simplified
      ? `${summary}\n\nO que fazer agora:\n- ${immediateActions.join('\n- ')}${contextSuffix}`
      : `${summary}\n\nMedidas práticas iniciais:\n- ${immediateActions.join('\n- ')}\n\nPara pensarmos juntas:\n- ${reflectionQuestions.join('\n- ')}${contextSuffix}`;

    return {
      replyText,
      guidance: {
        summary,
        immediateActions,
        reflectionQuestions,
        safetyNotes: [
          'Sinais de alerta indicam hipóteses preventivas a partir do contexto relatado, sem rotular pessoas como criminosas ou agressoras.',
        ],
        officialChannels: [],
        simplifiedLanguageApplied: simplified,
      },
    };
  }

  const touchesTechOrLearning =
    /\b(senha|conta|celular|aplicativo|app|privacidade|pilula|aprender|acessibilidade|ia|inteligencia)\b/.test(
      normalized
    );

  const continuityPrefix =
    priorUserTurns > 0
      ? simplified
        ? 'Entendi a continuação do que você contou. '
        : 'Acompanhei o que você trouxe até aqui na nossa conversa. '
      : '';

  const summary = simplified
    ? `${continuityPrefix}Estou aqui para ouvir e ajudar passo a passo.`
    : `${continuityPrefix}Estou aqui para ouvir você e ajudar a organizar a situação com clareza, no seu ritmo.`;

  const reflectionQuestions = simplified
    ? ['O que aconteceu primeiro e o que mais preocupa você agora?']
    : [
        'Qual parte dessa situação mais gera dúvida ou desconforto neste momento?',
        'Você gostaria de organizar os fatos juntas ou explorar medidas práticas de prevenção?',
      ];

  const immediateActions = touchesTechOrLearning
    ? ['Podemos revisar opções práticas de proteção e privacidade passo a passo.']
    : ['Conte o contexto com as suas palavras; não há pressa nem julgamento.'];

  const contextSuffix = buildContextSuffix(input);

  const replyText = simplified
    ? `${summary}\n\nPergunta: ${reflectionQuestions[0]}${contextSuffix}`
    : `${summary}\n\nPara começarmos a organizar juntas:\n- ${reflectionQuestions.join('\n- ')}${contextSuffix}`;

  return {
    replyText,
    guidance: {
      summary,
      immediateActions,
      reflectionQuestions,
      safetyNotes: [],
      officialChannels: [],
      simplifiedLanguageApplied: simplified,
    },
  };
}

/**
 * Adaptador controlado para desenvolvimento quando não há credenciais de provedor externo de IA.
 */
export class SimulatedAIProvider implements AIProvider {
  public readonly name = 'aura-simulated-provider';
  public readonly mode = 'simulated' as const;

  constructor(private readonly model = 'aura-simulated-v1') {}

  isAvailable(): boolean {
    return true;
  }

  async generateReply(input: AIProviderGenerateInput): Promise<AIProviderGenerateOutput> {
    const result =
      input.urgency.level === 'urgent'
        ? buildUrgentResponse(input)
        : buildAttentionOrRoutineResponse(input);

    return {
      replyText: result.replyText,
      structuredGuidance: result.guidance,
      metadata: {
        providerName: this.name,
        providerMode: this.mode,
        model: this.model,
        isSimulated: true,
        simulationNotice: SIMULATION_NOTICE,
      },
    };
  }
}
