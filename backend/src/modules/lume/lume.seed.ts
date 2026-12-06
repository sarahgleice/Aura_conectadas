import type { Prisma, PrismaClient } from '@prisma/client';
import type { ChallengeFeedback, LessonContentPayload } from './lume.types.js';

interface SeedChallengeOption {
  optionKey: string;
  label: string;
  orderIndex: number;
  isRecommended: boolean;
  outcome: 'safe_decision' | 'partial_attention' | 'needs_care';
  pointsAwarded: number;
  feedback: ChallengeFeedback;
}

interface SeedChallenge {
  slug: string;
  title: string;
  category:
    | 'between_lines'
    | 'decision_under_pressure'
    | 'security_mission'
    | 'critical_thinking';
  simulationNotice: string;
  context: string;
  prompt: string;
  pointsPossible: number;
  options: SeedChallengeOption[];
}

interface SeedLesson {
  slug: string;
  title: string;
  description: string;
  learningObjective: string;
  content: LessonContentPayload;
  orderIndex: number;
  estimatedMinutes: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  activityType:
    | 'educational_text'
    | 'contextual_scenario'
    | 'multiple_choice'
    | 'decision_scenario'
    | 'interactive_challenge';
  pointsPossible: number;
  completionCriteria: string;
  challenges?: SeedChallenge[];
}

interface SeedModule {
  slug: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons: SeedLesson[];
}

interface SeedTrack {
  slug: string;
  title: string;
  description: string;
  objective: string;
  estimatedHours: number;
  orderIndex: number;
  modules: SeedModule[];
}

const SIMULATION_NOTICE =
  'Simulação educativa (conteúdo institucional de demonstração). Cenário fictício criado para prática segura de tomada de decisão.';

