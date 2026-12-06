import type {
  CourseAvailabilityStatus,
  CourseModality,
  CoursePricingModel,
  DifficultyLevel,
  EditorialFormat,
  KnowledgeCategory,
  Prisma,
  PrismaClient,
} from '@prisma/client';

const VERIFIED_DATE = new Date('2026-12-06T12:00:00.000Z');

const LEARNING_CATEGORIES_SEED = [
  {
    slug: 'seguranca-e-cidadania-digital',
    name: 'Segurança e Cidadania Digital',
    description:
      'Fundamentos práticos de proteção de contas, dispositivos, redes sociais e atuação consciente na internet.',
    orderIndex: 1,
  },
  {
    slug: 'privacidade-e-protecao-de-dados',
    name: 'Privacidade e Proteção de Dados',
    description:
      'Lei Geral de Proteção de Dados (LGPD), controle de exposição pessoal, rastreamento e limites de acesso.',
    orderIndex: 2,
  },
  {
    slug: 'inteligencia-artificial-e-tecnologia',
    name: 'Inteligência Artificial e Tecnologia',
    description:
      'Compreensão crítica da IA generativa, impactos éticos, verificação de informações e uso seguro.',
    orderIndex: 3,
  },
  {
    slug: 'direitos-das-mulheres-ambiente-digital',
    name: 'Direitos das Mulheres no Ambiente Digital',
    description:
      'Direitos digitais, preservação de evidências, enfrentamento à violência online e canais de proteção.',
    orderIndex: 4,
  },
  {
    slug: 'educacao-financeira-e-prevencao-golpes',
    name: 'Educação Financeira e Prevenção de Golpes',
    description:
      'Organização financeira pessoal, transações seguras e prevenção contra fraudes e engenharia social.',
    orderIndex: 5,
  },
  {
    slug: 'carreira-e-desenvolvimento-profissional',
    name: 'Carreira e Desenvolvimento Profissional',
    description:
      'Competências digitais para recolocação, comunicação profissional, currículo e trabalho seguro.',
    orderIndex: 6,
  },
  {
    slug: 'empreendedorismo-e-autonomia-financeira',
    name: 'Empreendedorismo e Autonomia Financeira',
    description:
      'Gestão de pequenos negócios, presença digital segura, precificação e autonomia econômica.',
    orderIndex: 7,
  },
  {
    slug: 'inclusao-e-acessibilidade-digital',
    name: 'Inclusão e Acessibilidade Digital',
    description:
      'Comunicação acessível, remoção de barreiras informacionais e uso de tecnologias assistivas.',
    orderIndex: 8,
  },
];

const PLATFORMS_SEED = [
  {
    slug: 'evg-enap',
    name: 'Escola Virtual.Gov (EV.G / ENAP)',
    officialUrl: 'https://www.escolavirtual.gov.br',
    description:
      'Portal oficial de capacitação da Administração Pública Federal administrado pela ENAP, aberto gratuitamente a qualquer cidadã.',
  },
  {
    slug: 'fundacao-bradesco',
    name: 'Escola Virtual Fundação Bradesco',
    officialUrl: 'https://www.ev.org.br',
    description:
      'Plataforma educacional gratuita da Fundação Bradesco com cursos autoinstrucionais e emissão de certificado.',
  },
  {
    slug: 'sebrae',
    name: 'Sebrae — Cursos Online',
    officialUrl: 'https://sebrae.com.br/sites/PortalSebrae/cursosonline',
    description:
      'Portal nacional do Sebrae com formações gratuitas voltadas a empreendedorismo, finanças e presença digital.',
  },
  {
    slug: 'cert-br',
    name: 'CERT.br / NIC.br',
    officialUrl: 'https://cartilha.cert.br',
    description:
      'Centro de Estudos, Resposta e Tratamento de Incidentes de Segurança no Brasil — referência técnica aberta.',
  },
  {
    slug: 'banco-central',
    name: 'Banco Central do Brasil — Cidadania Financeira',
    officialUrl: 'https://www.bcb.gov.br/cidadaniafinanceira',
    description:
      'Programa oficial de educação financeira e prevenção a golpes financeiros do Banco Central.',
  },
];

const EDITORIAL_CATEGORIES_SEED = [
  {
    slug: 'seguranca-digital',
    name: 'Segurança Digital',
    description: 'Práticas cotidianas para blindar contas, dispositivos e rotinas conectadas.',
    orderIndex: 1,
  },
  {
    slug: 'relacionamentos-e-limites',
    name: 'Relacionamentos e Limites',
    description: 'Reflexões sobre cuidado, controle, privacidade e autonomia nas relações.',
    orderIndex: 2,
  },
  {
    slug: 'violencia-e-direitos-digitais',
    name: 'Violência e Direitos Digitais',
    description: 'Reconhecimento de violências online, direitos garantidos por lei e caminhos de proteção.',
    orderIndex: 3,
  },
  {
    slug: 'privacidade-e-identidade',
    name: 'Privacidade e Identidade',
    description: 'Exposição de dados, localização, rastros digitais e proteção da identidade.',
    orderIndex: 4,
  },
  {
    slug: 'golpes-e-manipulacao',
    name: 'Golpes e Manipulação',
    description: 'Como funcionam gatilhos de urgência, medo e promessas fáceis na engenharia social.',
    orderIndex: 5,
  },
  {
    slug: 'inteligencia-artificial',
    name: 'Inteligência Artificial',
    description: 'Pensamento crítico diante de conteúdos sintéticos, voz clonada e algoritmos.',
    orderIndex: 6,
  },
  {
    slug: 'tecnologia-e-sociedade',
    name: 'Tecnologia e Sociedade',
    description: 'Impactos sociais das plataformas, inclusão digital e cidadania conectada.',
    orderIndex: 7,
  },
  {
    slug: 'autonomia-financeira',
    name: 'Autonomia Financeira',
    description: 'Independência econômica, gestão consciente e proteção do próprio patrimônio.',
    orderIndex: 8,
  },
  {
    slug: 'carreira-e-oportunidades',
    name: 'Carreira e Oportunidades',
    description: 'Trabalho seguro, propostas reais de renda e crescimento profissional com tecnologia.',
    orderIndex: 9,
  },
  {
    slug: 'autoconhecimento-e-pensamento-critico',
    name: 'Autoconhecimento e Pensamento Crítico',
    description: 'Perguntas provocadoras para pausar, questionar e decidir com clareza.',
    orderIndex: 10,
  },
];

