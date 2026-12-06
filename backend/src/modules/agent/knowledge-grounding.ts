import type { PrismaClient } from '@prisma/client';
import { OFFICIAL_PROTECTION_CHANNELS } from '../protection/protection.data.js';
import { VIOLENCE_TAXONOMY } from './situation-analyzer.js';

export interface GroundedTrackRef {
  id: string;
  slug: string;
  title: string;
  categoryName: string;
  relatedPillCategories: string[];
}

export interface AuraKnowledgeGrounding {
  promptBlock: string;
  availablePillSlugs: string[];
  pillsBySlug: Map<
    string,
    { id: string; slug: string; title: string; category: string }
  >;
  availableTracks: GroundedTrackRef[];
  sourcesUsed: string[];
}

/**
 * Seleciona até 2 Trilhas de Aprendizado alinhadas às categorias das pílulas recomendadas.
 */
export function matchTracksByPillCategories(
  tracks: GroundedTrackRef[],
  pillCategories: string[]
): Array<{ id: string; slug: string; title: string; categoryName: string }> {
  if (tracks.length === 0) return [];
  const catSet = new Set(pillCategories);
  const matched = tracks.filter((t) =>
    t.relatedPillCategories.some((cat) => catSet.has(cat))
  );
  const chosen = matched.length > 0 ? matched : tracks.slice(0, 1);
  return chosen.slice(0, 2).map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    categoryName: t.categoryName,
  }));
}

/**
 * Recupera conteúdo real da AURA no PostgreSQL e nas bases oficiais internas
 * para fundamentar respostas da IA sem inventar pílulas, trilhas, leis ou canais.
 */
export async function buildAuraKnowledgeContext(
  prisma: PrismaClient,
  userId: string
): Promise<AuraKnowledgeGrounding> {
  const [pills, reads, quizAttempts, tracks] = await Promise.all([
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
    prisma.learningTrack.findMany({
      where: { status: 'published' },
      orderBy: { orderIndex: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        relatedPillCategories: true,
        category: { select: { name: true } },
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

  const availableTracks: GroundedTrackRef[] = tracks.map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    categoryName: t.category.name,
    relatedPillCategories: Array.isArray(t.relatedPillCategories)
      ? (t.relatedPillCategories as string[])
      : [],
  }));

  const trackLines = availableTracks.map(
    (t) => `- trilha "${t.title}" (slug: ${t.slug} | categoria: ${t.categoryName})`
  );

  const taxonomyLines = Object.values(VIOLENCE_TAXONOMY).map(
    (c) => `- ${c.code}: ${c.label}`
  );

  const channelLines = OFFICIAL_PROTECTION_CHANNELS.map(
    (ch) => `- ${ch.name}: ${ch.contact} (${ch.whenToUse})`
  );

  const promptBlock = [
    'BASE REAL DA AURA (use apenas estes slugs, trilhas, categorias e canais oficiais; nunca invente fontes, leis ou telefones):',
    '',
    'PÍLULAS DO CONHECIMENTO DISPONÍVEIS E PROGRESSO DA USUÁRIA:',
    ...pillLines,
    ...(trackLines.length > 0 ? ['', 'TRILHAS DE APRENDIZADO DISPONÍVEIS:', ...trackLines] : []),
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
    availableTracks,
    sourcesUsed: [
      'Pílulas do Conhecimento (Editorial AURA)',
      'Trilhas de Aprendizado (Cursos gratuitos verificados)',
      'Central de Proteção (Canais oficiais verificáveis)',
      'Taxonomia de Violência e Segurança Digital AURA',
    ],
  };
}
