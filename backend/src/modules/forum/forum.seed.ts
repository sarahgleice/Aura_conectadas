import { randomBytes } from 'node:crypto';
import type { ForumCategory, PrismaClient } from '@prisma/client';
import { hashPassword, hashRecoveryKey } from '../../shared/utils/crypto.js';

export const FORUM_CATEGORY_LABELS: Record<ForumCategory, string> = {
  duvidas_seguranca: 'Dúvidas de Segurança',
  troca_experiencias: 'Troca de Experiências',
  apoio_emocional: 'Acolhimento e Apoio',
  privacidade: 'Privacidade e Contas',
  direitos_digitais: 'Direitos Digitais',
  acessibilidade: 'Acessibilidade e Tecnologia',
};

const DEMO_CURATOR_AVATAR = 'aura.curadoria';

const DEMO_FORUM_POSTS: Array<{
  category: ForumCategory;
  title: string;
  content: string;
  demoComment: string;
}> = [
  {
    category: 'duvidas_seguranca',
    title: '[Demonstração] Como lidar com ligações apressadas de falso banco?',
    content:
      'Publicação demonstrativa da curadoria AURA: sempre que receber uma ligação dizendo que sua conta vai ser bloqueada em minutos, desligue com calma e abra o aplicativo oficial por conta própria.',
    demoComment:
      'Dica complementar de demonstração: nunca instale aplicativos de acesso remoto a pedido de atendimento telefônico.',
  },
  {
    category: 'privacidade',
    title: '[Demonstração] Revisão mensal de sessões e localização no celular',
    content:
      'Publicação demonstrativa: reservar 5 minutos por mês para conferir dispositivos conectados e permissões de GPS ajuda a manter sua autonomia sem paranoia.',
    demoComment:
      'Você também pode encerrar sessões antigas da própria conta AURA na tela de Perfil.',
  },
  {
    category: 'apoio_emocional',
    title: '[Demonstração] Você não tem culpa diante de manipulação ou chantagem',
    content:
      'Espaço de acolhimento demonstrativo: táticas de engenharia social exploram confiança e urgência. Compartilhar dúvidas apenas pelo seu avatar permite buscar apoio sem expor dados reais.',
    demoComment:
      'Em situações urgentes, os canais 180 e 190 estão sempre disponíveis na Central de Proteção.',
  },
  {
    category: 'acessibilidade',
    title: '[Demonstração] Recursos da AURA Inclusive para leitura mais confortável',
    content:
      'Publicação demonstrativa: experimente ajustar o tamanho da fonte, alto contraste, redução de movimento e leitura simples em Preferências para adaptar a plataforma às suas necessidades.',
    demoComment:
      'O modo de leitura simples também adapta as respostas estruturadas do Agente AURA.',
  },
];

/**
 * Popula publicações demonstrativas iniciais no Fórum sem expor nenhuma usuária real.
 */
export async function seedForumDemoPosts(prisma: PrismaClient): Promise<void> {
  let curator = await prisma.user.findUnique({
    where: { avatarName: DEMO_CURATOR_AVATAR },
    select: { id: true },
  });

  if (!curator) {
    const randomPass = randomBytes(24).toString('hex');
    const randomRec = randomBytes(24).toString('hex');
    curator = await prisma.user.create({
      data: {
        avatarName: DEMO_CURATOR_AVATAR,
        passwordHash: await hashPassword(randomPass),
        recoveryKeyHash: await hashRecoveryKey(randomRec),
        role: 'analyst',
        preferences: {
          create: {
            hideFromRanking: true,
          },
        },
      },
      select: { id: true },
    });
  }

  for (const postData of DEMO_FORUM_POSTS) {
    const existing = await prisma.forumPost.findFirst({
      where: {
        authorId: curator.id,
        title: postData.title,
        isDemo: true,
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.forumPost.create({
        data: {
          authorId: curator.id,
          category: postData.category,
          title: postData.title,
          content: postData.content,
          moderationStatus: 'visible',
          isDemo: true,
          comments: {
            create: {
              authorId: curator.id,
              content: postData.demoComment,
              moderationStatus: 'visible',
              isDemo: true,
            },
          },
        },
      });
    }
  }
}