interface SeedLearningTrack {
  slug: string;
  title: string;
  description: string;
  objective: string;
  categorySlug: string;
  level: DifficultyLevel;
  featured: boolean;
  orderIndex: number;
  relatedPillCategories: KnowledgeCategory[];
  legacyLumeTrackSlug?: string;
  complementaryResources: Array<{ title: string; type: string; description: string }>;
  modules: Array<{ slug: string; title: string; description: string; orderIndex: number }>;
}

const LEARNING_TRACKS_SEED: SeedLearningTrack[] = [
  {
    slug: 'trilha-seguranca-cidadania-digital',
    title: 'Segurança e Cidadania Digital',
    description:
      'Formação estruturada com cursos gratuitos de instituições oficiais para proteger contas, dispositivos e atuar com cidadania na internet.',
    objective:
      'Desenvolver base sólida em segurança da informação, hábitos de proteção e leitura crítica de riscos.',
    categorySlug: 'seguranca-e-cidadania-digital',
    level: 'beginner',
    featured: true,
    orderIndex: 1,
    relatedPillCategories: ['seguranca_digital', 'golpes_e_fraudes'],
    legacyLumeTrackSlug: 'protecao-digital',
    complementaryResources: [
      {
        title: 'Central de Proteção AURA',
        type: 'Guia interno gratuito',
        description: 'Canais oficiais (190, 180, DEAM, SaferNet) e guia de preservação de evidências.',
      },
    ],
    modules: [
      {
        slug: 'mod-seguranca-fundamentos',
        title: 'Etapa 1 — Fundamentos da Segurança Digital',
        description: 'Conceitos essenciais de proteção de dispositivos, senhas e códigos maliciosos.',
        orderIndex: 1,
      },
      {
        slug: 'mod-seguranca-redes-e-pratica',
        title: 'Etapa 2 — Prática Segura em Redes e Serviços',
        description: 'Aplicação cotidiana de camadas de proteção em redes sociais e trabalho remoto.',
        orderIndex: 2,
      },
    ],
  },
  {
    slug: 'trilha-privacidade-protecao-dados',
    title: 'Privacidade e Proteção de Dados (LGPD)',
    description:
      'Cursos oficiais gratuitos sobre LGPD, direitos da titular de dados e controle consciente de informações pessoais.',
    objective:
      'Compreender o que são dados pessoais e sensíveis e como exercer seus direitos previstos na LGPD.',
    categorySlug: 'privacidade-e-protecao-de-dados',
    level: 'beginner',
    featured: true,
    orderIndex: 2,
    relatedPillCategories: ['privacidade_e_protecao_de_dados', 'direitos_digitais_e_lgpd'],
    legacyLumeTrackSlug: 'autonomia-e-seguranca-no-dia-a-dia',
    complementaryResources: [
      {
        title: 'Pílula: Quando o cuidado vira controle?',
        type: 'Leitura editorial AURA',
        description: 'Reflexão sobre privacidade pessoal e limites saudáveis nas relações digitais.',
      },
    ],
    modules: [
      {
        slug: 'mod-privacidade-fundamentos-lgpd',
        title: 'Etapa 1 — Fundamentos da LGPD',
        description: 'Direitos da titular, dados sensíveis e deveres das plataformas.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-ia-e-tecnologia-critica',
    title: 'Inteligência Artificial e Pensamento Crítico',
    description:
      'Formações introdutórias gratuitas sobre IA generativa, ética e uso responsável de tecnologias emergentes.',
    objective:
      'Entender como funciona a IA generativa e identificar limites, vieses e oportunidades de uso seguro.',
    categorySlug: 'inteligencia-artificial-e-tecnologia',
    level: 'beginner',
    featured: true,
    orderIndex: 3,
    relatedPillCategories: ['ia_e_pensamento_critico'],
    legacyLumeTrackSlug: 'inteligencia-tecnologica-e-autonomia',
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-ia-introducao-etica',
        title: 'Etapa 1 — IA Generativa e Transformação Ética',
        description: 'Conceitos de IA generativa, governança e direitos humanos.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-direitos-mulheres-ambiente-digital',
    title: 'Direitos das Mulheres e Cidadania Online',
    description:
      'Percurso focado em direitos fundamentais no meio digital, enfrentamento à violência online e proteção jurídica.',
    objective:
      'Conhecer direitos digitais, caminhos formais de denúncia e medidas protetivas aplicáveis ao ambiente online.',
    categorySlug: 'direitos-das-mulheres-ambiente-digital',
    level: 'beginner',
    featured: false,
    orderIndex: 4,
    relatedPillCategories: [
      'direitos_digitais_e_lgpd',
      'violencia_psicologica_e_emocional',
      'violencia_sexual_digital',
    ],
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-direitos-protecao',
        title: 'Etapa 1 — Direitos e Proteção de Dados',
        description: 'Base legal brasileira de proteção à privacidade e dignidade no ambiente digital.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-educacao-financeira-prevencao',
    title: 'Educação Financeira e Prevenção de Golpes',
    description:
      'Capacitações gratuitas para organizar finanças pessoais, lidar com crédito e prevenir fraudes em transações digitais.',
    objective:
      'Fortalecer a autonomia financeira reduzindo a exposição a golpes de falsa urgência e endividamento.',
    categorySlug: 'educacao-financeira-e-prevencao-golpes',
    level: 'beginner',
    featured: false,
    orderIndex: 5,
    relatedPillCategories: ['golpes_e_fraudes', 'trabalho_renda_e_tecnologia'],
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-financas-basicas',
        title: 'Etapa 1 — Planejamento e Segurança Financeira',
        description: 'Controle do orçamento e prevenção contra fraudes financeiras.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-carreira-desenvolvimento-digital',
    title: 'Carreira e Desenvolvimento Profissional',
    description:
      'Cursos gratuitos de comunicação, planejamento e habilidades digitais para crescer profissionalmente com segurança.',
    objective:
      'Ampliar competências profissionais e distinguir oportunidades reais de trabalho de ofertas fraudulentas.',
    categorySlug: 'carreira-e-desenvolvimento-profissional',
    level: 'intermediate',
    featured: false,
    orderIndex: 6,
    relatedPillCategories: ['trabalho_renda_e_tecnologia', 'autonomia_tecnologica'],
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-carreira-competencias',
        title: 'Etapa 1 — Habilidades e Posicionamento Digital',
        description: 'Marketing digital ético e planejamento profissional.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-empreendedorismo-autonomia',
    title: 'Empreendedorismo e Autonomia Econômica',
    description:
      'Formações gratuitas do Sebrae para tirar projetos do papel, organizar finanças e vender online com segurança.',
    objective:
      'Capacitar mulheres empreendedoras na estruturação de negócios e gestão financeira.',
    categorySlug: 'empreendedorismo-e-autonomia-financeira',
    level: 'beginner',
    featured: false,
    orderIndex: 7,
    relatedPillCategories: ['trabalho_renda_e_tecnologia'],
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-empreendedorismo-base',
        title: 'Etapa 1 — Estruturando o Próprio Negócio',
        description: 'Plano de negócios e visão empreendedora.',
        orderIndex: 1,
      },
    ],
  },
  {
    slug: 'trilha-inclusao-acessibilidade-digital',
    title: 'Inclusão e Acessibilidade Digital',
    description:
      'Cursos gratuitos oficiais sobre acessibilidade comunicacional, tecnologias assistivas e inclusão sem barreiras.',
    objective:
      'Promover o domínio de recursos de acessibilidade e comunicação inclusiva na internet.',
    categorySlug: 'inclusao-e-acessibilidade-digital',
    level: 'beginner',
    featured: false,
    orderIndex: 8,
    relatedPillCategories: ['autonomia_tecnologica'],
    complementaryResources: [],
    modules: [
      {
        slug: 'mod-acessibilidade-comunicacao',
        title: 'Etapa 1 — Acessibilidade na Comunicação',
        description: 'Remoção de barreiras informacionais, audiodescrição e Libras.',
        orderIndex: 1,
      },
    ],
  },
];

