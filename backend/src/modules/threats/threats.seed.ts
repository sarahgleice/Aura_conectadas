import type { PrismaClient, ThreatCategory } from '@prisma/client';

export const THREAT_CATEGORY_LABELS: Record<ThreatCategory, string> = {
  phishing_link: 'Phishing e Links Enganosos',
  fake_support: 'Falso Suporte Técnico ou Bancário',
  financial_scam: 'Golpes Financeiros e Renda Falsa',
  credential_theft: 'Roubo de Credenciais e Códigos',
  extortion_sextortion: 'Extorsão e Chantagem Digital',
  impersonation: 'Falsidade Ideológica e Perfil Falso',
  malicious_app: 'Aplicativos e Downloads Suspeitos',
  social_engineering: 'Engenharia Social e Pressão',
};

const DEMO_CAMPAIGNS = [
  {
    code: 'camp-demo-banco-urgente',
    title: 'Campanha Simulada: Falso Alerta Bancário por SMS',
    category: 'fake_support' as const,
    description:
      'Cenário demonstrativo de mensagens que simulam central bancária exigindo validação imediata por link externo ou instalação de suporte remoto.',
    verificationStatus: 'verified_authority' as const,
    attentionLevel: 'high' as const,
    isDemo: true,
  },
  {
    code: 'camp-demo-codigo-sms',
    title: 'Campanha Simulada: Captura de Código 2FA de 6 Dígitos',
    category: 'credential_theft' as const,
    description:
      'Cenário demonstrativo em que contatos se passam por suporte ou conhecidos para obter o código único de verificação de conta.',
    verificationStatus: 'corroborated' as const,
    attentionLevel: 'high' as const,
    isDemo: true,
  },
  {
    code: 'camp-demo-vaga-taxa',
    title: 'Campanha Simulada: Vaga Remota com Depósito Prévio',
    category: 'financial_scam' as const,
    description:
      'Cenário demonstrativo de anúncios que prometem renda rápida diária condicionada a taxa inicial via Pix.',
    verificationStatus: 'corroborated' as const,
    attentionLevel: 'moderate' as const,
    isDemo: true,
  },
];

const DEMO_INDICATORS = [
  {
    campaignCode: 'camp-demo-banco-urgente',
    indicatorType: 'url_domain',
    normalizedValue: 'atualizacao-cadastral-urgente.example.com',
    category: 'phishing_link' as const,
    verificationStatus: 'verified_authority' as const,
    attentionLevel: 'high' as const,
    sourceName: 'Base Demonstrativa AURA (fictícia)',
    summary:
      'Domínio fictício usado em demonstrações de páginas falsas que pedem senha e CPF sob urgência.',
  },
  {
    campaignCode: 'camp-demo-banco-urgente',
    indicatorType: 'message_pattern',
    normalizedValue: 'instalar aplicativo de acesso remoto para cancelar compra',
    category: 'fake_support' as const,
    verificationStatus: 'corroborated' as const,
    attentionLevel: 'high' as const,
    sourceName: 'Base Demonstrativa AURA (fictícia)',
    summary: 'Padrão de falso suporte induzindo instalação de aplicativo de acesso remoto.',
  },
  {
    campaignCode: 'camp-demo-codigo-sms',
    indicatorType: 'message_pattern',
    normalizedValue: 'confirmar codigo de 6 digitos recebido por sms',
    category: 'credential_theft' as const,
    verificationStatus: 'verified_authority' as const,
    attentionLevel: 'high' as const,
    sourceName: 'Base Demonstrativa AURA (fictícia)',
    summary: 'Solicitação de código único de autenticação em duas etapas fora do aplicativo oficial.',
  },
  {
    campaignCode: 'camp-demo-vaga-taxa',
    indicatorType: 'url_domain',
    normalizedValue: 'renda-extra-imediata.example.com',
    category: 'financial_scam' as const,
    verificationStatus: 'corroborated' as const,
    attentionLevel: 'moderate' as const,
    sourceName: 'Base Demonstrativa AURA (fictícia)',
    summary: 'Domínio fictício associado a propostas de trabalho com exigência de depósito prévio.',
  },
  {
    campaignCode: null,
    indicatorType: 'message_pattern',
    normalizedValue: 'divulgar fotos intimas se nao fizer pix',
    category: 'extortion_sextortion' as const,
    verificationStatus: 'under_review' as const,
    attentionLevel: 'urgent' as const,
    sourceName: 'Registro Demonstrativo AURA',
    summary: 'Padrão de extorsão com ameaça de exposição de imagens para cobrança financeira.',
  },
  {
    campaignCode: null,
    indicatorType: 'url_domain',
    normalizedValue: 'app-seguranca-oficial.example.org',
    category: 'malicious_app' as const,
    verificationStatus: 'reported' as const,
    attentionLevel: 'moderate' as const,
    sourceName: 'Relato Demonstrativo Inicial',
    summary: 'Domínio fictício reportado para demonstração de fluxo de triagem e verificação.',
  },
];

