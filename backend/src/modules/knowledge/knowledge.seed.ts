import type { Prisma, PrismaClient } from '@prisma/client';
import { EXTRA_PILL_QUESTIONS } from './knowledge.extra-questions.js';
import type {
  KnowledgeBadgeCategory,
  KnowledgeCategory,
  PillContentPayload,
  QuizQuestionOptionStored,
} from './knowledge.types.js';

interface SeedQuestion {
  questionKey: string;
  orderIndex: number;
  prompt: string;
  options: QuizQuestionOptionStored[];
}

interface SeedPill {
  slug: string;
  title: string;
  description: string;
  category: KnowledgeCategory;
  estimatedReadMinutes: number;
  orderIndex: number;
  content: PillContentPayload;
  attentionSignals: string[];
  everydayExamples: string[];
  practicalGuidance: string[];
  references: string[];
  questions: SeedQuestion[];
}

interface SeedBadge {
  code: string;
  name: string;
  category: KnowledgeBadgeCategory;
  description: string;
  criteriaDescription: string;
  criteriaType:
    | 'reads_count'
    | 'quizzes_passed'
    | 'perfect_quizzes'
    | 'categories_explored'
    | 'category_mastery'
    | 'points_total'
    | 'hierarchy_level'
    | 'preferences_customized'
    | 'agent_conversations';
  criteriaTarget: number;
  criteriaCategory?: KnowledgeCategory;
  pointsBonus: number;
  orderIndex: number;
}

export const KNOWLEDGE_CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  seguranca_digital: 'Segurança digital',
  golpes_e_fraudes: 'Golpes e fraudes',
  manipulacao_e_coercao: 'Manipulação e coerção',
  violencia_psicologica_e_emocional: 'Violência psicológica e emocional',
  violencia_sexual_digital: 'Violência sexual digital',
  privacidade_e_protecao_de_dados: 'Privacidade e proteção de dados',
  direitos_digitais_e_lgpd: 'Direitos digitais e LGPD',
  ia_e_pensamento_critico: 'Inteligência artificial e pensamento crítico',
  autonomia_tecnologica: 'Autonomia tecnológica',
  trabalho_renda_e_tecnologia: 'Trabalho, renda e tecnologia',
};

export const BADGE_CATEGORY_LABELS: Record<KnowledgeBadgeCategory, string> = {
  descoberta: 'Descoberta',
  consistencia: 'Consistência',
  seguranca_digital: 'Segurança digital',
  pensamento_critico: 'Pensamento crítico',
  comunidade: 'Comunidade',
  autonomia_tecnologica: 'Autonomia tecnológica',
};