interface SeedExternalCourse {
  slug: string;
  title: string;
  description: string;
  platformSlug: string;
  officialUrl: string;
  categorySlug: string;
  trackSlug: string;
  moduleSlug: string;
  workloadHours: number | null;
  level: DifficultyLevel;
  language: string;
  modality: CourseModality;
  prerequisites: string | null;
  availabilityStatus: CourseAvailabilityStatus;
  pricingModel: CoursePricingModel;
  isFreeVerified: boolean;
  certificateInfo: string;
  additionalCostsInfo: string | null;
  featured: boolean;
  orderIndex: number;
}

const EXTERNAL_COURSES_SEED: SeedExternalCourse[] = [
  {
    slug: 'evg-seguranca-informacao-para-todos',
    title: 'Segurança da Informação para Todos',
    description:
      'Curso da Secretaria de Governo Digital / RNP na EV.G abordando privacidade, proteção de dados, códigos maliciosos, blindagem de dispositivos e trabalho remoto seguro.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'seguranca-e-cidadania-digital',
    trackSlug: 'trilha-seguranca-cidadania-digital',
    moduleSlug: 'mod-seguranca-fundamentos',
    workloadHours: 24,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Nenhum requisito prévio; exige cadastro gratuito na conta gov.br/EV.G.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP após aprovação nas avaliações.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 1,
  },
  {
    slug: 'bradesco-seguranca-tecnologia-informacao',
    title: 'Segurança em Tecnologia da Informação',
    description:
      'Formação gratuita da Fundação Bradesco sobre fundamentos de segurança da informação, proteção de dados em redes e mitigação de ameaças digitais.',
    platformSlug: 'fundacao-bradesco',
    officialUrl: 'https://www.ev.org.br',
    categorySlug: 'seguranca-e-cidadania-digital',
    trackSlug: 'trilha-seguranca-cidadania-digital',
    moduleSlug: 'mod-seguranca-redes-e-pratica',
    workloadHours: 12,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Noções básicas de uso da internet; cadastro gratuito na Escola Virtual.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado gratuito emitido pela Escola Virtual Fundação Bradesco mediante aproveitamento na avaliação final.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 2,
  },
  {
    slug: 'certbr-cartilha-seguranca-internet',
    title: 'Cartilha de Segurança para Internet — Guia Completo',
    description:
      'Material de referência aberto mantido pelo CERT.br/NIC.br sobre golpes na internet, privacidade, senhas, redes sociais e segurança de dispositivos.',
    platformSlug: 'cert-br',
    officialUrl: 'https://cartilha.cert.br',
    categorySlug: 'seguranca-e-cidadania-digital',
    trackSlug: 'trilha-seguranca-cidadania-digital',
    moduleSlug: 'mod-seguranca-fundamentos',
    workloadHours: null,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Acesso livre e aberto sem necessidade de cadastro.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_conditions',
    isFreeVerified: true,
    certificateInfo: 'Material educativo aberto e gratuito do NIC.br; não emite certificado formal.',
    additionalCostsInfo: 'Nenhum custo; leitura aberta sem certificação.',
    featured: false,
    orderIndex: 3,
  },
  {
    slug: 'evg-fundamentos-lgpd-serpro',
    title: 'Fundamentos da Lei Geral de Proteção de Dados (LGPD)',
    description:
      'Curso desenvolvido pelo Serpro na EV.G sobre conceitos básicos da LGPD, direitos do titular, dados sensíveis, segurança da informação e penalidades.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'privacidade-e-protecao-de-dados',
    trackSlug: 'trilha-privacidade-protecao-dados',
    moduleSlug: 'mod-privacidade-fundamentos-lgpd',
    workloadHours: 15,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Aberto a qualquer cidadã com conta gratuita gov.br/EV.G.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP após conclusão.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 1,
  },
  {
    slug: 'evg-introducao-lgpd-its-rio',
    title: 'Introdução à Lei Brasileira de Proteção de Dados Pessoais',
    description:
      'Curso do ITS Rio na EV.G com foco nos princípios norteadores, hipóteses legais e direitos das titulares de dados pessoais no Brasil.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'direitos-das-mulheres-ambiente-digital',
    trackSlug: 'trilha-direitos-mulheres-ambiente-digital',
    moduleSlug: 'mod-direitos-protecao',
    workloadHours: 10,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: null,
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP.',
    additionalCostsInfo: null,
    featured: false,
    orderIndex: 1,
  },
  {
    slug: 'evg-ia-generativa-microsoft',
    title: 'Inteligência Artificial Generativa',
    description:
      'Curso introdutório da Microsoft na EV.G explorando diferenças entre IA tradicional e generativa, linguagem natural, geração de imagens e impactos no trabalho.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'inteligencia-artificial-e-tecnologia',
    trackSlug: 'trilha-ia-e-tecnologia-critica',
    moduleSlug: 'mod-ia-introducao-etica',
    workloadHours: 2,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: null,
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 1,
  },
  {
    slug: 'evg-ia-transformacao-digital-oxford',
    title: 'IA e Transformação Digital',
    description:
      'Curso da Universidade de Oxford na EV.G sobre uso ético e confiável da Inteligência Artificial, direitos humanos e governança digital.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'inteligencia-artificial-e-tecnologia',
    trackSlug: 'trilha-ia-e-tecnologia-critica',
    moduleSlug: 'mod-ia-introducao-etica',
    workloadHours: 15,
    level: 'intermediate',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Recomendado interesse prévio em tecnologia e serviços digitais.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP.',
    additionalCostsInfo: null,
    featured: false,
    orderIndex: 2,
  },
  {
    slug: 'bradesco-educacao-financeira',
    title: 'Educação Financeira',
    description:
      'Capacitação gratuita da Fundação Bradesco sobre planejamento financeiro pessoal, orçamento doméstico, uso consciente do crédito e proteção do dinheiro.',
    platformSlug: 'fundacao-bradesco',
    officialUrl: 'https://www.ev.org.br',
    categorySlug: 'educacao-financeira-e-prevencao-golpes',
    trackSlug: 'trilha-educacao-financeira-prevencao',
    moduleSlug: 'mod-financas-basicas',
    workloadHours: 10,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: null,
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado gratuito emitido pela Escola Virtual Fundação Bradesco.',
    additionalCostsInfo: null,
    featured: false,
    orderIndex: 1,
  },
  {
    slug: 'bcb-cidadania-financeira',
    title: 'Cidadania Financeira e Prevenção a Fraudes',
    description:
      'Conteúdo oficial gratuito do Banco Central do Brasil sobre relacionamento seguro com instituições financeiras, Pix e prevenção contra golpes.',
    platformSlug: 'banco-central',
    officialUrl: 'https://www.bcb.gov.br/cidadaniafinanceira',
    categorySlug: 'educacao-financeira-e-prevencao-golpes',
    trackSlug: 'trilha-educacao-financeira-prevencao',
    moduleSlug: 'mod-financas-basicas',
    workloadHours: null,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Acesso livre sem cadastro.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_conditions',
    isFreeVerified: true,
    certificateInfo: 'Programa informativo aberto do Banco Central; consultar na plataforma quais cursos pontuais emitem certificado.',
    additionalCostsInfo: 'Totalmente gratuito.',
    featured: false,
    orderIndex: 2,
  },
  {
    slug: 'sebrae-marketing-digital-empreendedor',
    title: 'Marketing Digital para o Empreendedor',
    description:
      'Curso online gratuito do Sebrae sobre presença digital estratégica, canais de relacionamento com clientes e divulgação segura na internet.',
    platformSlug: 'sebrae',
    officialUrl: 'https://sebrae.com.br/sites/PortalSebrae/cursosonline',
    categorySlug: 'carreira-e-desenvolvimento-profissional',
    trackSlug: 'trilha-carreira-desenvolvimento-digital',
    moduleSlug: 'mod-carreira-competencias',
    workloadHours: 8,
    level: 'intermediate',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Cadastro gratuito no portal Sebrae.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pelo Sebrae após conclusão.',
    additionalCostsInfo: null,
    featured: false,
    orderIndex: 1,
  },
  {
    slug: 'sebrae-aprender-a-empreender',
    title: 'Aprender a Empreender',
    description:
      'Formação gratuita do Sebrae para compreender características empreendedoras, gestão básica e oportunidades de autonomia econômica.',
    platformSlug: 'sebrae',
    officialUrl: 'https://sebrae.com.br/sites/PortalSebrae/cursosonline',
    categorySlug: 'empreendedorismo-e-autonomia-financeira',
    trackSlug: 'trilha-empreendedorismo-autonomia',
    moduleSlug: 'mod-empreendedorismo-base',
    workloadHours: 16,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: 'Cadastro gratuito no portal Sebrae.',
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pelo Sebrae.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 1,
  },
  {
    slug: 'evg-acessibilidade-na-comunicacao',
    title: 'Acessibilidade na Comunicação',
    description:
      'Curso do Ministério dos Direitos Humanos e da Cidadania na EV.G sobre remoção de barreiras informacionais, Libras, audiodescrição e comunicação acessível.',
    platformSlug: 'evg-enap',
    officialUrl: 'https://www.escolavirtual.gov.br',
    categorySlug: 'inclusao-e-acessibilidade-digital',
    trackSlug: 'trilha-inclusao-acessibilidade-digital',
    moduleSlug: 'mod-acessibilidade-comunicacao',
    workloadHours: 20,
    level: 'beginner',
    language: 'Português (PT-BR)',
    modality: 'online_self_paced',
    prerequisites: null,
    availabilityStatus: 'available',
    pricingModel: 'free_with_certificate',
    isFreeVerified: true,
    certificateInfo: 'Certificado digital gratuito emitido pela EV.G/ENAP.',
    additionalCostsInfo: null,
    featured: true,
    orderIndex: 1,
  },
];

