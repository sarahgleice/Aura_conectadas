export interface ProtectionGuideItem {
  code: string;
  title: string;
  urgencyTag: 'urgente' | 'preventivo' | 'orientacao';
  summary: string;
  steps: string[];
  whatNotToDo: string[];
}

export interface OfficialChannelItem {
  code: string;
  name: string;
  contact: string;
  description: string;
  availability: string;
  whenToUse: string;
}

export const OFFICIAL_PROTECTION_CHANNELS: OfficialChannelItem[] = [
  {
    code: 'policia-militar-190',
    name: 'Polícia Militar — Emergência',
    contact: 'Telefone 190',
    description:
      'Atendimento policial imediato para situações de risco físico atual, invasão de domicílio ou perseguição presencial.',
    availability: '24 horas, gratuito em todo o Brasil',
    whenToUse: 'Quando houver risco imediato à sua integridade física ou de pessoas próximas.',
  },
  {
    code: 'ligue-180',
    name: 'Central de Atendimento à Mulher',
    contact: 'Telefone 180',
    description:
      'Serviço público nacional e confidencial que orienta mulheres sobre direitos, encaminha à rede de apoio e recebe denúncias de violência.',
    availability: '24 horas, todos os dias, ligação gratuita',
    whenToUse:
      'Em situações de violência psicológica, moral, patrimonial, física, sexual ou coerção digital.',
  },
  {
    code: 'disque-100',
    name: 'Disque Direitos Humanos',
    contact: 'Telefone 100',
    description:
      'Canal nacional para denúncias de violações de direitos humanos envolvendo crianças, adolescentes, pessoas idosas ou pessoas com deficiência.',
    availability: '24 horas, gratuito',
    whenToUse: 'Quando a situação envolver vulneráveis ou violação de direitos de pessoas com deficiência.',
  },
  {
    code: 'deam-delegacia-cibernetica',
    name: 'DEAM e Delegacias Especializadas',
    contact: 'Presencial ou Delegacia Virtual do seu estado (gov.br / Polícia Civil)',
    description:
      'Delegacia Especializada de Atendimento à Mulher (DEAM) e Delegacia de Crimes Cibernéticos para registro de Boletim de Ocorrência e pedido de medidas protetivas.',
    availability: 'Conforme unidade da Polícia Civil estadual (ou Delegacia Eletrônica 24h)',
    whenToUse: 'Para formalizar ocorrência de ameaça, invasão de conta, estelionato ou exposição não consentida.',
  },
  {
    code: 'safernet-cnd',
    name: 'Central Nacional de Denúncias de Crimes Cibernéticos (SaferNet)',
    contact: 'https://new.safernet.org.br/denuncie',
    description:
      'Canal brasileiro reconhecido para recebimento e encaminhamento de denúncias de crimes contra direitos humanos na internet.',
    availability: 'Online 24 horas',
    whenToUse: 'Para reportar conteúdos abusivos graves e buscar orientação técnica sobre remoção/acolhimento.',
  },
  {
    code: 'defensoria-ministerio-publico',
    name: 'Defensoria Pública e Ministério Público',
    contact: 'Atendimento estadual da Defensoria Pública ou Ministério Público (MPE)',
    description:
      'Orientação jurídica gratuita para quem precisa solicitar medidas protetivas, remoção judicial de conteúdo ou reparação civil.',
    availability: 'Conforme comarca/estado',
    whenToUse: 'Para assistência jurídica gratuita e acompanhamento de medidas protetivas.',
  },
];