const SEED_TRACKS: SeedTrack[] = [
  {
    slug: 'protecao-digital',
    title: 'Proteção Digital',
    description:
      'Trilha dedicada a reconhecer riscos, golpes, engenharia social, manipulação emocional e vulnerabilidades no ambiente digital.',
    objective:
      'Desenvolver olhar atento para identificar sinais de risco, proteger contas e preservar evidências com segurança.',
    estimatedHours: 4,
    orderIndex: 1,
    modules: [
      {
        slug: 'protecao-engenharia-social-e-manipulacao',
        title: 'Engenharia Social e Sinais de Manipulação',
        description:
          'Compreenda táticas comuns de manipulação emocional, urgência artificial e abordagens suspeitas.',
        orderIndex: 1,
        lessons: [
          {
            slug: 'protecao-sinais-engenharia-social',
            title: 'O que é engenharia social e como observar o contexto',
            description:
              'Introdução prática aos sinais de urgência, intimidade acelerada e pedidos fora de contexto.',
            learningObjective:
              'Reconhecer padrões de comunicação que buscam acelerar decisões sem verificação.',
            content: {
              summary:
                'Conteúdo institucional de demonstração sobre sinais iniciais de engenharia social e análise contextual.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Analisando o contexto antes de agir',
                  body: 'A engenharia social se apoia em emoções como urgência, medo, empatia ou entusiasmo excessivo para reduzir o tempo de reflexão. Observar o contexto ajuda a retomar o controle da decisão.',
                },
                {
                  type: 'highlights',
                  title: 'Sinais que merecem pausa e verificação',
                  items: [
                    'Intimidade ou confiança exigida muito rápido por quem você acabou de conhecer online.',
                    'Pedidos financeiros ou códigos de verificação acompanhados de urgência emocional.',
                    'Tentativas de isolar a conversa de pessoas de confiança ou familiares.',
                  ],
                },
                {
                  type: 'simulation_note',
                  body: 'Analisar sinais não significa rotular pessoas de forma absoluta, e sim cuidar da própria segurança diante de padrões de risco.',
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 10,
            difficulty: 'beginner',
            activityType: 'educational_text',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e registrar conclusão da lição.',
          },
          {
            slug: 'protecao-desafio-entre-linhas',
            title: 'Desafio Entre Linhas: Pressão e Intimidade Rápida',
            description:
              'Simulação educativa de conversa para identificar sinais sutis de manipulação emocional e pedido de código.',
            learningObjective:
              'Praticar a identificação de sinais de risco em diálogos digitais sem agir por impulso.',
            content: {
              summary:
                'Cenário fictício de demonstração para exercitar leitura crítica de mensagens.',
              blocks: [
                {
                  type: 'simulation_note',
                  body: SIMULATION_NOTICE,
                },
                {
                  type: 'paragraph',
                  title: 'Como observar a conversa',
                  body: 'Leia a mensagem considerando três eixos: velocidade do vínculo, pedido envolvido e tentativa de sigilo ou afastamento.',
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 15,
            difficulty: 'beginner',
            activityType: 'interactive_challenge',
            pointsPossible: 25,
            completionCriteria: 'Concluir o desafio com decisão segura.',
            challenges: [
              {
                slug: 'entre-linhas-codigo-e-pressao',
                title: 'Entre Linhas — O pedido urgente no chat',
                category: 'between_lines',
                simulationNotice: SIMULATION_NOTICE,
                context:
                  'Há três dias você conversa com um perfil recém-conhecido que demonstra grande afinidade. Hoje, essa pessoa envia: "Só confio em você, não comente com sua família. Meu celular travou e mandei um código de 6 dígitos para o seu número para recuperar minha conta, me passa agora por favor?"',
                prompt: 'Qual conduta protege melhor sua conta e sua autonomia neste momento?',
                pointsPossible: 30,
                options: [
                  {
                    optionKey: 'A',
                    label:
                      'Enviar o código rapidamente para ajudar, já que a pessoa disse que confia em você.',
                    orderIndex: 1,
                    isRecommended: false,
                    outcome: 'needs_care',
                    pointsAwarded: 0,
                    feedback: {
                      evaluationSummary:
                        'Vale pausar e observar com cuidado: enviar códigos recebidos no seu celular coloca sua própria conta em risco.',
                      contextExplanation:
                        'Em golpes comuns, códigos de 6 dígitos enviados para o seu número servem para autenticar ou transferir o controle da sua conta, não a de outra pessoa.',
                      identifiedSignals: [],
                      missedSignals: [
                        'Intimidade construída em poucos dias seguida de favor crítico.',
                        'Pedido de sigilo ("não comente com sua família").',
                        'Solicitação de código de autenticação de uso pessoal.',
                      ],
                      associatedRisks: [
                        'Perda de acesso à conta de mensagens ou redes sociais.',
                        'Uso do seu perfil para aplicar golpes em contatos próximos.',
                      ],
                      protectionAlternatives: [
                        'Nunca compartilhe códigos de verificação recebidos por SMS, aplicativo ou e-mail.',
                        'Ative a verificação em duas etapas nas suas contas.',
                        'Converse com alguém de confiança caso sinta pressão emocional.',
                      ],
                      keyLearning:
                        'Códigos enviados para o seu número protegem a sua conta; pedidos de sigilo e urgência são sinais importantes de alerta.',
                      recommendedContent: 'Módulo 2 — Proteção de Contas e Preservação de Evidências',
                    },
                  },
                  {
                    optionKey: 'B',
                    label:
                      'Pedir desculpas e dizer que vai pensar, mas continuar a conversa em sigilo para não magoar.',
                    orderIndex: 2,
                    isRecommended: false,
                    outcome: 'partial_attention',
                    pointsAwarded: 15,
                    feedback: {
                      evaluationSummary:
                        'Você evitou entregar o código de imediato, o que é um passo positivo de proteção.',
                      contextExplanation:
                        'Não compartilhar o código protege a conta no momento, porém manter o sigilo solicitado pode prolongar a pressão emocional.',
                      identifiedSignals: [
                        'Desconfiança diante da solicitação de um código pessoal.',
                      ],
                      missedSignals: [
                        'O pedido para afastar você da família é um sinal relevante de manipulação contextual.',
                      ],
                      associatedRisks: [
                        'Novas tentativas de pressão emocional em seguida.',
                      ],
                      protectionAlternatives: [
                        'Estabeleça limite claro: não compartilho códigos nem mantenho segredos sob pressão.',
                        'Registre prints caso a abordagem insista ou se torne intimidadora.',
                      ],
                      keyLearning:
                        'Recusar o pedido já protege a conta, e reconhecer a tentativa de isolamento fortalece ainda mais sua segurança.',
                      recommendedContent: 'Módulo 2 — Proteção de Contas e Preservação de Evidências',
                    },
                  },
                  {
                    optionKey: 'C',
                    label:
                      'Não enviar o código, recusar o pedido de sigilo e verificar sua segurança com apoio de confiança.',
                    orderIndex: 3,
                    isRecommended: true,
                    outcome: 'safe_decision',
                    pointsAwarded: 30,
                    feedback: {
                      evaluationSummary:
                        'Decisão segura e consciente: você preservou sua conta e rompeu a pressão por sigilo.',
                      contextExplanation:
                        'Ao recusar o envio de código e não aceitar o isolamento de pessoas próximas, você neutraliza tanto a invasão de conta quanto a tentativa de manipulação emocional.',
                      identifiedSignals: [
                        'Solicitação indevida de código de autenticação pessoal.',
                        'Criação rápida de vínculo seguida de urgência.',
                        'Pedido explícito de segredo em relação à família.',
                      ],
                      missedSignals: [],
                      associatedRisks: [
                        'Se houver insistência, o contato pode tentar outro pretexto emocional.',
                      ],
                      protectionAlternatives: [
                        'Bloqueie o perfil se houver insistência e guarde capturas de tela com data e hora.',
                        'Revise sessões ativas e verificação em duas etapas.',
                      ],
                      keyLearning:
                        'Limites claros e recusa a pedidos de código ou sigilo são barreiras eficazes contra engenharia social.',
                      recommendedContent: 'Trilha 2 — Senhas, Autenticação e Dispositivos',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        slug: 'protecao-contas-privacidade-evidencias',
        title: 'Proteção de Contas, Dados e Evidências Digitais',
        description:
          'Aprenda a proteger suas credenciais e registrar evidências caso enfrente tentativas de golpe ou assédio.',
        orderIndex: 2,
        lessons: [
          {
            slug: 'protecao-preservacao-evidencias',
            title: 'Privacidade e preservação básica de evidências digitais',
            description:
              'Como guardar registros de mensagens, URLs e comprovantes sem se expor a novos riscos.',
            learningObjective:
              'Organizar evidências iniciais de forma segura e consciente.',
            content: {
              summary:
                'Orientações práticas de demonstração sobre privacidade de dados e guarda de evidências.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Por que preservar registros',
                  body: 'Em situações de fraude, chantagem ou abuso digital, manter capturas de tela que exibam usuário/perfil, data, hora e conteúdo completo ajuda caso você decida buscar apoio jurídico ou canais oficiais.',
                },
                {
                  type: 'highlights',
                  title: 'Boas práticas iniciais',
                  items: [
                    'Não apague a conversa antes de registrar imagens e o link/identificador do perfil.',
                    'Anote datas, horários e eventuais comprovantes sem alterar os arquivos originais.',
                    'Evite clicar em links suspeitos apenas para "testar" o destino.',
                  ],
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 12,
            difficulty: 'beginner',
            activityType: 'contextual_scenario',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e concluir a lição.',
          },
          {
            slug: 'protecao-missao-seguranca-conta',
            title: 'Missão de Segurança: Phishing e Acesso Suspeito',
            description:
              'Simulação prática sobre link de suposto bloqueio bancário e proteção imediata de acesso.',
            learningObjective:
              'Decidir corretamente diante de mensagens alarmistas com links encurtados.',
            content: {
              summary: 'Cenário simulado de missão de segurança para verificação de links e contas.',
              blocks: [
                {
                  type: 'simulation_note',
                  body: SIMULATION_NOTICE,
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 15,
            difficulty: 'intermediate',
            activityType: 'interactive_challenge',
            pointsPossible: 25,
            completionCriteria: 'Concluir o desafio com decisão segura.',
            challenges: [
              {
                slug: 'missao-seguranca-phishing-bancario',
                title: 'Missão de Segurança — Alerta de bloqueio em 10 minutos',
                category: 'security_mission',
                simulationNotice: SIMULATION_NOTICE,
                context:
                  'Você recebe um SMS dizendo: "Seu acesso bancário será suspenso em 10 minutos por atividade suspeita. Confirme sua senha agora em http://seguro-atualiza-agora.example".',
                prompt: 'Qual é a ação mais segura para verificar se existe algum problema real?',
                pointsPossible: 30,
                options: [
                  {
                    optionKey: 'A',
                    label:
                      'Clicar no link do SMS para conferir rapidamente antes que os 10 minutos acabem.',
                    orderIndex: 1,
                    isRecommended: false,
                    outcome: 'needs_care',
                    pointsAwarded: 0,
                    feedback: {
                      evaluationSummary:
                        'Cuidado: links em mensagens alarmistas costumam levar a páginas falsas criadas para capturar senhas.',
                      contextExplanation:
                        'Mensagens de phishing usam contagem regressiva para impedir que você consulte os canais oficiais com calma.',
                      identifiedSignals: [],
                      missedSignals: [
                        'Prazo curtíssimo ("10 minutos") para forçar ação imediata.',
                        'Domínio não oficial pedindo confirmação de senha via link de SMS.',
                      ],
                      associatedRisks: [
                        'Captura de senha ou instalação de software malicioso.',
                      ],
                      protectionAlternatives: [
                        'Feche a mensagem e acesse apenas pelo aplicativo oficial já instalado ou digitando o site oficial.',
                        'Ligue para o telefone oficial do verso do cartão, se tiver dúvida.',
                      ],
                      keyLearning:
                        'Canais oficiais nunca exigem senha por links enviados sob contagem regressiva em SMS.',
                      recommendedContent: 'Trilha 2 — Uso Seguro de Aplicativos e Autenticação',
                    },
                  },
                  {
                    optionKey: 'B',
                    label:
                      'Responder ao SMS perguntando quem enviou e se o link é verdadeiro.',
                    orderIndex: 2,
                    isRecommended: false,
                    outcome: 'partial_attention',
                    pointsAwarded: 15,
                    feedback: {
                      evaluationSummary:
                        'Você não clicou no link, mas responder à mensagem confirma que seu número está ativo.',
                      contextExplanation:
                        'Golpistas raramente admitem uma fraude ao serem questionados pelo mesmo canal; a verificação precisa ocorrer em um canal oficial independente.',
                      identifiedSignals: [
                        'Suspeita em relação à autenticidade do SMS.',
                      ],
                      missedSignals: [
                        'Responder ao remetente não valida a origem e mantém contato com possível fraudador.',
                      ],
                      associatedRisks: [
                        'Recebimento de novas tentativas direcionadas ao seu número.',
                      ],
                      protectionAlternatives: [
                        'Ignore e apague/bloqueie o remetente após registrar captura de tela se desejar.',
                        'Confira notificações diretamente dentro do aplicativo oficial.',
                      ],
                      keyLearning:
                        'A confirmação deve acontecer sempre fora da mensagem suspeita, direto no app ou canal oficial.',
                      recommendedContent: 'Trilha 2 — Senhas e Autenticação',
                    },
                  },
                  {
                    optionKey: 'C',
                    label:
                      'Não clicar no link, abrir diretamente o aplicativo oficial do banco e conferir se há algum aviso real.',
                    orderIndex: 3,
                    isRecommended: true,
                    outcome: 'safe_decision',
                    pointsAwarded: 30,
                    feedback: {
                      evaluationSummary:
                        'Excelente decisão: você verificou a informação por um canal oficial independente sem expor dados.',
                      contextExplanation:
                        'Abrir o aplicativo oficial diretamente elimina o risco de páginas falsas e permite conferir alertas reais com tranquilidade.',
                      identifiedSignals: [
                        'Urgência artificial ("10 minutos").',
                        'URL externa suspeita pedindo senha por SMS.',
                      ],
                      missedSignals: [],
                      associatedRisks: [
                        'Risco controlado ao evitar o link; mantenha o aparelho atualizado.',
                      ],
                      protectionAlternatives: [
                        'Se possível, ative notificações oficiais dentro do próprio aplicativo.',
                      ],
                      keyLearning:
                        'Sempre valide alertas urgentes abrindo o aplicativo ou site oficial por conta própria.',
                      recommendedContent: 'Trilha 2 — Autonomia Tecnológica',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'autonomia-tecnologica',
    title: 'Autonomia Tecnológica',
    description:
      'Trilha focada na independência no uso de dispositivos, senhas, privacidade, acessibilidade e direitos digitais.',
    objective:
      'Fortalecer a autonomia prática para configurar recursos de segurança, privacidade e acessibilidade.',
    estimatedHours: 4,
    orderIndex: 2,
    modules: [
      {
        slug: 'autonomia-dispositivos-e-senhas',
        title: 'Dispositivos, Senhas e Autenticação Segura',
        description:
          'Boas práticas acessíveis para criar senhas fortes, ativar autenticação em duas etapas e proteger o celular.',
        orderIndex: 1,
        lessons: [
          {
            slug: 'autonomia-senhas-e-mfa',
            title: 'Senhas memoráveis e verificação em duas etapas',
            description:
              'Como criar frases-senha fortes sem depender de datas pessoais e ativar camadas extras de proteção.',
            learningObjective:
              'Aplicar critérios equilibrados para senhas únicas e seguras.',
            content: {
              summary:
                'Guia prático de demonstração sobre frases-senha e segundo fator de autenticação.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Frases-senha em vez de dados pessoais',
                  body: 'Evite datas de nascimento, nomes próximos ou sequências simples. Combinar três ou quatro palavras não óbvias com números ou símbolos gera senhas longas e mais fáceis de lembrar.',
                },
                {
                  type: 'highlights',
                  title: 'Passos práticos',
                  items: [
                    'Use senhas diferentes para serviços financeiros, redes sociais e contas principais.',
                    'Prefira aplicativos autenticadores quando disponíveis em vez de depender apenas de SMS.',
                    'Guarde códigos de recuperação offline em local seguro.',
                  ],
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 10,
            difficulty: 'beginner',
            activityType: 'educational_text',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e registrar conclusão.',
          },
          {
            slug: 'autonomia-privacidade-redes',
            title: 'Privacidade em redes sociais e permissões de aplicativos',
            description:
              'Revisão consciente de quem vê suas publicações e quais permissões cada aplicativo realmente precisa.',
            learningObjective:
              'Ajustar configurações de visibilidade e revisar permissões de localização, câmera e microfone.',
            content: {
              summary:
                'Conteúdo de demonstração sobre revisão periódica de privacidade e permissões.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Menos exposição, mais controle',
                  body: 'Muitos aplicativos solicitam permissões amplas por padrão. Revisar o acesso à localização exata, contatos e microfone reduz exposição desnecessária sem prejudicar o uso essencial.',
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 12,
            difficulty: 'beginner',
            activityType: 'multiple_choice',
            pointsPossible: 20,
            completionCriteria: 'Ler e concluir a revisão de privacidade.',
          },
        ],
      },
      {
        slug: 'autonomia-fontes-acessibilidade-direitos',
        title: 'Acessibilidade, Fontes Confiáveis e Direitos Digitais',
        description:
          'Uso de tecnologias assistivas, verificação de informações e noções de direitos no ambiente digital.',
        orderIndex: 2,
        lessons: [
          {
            slug: 'autonomia-acessibilidade-assistiva',
            title: 'Tecnologias assistivas e personalização como direito',
            description:
              'Como recursos de leitura de tela, alto contraste, legendas e navegação por teclado ampliam a autonomia.',
            learningObjective:
              'Conhecer ajustes de acessibilidade disponíveis e combiná-los conforme a necessidade individual.',
            content: {
              summary:
                'Conteúdo institucional de demonstração alinhado à AURA Inclusive.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Tecnologia adaptada às pessoas',
                  body: 'Recursos como redução de movimento, aumento de espaçamento entre linhas e linguagem simplificada não são favores, mas instrumentos de autonomia para diferentes perfis de uso.',
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 10,
            difficulty: 'beginner',
            activityType: 'educational_text',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e concluir a lição.',
          },
          {
            slug: 'autonomia-desafio-decisao-sob-pressao',
            title: 'Desafio Decisão sob Pressão: Atualização Urgente de Aplicativo',
            description:
              'Simulação de alerta pop-up solicitando download urgente fora da loja oficial.',
            learningObjective:
              'Diferenciar atualizações legítimas de arquivos suspeitos instalados fora das lojas oficiais.',
            content: {
              summary: 'Cenário educativo para prática de decisão sob pressão técnica.',
              blocks: [
                {
                  type: 'simulation_note',
                  body: SIMULATION_NOTICE,
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 15,
            difficulty: 'intermediate',
            activityType: 'interactive_challenge',
            pointsPossible: 25,
            completionCriteria: 'Concluir o desafio com decisão segura.',
            challenges: [
              {
                slug: 'decisao-pressao-atualizacao-falsa',
                title: 'Decisão sob Pressão — Aviso de sistema desatualizado',
                category: 'decision_under_pressure',
                simulationNotice: SIMULATION_NOTICE,
                context:
                  'Ao abrir uma página para baixar um formulário, surge um aviso piscando: "ATENÇÃO: Seu aparelho está desprotegido! Baixe agora o arquivo SegurancaApp.apk para continuar navegando."',
                prompt: 'Como agir com autonomia e segurança diante desse aviso?',
                pointsPossible: 30,
                options: [
                  {
                    optionKey: 'A',
                    label: 'Baixar e instalar o arquivo imediatamente para resolver o alerta.',
                    orderIndex: 1,
                    isRecommended: false,
                    outcome: 'needs_care',
                    pointsAwarded: 0,
                    feedback: {
                      evaluationSummary:
                        'Atenção: instalar arquivos fora das lojas oficiais a partir de avisos de páginas web representa alto risco ao dispositivo.',
                      contextExplanation:
                        'Páginas maliciosas usam alertas visuais alarmantes para induzir a instalação de aplicativos que capturam dados ou exibem anúncios invasivos.',
                      identifiedSignals: [],
                      missedSignals: [
                        'Pop-up alarmista dentro de página web comum.',
                        'Pedido de instalação direta de arquivo executável (.apk) fora da loja oficial.',
                      ],
                      associatedRisks: [
                        'Comprometimento da privacidade do aparelho e acesso indevido a aplicativos instalados.',
                      ],
                      protectionAlternatives: [
                        'Feche a aba imediatamente e verifique atualizações apenas nas configurações do sistema ou loja oficial.',
                      ],
                      keyLearning:
                        'Sites comuns não diagnosticam a segurança do seu aparelho; atualizações devem vir apenas das configurações oficiais do sistema.',
                      recommendedContent: 'Módulo 1 — Segurança de Dispositivos',
                    },
                  },
                  {
                    optionKey: 'B',
                    label: 'Baixar o arquivo para olhar depois, mas não abrir agora.',
                    orderIndex: 2,
                    isRecommended: false,
                    outcome: 'partial_attention',
                    pointsAwarded: 15,
                    feedback: {
                      evaluationSummary:
                        'Não executar o arquivo evitou a instalação imediata, mas o download ainda é desnecessário.',
                      contextExplanation:
                        'Manter arquivos desconhecidos baixados no aparelho aumenta o risco de toque acidental no futuro.',
                      identifiedSignals: [
                        'Cautela em não executar o arquivo imediatamente.',
                      ],
                      missedSignals: [
                        'O aviso em si é falso e não deve gerar download algum.',
                      ],
                      associatedRisks: [
                        'Execução acidental posterior pelo gerenciador de downloads.',
                      ],
                      protectionAlternatives: [
                        'Exclua o arquivo da pasta Downloads sem abri-lo e feche a página suspeita.',
                      ],
                      keyLearning:
                        'Quando um pop-up de site pedir instalação urgente, o mais seguro é fechar a aba sem baixar nada.',
                      recommendedContent: 'Módulo 1 — Dispositivos e Senhas',
                    },
                  },
                  {
                    optionKey: 'C',
                    label:
                      'Fechar a aba sem baixar nada e conferir atualizações apenas nas configurações oficiais do aparelho.',
                    orderIndex: 3,
                    isRecommended: true,
                    outcome: 'safe_decision',
                    pointsAwarded: 30,
                    feedback: {
                      evaluationSummary:
                        'Decisão segura! Você evitou engenharia social técnica e manteve o controle do dispositivo.',
                      contextExplanation:
                        'Atualizações reais de sistema ou aplicativos nunca são distribuídas por pop-ups alarmistas em sites aleatórios.',
                      identifiedSignals: [
                        'Linguagem alarmista e apressada em pop-up web.',
                        'Tentativa de download de pacote fora da loja oficial.',
                      ],
                      missedSignals: [],
                      associatedRisks: [
                        'Dispositivo protegido; vale apenas evitar retornar à página suspeita.',
                      ],
                      protectionAlternatives: [
                        'Mantenha o bloqueio de instalação de fontes desconhecidas ativado no sistema.',
                      ],
                      keyLearning:
                        'Verifique atualizações exclusivamente pelas configurações oficiais do dispositivo ou loja oficial.',
                      recommendedContent: 'Trilha 3 — Inteligência e Desenvolvimento',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'inteligencia-e-desenvolvimento',
    title: 'Inteligência e Desenvolvimento',
    description:
      'Trilha voltada ao pensamento crítico, uso responsável de inteligência artificial, análise de padrões e protagonismo digital.',
    objective:
      'Fortalecer a capacidade analítica para tomar decisões conscientes em oportunidades de trabalho, renda e tecnologia.',
    estimatedHours: 4,
    orderIndex: 3,
    modules: [
      {
        slug: 'inteligencia-pensamento-critico-ia',
        title: 'Pensamento Crítico e Uso Responsável de IA',
        description:
          'Entenda possibilidades e limites da inteligência artificial e como avaliar informações criticamente.',
        orderIndex: 1,
        lessons: [
          {
            slug: 'inteligencia-uso-responsavel-ia',
            title: 'Como usar IA como apoio sem terceirizar suas decisões',
            description:
              'Critérios práticos para validar respostas automatizadas e proteger dados sensíveis ao usar ferramentas de IA.',
            learningObjective:
              'Compreender limites de modelos de IA e boas práticas de privacidade.',
            content: {
              summary:
                'Conteúdo institucional de demonstração sobre senso crítico e privacidade com ferramentas de IA.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'IA como ferramenta, não autoridade absoluta',
                  body: 'Ferramentas de IA podem ajudar a estruturar ideias e aprender mais rápido, mas também cometem erros com tom convincente. Conferir fontes e nunca inserir senhas ou dados íntimos protege sua autonomia.',
                },
                {
                  type: 'highlights',
                  title: 'Princípios de uso seguro',
                  items: [
                    'Não compartilhe documentos, senhas ou dados bancários em prompts abertos.',
                    'Valide informações críticas em fontes oficiais.',
                    'Use a tecnologia para ampliar seu poder de escolha, mantendo a palavra final.',
                  ],
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 12,
            difficulty: 'beginner',
            activityType: 'educational_text',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e registrar conclusão.',
          },
          {
            slug: 'inteligencia-padroes-comportamentais',
            title: 'Leitura contextual de padrões comportamentais no ambiente digital',
            description:
              'Como identificar inconsistências entre discurso, urgência e promessas irreais.',
            learningObjective:
              'Desenvolver critérios objetivos para analisar situações antes de assumir compromissos.',
            content: {
              summary:
                'Conteúdo de demonstração sobre análise contextual e prevenção de riscos.',
              blocks: [
                {
                  type: 'paragraph',
                  title: 'Separando fatos de pressão',
                  body: 'Observar se há contradições, ausência de contrato claro ou exigência de pagamento prévio para trabalhar ajuda a tomar decisões mais seguras.',
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 12,
            difficulty: 'intermediate',
            activityType: 'decision_scenario',
            pointsPossible: 20,
            completionCriteria: 'Ler e concluir a lição.',
          },
        ],
      },
      {
        slug: 'inteligencia-renda-e-protagonismo',
        title: 'Tecnologia, Geração de Renda e Decisões Seguras',
        description:
          'Avaliação crítica de oportunidades digitais de trabalho e renda sem cair em armadilhas financeiras.',
        orderIndex: 2,
        lessons: [
          {
            slug: 'inteligencia-tecnologia-e-renda',
            title: 'Oportunidades digitais legítimas vs. promessas irreais',
            description:
              'Como avaliar propostas de renda extra online observando transparência, termos e pagamentos.',
            learningObjective:
              'Identificar sinais de alerta em ofertas de ganho rápido com cobrança antecipada.',
            content: {
              summary:
                'Orientações de demonstração para proteção em buscas por trabalho e renda online.',
              blocks: [
                {
                  type: 'highlights',
                  title: 'Critérios práticos de verificação',
                  items: [
                    'Desconfie de ganhos garantidos muito acima do mercado sem explicação clara da atividade.',
                    'Trabalho legítimo não exige que você pague taxas de "liberação de ganhos".',
                    'Pesquise a empresa ou contratante em registros públicos e canais independentes.',
                  ],
                },
              ],
            },
            orderIndex: 1,
            estimatedMinutes: 10,
            difficulty: 'intermediate',
            activityType: 'educational_text',
            pointsPossible: 20,
            completionCriteria: 'Ler o conteúdo educativo e concluir a lição.',
          },
          {
            slug: 'inteligencia-desafio-proposta-renda',
            title: 'Desafio Decisão sob Pressão: Proposta de Renda Imediata',
            description:
              'Simulação educativa envolvendo oferta de trabalho online com pedido de depósito prévio.',
            learningObjective:
              'Aplicar pensamento crítico diante de promessas financeiras urgentes.',
            content: {
              summary: 'Cenário fictício de demonstração sobre oferta de renda com taxa prévia.',
              blocks: [
                {
                  type: 'simulation_note',
                  body: SIMULATION_NOTICE,
                },
              ],
            },
            orderIndex: 2,
            estimatedMinutes: 15,
            difficulty: 'intermediate',
            activityType: 'interactive_challenge',
            pointsPossible: 25,
            completionCriteria: 'Concluir o desafio com decisão segura.',
            challenges: [
              {
                slug: 'decisao-pressao-proposta-renda-taxa',
                title: 'Decisão sob Pressão — Oferta de ganho diário com depósito prévio',
                category: 'decision_under_pressure',
                simulationNotice: SIMULATION_NOTICE,
                context:
                  'Um perfil desconhecido oferece trabalho remoto simples pagando um valor alto por dia, mas afirma: "Para liberar seu cadastro na plataforma e receber hoje mesmo, faça um depósito inicial de R$ 80 em 15 minutos, senão a vaga passa para outra pessoa."',
                prompt: 'Qual decisão protege melhor suas finanças e seus dados?',
                pointsPossible: 30,
                options: [
                  {
                    optionKey: 'A',
                    label:
                      'Fazer o depósito imediatamente para não perder a vaga de trabalho.',
                    orderIndex: 1,
                    isRecommended: false,
                    outcome: 'needs_care',
                    pointsAwarded: 0,
                    feedback: {
                      evaluationSummary:
                        'Cuidado: propostas que exigem pagamento antecipado para liberar trabalho ou ganhos apresentam forte risco de golpe.',
                      contextExplanation:
                        'Fraudes de falso emprego exploram a necessidade legítima de renda e criam prazo curto para impedir pesquisa.',
                      identifiedSignals: [],
                      missedSignals: [
                        'Exigência de depósito prévio para trabalhar.',
                        'Promessa de ganho imediato condicionada a urgência de 15 minutos.',
                        'Contato informal sem contrato ou identificação verificável.',
                      ],
                      associatedRisks: [
                        'Perda financeira direta e solicitação de novos depósitos em cascata.',
                      ],
                      protectionAlternatives: [
                        'Recuse pagamentos prévios para trabalhar.',
                        'Busque vagas por canais reconhecidos e verifique dados da contratante antes de enviar documentos.',
                      ],
                      keyLearning:
                        'Em oportunidades reais de trabalho, você é remunerada pelo serviço — não paga taxas prévias para "liberar vaga".',
                      recommendedContent: 'Módulo 2 — Tecnologia e Geração de Renda',
                    },
                  },
                  {
                    optionKey: 'B',
                    label:
                      'Enviar seus documentos pessoais primeiro para "garantir a vaga" antes de decidir sobre o depósito.',
                    orderIndex: 2,
                    isRecommended: false,
                    outcome: 'partial_attention',
                    pointsAwarded: 15,
                    feedback: {
                      evaluationSummary:
                        'Você evitou transferir dinheiro imediatamente, porém enviar documentos pessoais a um perfil não verificado também traz risco.',
                      contextExplanation:
                        'Golpistas frequentemente usam documentos enviados por candidatas para abrir contas ou aplicar novas fraudes.',
                      identifiedSignals: [
                        'Hesitação diante da cobrança inicial.',
                      ],
                      missedSignals: [
                        'Exposição de documentos pessoais sem verificar a legitimidade da contratante.',
                      ],
                      associatedRisks: [
                        'Uso indevido dos seus documentos para falsidade ideológica.',
                      ],
                      protectionAlternatives: [
                        'Não envie fotos de documentos sem contrato formal e validação da empresa.',
                        'Encerre a negociação se houver insistência em pagamento prévio.',
                      ],
                      keyLearning:
                        'Proteja tanto seu dinheiro quanto seus documentos pessoais diante de ofertas não verificadas.',
                      recommendedContent: 'Trilha 1 — Proteção de Dados e Falsidade Ideológica',
                    },
                  },
                  {
                    optionKey: 'C',
                    label:
                      'Recusar o depósito prévio, não enviar documentos e buscar oportunidades por canais verificáveis.',
                    orderIndex: 3,
                    isRecommended: true,
                    outcome: 'safe_decision',
                    pointsAwarded: 30,
                    feedback: {
                      evaluationSummary:
                        'Decisão consciente e segura: você identificou os sinais de risco financeiro e preservou seus dados.',
                      contextExplanation:
                        'Recusar depósitos antecipados e proteger documentos diante de prazos artificiais evita perdas financeiras e uso indevido de identidade.',
                      identifiedSignals: [
                        'Pedido de depósito prévio para liberar vaga.',
                        'Pressão artificial com prazo de 15 minutos.',
                        'Ausência de canal institucional verificável.',
                      ],
                      missedSignals: [],
                      associatedRisks: [
                        'Risco evitado; se desejar, bloqueie o perfil e guarde prints como referência.',
                      ],
                      protectionAlternatives: [
                        'Priorize plataformas e redes profissionais verificadas para buscar renda digital.',
                      ],
                      keyLearning:
                        'Oportunidades confiáveis permitem tempo para análise e não cobram taxas antecipadas para liberar pagamentos.',
                      recommendedContent: 'Explore as demais trilhas do LUME!',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

interface SeedBadge {
  code: string;
  name: string;
  description: string;
  criteriaDescription: string;
  pointsBonus: number;
}

const SEED_BADGES: SeedBadge[] = [
  {
    code: 'first_steps',
    name: 'Primeiros Passos',
    description: 'Iniciou sua jornada educativa na AURA concluindo a primeira lição do LUME.',
    criteriaDescription: 'Concluir pelo menos 1 lição publicada no LUME.',
    pointsBonus: 10,
  },
  {
    code: 'attentive_eye',
    name: 'Olhar Atento',
    description: 'Identificou sinais contextuais de manipulação em uma simulação Entre Linhas.',
    criteriaDescription: 'Concluir um desafio da categoria Entre Linhas com decisão segura.',
    pointsBonus: 15,
  },
  {
    code: 'conscious_decision',
    name: 'Decisão Consciente',
    description: 'Tomou uma decisão protetora mesmo diante de um cenário de pressão.',
    criteriaDescription: 'Concluir um desafio de Decisão sob Pressão com decisão segura.',
    pointsBonus: 15,
  },
  {
    code: 'digital_guardian',
    name: 'Guardiã Digital',
    description: 'Completou todas as lições e desafios da trilha Proteção Digital.',
    criteriaDescription: 'Concluir integralmente a trilha Proteção Digital.',
    pointsBonus: 30,
  },
  {
    code: 'investigative_mind',
    name: 'Mente Investigativa',
    description: 'Demonstrou análise crítica consistente em múltiplos desafios simulados.',
    criteriaDescription: 'Concluir pelo menos 3 desafios distintos com decisão segura.',
    pointsBonus: 25,
  },
  {
    code: 'autonomy_in_progress',
    name: 'Autonomia em Construção',
    description: 'Construiu uma base sólida de conhecimento e prática acumulada no LUME.',
    criteriaDescription: 'Acumular pelo menos 100 pontos no histórico do LUME.',
    pointsBonus: 20,
  },
];

/**
 * Popula o conteúdo inicial do LUME de forma idempotente (segura para múltiplas execuções).
 */
export async function seedLumeContent(prisma: PrismaClient): Promise<{
  tracks: number;
  modules: number;
  lessons: number;
  challenges: number;
  badges: number;
}> {
  let tracksCount = 0;
  let modulesCount = 0;
  let lessonsCount = 0;
  let challengesCount = 0;

  for (const trackData of SEED_TRACKS) {
    const track = await prisma.lumeTrack.upsert({
      where: { slug: trackData.slug },
      create: {
        slug: trackData.slug,
        title: trackData.title,
        description: trackData.description,
        objective: trackData.objective,
        estimatedHours: trackData.estimatedHours,
        orderIndex: trackData.orderIndex,
        status: 'published',
        isInstitutionalDemo: true,
      },
      update: {
        title: trackData.title,
        description: trackData.description,
        objective: trackData.objective,
        estimatedHours: trackData.estimatedHours,
        orderIndex: trackData.orderIndex,
        status: 'published',
        isInstitutionalDemo: true,
      },
    });
    tracksCount += 1;

    for (const moduleData of trackData.modules) {
      const moduleRecord = await prisma.lumeModule.upsert({
        where: { slug: moduleData.slug },
        create: {
          trackId: track.id,
          slug: moduleData.slug,
          title: moduleData.title,
          description: moduleData.description,
          orderIndex: moduleData.orderIndex,
          status: 'published',
        },
        update: {
          trackId: track.id,
          title: moduleData.title,
          description: moduleData.description,
          orderIndex: moduleData.orderIndex,
          status: 'published',
        },
      });
      modulesCount += 1;

      for (const lessonData of moduleData.lessons) {
        const lesson = await prisma.lumeLesson.upsert({
          where: { slug: lessonData.slug },
          create: {
            moduleId: moduleRecord.id,
            slug: lessonData.slug,
            title: lessonData.title,
            description: lessonData.description,
            learningObjective: lessonData.learningObjective,
            content: lessonData.content as unknown as Prisma.InputJsonValue,
            orderIndex: lessonData.orderIndex,
            estimatedMinutes: lessonData.estimatedMinutes,
            difficulty: lessonData.difficulty,
            activityType: lessonData.activityType,
            pointsPossible: lessonData.pointsPossible,
            completionCriteria: lessonData.completionCriteria,
            status: 'published',
          },
          update: {
            moduleId: moduleRecord.id,
            title: lessonData.title,
            description: lessonData.description,
            learningObjective: lessonData.learningObjective,
            content: lessonData.content as unknown as Prisma.InputJsonValue,
            orderIndex: lessonData.orderIndex,
            estimatedMinutes: lessonData.estimatedMinutes,
            difficulty: lessonData.difficulty,
            activityType: lessonData.activityType,
            pointsPossible: lessonData.pointsPossible,
            completionCriteria: lessonData.completionCriteria,
            status: 'published',
          },
        });
        lessonsCount += 1;

        for (const challengeData of lessonData.challenges ?? []) {
          const challenge = await prisma.lumeChallenge.upsert({
            where: { slug: challengeData.slug },
            create: {
              lessonId: lesson.id,
              slug: challengeData.slug,
              title: challengeData.title,
              category: challengeData.category,
              isEducationalSimulation: true,
              simulationNotice: challengeData.simulationNotice,
              context: challengeData.context,
              prompt: challengeData.prompt,
              pointsPossible: challengeData.pointsPossible,
              status: 'published',
            },
            update: {
              lessonId: lesson.id,
              title: challengeData.title,
              category: challengeData.category,
              isEducationalSimulation: true,
              simulationNotice: challengeData.simulationNotice,
              context: challengeData.context,
              prompt: challengeData.prompt,
              pointsPossible: challengeData.pointsPossible,
              status: 'published',
            },
          });
          challengesCount += 1;

          for (const optionData of challengeData.options) {
            await prisma.lumeChallengeOption.upsert({
              where: {
                challengeId_optionKey: {
                  challengeId: challenge.id,
                  optionKey: optionData.optionKey,
                },
              },
              create: {
                challengeId: challenge.id,
                optionKey: optionData.optionKey,
                label: optionData.label,
                orderIndex: optionData.orderIndex,
                isRecommended: optionData.isRecommended,
                outcome: optionData.outcome,
                pointsAwarded: optionData.pointsAwarded,
                feedback: optionData.feedback as unknown as Prisma.InputJsonValue,
              },
              update: {
                label: optionData.label,
                orderIndex: optionData.orderIndex,
                isRecommended: optionData.isRecommended,
                outcome: optionData.outcome,
                pointsAwarded: optionData.pointsAwarded,
                feedback: optionData.feedback as unknown as Prisma.InputJsonValue,
              },
            });
          }
        }
      }
    }
  }

  for (const badgeData of SEED_BADGES) {
    await prisma.lumeBadge.upsert({
      where: { code: badgeData.code },
      create: {
        code: badgeData.code,
        name: badgeData.name,
        description: badgeData.description,
        criteriaDescription: badgeData.criteriaDescription,
        pointsBonus: badgeData.pointsBonus,
      },
      update: {
        name: badgeData.name,
        description: badgeData.description,
        criteriaDescription: badgeData.criteriaDescription,
        pointsBonus: badgeData.pointsBonus,
      },
    });
  }

  return {
    tracks: tracksCount,
    modules: modulesCount,
    lessons: lessonsCount,
    challenges: challengesCount,
    badges: SEED_BADGES.length,
  };
}