const EXISTING_PILL_EDITORIAL_MAP: Record<
  string,
  {
    editorialSlug: string;
    format: EditorialFormat;
    subtitle: string;
    reflectionQuestion: string;
    practicalAction: string;
    relatedTrackSlug: string;
    featured?: boolean;
  }
> = {
  'pilula-seguranca-digital-camadas': {
    editorialSlug: 'seguranca-digital',
    format: 'guia_pratico',
    subtitle: 'Por que proteger apenas com uma senha não basta — e como construir camadas leves no dia a dia.',
    reflectionQuestion: 'Qual conta sua hoje daria acesso a quase todas as outras se fosse invadida?',
    practicalAction: 'Ative o segundo fator de autenticação no seu e-mail principal de recuperação.',
    relatedTrackSlug: 'trilha-seguranca-cidadania-digital',
  },
  'pilula-golpes-e-fraudes-urgencia': {
    editorialSlug: 'golpes-e-manipulacao',
    format: 'analise_digital',
    subtitle: 'Como a pressa artificial tenta desligar o pensamento crítico antes de você checar a origem.',
    reflectionQuestion: 'Quando alguém exige um Pix ou código em minutos, quem ganha com a sua pressa?',
    practicalAction: 'Crie a regra pessoal de nunca decidir transferências sem confirmar por canal oficial independente.',
    relatedTrackSlug: 'trilha-educacao-financeira-prevencao',
  },
  'pilula-manipulacao-e-coercao': {
    editorialSlug: 'relacionamentos-e-limites',
    format: 'reflexao',
    subtitle: 'Sinais sutis de pressão emocional, culpa e isolamento disfarçados de urgência ou afeto.',
    reflectionQuestion: 'Uma relação saudável pede que você esconda decisões de pessoas em quem confia?',
    practicalAction: 'Liste duas pessoas de confiança fora do ambiente digital com quem você pode conversar sem filtros.',
    relatedTrackSlug: 'trilha-privacidade-protecao-dados',
  },
  'pilula-violencia-psicologica-digital': {
    editorialSlug: 'violencia-e-direitos-digitais',
    format: 'conscientizacao',
    subtitle: 'Humilhação, intimidação e perseguição por mensagens também deixam marcas — e não são normais.',
    reflectionQuestion: 'Você costuma minimizar ofensas online dizendo que "foi só na internet"?',
    practicalAction: 'Salve capturas completas com data e identificador antes de bloquear perfis abusivos.',
    relatedTrackSlug: 'trilha-direitos-mulheres-ambiente-digital',
  },
  'pilula-violencia-sexual-digital': {
    editorialSlug: 'violencia-e-direitos-digitais',
    format: 'guia_pratico',
    subtitle: 'Exposição íntima sem consentimento é violência prevista em lei — e a culpa nunca é da vítima.',
    reflectionQuestion: 'Você saberia onde buscar apoio imediato sem precisar enfrentar isso sozinha?',
    practicalAction: 'Conheça os canais gratuitos da Central de Proteção AURA (Ligue 180, DEAM e SaferNet).',
    relatedTrackSlug: 'trilha-direitos-mulheres-ambiente-digital',
  },
  'pilula-privacidade-protecao-dados': {
    editorialSlug: 'privacidade-e-identidade',
    format: 'lista_educativa',
    subtitle: 'Pequenos rastros de localização, fotos e permissões contam mais sobre sua rotina do que parece.',
    reflectionQuestion: 'Quantos aplicativos têm acesso contínuo à sua localização neste exato momento?',
    practicalAction: 'Revise as permissões de localização e câmera no celular e deixe apenas o essencial ativo.',
    relatedTrackSlug: 'trilha-privacidade-protecao-dados',
  },
  'pilula-direitos-digitais-lgpd': {
    editorialSlug: 'violencia-e-direitos-digitais',
    format: 'artigo',
    subtitle: 'Seus dados pertencem a você: conheça os direitos básicos garantidos pela legislação brasileira.',
    reflectionQuestion: 'Você sabe como exigir explicação ou exclusão quando um serviço usa seus dados sem clareza?',
    practicalAction: 'Explore a trilha de Privacidade e Proteção de Dados (LGPD) para aprofundar seus direitos.',
    relatedTrackSlug: 'trilha-privacidade-protecao-dados',
  },
  'pilula-ia-pensamento-critico': {
    editorialSlug: 'inteligencia-artificial',
    format: 'analise_digital',
    subtitle: 'Vozes clonadas, imagens realistas e textos persuasivos exigem novos hábitos de verificação.',
    reflectionQuestion: 'Se você recebesse um áudio urgente de alguém conhecido pedindo dinheiro, como confirmaria?',
    practicalAction: 'Combine uma pergunta de verificação fora do aplicativo com familiares próximos.',
    relatedTrackSlug: 'trilha-ia-e-tecnologia-critica',
  },
  'pilula-autonomia-tecnologica-acessibilidade': {
    editorialSlug: 'tecnologia-e-sociedade',
    format: 'artigo',
    subtitle: 'Tecnologia acessível não é favor: é direito de adaptar ferramentas ao seu jeito de ler, ouvir e navegar.',
    reflectionQuestion: 'Quais ajustes de contraste, fonte ou ritmo deixariam sua leitura digital mais tranquila?',
    practicalAction: 'Personalize o painel AURA Inclusive no menu lateral segundo o seu conforto visual e cognitivo.',
    relatedTrackSlug: 'trilha-inclusao-acessibilidade-digital',
  },
  'pilula-trabalho-renda-segura': {
    editorialSlug: 'carreira-e-oportunidades',
    format: 'guia_pratico',
    subtitle: 'Como avaliar propostas de emprego remoto, freelas e oportunidades digitais sem cair em taxas falsas.',
    reflectionQuestion: 'Por que uma vaga de emprego legítima cobraria depósito prévio para você começar a trabalhar?',
    practicalAction: 'Cheque CNPJ e canais oficiais da empresa antes de enviar documentos pessoais.',
    relatedTrackSlug: 'trilha-carreira-desenvolvimento-digital',
  },
};

