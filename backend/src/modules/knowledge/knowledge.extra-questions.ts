import type { QuizQuestionOptionStored } from './knowledge.types.js';

export interface ExtraSeedQuestion {
  questionKey: 'Q4' | 'Q5';
  orderIndex: number;
  prompt: string;
  options: QuizQuestionOptionStored[];
}

export const EXTRA_PILL_QUESTIONS: Record<string, ExtraSeedQuestion[]> = {
  'pilula-seguranca-digital-camadas': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Por que o e-mail principal de recuperação exige proteção reforçada?',
      options: [
        {
          key: 'A',
          label: 'Porque ele permite redefinir senhas de quase todos os outros serviços vinculados.',
          isCorrect: true,
          feedback:
            'Correto! Proteger o e-mail principal com senha única e segundo fator impede que terceiros recuperem suas outras contas.',
        },
        {
          key: 'B',
          label: 'Porque e-mails não aceitam senhas com números.',
          isCorrect: false,
          feedback: 'Contas de e-mail aceitam e devem usar senhas fortes e exclusivas.',
        },
        {
          key: 'C',
          label: 'Porque aplicativos bancários bloqueiam quem usa e-mail seguro.',
          isCorrect: false,
          feedback: 'Pelo contrário, e-mails bem protegidos aumentam a segurança das suas contas.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Sobre chaves de recuperação de contas (como a da própria AURA), qual é a melhor prática?',
      options: [
        {
          key: 'A',
          label: 'Enviar a chave para grupos públicos para não perder.',
          isCorrect: false,
          feedback: 'Chaves de recuperação são confidenciais e dão acesso à conta.',
        },
        {
          key: 'B',
          label: 'Guardar em local privado e seguro, acessível somente a você.',
          isCorrect: true,
          feedback:
            'Exato! Guardar a chave offline ou em gerenciador seguro protege sua autonomia de recuperação.',
        },
        {
          key: 'C',
          label: 'Usar a mesma palavra da senha de login como chave de recuperação.',
          isCorrect: false,
          feedback: 'A chave pessoal deve ser independente e guardada separadamente.',
        },
      ],
    },
  ],
  'pilula-golpes-e-fraudes-urgencia': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Qual postura reduz mais o risco quando uma ligação afirma ser da central de fraudes do banco?',
      options: [
        {
          key: 'A',
          label: 'Instalar o aplicativo de suporte remoto que a atendente indicar.',
          isCorrect: false,
          feedback: 'Acesso remoto dá controle total do seu aparelho a terceiros.',
        },
        {
          key: 'B',
          label: 'Desligar e consultar o aplicativo oficial do banco ou o número impresso no cartão.',
          isCorrect: true,
          feedback:
            'Correto! Confirmar por um canal independente que você mesma abriu quebra o golpe da falsa central.',
        },
        {
          key: 'C',
          label: 'Informar os 6 dígitos do SMS para provar sua identidade.',
          isCorrect: false,
          feedback: 'Bancos legítimos não pedem códigos de verificação para cancelar compras.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Por que links recebidos por SMS merecem atenção extra antes do clique?',
      options: [
        {
          key: 'A',
          label: 'Porque endereços parecidos com os oficiais podem levar a páginas falsas de captura de senha.',
          isCorrect: true,
          feedback:
            'Muito bem! Domínios parecidos (typosquatting) imitam sites reais para capturar dados.',
        },
        {
          key: 'B',
          label: 'Porque SMS nunca funciona em celulares com internet.',
          isCorrect: false,
          feedback: 'O risco está na falsificação do remetente e do link, não na tecnologia SMS em si.',
        },
        {
          key: 'C',
          label: 'Porque todo link com HTTPS garante que a empresa é legítima.',
          isCorrect: false,
          feedback: 'Sites falsos também utilizam cadeado HTTPS; o importante é verificar o domínio oficial.',
        },
      ],
    },
  ],
  'pilula-manipulacao-e-coercao': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Quando alguém exige segredo absoluto e diz que sua família só quer atrapalhar, isso pode indicar:',
      options: [
        {
          key: 'A',
          label: 'Tentativa de isolamento para reduzir sua rede de apoio e segunda opinião.',
          isCorrect: true,
          feedback:
            'Correto! Manter vínculos com pessoas de confiança ajuda a enxergar situações com mais clareza.',
        },
        {
          key: 'B',
          label: 'Um cuidado padrão exigido por plataformas de segurança.',
          isCorrect: false,
          feedback: 'Serviços confiáveis nunca exigem que você se afaste da sua rede de apoio.',
        },
        {
          key: 'C',
          label: 'Uma regra técnica para evitar vírus no celular.',
          isCorrect: false,
          feedback: 'Sigilo pessoal imposto não tem relação com proteção técnica.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Qual atitude fortalece sua autonomia diante de pressão emocional para tomar uma decisão imediata?',
      options: [
        {
          key: 'A',
          label: 'Decidir rapidamente para encerrar o desconforto.',
          isCorrect: false,
          feedback: 'A pressa é justamente o mecanismo que enfraquece a análise tranquila.',
        },
        {
          key: 'B',
          label: 'Adiar a resposta, anotar os fatos objetivos e conversar com alguém de confiança.',
          isCorrect: true,
          feedback:
            'Exato! Ganhar tempo e checar com apoio reduz o efeito da pressão emocional.',
        },
        {
          key: 'C',
          label: 'Entregar senhas como prova de boa-fé.',
          isCorrect: false,
          feedback: 'Limites digitais saudáveis não exigem entrega de senhas.',
        },
      ],
    },
  ],
  'pilula-violencia-psicologica-digital': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Diante de humilhações ou ataques coordenados em grupos digitais, o que ajuda na proteção e responsabilização?',
      options: [
        {
          key: 'A',
          label: 'Salvar capturas completas com data, horário, perfil e link antes de sair ou bloquear.',
          isCorrect: true,
          feedback:
            'Correto! Preservar registros com contexto facilita denúncias nas plataformas e canais oficiais.',
        },
        {
          key: 'B',
          label: 'Apagar tudo imediatamente sem salvar registros.',
          isCorrect: false,
          feedback: 'Apagar antes de registrar dificulta comprovar a sequência dos ataques.',
        },
        {
          key: 'C',
          label: 'Responder cada provocação no mesmo tom.',
          isCorrect: false,
          feedback: 'Confrontos públicos costumam ampliar a exposição e desgaste.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Quem vivencia violência psicológica ou moral online tem culpa pelo ocorrido?',
      options: [
        {
          key: 'A',
          label: 'Sim, se manteve perfil ativo em redes sociais.',
          isCorrect: false,
          feedback: 'Participar da vida digital é um direito, nunca justificativa para abuso.',
        },
        {
          key: 'B',
          label: 'Não. A responsabilidade pela conduta abusiva é sempre de quem a pratica.',
          isCorrect: true,
          feedback:
            'Exato! A AURA nunca responsabiliza a vítima e oferece apoio acolhedor e prático.',
        },
        {
          key: 'C',
          label: 'Depende se houve resposta educada no início.',
          isCorrect: false,
          feedback: 'Conversar educadamente não autoriza intimidação ou humilhação.',
        },
      ],
    },
  ],
  'pilula-violencia-sexual-digital': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Na legislação brasileira, a divulgação não consentida de imagens íntimas é tratada como:',
      options: [
        {
          key: 'A',
          label: 'Apenas um desentendimento pessoal sem respaldo legal.',
          isCorrect: false,
          feedback: 'Há tipificação criminal específica para divulgação sem consentimento.',
        },
        {
          key: 'B',
          label: 'Violação de direitos e crime previsto em lei, passível de denúncia e remoção rápida.',
          isCorrect: true,
          feedback:
            'Correto! O Código Penal (Lei 13.718/2018) e o Marco Civil protegem a vítima contra exposição não consentida.',
        },
        {
          key: 'C',
          label: 'Permitida se a foto foi enviada originalmente em conversa privada.',
          isCorrect: false,
          feedback: 'O envio privado jamais autoriza compartilhamento ou ameaça de divulgação a terceiros.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Por que não se recomenda pagar chantagens financeiras em casos de sextorsão?',
      options: [
        {
          key: 'A',
          label: 'Porque pagar confirma vulnerabilidade e frequentemente gera novas cobranças.',
          isCorrect: true,
          feedback:
            'Muito bem! Preservar provas e acionar canais como Ligue 180 e DEAM/Delegacia Cibernética é o caminho seguro.',
        },
        {
          key: 'B',
          label: 'Porque o Pix apaga automaticamente os arquivos do outro aparelho.',
          isCorrect: false,
          feedback: 'Pagamentos não garantem de forma alguma a remoção de cópias.',
        },
        {
          key: 'C',
          label: 'Porque a polícia só atende após três pagamentos.',
          isCorrect: false,
          feedback: 'Não é necessário nem recomendado pagar para buscar proteção oficial.',
        },
      ],
    },
  ],
  'pilula-privacidade-protecao-dados': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Ao perceber que sua localização em tempo real está compartilhada sem seu desejo livre, o que fazer?',
      options: [
        {
          key: 'A',
          label: 'Revisar permissões de GPS do sistema e revogar compartilhamentos ativos em dispositivo seguro.',
          isCorrect: true,
          feedback:
            'Correto! Você tem direito de desativar compartilhamentos e trocar senhas de contas vinculadas.',
        },
        {
          key: 'B',
          label: 'Deixar ativo para evitar conflito.',
          isCorrect: false,
          feedback: 'Monitoramento não consentido compromete sua segurança física e digital.',
        },
        {
          key: 'C',
          label: 'Apenas diminuir o brilho da tela.',
          isCorrect: false,
          feedback: 'Ajustar a tela não interrompe o compartilhamento de localização.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Qual prática reduz o risco de exposição de dados pessoais (doxxing)?',
      options: [
        {
          key: 'A',
          label: 'Limitar exibição pública de telefone, endereço, documentos e rotina nas redes sociais.',
          isCorrect: true,
          feedback:
            'Exato! Minimizar dados públicos dificulta assédio e perseguição.',
        },
        {
          key: 'B',
          label: 'Publicar foto do documento de identidade para validar o perfil.',
          isCorrect: false,
          feedback: 'Documentos nunca devem ser publicados em perfis abertos.',
        },
        {
          key: 'C',
          label: 'Usar seu CPF completo como nome de usuário.',
          isCorrect: false,
          feedback: 'Prefira nomes de avatar que não revelem dados civis.',
        },
      ],
    },
  ],
  'pilula-direitos-digitais-lgpd': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Registrar um relato interno ou buscar orientação na AURA equivale a um Boletim de Ocorrência?',
      options: [
        {
          key: 'A',
          label: 'Não. A AURA orienta e apoia, mas denúncias formais devem ser feitas nos canais oficiais (DEAM, Polícia Civil, 180/190).',
          isCorrect: true,
          feedback:
            'Correto! Diferenciar orientação educativa de registro policial evita falsa sensação de encaminhamento formal.',
        },
        {
          key: 'B',
          label: 'Sim, substitui integralmente a delegacia.',
          isCorrect: false,
          feedback: 'Nenhuma plataforma privada substitui autoridades competentes.',
        },
        {
          key: 'C',
          label: 'Sim, desde que o texto tenha mais de 500 caracteres.',
          isCorrect: false,
          feedback: 'O tamanho do relato não transforma um registro interno em documento policial.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'O que assegura a Lei Geral de Proteção de Dados (LGPD) em relação aos seus dados pessoais?',
      options: [
        {
          key: 'A',
          label: 'Transparência, finalidade clara, consentimento quando aplicável e direito de revogação e exclusão.',
          isCorrect: true,
          feedback:
            'Muito bem! Na AURA esses princípios também se refletem no consentimento revogável e coleta mínima.',
        },
        {
          key: 'B',
          label: 'Obrigatoriedade de informar CPF em qualquer site educativo.',
          isCorrect: false,
          feedback: 'A LGPD defende justamente a minimização: coletar apenas o estritamente necessário.',
        },
        {
          key: 'C',
          label: 'Proibição de alterar preferências após o cadastro.',
          isCorrect: false,
          feedback: 'A titular tem direito de atualizar e revogar autorizações.',
        },
      ],
    },
  ],
  'pilula-ia-pensamento-critico': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Qual é o papel ético de uma ferramenta de IA de apoio como a Mentoria AURA?',
      options: [
        {
          key: 'A',
          label: 'Apoiar sua compreensão com explicações claras, reconhecendo limites e preservando sua autonomia de decisão.',
          isCorrect: true,
          feedback:
            'Correto! A IA apoia com transparência, sem diagnosticar pessoas nem substituir especialistas.',
        },
        {
          key: 'B',
          label: 'Decidir pela usuária e declarar culpados automaticamente.',
          isCorrect: false,
          feedback: 'Decisões finais pertencem à usuária, e sistemas automatizados não devem declarar culpados.',
        },
        {
          key: 'C',
          label: 'Garantir proteção física absoluta contra qualquer golpe.',
          isCorrect: false,
          feedback: 'Nenhuma tecnologia promete infalibilidade ou proteção física absoluta.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Ao receber um áudio ou vídeo incomum pedindo Pix urgente, como aplicar pensamento crítico diante de possível IA sintética?',
      options: [
        {
          key: 'A',
          label: 'Confirmar por outro canal conhecido ou ligação independente antes de qualquer transferência.',
          isCorrect: true,
          feedback:
            'Exato! Clonagem de voz e vídeo exige checagem independente fora do canal do pedido.',
        },
        {
          key: 'B',
          label: 'Transferir metade do valor para testar.',
          isCorrect: false,
          feedback: 'Qualquer transferência antes de verificar gera prejuízo imediato.',
        },
        {
          key: 'C',
          label: 'Confiar sempre que a voz parecer idêntica.',
          isCorrect: false,
          feedback: 'Áudios sintéticos modernos imitam timbres com facilidade.',
        },
      ],
    },
  ],
  'pilula-autonomia-tecnologica-acessibilidade': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Qual é o objetivo da AURA Inclusive ao oferecer alto contraste, leitura simples e navegação por teclado?',
      options: [
        {
          key: 'A',
          label: 'Reduzir barreiras para mulheres com deficiência, neurodivergentes ou baixo letramento digital.',
          isCorrect: true,
          feedback:
            'Correto! Acessibilidade é um pilar de autonomia e proteção para todas as mulheres.',
        },
        {
          key: 'B',
          label: 'Restringir o acesso apenas a especialistas de TI.',
          isCorrect: false,
          feedback: 'O objetivo é justamente ampliar a clareza e o acesso.',
        },
        {
          key: 'C',
          label: 'Substituir as orientações de segurança por animações rápidas.',
          isCorrect: false,
          feedback: 'A plataforma inclusive permite reduzir animações para maior conforto.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Como saber que os fluxos principais estão acessíveis para leitores de tela e teclado?',
      options: [
        {
          key: 'A',
          label: 'Garantindo botões rotulados, foco visível, alternativa textual e fluxos que não dependam só de cores.',
          isCorrect: true,
          feedback:
            'Muito bem! Avisos em texto claro complementam cores e ícones em toda a jornada.',
        },
        {
          key: 'B',
          label: 'Usando apenas ícones sem texto explicativo.',
          isCorrect: false,
          feedback: 'Ícones sem texto ou aria-label prejudicam leitores de tela.',
        },
        {
          key: 'C',
          label: 'Exigindo que todas as usuárias usem mouse.',
          isCorrect: false,
          feedback: 'A navegação por teclado é essencial para acessibilidade.',
        },
      ],
    },
  ],
  'pilula-trabalho-renda-segura': [
    {
      questionKey: 'Q4',
      orderIndex: 4,
      prompt: 'Em um grupo digital de trabalho com humilhações ou ameaças de retaliação, qual passo inicial ajuda a proteger seus direitos?',
      options: [
        {
          key: 'A',
          label: 'Registrar prints datados das mensagens e buscar canais institucionais ou apoio trabalhista/Ligue 180.',
          isCorrect: true,
          feedback:
            'Correto! Documentar datas, mensagens e testemunhas fortalece qualquer encaminhamento formal.',
        },
        {
          key: 'B',
          label: 'Sair do grupo imediatamente sem guardar nenhum registro.',
          isCorrect: false,
          feedback: 'Sempre que possível e seguro, salve evidências antes de deixar o grupo.',
        },
        {
          key: 'C',
          label: 'Aceitar cobranças financeiras para permanecer na vaga.',
          isCorrect: false,
          feedback: 'Cobranças abusivas ou extorsivas nunca devem ser aceitas.',
        },
      ],
    },
    {
      questionKey: 'Q5',
      orderIndex: 5,
      prompt: 'Qual combinação indica alto risco de golpe em propostas de trabalho remoto?',
      options: [
        {
          key: 'A',
          label: 'Processo seletivo transparente com contrato formal sem cobrança.',
          isCorrect: false,
          feedback: 'Transparência contratual sem cobrança é o padrão esperado em vagas legítimas.',
        },
        {
          key: 'B',
          label: 'Ganho fácil imediato + pressa extrema + pedido de Pix prévio para liberar cadastro ou tarefas.',
          isCorrect: true,
          feedback:
            'Exato! Essa combinação reúne urgência artificial e exploração financeira.',
        },
        {
          key: 'C',
          label: 'Entrevista agendada em horário comercial.',
          isCorrect: false,
          feedback: 'Agendamento claro de entrevista é uma prática comum e legítima.',
        },
      ],
    },
  ],
};