const SEED_PILLS: SeedPill[] = [
  {
    slug: 'pilula-seguranca-digital-camadas',
    title: 'Camadas de proteção para contas e códigos',
    description:
      'Entenda como senhas únicas, autenticação em duas etapas e controle de sessões protegem sua identidade digital.',
    category: 'seguranca_digital',
    estimatedReadMinutes: 4,
    orderIndex: 1,
    content: {
      summary:
        'Conteúdo demonstrativo sobre proteção prática de contas sem depender de soluções complexas.',
      sections: [
        {
          heading: 'Por que uma senha forte não basta sozinha',
          body: 'Quando você repete a mesma senha em vários serviços, um vazamento em um site menor pode abrir caminho para contas principais. Usar frases-senha diferentes e ativar a verificação em duas etapas cria barreiras independentes.',
        },
        {
          heading: 'Códigos de verificação pertencem apenas a você',
          body: 'Códigos recebidos por SMS ou aplicativo autenticador servem para confirmar sua identidade ou autorizar novos aparelhos. Nenhuma equipe de suporte legítima ou pessoa conhecida precisa receber esse código.',
        },
      ],
    },
    attentionSignals: [
      'Alguém pede um código de 6 dígitos alegando que enviou por engano para o seu celular.',
      'Notificações inesperadas de novo login em horário ou cidade desconhecidos.',
      'Reutilização da mesma senha entre redes sociais e serviços bancários.',
    ],
    everydayExamples: [
      'Exemplo fictício: um contato conhecido tem a conta invadida e envia mensagem pedindo o código de SMS para confirmar um "sorteio".',
      'Exemplo fictício: aviso de acesso em navegador desconhecido permite encerrar sessões remotamente.',
    ],
    practicalGuidance: [
      'Use um aplicativo autenticador em vez de depender apenas de SMS quando disponível.',
      'Revise sessões ativas nas configurações de segurança dos aplicativos que mais usa.',
      'Crie frases-senha com 3 ou 4 palavras combinadas e sem datas pessoais.',
    ],
    references: [
      'Material institucional de demonstração AURA — Boas práticas de segurança de contas',
    ],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Um perfil conhecido pede o código de 6 dígitos que acabou de chegar por SMS no seu celular. O que esse pedido indica?',
        options: [
          {
            key: 'A',
            label: 'É um procedimento comum de recuperação que ajuda o contato.',
            isCorrect: false,
            feedback:
              'Códigos enviados para o seu número validam a sua própria conta ou troca de aparelho; compartilhá-los pode transferir seu acesso.',
          },
          {
            key: 'B',
            label: 'É um sinal de alerta de tentativa de acesso à sua conta; não compartilhe o código.',
            isCorrect: true,
            feedback:
              'Exato! Recusar o envio do código protege sua conta mesmo quando o pedido vem de um perfil aparentemente conhecido.',
          },
          {
            key: 'C',
            label: 'Só há risco se o código for enviado em redes sociais abertas.',
            isCorrect: false,
            feedback:
              'Mesmo em conversa privada, quem recebe seu código pode assumir ou autenticar acessos em seu nome.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Qual prática reduz o impacto caso um site secundário sofra vazamento de senhas?',
        options: [
          {
            key: 'A',
            label: 'Usar a mesma senha longa em todos os aplicativos para não esquecer.',
            isCorrect: false,
            feedback:
              'Repetir senhas permite ataques em cadeia: um único vazamento compromete outros serviços.',
          },
          {
            key: 'B',
            label: 'Utilizar senhas diferentes para serviços essenciais e ativar verificação em duas etapas.',
            isCorrect: true,
            feedback:
              'Correto! Senhas exclusivas somadas ao segundo fator isolam riscos entre serviços.',
          },
          {
            key: 'C',
            label: 'Trocar apenas a última letra da senha a cada ano.',
            isCorrect: false,
            feedback:
              'Pequenas variações previsíveis são fáceis de adivinhar por sistemas automatizados.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Ao perceber um login desconhecido nas suas configurações de conta, qual é a medida mais eficaz?',
        options: [
          {
            key: 'A',
            label: 'Encerrar todas as sessões ativas, trocar a senha e revisar o segundo fator.',
            isCorrect: true,
            feedback:
              'Muito bem! Encerrar sessões remove acessos abertos imediatamente enquanto a nova senha bloqueia novas entradas.',
          },
          {
            key: 'B',
            label: 'Aguardar alguns dias para ver se o aparelho desconecta sozinho.',
            isCorrect: false,
            feedback:
              'Esperar mantém o acesso desconhecido ativo e aumenta o risco de alteração de recuperação.',
          },
          {
            key: 'C',
            label: 'Desinstalar o aplicativo do seu próprio celular sem encerrar sessões.',
            isCorrect: false,
            feedback:
              'Desinstalar o app no seu aparelho não desconecta outros dispositivos já autenticados.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-golpes-e-fraudes-urgencia',
    title: 'Urgência artificial, phishing e links suspeitos',
    description:
      'Aprenda a reconhecer mensagens alarmistas que tentam acelerar decisões financeiras ou capturar senhas.',
    category: 'golpes_e_fraudes',
    estimatedReadMinutes: 4,
    orderIndex: 2,
    content: {
      summary:
        'Conteúdo demonstrativo sobre mecanismos de fraude digital baseados em urgência e falsos avisos.',
      sections: [
        {
          heading: 'A pressa como ferramenta de fraude',
          body: 'Mensagens fraudulentas frequentemente inventam prazos curtos como "sua conta será bloqueada em 10 minutos" para impedir que você consulte canais oficiais com tranquilidade.',
        },
        {
          heading: 'Verificação fora da mensagem recebida',
          body: 'Nunca utilize links ou telefones contidos dentro da própria mensagem suspeita. Abra diretamente o aplicativo oficial ou digite o endereço conhecido no navegador.',
        },
      ],
    },
    attentionSignals: [
      'Contagem regressiva ou ameaça de bloqueio imediato.',
      'Links encurtados ou endereços parecidos com marcas conhecidas, mas com pequenas alterações.',
      'Pedido de senha, token ou transferência via Pix para "desbloquear" algo.',
    ],
    everydayExamples: [
      'Exemplo fictício: SMS informando compra não reconhecida com link para "cancelar agora".',
      'Exemplo fictício: falso atendente ligando logo após o envio de um SMS alarmante.',
    ],
    practicalGuidance: [
      'Feche o link suspeito e abra o aplicativo oficial por conta própria.',
      'Consulte números oficiais no verso do cartão ou site oficial da instituição.',
      'Guarde capturas de tela se houver tentativa recorrente.',
    ],
    references: ['Material institucional de demonstração AURA — Prevenção a phishing e fraudes'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Você recebe um SMS informando bloqueio bancário em 15 minutos e pedindo confirmação de senha por um link. Qual ação é mais segura?',
        options: [
          {
            key: 'A',
            label: 'Abrir diretamente o aplicativo oficial do banco sem clicar no link do SMS.',
            isCorrect: true,
            feedback:
              'Correto! Validar fora da mensagem suspeita impede a entrega de credenciais em páginas falsas.',
          },
          {
            key: 'B',
            label: 'Clicar no link apenas para ver se o logotipo da página parece verdadeiro.',
            isCorrect: false,
            feedback:
              'Páginas falsas copiam logotipos facilmente, e o simples acesso pode expor dados ou induzir erro.',
          },
          {
            key: 'C',
            label: 'Responder ao SMS perguntando se a mensagem é verdadeira.',
            isCorrect: false,
            feedback:
              'Responder confirma que a linha está ativa e não valida a autenticidade do remetente.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Por que golpes costumam usar prazos curtos e tom de emergência?',
        options: [
          {
            key: 'A',
            label: 'Para reduzir o tempo de reflexão e evitar que você confira a informação em fontes oficiais.',
            isCorrect: true,
            feedback:
              'Exatamente. Pausar diante da urgência artificial devolve o controle da decisão a você.',
          },
          {
            key: 'B',
            label: 'Porque sistemas bancários legítimos sempre exigem confirmação em 10 minutos por SMS.',
            isCorrect: false,
            feedback:
              'Instituições confiáveis não solicitam senha nem fazem ultimatos por links externos.',
          },
          {
            key: 'C',
            label: 'Para melhorar a velocidade da conexão de internet.',
            isCorrect: false,
            feedback:
              'O objetivo é psicológico: provocar ansiedade para apressar a ação.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Caso você perceba que enviou dados em uma página suspeita, o que fazer primeiro?',
        options: [
          {
            key: 'A',
            label: 'Alterar a senha imediatamente pelo app oficial, avisar a instituição e revisar sessões.',
            isCorrect: true,
            feedback:
              'Excelente resposta! Agir rápido pelos canais oficiais reduz prejuízos e bloqueia o acesso indevido.',
          },
          {
            key: 'B',
            label: 'Apagar o histórico do navegador e não fazer mais nada.',
            isCorrect: false,
            feedback:
              'Limpar o histórico não altera a senha já enviada para terceiros.',
          },
          {
            key: 'C',
            label: 'Sentir culpa e evitar contar a qualquer pessoa ou banco.',
            isCorrect: false,
            feedback:
              'A responsabilidade da fraude é de quem a comete; acionar canais oficiais protege você rapidamente.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-manipulacao-e-coercao',
    title: 'Entre linhas: intimidade rápida, sigilo e coerção',
    description:
      'Como identificar táticas sutis de pressão emocional, isolamento e pedidos de segredo em interações digitais.',
    category: 'manipulacao_e_coercao',
    estimatedReadMinutes: 5,
    orderIndex: 3,
    content: {
      summary:
        'Conteúdo demonstrativo sobre leitura contextual de manipulação sem julgamento ou conclusões precipitadas.',
      sections: [
        {
          heading: 'Observar padrões, não apenas promessas',
          body: 'Vínculos saudáveis respeitam seu tempo, seus limites e sua rede de apoio. Quando alguém exige respostas imediatas, pede segredo contra familiares ou culpa você por impor limites, vale pausar e observar o padrão.',
        },
        {
          heading: 'Isolamento gradual',
          body: 'Pedidos como "não conte para suas amigas" ou "só eu entendo você" reduzem sua rede de verificação externa e tornam mais difícil pedir segunda opinião.',
        },
      ],
    },
    attentionSignals: [
      'Confiança absoluta exigida em poucos dias de conversa.',
      'Pedidos explícitos de segredo ou afastamento de pessoas próximas.',
      'Inversão de culpa quando você diz "não" ou pede tempo para pensar.',
    ],
    everydayExamples: [
      'Exemplo fictício: alguém diz "se você me considerasse mesmo, não teria dúvida em fazer esse favor agora".',
    ],
    practicalGuidance: [
      'Converse com uma pessoa de confiança sempre que sentir desconforto ou pressão por sigilo.',
      'Lembre-se de que dizer "não" ou pedir tempo é um limite legítimo.',
    ],
    references: ['Material institucional de demonstração AURA — Análise contextual de manipulação'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Qual combinação de comportamentos merece atenção preventiva em uma conversa recente?',
        options: [
          {
            key: 'A',
            label: 'Intimidade acelerada somada a pedido de segredo em relação à sua família.',
            isCorrect: true,
            feedback:
              'Correto! Aceleração de vínculo e pedido de sigilo dificultam que você peça orientação a pessoas próximas.',
          },
          {
            key: 'B',
            label: 'Respeito ao seu tempo de resposta e aceitação tranquila de limites.',
            isCorrect: false,
            feedback:
              'Respeitar tempo e limites é característica de comunicação saudável.',
          },
          {
            key: 'C',
            label: 'Conversa sobre interesses em comum sem pedidos urgentes.',
            isCorrect: false,
            feedback:
              'Interesses em comum sem pressão ou sigilo não configuram sinal de coerção.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Por que pedidos de sigilo costumam aparecer em situações de coerção?',
        options: [
          {
            key: 'A',
            label: 'Porque afastam opiniões externas que ajudariam você a perceber riscos ou contradições.',
            isCorrect: true,
            feedback:
              'Isso mesmo. Manter rede de apoio aberta fortalece sua autonomia de decisão.',
          },
          {
            key: 'B',
            label: 'Porque conversas privadas sempre são mais seguras quando isoladas.',
            isCorrect: false,
            feedback:
              'Privacidade é escolha sua, mas sigilo imposto sob pressão limita sua proteção.',
          },
          {
            key: 'C',
            label: 'Para economizar espaço de armazenamento no celular.',
            isCorrect: false,
            feedback:
              'O motivo está ligado ao controle social e emocional da situação.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Diante de culpa ou chantagem emocional após você negar um pedido, o que fortalece sua autonomia?',
        options: [
          {
            key: 'A',
            label: 'Manter o limite definido e conversar com alguém de confiança se precisar de apoio.',
            isCorrect: true,
            feedback:
              'Muito bem! Seus limites não precisam de aprovação externa para serem válidos.',
          },
          {
            key: 'B',
            label: 'Ceder ao pedido para evitar conflito imediato.',
            isCorrect: false,
            feedback:
              'Ceder sob pressão costuma reforçar novas exigências futuras.',
          },
          {
            key: 'C',
            label: 'Assumir que dizer não foi falta de empatia da sua parte.',
            isCorrect: false,
            feedback:
              'Proteger seu bem-estar e seus dados não é falta de empatia.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-violencia-psicologica-digital',
    title: 'Violência psicológica digital: controle e vigilância',
    description:
      'Reconheça sinais de controle de senhas, monitoramento constante e humilhação em ambientes virtuais.',
    category: 'violencia_psicologica_e_emocional',
    estimatedReadMinutes: 5,
    orderIndex: 4,
    content: {
      summary:
        'Conteúdo demonstrativo sobre autonomia nas relações digitais e reconhecimento de controle abusivo.',
      sections: [
        {
          heading: 'Privacidade não é desconfiança',
          body: 'Exigir suas senhas como "prova de amor", verificar mensagens sem consentimento, exigir localização em tempo real ou humilhar você em grupos configura controle abusivo, não cuidado.',
        },
        {
          heading: 'Autonomia e preservação de registros',
          body: 'Você tem direito à privacidade digital. Se vivenciar ameaças, perseguição ou humilhação recorrente, guardar registros com calma e buscar orientação especializada ajuda a retomar segurança.',
        },
      ],
    },
    attentionSignals: [
      'Exigência de senhas de redes sociais, banco ou celular.',
      'Monitoramento constante de localização e cobranças por demora em responder.',
      'Ridicularização pública ou ameaças veladas quando você discorda.',
    ],
    everydayExamples: [
      'Exemplo fictício: parceiro exige acesso contínuo ao histórico de localização e muda senhas do seu aparelho.',
    ],
    practicalGuidance: [
      'Revise contas conectadas ao seu e-mail e aparelhos com acesso à sua localização.',
      'Em situações de risco, priorize segurança pessoal e busque canais como o 180.',
    ],
    references: ['Material institucional de demonstração AURA — Relações digitais seguras'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Quando alguém exige suas senhas pessoais como "prova de confiança", como compreender essa exigência?',
        options: [
          {
            key: 'A',
            label: 'É uma prática normal e recomendada em qualquer relação próxima.',
            isCorrect: false,
            feedback:
              'Relacionamentos saudáveis respeitam individualidade e privacidade digital.',
          },
          {
            key: 'B',
            label: 'É um sinal de controle que compromete sua privacidade e autonomia.',
            isCorrect: true,
            feedback:
              'Correto! Privacidade digital é direito individual e não anula confiança saudável.',
          },
          {
            key: 'C',
            label: 'Só importa se houver perda financeira envolvida.',
            isCorrect: false,
            feedback:
              'Controle emocional e invasão de privacidade também afetam segurança e bem-estar.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Qual ajuste técnico ajuda a verificar se alguém tem acesso indevido à sua localização?',
        options: [
          {
            key: 'A',
            label: 'Conferir as permissões de localização e compartilhamento em tempo real nos aplicativos.',
            isCorrect: true,
            feedback:
              'Exato! Revisar compartilhamentos ativos permite retomar o controle sobre sua localização.',
          },
          {
            key: 'B',
            label: 'Apenas diminuir o brilho da tela.',
            isCorrect: false,
            feedback:
              'O brilho da tela não interfere em permissões de localização.',
          },
          {
            key: 'C',
            label: 'Mudar a foto de perfil mantendo os mesmos acessos compartilhados.',
            isCorrect: false,
            feedback:
              'Trocar a foto não revoga sessões ou permissões já concedidas.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Em caso de vigilância ou ameaças recorrentes, qual postura é mais segura?',
        options: [
          {
            key: 'A',
            label: 'Preservar evidências com discrição, acionar rede de apoio e buscar canais oficiais como o 180.',
            isCorrect: true,
            feedback:
              'Correto! Buscar apoio especializado e evitar confronto direto prioriza sua proteção.',
          },
          {
            key: 'B',
            label: 'Confrontar imediatamente em mensagem provocativa.',
            isCorrect: false,
            feedback:
              'Confronto direto pode escalar riscos em situações delicadas.',
          },
          {
            key: 'C',
            label: 'Apagar todas as provas antes de pedir ajuda.',
            isCorrect: false,
            feedback:
              'Manter registros ajuda caso você decida registrar ocorrência formal.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-violencia-sexual-digital',
    title: 'Consentimento digital e proteção contra extorsão',
    description:
      'Entenda seus direitos diante de exposição íntima não consentida, deepfakes e sextorsão.',
    category: 'violencia_sexual_digital',
    estimatedReadMinutes: 5,
    orderIndex: 5,
    content: {
      summary:
        'Conteúdo demonstrativo sobre acolhimento, não culpabilização e medidas imediatas diante de chantagem íntima.',
      sections: [
        {
          heading: 'A culpa nunca é de quem sofre a violação',
          body: 'Compartilhar uma imagem em confiança nunca autoriza divulgação a terceiros. A exposição não consentida e a chantagem com imagens íntimas ou manipuladas são violações graves da sua dignidade.',
        },
        {
          heading: 'O que fazer diante de chantagem (sextorsão)',
          body: 'Pagar ou ceder a exigências raramente encerra a extorsão — muitas vezes leva a novas cobranças. Salve provas com data e horário, bloqueie o contato se seguro e procure apoio policial especializado.',
        },
      ],
    },
    attentionSignals: [
      'Ameaça de divulgar fotos, vídeos ou montagens íntimas caso você não pague ou não faça algo.',
      'Pressão para envio de imagens íntimas sob ameaça de rompimento ou exposição.',
    ],
    everydayExamples: [
      'Exemplo fictício: perfil exige transferência financeira ameaçando enviar imagens para contatos da rede social.',
    ],
    practicalGuidance: [
      'Não pague nem ceda a novas exigências sob chantagem.',
      'Registre capturas de tela da conversa, perfil, URL e dados bancários informados.',
      'Procure DEAM, Delegacia de Crimes Cibernéticos, 180 ou 190 se houver risco imediato.',
    ],
    references: [
      'Material institucional de demonstração AURA — Proteção contra violência sexual digital',
    ],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Diante de uma chantagem ameaçando divulgar imagens íntimas se você não pagar, qual orientação protege melhor?',
        options: [
          {
            key: 'A',
            label: 'Pagar logo para encerrar o problema rapidamente.',
            isCorrect: false,
            feedback:
              'Pagamentos não garantem exclusão dos arquivos e costumam gerar novas extorsões.',
          },
          {
            key: 'B',
            label: 'Não ceder ao pagamento, guardar evidências e acionar apoio de confiança e canais oficiais.',
            isCorrect: true,
            feedback:
              'Correto! Guardar provas e buscar canais especializados protege seus direitos sem alimentar a extorsão.',
          },
          {
            key: 'C',
            label: 'Apagar sua própria conta imediatamente antes de salvar qualquer prova.',
            isCorrect: false,
            feedback:
              'Salvar URLs, mensagens e identificadores antes de encerrar ou bloquear ajuda na investigação.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Em situações de exposição íntima não consentida, de quem é a responsabilidade pela violação?',
        options: [
          {
            key: 'A',
            label: 'Exclusivamente de quem ameaça, manipula ou divulga sem consentimento.',
            isCorrect: true,
            feedback:
              'Exatamente. Consentimento para uma conversa privada não autoriza compartilhamento nem chantagem.',
          },
          {
            key: 'B',
            label: 'Da pessoa que confiou em alguém.',
            isCorrect: false,
            feedback:
              'Culpar a vítima impede o pedido de ajuda; a responsabilidade é de quem viola o consentimento.',
          },
          {
            key: 'C',
            label: 'De quem acessa a internet pelo celular.',
            isCorrect: false,
            feedback:
              'O uso da tecnologia não justifica violações ou crimes.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Quais registros ajudam caso você decida procurar uma delegacia especializada?',
        options: [
          {
            key: 'A',
            label: 'Capturas com perfil, endereço/URL, mensagens com data/hora e eventuais dados de cobrança.',
            isCorrect: true,
            feedback:
              'Correto! Informações completas facilitam a identificação da autoria e pedidos de remoção.',
          },
          {
            key: 'B',
            label: 'Apenas o primeiro nome do perfil sem link ou mensagens.',
            isCorrect: false,
            feedback:
              'Nomes simples podem se repetir; URLs e registros completos são muito mais úteis.',
          },
          {
            key: 'C',
            label: 'Nenhum registro é necessário.',
            isCorrect: false,
            feedback:
              'Preservar evidências fortalece medidas legais e pedidos de retirada de conteúdo.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-privacidade-protecao-dados',
    title: 'Minimização de dados e permissões de aplicativos',
    description:
      'Reduza sua exposição digital revisando permissões de câmera, microfone, contatos e localização.',
    category: 'privacidade_e_protecao_de_dados',
    estimatedReadMinutes: 4,
    orderIndex: 6,
    content: {
      summary:
        'Conteúdo demonstrativo sobre controle prático de dados pessoais no celular e em cadastros.',
      sections: [
        {
          heading: 'O princípio da minimização de dados',
          body: 'Quanto menos dados pessoais e permissões você entrega sem necessidade, menor o impacto caso um serviço sofra vazamento ou uso abusivo.',
        },
        {
          heading: 'Permissões proporcionais à função',
          body: 'Um aplicativo de edição de texto raramente precisa de acesso contínuo à sua localização exata ou lista de contatos. Conceda permissões apenas durante o uso quando realmente forem necessárias.',
        },
      ],
    },
    attentionSignals: [
      'Aplicativo simples pedindo acesso irrestrito a contatos, SMS e localização em segundo plano.',
      'Formulários solicitando CPF ou endereço sem justificativa legítima.',
    ],
    everydayExamples: [
      'Exemplo fictício: aplicativo de lanterna ou bloco de notas solicitando acesso à lista de contatos.',
    ],
    practicalGuidance: [
      'Configure localização para "somente durante o uso" ou "aproximada" quando possível.',
      'Revise periodicamente aplicativos conectados à sua conta principal e remova os que não usa.',
    ],
    references: ['Material institucional de demonstração AURA — Privacidade e minimização de dados'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt: 'O que significa aplicar minimização de dados no dia a dia?',
        options: [
          {
            key: 'A',
            label: 'Compartilhar apenas as informações e permissões estritamente necessárias para o serviço funcionar.',
            isCorrect: true,
            feedback:
              'Correto! Reduzir dados expostos diminui riscos de vazamentos e rastreamento indevido.',
          },
          {
            key: 'B',
            label: 'Conceder todas as permissões possíveis para evitar avisos na tela.',
            isCorrect: false,
            feedback:
              'Aceitar tudo amplia coleta de dados desnecessária.',
          },
          {
            key: 'C',
            label: 'Deixar todas as redes sociais públicas.',
            isCorrect: false,
            feedback:
              'Minimização busca controlar, não ampliar, a exposição.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Um aplicativo de anotações pede acesso contínuo à sua localização exata. Qual a melhor atitude?',
        options: [
          {
            key: 'A',
            label: 'Negar a permissão e avaliar se o aplicativo é realmente confiável.',
            isCorrect: true,
            feedback:
              'Isso mesmo! Permissões incompatíveis com a função do app são um sinal importante de alerta.',
          },
          {
            key: 'B',
            label: 'Permitir acesso sempre, inclusive com o aplicativo fechado.',
            isCorrect: false,
            feedback:
              'Acesso em segundo plano sem necessidade compromete sua privacidade de deslocamento.',
          },
          {
            key: 'C',
            label: 'Enviar seu endereço residencial nas notas para ajudar o app.',
            isCorrect: false,
            feedback:
              'Não há motivo para expor dados sensíveis em um app com pedido suspeito.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Por que a AURA utiliza nome de avatar em vez de exigir e-mail, CPF ou telefone?',
        options: [
          {
            key: 'A',
            label: 'Para reduzir coleta de dados pessoais identificáveis e proteger a privacidade da participante.',
            isCorrect: true,
            feedback:
              'Exato! Minimizar dados no próprio cadastro protege quem busca orientação sensível.',
          },
          {
            key: 'B',
            label: 'Porque navegadores não aceitam e-mail.',
            isCorrect: false,
            feedback:
              'Trata-se de uma escolha intencional de privacidade e proteção desde a concepção.',
          },
          {
            key: 'C',
            label: 'Para impedir que a participante recupere o acesso.',
            isCorrect: false,
            feedback:
              'A recuperação existe por meio da chave pessoal criptográfica sem expor documentos pessoais.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-direitos-digitais-lgpd',
    title: 'Direitos digitais e proteção de dados pessoais (LGPD)',
    description:
      'Conheça seus direitos básicos sobre dados pessoais, consentimento, correção e exclusão de informações.',
    category: 'direitos_digitais_e_lgpd',
    estimatedReadMinutes: 5,
    orderIndex: 7,
    content: {
      summary:
        'Conteúdo demonstrativo introdutório sobre direitos da titular de dados no ambiente digital.',
      sections: [
        {
          heading: 'Seus dados têm finalidade e limites',
          body: 'Organizações que coletam dados pessoais devem informar claramente para que eles serão usados, protegê-los contra acessos indevidos e respeitar pedidos de acesso, correção ou eliminação quando aplicável.',
        },
        {
          heading: 'Consentimento claro e revogável',
          body: 'Consentimento válido não deve ser escondido em textos confusos. Você tem direito a saber quem trata seus dados e revogar autorizações baseadas em consentimento.',
        },
      ],
    },
    attentionSignals: [
      'Serviços que não informam para que usam seus dados ou dificultam a exclusão da conta.',
      'Caixas pré-marcadas autorizando compartilhamento comercial amplo.',
    ],
    everydayExamples: [
      'Exemplo fictício: solicitar a exclusão de histórico de conversas em uma plataforma e confirmar que a ação foi concluída.',
    ],
    practicalGuidance: [
      'Leia ao menos o resumo de finalidade e compartilhamento antes de aceitar termos.',
      'Exerça o direito de excluir conversas ou contas que não deseja mais manter.',
    ],
    references: ['Material institucional de demonstração AURA — Noções iniciais sobre direitos digitais'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt: 'Qual é um direito básico da pessoa titular de dados pessoais em serviços digitais?',
        options: [
          {
            key: 'A',
            label: 'Saber com clareza qual é a finalidade do uso dos dados e poder solicitar correção ou exclusão quando cabível.',
            isCorrect: true,
            feedback:
              'Correto! Transparência, acesso, correção e eliminação fazem parte da proteção de dados.',
          },
          {
            key: 'B',
            label: 'Nunca poder apagar informações após clicar em "Aceitar" uma única vez.',
            isCorrect: false,
            feedback:
              'O consentimento pode ser revogado, respeitadas obrigações legais específicas.',
          },
          {
            key: 'C',
            label: 'Ter os dados vendidos livremente sem qualquer aviso.',
            isCorrect: false,
            feedback:
              'Compartilhamentos exigem base legal e transparência adequada.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'O que caracteriza um consentimento digital mais transparente?',
        options: [
          {
            key: 'A',
            label: 'Explicação em linguagem compreensível, com escolha livre e possibilidade de revogação.',
            isCorrect: true,
            feedback:
              'Exato! Transparência e linguagem simples fortalecem decisões conscientes.',
          },
          {
            key: 'B',
            label: 'Letras miúdas ocultando compartilhamento com terceiros desconhecidos.',
            isCorrect: false,
            feedback:
              'Falta de clareza prejudica a validade do consentimento informado.',
          },
          {
            key: 'C',
            label: 'Impedir a leitura do aviso antes da criação da conta.',
            isCorrect: false,
            feedback:
              'A informação precisa estar acessível antes da coleta.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Por que a possibilidade de excluir conversas sensíveis é importante em plataformas de apoio?',
        options: [
          {
            key: 'A',
            label: 'Garante controle contínuo sobre registros pessoais sensíveis e reduz exposição futura.',
            isCorrect: true,
            feedback:
              'Muito bem! Controle de exclusão protege a privacidade especialmente em contextos vulneráveis.',
          },
          {
            key: 'B',
            label: 'Serve apenas para melhorar a cor da interface.',
            isCorrect: false,
            feedback:
              'Exclusão efetiva é uma proteção real de privacidade e autodeterminação.',
          },
          {
            key: 'C',
            label: 'Permite que terceiros leiam as conversas apagadas.',
            isCorrect: false,
            feedback:
              'A exclusão visa justamente impedir acessos futuros ao conteúdo.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-ia-pensamento-critico',
    title: 'Inteligência artificial, limites e pensamento crítico',
    description:
      'Use ferramentas de IA com autonomia, validando respostas e protegendo dados confidenciais.',
    category: 'ia_e_pensamento_critico',
    estimatedReadMinutes: 4,
    orderIndex: 8,
    content: {
      summary:
        'Conteúdo demonstrativo sobre uso crítico e seguro de sistemas de inteligência artificial.',
      sections: [
        {
          heading: 'Tom confiante não garante verdade',
          body: 'Modelos de IA geram textos plausíveis estatisticamente, mas podem inventar fatos, leis ou referências com aparência muito convincente. Sempre confira decisões críticas em fontes oficiais.',
        },
        {
          heading: 'Proteja seus dados ao interagir com IA',
          body: 'Evite inserir senhas, documentos pessoais completos ou informações bancárias em ferramentas abertas. Use a IA para organizar ideias, aprender e preparar rascunhos, mantendo seu julgamento no centro.',
        },
      ],
    },
    attentionSignals: [
      'Respostas de IA citando leis ou estatísticas específicas sem fonte verificável.',
      'Vontade de colar documentos pessoais inteiros em chats públicos.',
    ],
    everydayExamples: [
      'Exemplo fictício: ferramenta de IA sugere número de telefone inexistente ou regra trabalhista desatualizada.',
    ],
    practicalGuidance: [
      'Valide informações jurídicas, médicas ou financeiras em canais oficiais.',
      'Omita nomes reais, CPFs e senhas ao pedir ajuda para redigir textos.',
    ],
    references: ['Material institucional de demonstração AURA — Uso crítico e responsável de IA'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt: 'Por que devemos revisar informações importantes geradas por inteligência artificial?',
        options: [
          {
            key: 'A',
            label: 'Porque sistemas de IA podem produzir erros convincentes e não substituem validação em fontes oficiais.',
            isCorrect: true,
            feedback:
              'Exato! Pensamento crítico significa usar a IA como apoio e conferir dados essenciais.',
          },
          {
            key: 'B',
            label: 'Porque modelos de IA nunca erram em temas jurídicos ou de segurança.',
            isCorrect: false,
            feedback:
              'Modelos podem cometer alucinações ou apresentar informações desatualizadas.',
          },
          {
            key: 'C',
            label: 'Porque textos longos sempre são falsos.',
            isCorrect: false,
            feedback:
              'O tamanho do texto não define sua veracidade; o critério é a verificação da fonte.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Ao usar uma ferramenta de IA para revisar um e-mail profissional, o que você deve evitar colar?',
        options: [
          {
            key: 'A',
            label: 'Senhas, tokens, documentos completos e dados bancários.',
            isCorrect: true,
            feedback:
              'Correto! Substituir dados sensíveis por marcadores genéricos preserva sua segurança.',
          },
          {
            key: 'B',
            label: 'O assunto geral do e-mail sem dados sensíveis.',
            isCorrect: false,
            feedback:
              'Contexto geral sem informações confidenciais pode ser compartilhado com segurança.',
          },
          {
            key: 'C',
            label: 'Saudações formais.',
            isCorrect: false,
            feedback:
              'Saudações não representam risco de privacidade.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Qual papel a IA deve ocupar na tomada de decisões pessoais ou profissionais?',
        options: [
          {
            key: 'A',
            label: 'Apoio para organizar opções e clareza, mantendo a decisão final com você.',
            isCorrect: true,
            feedback:
              'Muito bem! Tecnologia deve ampliar sua autonomia, nunca substituí-la.',
          },
          {
            key: 'B',
            label: 'Autoridade absoluta que decide por você sem questionamento.',
            isCorrect: false,
            feedback:
              'Terceirizar decisões críticas reduz controle e aumenta riscos.',
          },
          {
            key: 'C',
            label: 'Substituta de atendimento emergencial policial ou médico.',
            isCorrect: false,
            feedback:
              'Em emergências, procure sempre serviços oficiais especializados.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-autonomia-tecnologica-acessibilidade',
    title: 'Autonomia tecnológica e personalização acessível',
    description:
      'Descubra como ajustes de fonte, contraste, leitura e navegação por teclado tornam a tecnologia sua aliada.',
    category: 'autonomia_tecnologica',
    estimatedReadMinutes: 4,
    orderIndex: 9,
    content: {
      summary:
        'Conteúdo demonstrativo alinhado à AURA Inclusive sobre personalização acessível e independência digital.',
      sections: [
        {
          heading: 'A interface deve se adaptar a você',
          body: 'Ajustar tamanho de fonte, alto contraste, espaçamento entre linhas, redução de movimento ou linguagem simplificada ajuda cada pessoa a navegar com conforto — sem precisar se encaixar em um padrão único.',
        },
        {
          heading: 'Independência no dia a dia digital',
          body: 'Conhecer recursos de acessibilidade do navegador e da plataforma amplia a autonomia para acessar serviços públicos, estudos, trabalho e ferramentas de proteção.',
        },
      ],
    },
    attentionSignals: [
      'Textos muito pequenos ou com baixo contraste que causam fadiga visual.',
      'Animações intensas que dificultam leitura ou foco.',
    ],
    everydayExamples: [
      'Exemplo fictício: ativar alto contraste e linguagem simplificada na AURA Inclusive para ler com mais rapidez e conforto.',
    ],
    practicalGuidance: [
      'Personalize suas preferências na página AURA Inclusive conforme sua preferência atual.',
      'Teste navegar usando a tecla Tab para conhecer atalhos previsíveis.',
    ],
    references: ['Material institucional de demonstração AURA — AURA Inclusive e autonomia'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt: 'Qual é o objetivo principal das preferências da AURA Inclusive?',
        options: [
          {
            key: 'A',
            label: 'Permitir que cada pessoa adapte leitura, contraste, movimento e linguagem às suas preferências sem rótulos.',
            isCorrect: true,
            feedback:
              'Exato! Cada preferência é independente e serve para dar conforto e autonomia sem classificar ninguém.',
          },
          {
            key: 'B',
            label: 'Diagnosticar condições médicas automaticamente.',
            isCorrect: false,
            feedback:
              'A plataforma nunca faz diagnósticos nem infere condições pessoais.',
          },
          {
            key: 'C',
            label: 'Bloquear alterações depois do primeiro acesso.',
            isCorrect: false,
            feedback:
              'Você pode ajustar e reverter preferências a qualquer momento.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Ativar o modo de alto contraste obriga você a aumentar o tamanho da fonte também?',
        options: [
          {
            key: 'A',
            label: 'Não, as preferências funcionam de forma independente entre si.',
            isCorrect: true,
            feedback:
              'Correto! Você combina apenas os ajustes que fazem sentido para o seu momento.',
          },
          {
            key: 'B',
            label: 'Sim, todas as opções mudam juntas automaticamente.',
            isCorrect: false,
            feedback:
              'A arquitetura garante independência total entre cada configuração.',
          },
          {
            key: 'C',
            label: 'Apenas se o modo reduzido de movimento estiver desligado.',
            isCorrect: false,
            feedback:
              'Não há dependência obrigatória entre contraste e movimento.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Como a navegação por teclado contribui para a autonomia tecnológica?',
        options: [
          {
            key: 'A',
            label: 'Permite percorrer links, botões e formulários de forma previsível sem depender apenas do mouse.',
            isCorrect: true,
            feedback:
              'Isso mesmo! Foco visível e ordem lógica beneficiam diferentes perfis e tecnologias assistivas.',
          },
          {
            key: 'B',
            label: 'Desativa a leitura de tela.',
            isCorrect: false,
            feedback:
              'Pelo contrário, navegação por teclado trabalha em conjunto com leitores de tela.',
          },
          {
            key: 'C',
            label: 'Impede o preenchimento de formulários.',
            isCorrect: false,
            feedback:
              'Facilita o acesso completo a campos e controles.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pilula-trabalho-renda-segura',
    title: 'Trabalho remoto e renda digital sem armadilhas',
    description:
      'Avalie propostas de trabalho online identificando taxas prévias abusivas e promessas irreais.',
    category: 'trabalho_renda_e_tecnologia',
    estimatedReadMinutes: 4,
    orderIndex: 10,
    content: {
      summary:
        'Conteúdo demonstrativo sobre geração de renda com tecnologia e prevenção a fraudes de falso emprego.',
      sections: [
        {
          heading: 'Você trabalha para receber, não paga para trabalhar',
          body: 'Ofertas que prometem ganhos imediatos muito acima do mercado e exigem "depósito de cadastro", "taxa de liberação" ou pagamento em poucos minutos são sinais fortes de fraude.',
        },
        {
          heading: 'Verificação de contratantes e proteção de documentos',
          body: 'Antes de enviar cópias de documentos ou assinar acordos, pesquise a empresa em registros públicos e prefira plataformas e canais profissionais verificáveis.',
        },
      ],
    },
    attentionSignals: [
      'Exigência de pagamento antecipado para liberar vaga ou saque de tarefas.',
      'Pressão com prazo de 15 minutos para decidir sem pesquisar.',
      'Pedido imediato de fotos de documentos antes de entrevista ou contrato claro.',
    ],
    everydayExamples: [
      'Exemplo fictício: mensagem oferecendo ganho diário alto por curtidas, exigindo Pix inicial para "ativar a conta".',
    ],
    practicalGuidance: [
      'Recuse qualquer pagamento prévio para conseguir emprego ou liberar remuneração.',
      'Verifique CNPJ, domínio oficial e avaliações independentes antes de enviar documentos.',
    ],
    references: ['Material institucional de demonstração AURA — Renda digital segura'],
    questions: [
      {
        questionKey: 'Q1',
        orderIndex: 1,
        prompt:
          'Uma proposta de renda online pede um depósito de R$ 80 em 15 minutos para "liberar seu cadastro". O que fazer?',
        options: [
          {
            key: 'A',
            label: 'Recusar o depósito e não enviar documentos, pois vagas legítimas não cobram taxa prévia.',
            isCorrect: true,
            feedback:
              'Correto! Recusar taxas prévias protege seu dinheiro e evita fraudes em cascata.',
          },
          {
            key: 'B',
            label: 'Pagar rapidamente para não perder a oportunidade.',
            isCorrect: false,
            feedback:
              'Urgência somada a depósito prévio é característica clássica de golpe de falso emprego.',
          },
          {
            key: 'C',
            label: 'Enviar fotos do seu documento antes de pagar para garantir prioridade.',
            isCorrect: false,
            feedback:
              'Enviar documentos a perfis não verificados expõe você a falsidade ideológica.',
          },
        ],
      },
      {
        questionKey: 'Q2',
        orderIndex: 2,
        prompt: 'Qual critério ajuda a avaliar se uma oportunidade remota é confiável?',
        options: [
          {
            key: 'A',
            label: 'Transparência sobre a atividade, contrato ou canal oficial verificável e ausência de cobrança para trabalhar.',
            isCorrect: true,
            feedback:
              'Exato! Clareza contratual e canais verificáveis dão segurança para sua atuação profissional.',
          },
          {
            key: 'B',
            label: 'Promessa de lucro garantido sem explicar qual trabalho será feito.',
            isCorrect: false,
            feedback:
              'Promessas vagas com retorno garantido alto são sinais de risco.',
          },
          {
            key: 'C',
            label: 'Contato exclusivo por perfil recém-criado sem nome de empresa.',
            isCorrect: false,
            feedback:
              'Falta de identificação verificável dificulta responsabilização.',
          },
        ],
      },
      {
        questionKey: 'Q3',
        orderIndex: 3,
        prompt: 'Como a tecnologia pode apoiar sua autonomia financeira com segurança?',
        options: [
          {
            key: 'A',
            label: 'Combinando capacitação contínua, ferramentas digitais confiáveis e verificação crítica de propostas.',
            isCorrect: true,
            feedback:
              'Excelente! Conhecimento aliado à análise crítica fortalece oportunidades reais e seguras.',
          },
          {
            key: 'B',
            label: 'Compartilhando sua senha bancária com plataformas de tarefas.',
            isCorrect: false,
            feedback:
              'Nunca compartilhe credenciais bancárias para receber por trabalhos.',
          },
          {
            key: 'C',
            label: 'Aceitando qualquer link de cadastro enviado por desconhecidos.',
            isCorrect: false,
            feedback:
              'Verifique sempre a origem antes de preencher cadastros.',
          },
        ],
      },
    ],
  },
];

const SEED_BADGES: SeedBadge[] = [
  // Categoria 1: Descoberta (5)
  {
    code: 'descoberta_primeira_leitura',
    name: 'Primeira Leitura',
    category: 'descoberta',
    description: 'Concluiu sua primeira pílula de conhecimento na AURA.',
    criteriaDescription: 'Ler pelo menos 1 pílula publicada.',
    criteriaType: 'reads_count',
    criteriaTarget: 1,
    pointsBonus: 10,
    orderIndex: 1,
  },
  {
    code: 'descoberta_primeiro_quiz',
    name: 'Mente Curiosa',
    category: 'descoberta',
    description: 'Validou sua compreensão ao ser aprovada no primeiro quiz.',
    criteriaDescription: 'Ser aprovada em pelo menos 1 quiz de pílula.',
    criteriaType: 'quizzes_passed',
    criteriaTarget: 1,
    pointsBonus: 15,
    orderIndex: 2,
  },
  {
    code: 'descoberta_tres_temas',
    name: 'Horizonte Aberto',
    category: 'descoberta',
    description: 'Explorou conteúdos em três categorias diferentes de conhecimento.',
    criteriaDescription: 'Concluir leitura em 3 categorias distintas.',
    criteriaType: 'categories_explored',
    criteriaTarget: 3,
    pointsBonus: 20,
    orderIndex: 3,
  },
  {
    code: 'descoberta_cinco_temas',
    name: 'Olhar Amplo',
    category: 'descoberta',
    description: 'Expandiu seu repertório por metade das categorias da plataforma.',
    criteriaDescription: 'Concluir leitura em 5 categorias distintas.',
    criteriaType: 'categories_explored',
    criteriaTarget: 5,
    pointsBonus: 25,
    orderIndex: 4,
  },
  {
    code: 'descoberta_dez_temas',
    name: 'Mapa Completo',
    category: 'descoberta',
    description: 'Visitou todas as dez categorias de conhecimento da AURA.',
    criteriaDescription: 'Concluir leitura em todas as 10 categorias.',
    criteriaType: 'categories_explored',
    criteriaTarget: 10,
    pointsBonus: 40,
    orderIndex: 5,
  },

  // Categoria 2: Consistência (5)
  {
    code: 'consistencia_tres_pilulas',
    name: 'Ritmo Inicial',
    category: 'consistencia',
    description: 'Manteve o hábito de aprendizagem concluindo três pílulas.',
    criteriaDescription: 'Ler 3 pílulas de conhecimento.',
    criteriaType: 'reads_count',
    criteriaTarget: 3,
    pointsBonus: 15,
    orderIndex: 1,
  },
  {
    code: 'consistencia_cinco_pilulas',
    name: 'Passo Firme',
    category: 'consistencia',
    description: 'Completou cinco leituras contextualizadas com foco e constância.',
    criteriaDescription: 'Ler 5 pílulas de conhecimento.',
    criteriaType: 'reads_count',
    criteriaTarget: 5,
    pointsBonus: 20,
    orderIndex: 2,
  },
  {
    code: 'consistencia_oito_pilulas',
    name: 'Jornada Contínua',
    category: 'consistencia',
    description: 'Alcançou oito pílulas lidas construindo repertório sólido.',
    criteriaDescription: 'Ler 8 pílulas de conhecimento.',
    criteriaType: 'reads_count',
    criteriaTarget: 8,
    pointsBonus: 30,
    orderIndex: 3,
  },
  {
    code: 'consistencia_dez_pilulas',
    name: 'Acervo Concluído',
    category: 'consistencia',
    description: 'Leu todas as dez pílulas iniciais do catálogo demonstrativo.',
    criteriaDescription: 'Ler 10 pílulas de conhecimento.',
    criteriaType: 'reads_count',
    criteriaTarget: 10,
    pointsBonus: 40,
    orderIndex: 4,
  },
  {
    code: 'consistencia_cinco_quizzes',
    name: 'Prática Constante',
    category: 'consistencia',
    description: 'Conquistou aprovação em cinco quizzes de compreensão.',
    criteriaDescription: 'Ser aprovada em 5 quizzes.',
    criteriaType: 'quizzes_passed',
    criteriaTarget: 5,
    pointsBonus: 25,
    orderIndex: 5,
  },

  // Categoria 3: Segurança digital (5)
  {
    code: 'seguranca_contas_protegidas',
    name: 'Camadas Ativas',
    category: 'seguranca_digital',
    description: 'Dominou os fundamentos de segurança de contas, senhas e códigos.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Segurança digital.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'seguranca_digital',
    pointsBonus: 20,
    orderIndex: 1,
  },
  {
    code: 'seguranca_escudo_fraudes',
    name: 'Escudo Antifraude',
    category: 'seguranca_digital',
    description: 'Identificou sinais de urgência artificial e links suspeitos.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Golpes e fraudes.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'golpes_e_fraudes',
    pointsBonus: 20,
    orderIndex: 2,
  },
  {
    code: 'seguranca_guardia_dados',
    name: 'Guardiã de Dados',
    category: 'seguranca_digital',
    description: 'Aprofundou práticas de minimização de dados e permissões de apps.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Privacidade e proteção de dados.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'privacidade_e_protecao_de_dados',
    pointsBonus: 20,
    orderIndex: 3,
  },
  {
    code: 'seguranca_radar_coercao',
    name: 'Olhar Entre Linhas',
    category: 'seguranca_digital',
    description: 'Compreendeu sinais de manipulação emocional e pedidos de sigilo.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Manipulação e coerção.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'manipulacao_e_coercao',
    pointsBonus: 20,
    orderIndex: 4,
  },
  {
    code: 'seguranca_relacoes_saudaveis',
    name: 'Limites Saudáveis',
    category: 'seguranca_digital',
    description: 'Reforçou conhecimentos sobre privacidade e limites contra controle digital.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Violência psicológica e emocional.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'violencia_psicologica_e_emocional',
    pointsBonus: 20,
    orderIndex: 5,
  },

  // Categoria 4: Pensamento crítico (5)
  {
    code: 'critico_primeiro_100',
    name: 'Precisão 100%',
    category: 'pensamento_critico',
    description: 'Acertou todas as três questões de um quiz de compreensão.',
    criteriaDescription: 'Acertar 3/3 em 1 quiz.',
    criteriaType: 'perfect_quizzes',
    criteriaTarget: 1,
    pointsBonus: 15,
    orderIndex: 1,
  },
  {
    code: 'critico_tres_perfeitos',
    name: 'Raciocínio Afiado',
    category: 'pensamento_critico',
    description: 'Alcançou pontuação máxima em três quizzes diferentes.',
    criteriaDescription: 'Acertar 3/3 em 3 quizzes.',
    criteriaType: 'perfect_quizzes',
    criteriaTarget: 3,
    pointsBonus: 25,
    orderIndex: 2,
  },
  {
    code: 'critico_cinco_perfeitos',
    name: 'Análise Impecável',
    category: 'pensamento_critico',
    description: 'Acertou 100% em cinco quizzes demonstrando leitura atenta.',
    criteriaDescription: 'Acertar 3/3 em 5 quizzes.',
    criteriaType: 'perfect_quizzes',
    criteriaTarget: 5,
    pointsBonus: 35,
    orderIndex: 3,
  },
  {
    code: 'critico_ia_consciente',
    name: 'Leitura Crítica de IA',
    category: 'pensamento_critico',
    description: 'Validou compreensão sobre limites da inteligência artificial e fontes confiáveis.',
    criteriaDescription: 'Ler a pílula e passar no quiz de IA e pensamento crítico.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'ia_e_pensamento_critico',
    pointsBonus: 20,
    orderIndex: 4,
  },
  {
    code: 'critico_dez_quizzes',
    name: 'Compreensão Plena',
    category: 'pensamento_critico',
    description: 'Foi aprovada em dez quizzes distintos de pílulas do conhecimento.',
    criteriaDescription: 'Ser aprovada em 10 quizzes.',
    criteriaType: 'quizzes_passed',
    criteriaTarget: 10,
    pointsBonus: 45,
    orderIndex: 5,
  },

  // Categoria 5: Comunidade (5)
  {
    code: 'comunidade_direitos_lgpd',
    name: 'Voz dos Direitos',
    category: 'comunidade',
    description: 'Estudou direitos digitais, consentimento e proteção de dados (LGPD).',
    criteriaDescription: 'Ler a pílula e passar no quiz de Direitos digitais e LGPD.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'direitos_digitais_e_lgpd',
    pointsBonus: 20,
    orderIndex: 1,
  },
  {
    code: 'comunidade_respeito_digital',
    name: 'Dignidade Digital',
    category: 'comunidade',
    description: 'Compreendeu direitos de consentimento e proteção contra extorsão digital.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Violência sexual digital.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'violencia_sexual_digital',
    pointsBonus: 20,
    orderIndex: 2,
  },
  {
    code: 'comunidade_aura_inclusive',
    name: 'AURA Inclusive Ativa',
    category: 'comunidade',
    description: 'Personalizou suas preferências individuais de leitura e acessibilidade.',
    criteriaDescription: 'Personalizar pelo menos 1 preferência na AURA Inclusive.',
    criteriaType: 'preferences_customized',
    criteriaTarget: 1,
    pointsBonus: 15,
    orderIndex: 3,
  },
  {
    code: 'comunidade_dialogo_consciente',
    name: 'Diálogo Seguro',
    category: 'comunidade',
    description: 'Iniciou sua primeira conversa orientada com o Agente AURA.',
    criteriaDescription: 'Criar pelo menos 1 conversa no Agente AURA.',
    criteriaType: 'agent_conversations',
    criteriaTarget: 1,
    pointsBonus: 15,
    orderIndex: 4,
  },
  {
    code: 'comunidade_200_pontos',
    name: 'Força Coletiva',
    category: 'comunidade',
    description: 'Ultrapassou 200 pontos acumulados em conhecimento e participação segura.',
    criteriaDescription: 'Acumular 200 pontos na plataforma.',
    criteriaType: 'points_total',
    criteriaTarget: 200,
    pointsBonus: 30,
    orderIndex: 5,
  },

  // Categoria 6: Autonomia tecnológica (5)
  {
    code: 'autonomia_acessibilidade',
    name: 'Tecnologia Sob Medida',
    category: 'autonomia_tecnologica',
    description: 'Concluiu o estudo sobre acessibilidade digital e tecnologias assistivas.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Autonomia tecnológica.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'autonomia_tecnologica',
    pointsBonus: 20,
    orderIndex: 1,
  },
  {
    code: 'autonomia_renda_segura',
    name: 'Renda Sem Armadilhas',
    category: 'autonomia_tecnologica',
    description: 'Aprendeu a avaliar propostas de trabalho digital sem pagar taxas abusivas.',
    criteriaDescription: 'Ler a pílula e passar no quiz de Trabalho, renda e tecnologia.',
    criteriaType: 'category_mastery',
    criteriaTarget: 1,
    criteriaCategory: 'trabalho_renda_e_tecnologia',
    pointsBonus: 20,
    orderIndex: 2,
  },
  {
    code: 'autonomia_nivel_investigadora',
    name: 'Selo Investigadora',
    category: 'autonomia_tecnologica',
    description: 'Alcançou o segundo nível de hierarquia por compreensão e diversidade temática.',
    criteriaDescription: 'Alcançar a hierarquia Investigadora.',
    criteriaType: 'hierarchy_level',
    criteriaTarget: 2,
    pointsBonus: 25,
    orderIndex: 3,
  },
  {
    code: 'autonomia_nivel_estrategista',
    name: 'Selo Estrategista',
    category: 'autonomia_tecnologica',
    description: 'Alcançou o terceiro nível de hierarquia articulando prevenção e crítica.',
    criteriaDescription: 'Alcançar a hierarquia Estrategista.',
    criteriaType: 'hierarchy_level',
    criteriaTarget: 3,
    pointsBonus: 35,
    orderIndex: 4,
  },
  {
    code: 'autonomia_nivel_autonoma',
    name: 'Selo Autônoma',
    category: 'autonomia_tecnologica',
    description: 'Conquistou o nível máximo de evolução nas Pílulas do Conhecimento.',
    criteriaDescription: 'Alcançar a hierarquia Autônoma.',
    criteriaType: 'hierarchy_level',
    criteriaTarget: 4,
    pointsBonus: 50,
    orderIndex: 5,
  },
];

/**
 * Popula de forma idempotente as Pílulas do Conhecimento, questões de quiz e catálogo de 30 medalhas.
 */
export async function seedKnowledgeContent(prisma: PrismaClient): Promise<{
  pills: number;
  questions: number;
  badges: number;
}> {
  let pillsCount = 0;
  let questionsCount = 0;

  for (const pillData of SEED_PILLS) {
    const pill = await prisma.knowledgePill.upsert({
      where: { slug: pillData.slug },
      create: {
        slug: pillData.slug,
        title: pillData.title,
        description: pillData.description,
        category: pillData.category,
        content: pillData.content as unknown as Prisma.InputJsonValue,
        imageUrl: null,
        estimatedReadMinutes: pillData.estimatedReadMinutes,
        attentionSignals: pillData.attentionSignals as unknown as Prisma.InputJsonValue,
        everydayExamples: pillData.everydayExamples as unknown as Prisma.InputJsonValue,
        practicalGuidance: pillData.practicalGuidance as unknown as Prisma.InputJsonValue,
        references: pillData.references as unknown as Prisma.InputJsonValue,
        isDemoContent: true,
        status: 'published',
        orderIndex: pillData.orderIndex,
      },
      update: {
        title: pillData.title,
        description: pillData.description,
        category: pillData.category,
        content: pillData.content as unknown as Prisma.InputJsonValue,
        estimatedReadMinutes: pillData.estimatedReadMinutes,
        attentionSignals: pillData.attentionSignals as unknown as Prisma.InputJsonValue,
        everydayExamples: pillData.everydayExamples as unknown as Prisma.InputJsonValue,
        practicalGuidance: pillData.practicalGuidance as unknown as Prisma.InputJsonValue,
        references: pillData.references as unknown as Prisma.InputJsonValue,
        isDemoContent: true,
        status: 'published',
        orderIndex: pillData.orderIndex,
      },
    });
    pillsCount += 1;

    const allQuestions = [
      ...pillData.questions,
      ...(EXTRA_PILL_QUESTIONS[pillData.slug] ?? []),
    ];

    for (const q of allQuestions) {
      await prisma.pillQuizQuestion.upsert({
        where: {
          pillId_questionKey: {
            pillId: pill.id,
            questionKey: q.questionKey,
          },
        },
        create: {
          pillId: pill.id,
          questionKey: q.questionKey,
          orderIndex: q.orderIndex,
          prompt: q.prompt,
          options: q.options as unknown as Prisma.InputJsonValue,
        },
        update: {
          orderIndex: q.orderIndex,
          prompt: q.prompt,
          options: q.options as unknown as Prisma.InputJsonValue,
        },
      });
      questionsCount += 1;
    }
  }

  for (const badge of SEED_BADGES) {
    await prisma.knowledgeBadge.upsert({
      where: { code: badge.code },
      create: {
        code: badge.code,
        name: badge.name,
        category: badge.category,
        description: badge.description,
        criteriaDescription: badge.criteriaDescription,
        criteriaType: badge.criteriaType,
        criteriaTarget: badge.criteriaTarget,
        criteriaCategory: badge.criteriaCategory ?? null,
        pointsBonus: badge.pointsBonus,
        orderIndex: badge.orderIndex,
      },
      update: {
        name: badge.name,
        category: badge.category,
        description: badge.description,
        criteriaDescription: badge.criteriaDescription,
        criteriaType: badge.criteriaType,
        criteriaTarget: badge.criteriaTarget,
        criteriaCategory: badge.criteriaCategory ?? null,
        pointsBonus: badge.pointsBonus,
        orderIndex: badge.orderIndex,
      },
    });
  }

  return {
    pills: pillsCount,
    questions: questionsCount,
    badges: SEED_BADGES.length,
  };
}