const NEW_EDITORIAL_ARTICLES = [
  {
    slug: 'quando-o-cuidado-vira-controle',
    title: 'QUANDO O CUIDADO VIRA CONTROLE?',
    subtitle:
      'Ele diz que quer proteger você. Pede sua localização, pergunta com quem você conversa e quer ter acesso às suas senhas. Em que momento o cuidado deixou de ser cuidado?',
    description:
      'Reflexão editorial sobre limites entre confiança, privacidade e controle digital disfarçado de proteção.',
    category: 'manipulacao_e_coercao' as KnowledgeCategory,
    editorialSlug: 'relacionamentos-e-limites',
    editorialFormat: 'reflexao' as EditorialFormat,
    estimatedReadMinutes: 3,
    featured: true,
    orderIndex: 11,
    relatedTrackSlug: 'trilha-privacidade-protecao-dados',
    authorName: 'Equipe Editorial AURA',
    content: {
      summary:
        'A linha entre cuidado e vigilância muitas vezes se apaga aos poucos. Entender onde termina o afeto e começa o controle devolve o poder de escolha.',
      sections: [
        {
          heading: 'Abertura',
          body: '"Ele diz que quer proteger você. Pede sua localização, pergunta com quem você conversa e quer ter acesso às suas senhas. Em que momento o cuidado deixou de ser cuidado?"',
        },
        {
          heading: 'Quando a proteção exige renúncia de autonomia',
          body: 'No cotidiano, o controle digital raramente começa como proibição explícita. Ele costuma chegar vestido de preocupação: "é só para eu saber que você chegou bem", "quem não deve não teme", "se você confia em mim, me passa sua senha". Com o tempo, porém, a necessidade constante de prestar contas transforma o celular em um instrumento de vigilância e reduz a liberdade de conversar, buscar ajuda ou errar em paz.',
        },
        {
          heading: 'Confiança não é sinônimo de transparência absoluta',
          body: 'Ter privacidade não significa esconder algo errado — significa preservar um espaço próprio de pensamento, amizades, trabalho e dignidade. Em relações saudáveis, limites digitais são respeitados sem punição emocional, ameaças ou desconfiança permanente.',
        },
      ],
    },
    highlights: [
      'Cuidado respeita limites; controle exige acesso irrestrito.',
      'Pedir senhas ou localização em tempo real como "prova de amor" é um sinal de alerta.',
      'Privacidade é um direito fundamental, inclusive dentro de relacionamentos.',
    ],
    attentionSignals: [
      'Pedidos recorrentes de senhas de redes sociais, e-mail ou aplicativo bancário.',
      'Exigência de localização compartilhada 24h com cobrança quando o sinal cai.',
      'Ciúme, irritação ou punição afetiva quando você demora a responder ou silencia notificações.',
    ],
    everydayExamples: [
      'Parceiro que instala aplicativo de rastreamento ou exige verificação da galeria de fotos.',
      'Mensagens insistentes questionando quem curtiu ou comentou suas publicações.',
    ],
    practicalGuidance: [
      'Observe como a pessoa reage quando você estabelece um limite simples de privacidade.',
      'Mantenha seu e-mail principal com senha exclusiva que só você conhece.',
    ],
    reflectionQuestion:
      'Você conseguiria dizer não a alguém que pede acesso às suas contas como prova de confiança?',
    practicalSituation:
      'Alguém próximo pede a senha do seu Instagram e o compartilhamento permanente da localização dizendo que é apenas para sua segurança.',
    practicalAction:
      'Revise agora as permissões de localização e os dispositivos conectados às suas contas.',
    references: [
      'AURA — Núcleo de Direitos Digitais e Limites nas Relações',
      'Ligue 180 — Central de Atendimento à Mulher (orientação gratuita 24h)',
    ],
  },
  {
    slug: 'mitos-e-verdades-privacidade-celular',
    title: 'Mitos e Verdades: "Quem não deve não precisa de senha"',
    subtitle:
      'Desmontando ideias comuns que enfraquecem a segurança e a privacidade das mulheres no uso cotidiano do celular.',
    description:
      'Série editorial de mitos e verdades sobre senhas, cadeado HTTPS e exposição de dados pessoais.',
    category: 'privacidade_e_protecao_de_dados' as KnowledgeCategory,
    editorialSlug: 'autoconhecimento-e-pensamento-critico',
    editorialFormat: 'mitos_e_verdades' as EditorialFormat,
    estimatedReadMinutes: 2,
    featured: false,
    orderIndex: 12,
    relatedTrackSlug: 'trilha-seguranca-cidadania-digital',
    authorName: 'Equipe Editorial AURA',
    content: {
      summary:
        'Ideias populares como "todo site com cadeado é confiável" ou "meu perfil é pequeno demais para sofrer golpe" criam uma falsa sensação de segurança.',
      sections: [
        {
          heading: 'Mito 1: Todo site com cadeado HTTPS é verdadeiro',
          body: 'Verdade prática: o cadeado indica apenas que a conexão está criptografada entre seu navegador e aquele servidor — inclusive páginas falsas usam HTTPS. O que valida a autenticidade é o domínio oficial completo.',
        },
        {
          heading: 'Mito 2: Só figuras públicas sofrem invasão ou vazamento',
          body: 'Golpes automatizados e tentativas de controle atingem principalmente contas comuns que reutilizam a mesma senha em vários serviços.',
        },
      ],
    },
    highlights: [
      'Cadeado HTTPS garante conexão criptografada, não idoneidade do site.',
      'Reutilizar senhas multiplica o impacto de qualquer vazamento.',
    ],
    attentionSignals: [
      'Links encurtados ou domínios com letras trocadas imitando bancos e lojas.',
    ],
    everydayExamples: [
      'Site falso de promoção exibindo cadeado verde no navegador.',
    ],
    practicalGuidance: [
      'Confira sempre o endereço completo antes de digitar qualquer senha.',
    ],
    reflectionQuestion:
      'Qual mito de segurança digital você já ouviu e considerou verdadeiro até hoje?',
    practicalSituation:
      'Receber um link promocional com cadeado de segurança no navegador pedindo login bancário.',
    practicalAction:
      'Acesse serviços financeiros digitando o endereço oficial ou abrindo o aplicativo já instalado.',
    references: ['CERT.br / NIC.br — Cartilha de Segurança para Internet'],
  },
  {
    slug: 'autonomia-financeira-comeca-na-informacao',
    title: 'Autonomia financeira também é proteção digital',
    subtitle:
      'Por que entender golpes, controle patrimonial e gestão do próprio dinheiro caminha junto com independência.',
    description:
      'Artigo editorial conectando educação financeira, prevenção de fraudes e caminhos gratuitos de formação.',
    category: 'trabalho_renda_e_tecnologia' as KnowledgeCategory,
    editorialSlug: 'autonomia-financeira',
    editorialFormat: 'artigo' as EditorialFormat,
    estimatedReadMinutes: 3,
    featured: false,
    orderIndex: 13,
    relatedTrackSlug: 'trilha-educacao-financeira-prevencao',
    authorName: 'Equipe Editorial AURA',
    content: {
      summary:
        'A falta de controle sobre contas, cartões e senhas bancárias é uma das formas mais silenciosas de vulnerabilidade. Aprender a gerir recursos com segurança fortalece a independência.',
      sections: [
        {
          heading: 'Dinheiro, acesso e autonomia',
          body: 'Quando outra pessoa concentra todas as senhas bancárias ou decide sobre cada movimentação financeira, a dependência econômica limita escolhas. Pequenos passos de organização — como manter conta própria protegida por biometria e conhecer limites do Pix — constroem liberdade prática.',
        },
      ],
    },
    highlights: [
      'Controle financeiro próprio protege contra violência patrimonial e fraudes.',
      'Cursos gratuitos do Banco Central e Fundação Bradesco ampliam repertório sem custo.',
    ],
    attentionSignals: [
      'Pressão para assumir empréstimos ou repassar senhas de aplicativos bancários.',
    ],
    everydayExamples: [
      'Organizar reserva pessoal em conta individual com verificação em duas etapas.',
    ],
    practicalGuidance: [
      'Ajuste limites noturnos do Pix e revise notificações de movimentação no seu banco.',
    ],
    reflectionQuestion:
      'Você tem controle total e exclusivo sobre as senhas e acessos das suas contas financeiras?',
    practicalSituation:
      'Configurar limites de transferência e notificações instantâneas no aplicativo bancário.',
    practicalAction:
      'Revise hoje o limite de Pix e ative alertas de movimentação no aplicativo do seu banco.',
    references: ['Banco Central do Brasil — Cidadania Financeira'],
  },
];

