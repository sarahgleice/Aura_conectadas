import type { PrismaClient } from '@prisma/client';
import { OFFICIAL_PROTECTION_CHANNELS } from '../protection/protection.data.js';
import { VIOLENCE_TAXONOMY } from './situation-analyzer.js';

export interface AuraKnowledgeGrounding {
  promptBlock: string;
  availablePillSlugs: string[];
  pillsBySlug: Map<
    string,
    { id: string; slug: string; title: string; category: string }
  >;
  sourcesUsed: string[];
}

/**
 * Recupera conteúdo real da AURA no PostgreSQL e nas bases oficiais internas
 * para fundamentar respostas da IA sem inventar pílulas, leis ou canais.
 */
export async function buildAuraKnowledgeContext(
  prisma: PrismaClient,
  userId: string
): Promise<AuraKnowledgeGrounding> {
  const [pills, reads, quizAttempts] = await Promise.all([
    prisma.knowledgePill.findMany({
      where: { status: 'published' },
      orderBy: { orderIndex: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        description: true,
      },
    }),
    prisma.userPillRead.findMany({
      where: { userId },
      select: { pillId: true },
    }),
    prisma.userPillQuizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 15,
      select: {
        pillId: true,
        passed: true,
        scorePercent: true,
      },
    }),
  ]);

  const readSet = new Set(reads.map((r) => r.pillId));
  const passedSet = new Set(quizAttempts.filter((q) => q.passed).map((q) => q.pillId));
  const needsReviewIds = new Set(
    quizAttempts.filter((q) => !q.passed && !passedSet.has(q.pillId)).map((q) => q.pillId)
  );

  const pillsBySlug = new Map(
    pills.map((p) => [
      p.slug,
      { id: p.id, slug: p.slug, title: p.title, category: p.category },
    ])
  );

  const pillLines = pills.map((p) => {
    const statusLabel = passedSet.has(p.id)
      ? 'concluída no quiz'
      : needsReviewIds.has(p.id)
        ? 'quiz pendente de revisão'
        : readSet.has(p.id)
          ? 'já lida'
          : 'não iniciada';
    return `- slug: "${p.slug}" | título: "${p.title}" | status_usuaria: ${statusLabel} | resumo: ${p.description}`;
  });

  const taxonomyLines = Object.values(VIOLENCE_TAXONOMY).map(
    (c) => `- ${c.code}: ${c.label}`
  );

  const channelLines = OFFICIAL_PROTECTION_CHANNELS.map(
    (ch) => `- ${ch.name}: ${ch.contact} (${ch.whenToUse})`
  );

  const promptBlock = [
    'BASE REAL DA AURA (use apenas estes slugs, categorias e canais oficiais; nunca invente fontes, leis ou telefones):',
    '',
    'PÍLULAS DO LUME DISPONÍVEIS E PROGRESSO DA USUÁRIA:',
    ...pillLines,
    '',
    'TAXONOMIA DE CATEGORIAS:',
    ...taxonomyLines,
    '',
    'CANAIS OFICIAIS VERIFICÁVEIS (Central de Proteção):',
    ...channelLines,
  ].join('\n');

  return {
    promptBlock,
    availablePillSlugs: pills.map((p) => p.slug),
    pillsBySlug,
    sourcesUsed: [
      'Biblioteca LUME (Pílulas do Conhecimento)',
      'Central de Proteção (Canais oficiais verificáveis)',
      'Taxonomia de Violência e Segurança Digital AURA',
    ],
  };
}
