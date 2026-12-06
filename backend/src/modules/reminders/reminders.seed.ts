import type { PrismaClient, ReminderPeriod } from '@prisma/client';

const PRE_REGISTERED_REMINDERS: Array<{
  code: string;
  period: ReminderPeriod;
  title: string;
  message: string;
  actionTip: string;
  orderIndex: number;
}> = [
  {
    code: 'rem-morning-pause',
    period: 'morning',
    title: 'Comece o dia sem pressa com códigos ou links',
    message:
      'Mensagens urgentes logo cedo costumam buscar decisões automáticas. Dê a si mesma alguns minutos para confirmar qualquer solicitação no aplicativo oficial.',
    actionTip: 'Se surgir um pedido de código de 6 dígitos hoje, use a Lombada de Segurança antes de responder.',
    orderIndex: 1,
  },
  {
    code: 'rem-morning-2fa',
    period: 'morning',
    title: 'Revise sua verificação em duas etapas',
    message:
      'Contas principais protegidas por autenticador e senha exclusiva reduzem drasticamente o risco de invasão silenciosa.',
    actionTip: 'Confira se sua chave de recuperação da AURA continua guardada em local seguro.',
    orderIndex: 2,
  },
  {
    code: 'rem-morning-privacy',
    period: 'morning',
    title: 'Checagem leve de permissões de localização',
    message:
      'Compartilhar localização em tempo real deve ser uma escolha livre, consciente e reversível a qualquer momento.',
    actionTip: 'Verifique quais aplicativos têm acesso contínuo ao seu GPS.',
    orderIndex: 3,
  },
  {
    code: 'rem-afternoon-links',
    period: 'afternoon',
    title: 'Pausa antes de clicar em links externos',
    message:
      'Promessas de atualização cadastral, prêmio ou vaga com pagamento prévio merecem verificação em canal independente.',
    actionTip: 'Digite o endereço oficial manualmente em vez de seguir links recebidos por SMS.',
    orderIndex: 1,
  },
  {
    code: 'rem-afternoon-pill',
    period: 'afternoon',
    title: 'Cinco minutos para uma Pílula do Conhecimento',
    message:
      'Pequenas leituras fortalecem sua clareza para reconhecer manipulação, coerção e engenharia social no cotidiano.',
    actionTip: 'Escolha uma pílula curta de sua preferência e responda às 3 perguntas práticas.',
    orderIndex: 2,
  },
  {
    code: 'rem-afternoon-support',
    period: 'afternoon',
    title: 'Mantenha sua rede de confiança ativa',
    message:
      'Quando alguém pede segredo absoluto ou tenta afastar você de amigas e familiares, conversar com alguém próximo traz perspectiva.',
    actionTip: 'Reserve um momento hoje para falar com quem apoia você.',
    orderIndex: 3,
  },
  {
    code: 'rem-evening-sessions',
    period: 'evening',
    title: 'Revisão noturna de sessões ativas',
    message:
      'Antes de encerrar o dia, vale conferir se há sessões desconhecidas abertas no seu e-mail, mensageiro ou na própria AURA.',
    actionTip: 'No seu Perfil AURA você pode revogar qualquer sessão que não reconheça.',
    orderIndex: 1,
  },
  {
    code: 'rem-evening-evidence',
    period: 'evening',
    title: 'Organize registros sem pressa',
    message:
      'Se alguma interação gerou desconforto hoje, salve capturas com data e horário em pasta protegida antes de apagar conversas.',
    actionTip: 'Consulte o guia de preservação de evidências na Central de Proteção sempre que precisar.',
    orderIndex: 2,
  },
  {
    code: 'rem-evening-rest',
    period: 'evening',
    title: 'Autonomia também é respeitar seu tempo de descanso',
    message:
      'Decisões financeiras, afetivas ou digitais importantes não precisam ser tomadas de madrugada sob pressão.',
    actionTip: 'Ative seu horário silencioso e retome decisões complexas apenas quando estiver descansada.',
    orderIndex: 3,
  },
];

/**
 * Popula os conteúdos pré-cadastrados dos Lembretes de forma idempotente (sem IA por envio).
 */
export async function seedReminderContents(prisma: PrismaClient): Promise<void> {
  for (const item of PRE_REGISTERED_REMINDERS) {
    await prisma.reminderContent.upsert({
      where: { code: item.code },
      create: item,
      update: {
        period: item.period,
        title: item.title,
        message: item.message,
        actionTip: item.actionTip,
        orderIndex: item.orderIndex,
        active: true,
      },
    });
  }
}