/**
 * Executa seed idempotente da reestruturação educacional (Trilhas externas + Pílulas editoriais).
 * Preserva integralmente os dados e contagens base esperadas por seedKnowledgeContent.
 */
export async function seedEducationContent(prisma: PrismaClient): Promise<{
  learningCategoriesCount: number;
  platformsCount: number;
  learningTracksCount: number;
  externalCoursesCount: number;
  editorialCategoriesCount: number;
  editorialPillsCount: number;
}> {
  const learningCategoryMap = new Map<string, string>();
  for (const cat of LEARNING_CATEGORIES_SEED) {
    const saved = await prisma.learningCategory.upsert({
      where: { slug: cat.slug },
      create: cat,
      update: {
        name: cat.name,
        description: cat.description,
        orderIndex: cat.orderIndex,
        active: true,
      },
      select: { id: true, slug: true },
    });
    learningCategoryMap.set(saved.slug, saved.id);
  }

  const platformMap = new Map<string, string>();
  for (const plat of PLATFORMS_SEED) {
    const saved = await prisma.externalPlatform.upsert({
      where: { slug: plat.slug },
      create: plat,
      update: {
        name: plat.name,
        officialUrl: plat.officialUrl,
        description: plat.description,
        trusted: true,
      },
      select: { id: true, slug: true },
    });
    platformMap.set(saved.slug, saved.id);
  }

  const editorialCategoryMap = new Map<string, string>();
  for (const edCat of EDITORIAL_CATEGORIES_SEED) {
    const saved = await prisma.editorialCategory.upsert({
      where: { slug: edCat.slug },
      create: edCat,
      update: {
        name: edCat.name,
        description: edCat.description,
        orderIndex: edCat.orderIndex,
        active: true,
      },
      select: { id: true, slug: true },
    });
    editorialCategoryMap.set(saved.slug, saved.id);
  }

  const trackMap = new Map<string, string>();
  const moduleMap = new Map<string, string>();

  for (const track of LEARNING_TRACKS_SEED) {
    const categoryId = learningCategoryMap.get(track.categorySlug)!;
    const savedTrack = await prisma.learningTrack.upsert({
      where: { slug: track.slug },
      create: {
        slug: track.slug,
        title: track.title,
        description: track.description,
        objective: track.objective,
        categoryId,
        level: track.level,
        featured: track.featured,
        status: 'published',
        orderIndex: track.orderIndex,
        relatedPillCategories: track.relatedPillCategories as unknown as Prisma.InputJsonValue,
        complementaryResources: track.complementaryResources as unknown as Prisma.InputJsonValue,
        legacyLumeTrackSlug: track.legacyLumeTrackSlug ?? null,
      },
      update: {
        title: track.title,
        description: track.description,
        objective: track.objective,
        categoryId,
        level: track.level,
        featured: track.featured,
        status: 'published',
        orderIndex: track.orderIndex,
        relatedPillCategories: track.relatedPillCategories as unknown as Prisma.InputJsonValue,
        complementaryResources: track.complementaryResources as unknown as Prisma.InputJsonValue,
        legacyLumeTrackSlug: track.legacyLumeTrackSlug ?? null,
      },
      select: { id: true, slug: true },
    });
    trackMap.set(savedTrack.slug, savedTrack.id);

    for (const mod of track.modules) {
      const savedMod = await prisma.learningTrackModule.upsert({
        where: { slug: mod.slug },
        create: {
          trackId: savedTrack.id,
          slug: mod.slug,
          title: mod.title,
          description: mod.description,
          orderIndex: mod.orderIndex,
        },
        update: {
          trackId: savedTrack.id,
          title: mod.title,
          description: mod.description,
          orderIndex: mod.orderIndex,
        },
        select: { id: true, slug: true },
      });
      moduleMap.set(savedMod.slug, savedMod.id);
    }
  }

  for (const course of EXTERNAL_COURSES_SEED) {
    await prisma.externalCourse.upsert({
      where: { slug: course.slug },
      create: {
        slug: course.slug,
        title: course.title,
        description: course.description,
        platformId: platformMap.get(course.platformSlug)!,
        officialUrl: course.officialUrl,
        categoryId: learningCategoryMap.get(course.categorySlug)!,
        trackId: trackMap.get(course.trackSlug) ?? null,
        trackModuleId: moduleMap.get(course.moduleSlug) ?? null,
        workloadHours: course.workloadHours,
        level: course.level,
        language: course.language,
        modality: course.modality,
        prerequisites: course.prerequisites,
        availabilityStatus: course.availabilityStatus,
        lastVerifiedAt: VERIFIED_DATE,
        pricingModel: course.pricingModel,
        isFreeVerified: course.isFreeVerified,
        certificateInfo: course.certificateInfo,
        additionalCostsInfo: course.additionalCostsInfo,
        featured: course.featured,
        orderIndex: course.orderIndex,
      },
      update: {
        title: course.title,
        description: course.description,
        platformId: platformMap.get(course.platformSlug)!,
        officialUrl: course.officialUrl,
        categoryId: learningCategoryMap.get(course.categorySlug)!,
        trackId: trackMap.get(course.trackSlug) ?? null,
        trackModuleId: moduleMap.get(course.moduleSlug) ?? null,
        workloadHours: course.workloadHours,
        level: course.level,
        language: course.language,
        modality: course.modality,
        prerequisites: course.prerequisites,
        availabilityStatus: course.availabilityStatus,
        lastVerifiedAt: VERIFIED_DATE,
        pricingModel: course.pricingModel,
        isFreeVerified: course.isFreeVerified,
        certificateInfo: course.certificateInfo,
        additionalCostsInfo: course.additionalCostsInfo,
        featured: course.featured,
        orderIndex: course.orderIndex,
      },
    });
  }

  // Enriquecer as 10 pílulas existentes preservando slugs e questões
  for (const [slug, meta] of Object.entries(EXISTING_PILL_EDITORIAL_MAP)) {
    const existing = await prisma.knowledgePill.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!existing) continue;

    await prisma.knowledgePill.update({
      where: { id: existing.id },
      data: {
        subtitle: meta.subtitle,
        editorialFormat: meta.format,
        editorialCategoryId: editorialCategoryMap.get(meta.editorialSlug) ?? null,
        reflectionQuestion: meta.reflectionQuestion,
        practicalAction: meta.practicalAction,
        relatedTrackId: trackMap.get(meta.relatedTrackSlug) ?? null,
        quizOptional: true,
        publishedAt: VERIFIED_DATE,
      },
    });
  }

  // Semear publicações editoriais autorais (incluindo "QUANDO O CUIDADO VIRA CONTROLE?")
  for (const article of NEW_EDITORIAL_ARTICLES) {
    await prisma.knowledgePill.upsert({
      where: { slug: article.slug },
      create: {
        slug: article.slug,
        title: article.title,
        subtitle: article.subtitle,
        description: article.description,
        category: article.category,
        editorialFormat: article.editorialFormat,
        editorialCategoryId: editorialCategoryMap.get(article.editorialSlug) ?? null,
        content: article.content as unknown as Prisma.InputJsonValue,
        estimatedReadMinutes: article.estimatedReadMinutes,
        attentionSignals: article.attentionSignals as unknown as Prisma.InputJsonValue,
        everydayExamples: article.everydayExamples as unknown as Prisma.InputJsonValue,
        practicalGuidance: article.practicalGuidance as unknown as Prisma.InputJsonValue,
        highlights: article.highlights as unknown as Prisma.InputJsonValue,
        reflectionQuestion: article.reflectionQuestion,
        practicalSituation: article.practicalSituation,
        practicalAction: article.practicalAction,
        references: article.references as unknown as Prisma.InputJsonValue,
        featured: article.featured,
        quizOptional: true,
        authorName: article.authorName,
        publishedAt: VERIFIED_DATE,
        relatedTrackId: trackMap.get(article.relatedTrackSlug) ?? null,
        isDemoContent: false,
        status: 'published',
        orderIndex: article.orderIndex,
      },
      update: {
        title: article.title,
        subtitle: article.subtitle,
        description: article.description,
        category: article.category,
        editorialFormat: article.editorialFormat,
        editorialCategoryId: editorialCategoryMap.get(article.editorialSlug) ?? null,
        content: article.content as unknown as Prisma.InputJsonValue,
        estimatedReadMinutes: article.estimatedReadMinutes,
        attentionSignals: article.attentionSignals as unknown as Prisma.InputJsonValue,
        everydayExamples: article.everydayExamples as unknown as Prisma.InputJsonValue,
        practicalGuidance: article.practicalGuidance as unknown as Prisma.InputJsonValue,
        highlights: article.highlights as unknown as Prisma.InputJsonValue,
        reflectionQuestion: article.reflectionQuestion,
        practicalSituation: article.practicalSituation,
        practicalAction: article.practicalAction,
        references: article.references as unknown as Prisma.InputJsonValue,
        featured: article.featured,
        quizOptional: true,
        authorName: article.authorName,
        publishedAt: VERIFIED_DATE,
        relatedTrackId: trackMap.get(article.relatedTrackSlug) ?? null,
        status: 'published',
        orderIndex: article.orderIndex,
      },
    });
  }

  return {
    learningCategoriesCount: LEARNING_CATEGORIES_SEED.length,
    platformsCount: PLATFORMS_SEED.length,
    learningTracksCount: LEARNING_TRACKS_SEED.length,
    externalCoursesCount: EXTERNAL_COURSES_SEED.length,
    editorialCategoriesCount: EDITORIAL_CATEGORIES_SEED.length,
    editorialPillsCount: NEW_EDITORIAL_ARTICLES.length,
  };
}