export const PROTECTION_GUIDES: ProtectionGuideItem[] = [
  {
    code: 'situacoes_urgentes',
    title: 'Orientações para situações urgentes',
    urgencyTag: 'urgente',
    summary:
      'Passos diretos quando há risco físico imediato, perseguição ou crise aguda.',
    steps: [
      'Priorize ir para um local seguro e próximo de pessoas de confiança ou espaço público iluminado.',
      'Em risco físico imediato, ligue 190 (Polícia Militar).',
      'Avise uma pessoa de confiança combinada previamente sem confrontar diretamente quem ameaça.',
      'Se suspeitar de rastreamento pelo celular, desative o compartilhamento de localização em tempo real.',
    ],
    whatNotToDo: [
      'Não enfrente nem marque encontros sozinha com quem está fazendo ameaças.',
      'Não dependa apenas de ferramentas digitais quando houver perigo físico.',
    ],
  },
  {
    code: 'preservar_evidencias',
    title: 'Como preservar evidências digitais',
    urgencyTag: 'orientacao',
    summary:
      'Registros bem preservados ajudam na análise pela Polícia Civil, DEAM ou Defensoria Pública.',
    steps: [
      'Antes de bloquear ou apagar, faça capturas de tela mostrando mensagem completa, data, horário e nome/identificador do perfil.',
      'Copie e anote a URL completa (endereço do perfil, postagem ou página suspeita).',
      'Guarde comprovantes de transferências, chaves Pix informadas e mensagens originais sem editar imagens.',
      'Armazene uma cópia das provas em local separado e protegido por senha (nuvem pessoal segura ou pen drive).',
    ],
    whatNotToDo: [
      'Não apague a conversa original antes de salvar as capturas e identificadores.',
      'Não recorte ou altere as capturas de tela.',
    ],
  },
  {
    code: 'proteger_contas',
    title: 'Como proteger suas contas digitais',
    urgencyTag: 'preventivo',
    summary:
      'Medidas práticas para recuperar e blindar e-mail, mensageiros e redes sociais.',
    steps: [
      'Use um dispositivo confiável para trocar primeiro a senha do seu e-mail principal de recuperação.',
      'Crie senhas únicas e longas para cada serviço importante.',
      'Ative autenticação em duas etapas (2FA) preferindo aplicativo autenticador ou PIN no mensageiro.',
      'Encerre todas as sessões ativas desconhecidas nas configurações de segurança de cada plataforma.',
    ],
    whatNotToDo: [
      'Não repita a mesma senha do banco ou e-mail em sites desconhecidos.',
      'Não compartilhe códigos de 6 dígitos recebidos por SMS.',
    ],
  },
  {
    code: 'reconhecer_golpes',
    title: 'Como reconhecer golpes digitais',
    urgencyTag: 'preventivo',
    summary:
      'Critérios objetivos para identificar engenharia social antes de agir.',
    steps: [
      'Desconfie de prazos curtos ("em 10 minutos", "hoje mesmo") exigindo clique ou pagamento.',
      'Confirme qualquer alerta bancário ou de benefício abrindo você mesma o aplicativo oficial.',
      'Recuse pedidos de instalação de aplicativos de acesso remoto por telefone.',
      'Desconfie de vagas ou investimentos que cobram Pix ou taxa prévia para liberar ganhos.',
    ],
    whatNotToDo: [
      'Não tome decisões financeiras sob contagem regressiva ou pressão telefônica.',
    ],
  },
  {
    code: 'exposicao_intima',
    title: 'Como agir diante de exposição íntima não consentida',
    urgencyTag: 'urgente',
    summary:
      'A divulgação ou ameaça de divulgação de imagens íntimas sem consentimento é crime previsto na legislação brasileira.',
    steps: [
      'Você não tem culpa. Não faça pagamentos nem ceda a novas exigências de imagens.',
      'Salve capturas de tela e URLs exatas onde o conteúdo foi postado ou onde a ameaça ocorreu.',
      'Use as ferramentas oficiais de denúncia por imagem íntima não consentida nas plataformas e acione o Ligue 180.',
      'Registre Boletim de Ocorrência na DEAM ou Delegacia de Crimes Cibernéticos levando as evidências.',
    ],
    whatNotToDo: [
      'Não pague chantagem financeira esperando que a pessoa apague o arquivo.',
    ],
  },
  {
    code: 'ameacas',
    title: 'Como agir diante de ameaças e perseguição (stalking)',
    urgencyTag: 'urgente',
    summary:
      'Ações organizadas para interromper acesso indevido e formalizar proteção.',
    steps: [
      'Documente datas, horários e canais de cada contato indesejado ou ameaçador.',
      'Revise configurações de privacidade, listas de amigos próximos e permissões de localização.',
      'Busque orientação pelo Ligue 180 e avalie pedido de medida protetiva junto à DEAM/Defensoria.',
      'Em risco imediato à sua segurança física, acione o 190.',
    ],
    whatNotToDo: [
      'Evite manter discussões ou responder provocações que alimentem o conflito.',
    ],
  },
  {
    code: 'como_denunciar',
    title: 'Como denunciar formalmente',
    urgencyTag: 'orientacao',
    summary:
      'Fluxo prático para levar registros aos órgãos competentes.',
    steps: [
      'Reúna suas capturas de tela, URLs, comprovantes e linha do tempo resumida dos fatos.',
      'Procure a DEAM mais próxima, a Delegacia de Crimes Cibernéticos ou a Delegacia Virtual oficial do seu estado.',
      'Ligue 180 para receber orientação sobre serviços da rede de apoio na sua cidade.',
      'Anote o número do protocolo ou Boletim de Ocorrência para acompanhamento ou pedido de medida protetiva.',
    ],
    whatNotToDo: [
      'Não desista de registrar ocorrência por achar que "foi só na internet".',
    ],
  },
  {
    code: 'direitos_digitais',
    title: 'Seus direitos digitais no Brasil',
    urgencyTag: 'orientacao',
    summary:
      'Panorama informativo dos principais direitos que protegem mulheres e cidadãs online.',
    steps: [
      'Marco Civil da Internet (Lei 12.965/2014): garante privacidade e prevê remoção rápida mediante notificação em casos de cenas íntimas sem autorização.',
      'Lei 13.718/2018 e Lei Rose Leonel (13.772/2018): tipificam registro não autorizado e divulgação de cena íntima sem consentimento.',
      'Lei 14.132/2021 (Perseguição / Stalking): criminaliza perseguição reiterada, inclusive por meio digital.',
      'LGPD (Lei 13.709/2018): assegura controle, correção e eliminação de dados pessoais tratados sem base legal.',
    ],
    whatNotToDo: [
      'Esta seção tem caráter educativo e não substitui orientação jurídica individual pela Defensoria Pública ou advocacia.',
    ],
  },
];