const DEMO_RADAR_ITEMS = [
  {
    slug: 'radar-demo-falsa-central-bancaria',
    title: 'Falsa central bancária pedindo acesso remoto',
    category: 'fake_support' as const,
    attentionLevel: 'high' as const,
    summary:
      'Cenário demonstrativo de ligações ou mensagens que simulam o setor antifraude do banco para induzir a instalação de aplicativos ou entrega de senhas.',
    howItWorks:
      'A abordagem cria senso de pânico sobre uma compra falsa e orienta a vítima a baixar um app fora da loja oficial ou informar códigos recebidos por SMS.',
    attentionSignals: [
      'Ligação urgente dizendo que uma compra alta está sendo aprovada agora.',
      'Pedido para instalar aplicativo de acesso remoto ou clicar em link recebido por SMS.',
      'Pressão para não desligar nem consultar o app oficial do banco.',
    ],
    howToProtect: [
      'Desligue a chamada e abra manualmente o aplicativo oficial do seu banco.',
      'Nunca instale ferramentas de acesso remoto por orientação telefônica.',
      'Bancos nunca solicitam senha completa nem código de confirmação por telefone.',
    ],
    source: 'Conteúdo Demonstrativo AURA (baseado em alertas públicos do Banco Central/FEBRABAN)',
    isDemoContent: true,
  },
  {
    slug: 'radar-demo-sequestro-codigo-sms',
    title: 'Captura de código de verificação de 6 dígitos',
    category: 'credential_theft' as const,
    attentionLevel: 'high' as const,
    summary:
      'Cenário demonstrativo de pedidos enganosos pelo código único usado para ativar mensageiros ou recuperar contas.',
    howItWorks:
      'Alguém tenta registrar sua conta em outro aparelho e inventa um pretexto (prêmio, confirmação de cadastro ou conhecido em apuros) para você repassar o código.',
    attentionSignals: [
      'Mensagem recebida com código numérico que você não solicitou.',
      'Pedido insistente pelo código acompanhado de pressa ou segredo.',
    ],
    howToProtect: [
      'Jamais compartilhe códigos recebidos por SMS ou autenticador com terceiros.',
      'Ative a confirmação em duas etapas com PIN pessoal nos seus aplicativos.',
    ],
    source: 'Conteúdo Demonstrativo AURA (guia CERT.br de boas práticas)',
    isDemoContent: true,
  },
  {
    slug: 'radar-demo-link-beneficio-falso',
    title: 'Link falso sobre bloqueio de benefício ou cadastro',
    category: 'phishing_link' as const,
    attentionLevel: 'moderate' as const,
    summary:
      'Cenário demonstrativo de SMS e mensagens com links curtos afirmando que um cadastro ou benefício será suspenso no mesmo dia.',
    howItWorks:
      'O link direciona para página parecida com serviços públicos ou grandes empresas para coletar CPF, senha bancária ou dados de cartão.',
    attentionSignals: [
      'Domínio estranho com palavras como "urgente" ou "atualizacao" fora de .gov.br ou domínio oficial.',
      'Prazo de poucas horas para evitar multa ou cancelamento.',
    ],
    howToProtect: [
      'Confira o endereço oficial digitando você mesma no navegador ou usando o aplicativo oficial.',
      'Desconfie de mensagens que ameaçam cancelamento imediato se não clicar.',
    ],
    source: 'Conteúdo Demonstrativo AURA (educação preventiva)',
    isDemoContent: true,
  },
  {
    slug: 'radar-demo-vaga-deposito-previo',
    title: 'Promessa de renda extra com taxa de liberação',
    category: 'financial_scam' as const,
    attentionLevel: 'moderate' as const,
    summary:
      'Cenário demonstrativo de ofertas de trabalho remoto ou tarefas pagas que exigem transferência prévia para desbloquear ganhos.',
    howItWorks:
      'Após pequenos testes gratuitos, a plataforma fictícia solicita depósitos crescentes via Pix para liberar um saldo alto inexistente.',
    attentionSignals: [
      'Promessa de ganho alto e garantido sem processo seletivo claro.',
      'Exigência de Pix ou depósito prévio para "ativar conta" ou "liberar saque".',
    ],
    howToProtect: [
      'Vagas sérias nunca cobram taxa para trabalhar ou receber salário.',
      'Pesquise o CNPJ e reclamações independentes antes de enviar dados ou dinheiro.',
    ],
    source: 'Conteúdo Demonstrativo AURA (educação financeira digital)',
    isDemoContent: true,
  },
  {
    slug: 'radar-demo-chantagem-imagens',
    title: 'Chantagem digital e ameaça de exposição íntima',
    category: 'extortion_sextortion' as const,
    attentionLevel: 'urgent' as const,
    summary:
      'Cenário demonstrativo de coerção usando ameaça de divulgar fotos ou conversas para exigir dinheiro ou novos conteúdos.',
    howItWorks:
      'Após obter ou simular posse de imagem íntima, a pessoa ameaça enviar o material para familiares ou colegas caso a vítima não pague.',
    attentionSignals: [
      'Ameaça direta de exposição a contatos com prazo curto para pagamento.',
      'Tentativa de isolar a vítima gerando vergonha ou medo.',
    ],
    howToProtect: [
      'Não faça pagamentos; ceder não garante a exclusão do material.',
      'Salve capturas de tela completas (perfil, URL, data e mensagens) e busque o canal 180 e a DEAM/Delegacia Cibernética.',
    ],
    source: 'Conteúdo Demonstrativo AURA (orientações alinhadas ao Ligue 180 e Lei Carolina Dieckmann/13.718)',
    isDemoContent: true,
  },
  {
    slug: 'radar-demo-perfil-falso-controle',
    title: 'Engenharia social afetiva e isolamento gradual',
    category: 'social_engineering' as const,
    attentionLevel: 'high' as const,
    summary:
      'Cenário demonstrativo de abordagem que usa confiança rápida, pedidos de segredo e exigência de senhas ou localização.',
    howItWorks:
      'Combina elogios intensos com pedidos progressivos para se afastar de amigas/família e compartilhar acessos pessoais como prova de confiança.',
    attentionSignals: [
      'Exigência de senhas do celular ou monitoramento de localização.',
      'Insistência para não comentar a situação com ninguém da sua confiança.',
    ],
    howToProtect: [
      'Preserve sua privacidade digital: senhas e códigos são individuais mesmo em relações próximas.',
      'Converse com pessoas da sua rede de apoio diante de pedidos de segredo ou isolamento.',
    ],
    source: 'Conteúdo Demonstrativo AURA (prevenção à manipulação digital)',
    isDemoContent: true,
  },
];

