import type { ForumCategory, PrismaClient } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../../shared/errors/app-error.js';
import { evaluateForumContentSafety } from './forum.protection.js';
import { FORUM_CATEGORY_LABELS } from './forum.seed.js';

export interface ForumCommentDto {
  id: string;
  postId: string;
  authorAvatar: string;
  isMine: boolean;
  content: string;
  isDemo: boolean;
  createdAt: Date;
}

export interface ForumPostDto {
  id: string;
  category: ForumCategory;
  categoryLabel: string;
  authorAvatar: string;
  isMine: boolean;
  title: string;
  content: string;
  moderationStatus: 'visible' | 'flagged' | 'hidden_auto' | 'hidden_moderator' | 'restored';
  isDemo: boolean;
  commentsCount: number;
  comments: ForumCommentDto[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ForumService {
  listPosts(
    viewerId: string,
    filters: { category?: ForumCategory; search?: string }
  ): Promise<{ anonymityNotice: string; posts: ForumPostDto[] }>;
  createPost(
    userId: string,
    input: { category: ForumCategory; title: string; content: string }
  ): Promise<ForumPostDto>;
  updatePost(
    userId: string,
    postId: string,
    input: { category?: ForumCategory; title?: string; content?: string }
  ): Promise<ForumPostDto>;
  deletePost(userId: string, postId: string): Promise<void>;
  createComment(
    userId: string,
    postId: string,
    content: string
  ): Promise<ForumCommentDto>;
  reportContent(
    userId: string,
    input: { postId?: string; commentId?: string; reason: string; details?: string }
  ): Promise<{ reportId: string }>;
  getMyActivity(userId: string): Promise<{
    myPosts: ForumPostDto[];
    myCommentsCount: number;
    myReports: Array<{ id: string; reason: string; status: string; createdAt: Date }>;
    moderationEvents: Array<{
      id: string;
      targetType: string;
      triggerCode: string;
      actionTaken: string;
      reason: string;
      contested: boolean;
      contestMessage: string | null;
      contestedAt: Date | null;
      createdAt: Date;
    }>;
  }>;
  contestModeration(
    userId: string,
    eventId: string,
    contestMessage: string
  ): Promise<{ eventId: string; contestedAt: Date }>;
}

const POST_INCLUDE = {
  author: { select: { avatarName: true } },
  comments: {
    where: { moderationStatus: { in: ['visible' as const, 'restored' as const] } },
    orderBy: { createdAt: 'asc' as const },
    include: {
      author: { select: { avatarName: true } },
    },
  },
};

function mapPost(
  row: {
    id: string;
    authorId: string;
    category: ForumCategory;
    title: string;
    content: string;
    moderationStatus: 'visible' | 'flagged' | 'hidden_auto' | 'hidden_moderator' | 'restored';
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
    author: { avatarName: string };
    comments: Array<{
      id: string;
      postId: string;
      authorId: string;
      content: string;
      isDemo: boolean;
      createdAt: Date;
      author: { avatarName: string };
    }>;
  },
  viewerId: string
): ForumPostDto {
  return {
    id: row.id,
    category: row.category,
    categoryLabel: FORUM_CATEGORY_LABELS[row.category],
    authorAvatar: row.author.avatarName,
    isMine: row.authorId === viewerId,
    title: row.title,
    content: row.content,
    moderationStatus: row.moderationStatus,
    isDemo: row.isDemo,
    commentsCount: row.comments.length,
    comments: row.comments.map((c) => ({
      id: c.id,
      postId: c.postId,
      authorAvatar: c.author.avatarName,
      isMine: c.authorId === viewerId,
      content: c.content,
      isDemo: c.isDemo,
      createdAt: c.createdAt,
    })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Cria o serviço do Fórum de Apoio com identificação exclusiva por avatar e proteção automática auditável.
 */
export function createForumService(prisma: PrismaClient): ForumService {
  async function assertSafeOrAuditBlock(
    userId: string,
    targetType: 'forum_post' | 'forum_comment',
    text: string,
    targetId?: string
  ): Promise<void> {
    const check = evaluateForumContentSafety(text);
    if (check.allowed) {
      return;
    }

    await prisma.forumModerationEvent.create({
      data: {
        userId,
        targetType,
        targetId: targetId ?? null,
        triggerCode: check.triggerCode ?? 'safety_rule',
        actionTaken: check.actionTaken,
        reason:
          check.reason ??
          'Conteúdo bloqueado pela proteção automática contra exposição de dados ou abuso.',
      },
    });

    throw new ForbiddenError(
      `${check.reason ?? 'Conteúdo retido pela proteção automática.'} Você pode acompanhar o registro e contestar em "Minhas interações".`
    );
  }

  return {
    async listPosts(viewerId, filters) {
      const search = filters.search?.trim();
      const posts = await prisma.forumPost.findMany({
        where: {
          moderationStatus: { in: ['visible', 'restored'] },
          ...(filters.category ? { category: filters.category } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { content: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: POST_INCLUDE,
      });

      return {
        anonymityNotice:
          'Todas as interações utilizam exclusivamente o nome do avatar. Não exponha dados pessoais, endereços, telefones ou informações de terceiros.',
        posts: posts.map((p) => mapPost(p, viewerId)),
      };
    },

    async createPost(userId, input) {
      await assertSafeOrAuditBlock(userId, 'forum_post', `${input.title}\n${input.content}`);

      const created = await prisma.forumPost.create({
        data: {
          authorId: userId,
          category: input.category,
          title: input.title,
          content: input.content,
          moderationStatus: 'visible',
          isDemo: false,
        },
        include: POST_INCLUDE,
      });

      return mapPost(created, userId);
    },

    async updatePost(userId, postId, input) {
      const existing = await prisma.forumPost.findUnique({
        where: { id: postId },
      });

      if (!existing) {
        throw new NotFoundError('Publicação não encontrada.');
      }

      if (existing.authorId !== userId) {
        throw new ForbiddenError('Você só pode editar suas próprias publicações.');
      }

      const combinedText = `${input.title ?? existing.title}\n${input.content ?? existing.content}`;
      await assertSafeOrAuditBlock(userId, 'forum_post', combinedText, existing.id);

      const updated = await prisma.forumPost.update({
        where: { id: postId },
        data: {
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.content !== undefined ? { content: input.content } : {}),
        },
        include: POST_INCLUDE,
      });

      return mapPost(updated, userId);
    },

    async deletePost(userId, postId) {
      const existing = await prisma.forumPost.findUnique({
        where: { id: postId },
        select: { id: true, authorId: true },
      });

      if (!existing) {
        throw new NotFoundError('Publicação não encontrada.');
      }

      if (existing.authorId !== userId) {
        throw new ForbiddenError('Você só pode excluir suas próprias publicações.');
      }

      await prisma.forumPost.delete({ where: { id: postId } });
    },

    async createComment(userId, postId, content) {
      const post = await prisma.forumPost.findUnique({
        where: { id: postId },
        select: { id: true, moderationStatus: true },
      });

      if (!post || !['visible', 'restored'].includes(post.moderationStatus)) {
        throw new NotFoundError('Publicação não encontrada.');
      }

      await assertSafeOrAuditBlock(userId, 'forum_comment', content, postId);

      const created = await prisma.forumComment.create({
        data: {
          postId,
          authorId: userId,
          content,
          moderationStatus: 'visible',
          isDemo: false,
        },
        include: {
          author: { select: { avatarName: true } },
        },
      });

      return {
        id: created.id,
        postId: created.postId,
        authorAvatar: created.author.avatarName,
        isMine: true,
        content: created.content,
        isDemo: created.isDemo,
        createdAt: created.createdAt,
      };
    },

    async reportContent(userId, input) {
      if (input.postId) {
        const exists = await prisma.forumPost.findUnique({
          where: { id: input.postId },
          select: { id: true },
        });
        if (!exists) throw new NotFoundError('Publicação denunciada não encontrada.');
      }

      if (input.commentId) {
        const exists = await prisma.forumComment.findUnique({
          where: { id: input.commentId },
          select: { id: true },
        });
        if (!exists) throw new NotFoundError('Comentário denunciado não encontrado.');
      }

      const report = await prisma.forumReport.create({
        data: {
          reporterId: userId,
          postId: input.postId ?? null,
          commentId: input.commentId ?? null,
          reason: input.reason,
          details: input.details ?? null,
          status: 'open',
        },
      });

      return { reportId: report.id };
    },

    async getMyActivity(userId) {
      const [myPosts, myCommentsCount, myReports, moderationEvents] = await Promise.all([
        prisma.forumPost.findMany({
          where: { authorId: userId },
          orderBy: { createdAt: 'desc' },
          include: POST_INCLUDE,
        }),
        prisma.forumComment.count({ where: { authorId: userId } }),
        prisma.forumReport.findMany({
          where: { reporterId: userId },
          orderBy: { createdAt: 'desc' },
          select: { id: true, reason: true, status: true, createdAt: true },
        }),
        prisma.forumModerationEvent.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 20,
        }),
      ]);

      return {
        myPosts: myPosts.map((p) => mapPost(p, userId)),
        myCommentsCount,
        myReports,
        moderationEvents: moderationEvents.map((ev) => ({
          id: ev.id,
          targetType: ev.targetType,
          triggerCode: ev.triggerCode,
          actionTaken: ev.actionTaken,
          reason: ev.reason,
          contested: ev.contested,
          contestMessage: ev.contestMessage,
          contestedAt: ev.contestedAt,
          createdAt: ev.createdAt,
        })),
      };
    },

    async contestModeration(userId, eventId, contestMessage) {
      const event = await prisma.forumModerationEvent.findFirst({
        where: { id: eventId, userId },
      });

      if (!event) {
        throw new NotFoundError('Registro de moderação não encontrado.');
      }

      const contestedAt = new Date();
      await prisma.forumModerationEvent.update({
        where: { id: event.id },
        data: {
          contested: true,
          contestMessage,
          contestedAt,
        },
      });

      return {
        eventId: event.id,
        contestedAt,
      };
    },
  };
}