/**
 * Popula de forma idempotente dados demonstrativos da Inteligência de Ameaças e do Radar de Ameaças.
 */
export async function seedThreatsData(prisma: PrismaClient): Promise<void> {
  const campaignIdsByCode = new Map<string, string>();

  for (const camp of DEMO_CAMPAIGNS) {
    const upserted = await prisma.threatCampaign.upsert({
      where: { code: camp.code },
      create: camp,
      update: {
        title: camp.title,
        category: camp.category,
        description: camp.description,
        verificationStatus: camp.verificationStatus,
        attentionLevel: camp.attentionLevel,
        isDemo: true,
      },
      select: { id: true, code: true },
    });
    campaignIdsByCode.set(upserted.code, upserted.id);
  }

  const indicatorIdsByValue = new Map<string, string>();

  for (const ind of DEMO_INDICATORS) {
    const existing = await prisma.threatIndicator.findFirst({
      where: {
        normalizedValue: ind.normalizedValue,
        isDemo: true,
      },
      select: { id: true },
    });

    const campaignId = ind.campaignCode ? (campaignIdsByCode.get(ind.campaignCode) ?? null) : null;

    let indicatorId: string;
    if (existing) {
      await prisma.threatIndicator.update({
        where: { id: existing.id },
        data: {
          campaignId,
          category: ind.category,
          verificationStatus: ind.verificationStatus,
          attentionLevel: ind.attentionLevel,
          sourceName: ind.sourceName,
          summary: ind.summary,
        },
      });
      indicatorId = existing.id;
    } else {
      const created = await prisma.threatIndicator.create({
        data: {
          campaignId,
          indicatorType: ind.indicatorType,
          normalizedValue: ind.normalizedValue,
          category: ind.category,
          verificationStatus: ind.verificationStatus,
          attentionLevel: ind.attentionLevel,
          sourceName: ind.sourceName,
          summary: ind.summary,
          isDemo: true,
        },
        select: { id: true },
      });
      indicatorId = created.id;

      await prisma.threatOccurrence.create({
        data: {
          indicatorId,
          category: ind.category,
          channel: 'cenário_demonstrativo',
          contextNote: `Ocorrência demonstrativa vinculada ao indicador "${ind.summary}"`,
          isDemo: true,
        },
      });
    }

    indicatorIdsByValue.set(ind.normalizedValue, indicatorId);
  }

  // Correlações demonstrativas entre indicadores da mesma tática
  const relPairs: Array<{ from: string; to: string; relationType: string; rationale: string }> = [
    {
      from: 'atualizacao-cadastral-urgente.example.com',
      to: 'instalar aplicativo de acesso remoto para cancelar compra',
      relationType: 'co_ocorre_em_campanha',
      rationale: 'Mesma tática demonstrativa de falso suporte bancário por urgência.',
    },
    {
      from: 'instalar aplicativo de acesso remoto para cancelar compra',
      to: 'confirmar codigo de 6 digitos recebido por sms',
      relationType: 'compartilha_tatica_2fa',
      rationale: 'Ambas as abordagens buscam capturar acesso completo à conta da vítima.',
    },
    {
      from: 'renda-extra-imediata.example.com',
      to: 'atualizacao-cadastral-urgente.example.com',
      relationType: 'mesmo_padrao_urgencia',
      rationale: 'Uso combinado de domínio externo não oficial e prazo imediato.',
    },
  ];

  for (const pair of relPairs) {
    const fromId = indicatorIdsByValue.get(pair.from);
    const toId = indicatorIdsByValue.get(pair.to);
    if (!fromId || !toId) continue;

    await prisma.threatIndicatorRelation.upsert({
      where: {
        fromIndicatorId_toIndicatorId_relationType: {
          fromIndicatorId: fromId,
          toIndicatorId: toId,
          relationType: pair.relationType,
        },
      },
      create: {
        fromIndicatorId: fromId,
        toIndicatorId: toId,
        relationType: pair.relationType,
        rationale: pair.rationale,
      },
      update: {
        rationale: pair.rationale,
      },
    });
  }

  for (const item of DEMO_RADAR_ITEMS) {
    await prisma.threatRadarItem.upsert({
      where: { slug: item.slug },
      create: item,
      update: {
        title: item.title,
        category: item.category,
        attentionLevel: item.attentionLevel,
        summary: item.summary,
        howItWorks: item.howItWorks,
        attentionSignals: item.attentionSignals,
        howToProtect: item.howToProtect,
        source: item.source,
        isDemoContent: true,
        published: true,
      },
    });
  }
}
