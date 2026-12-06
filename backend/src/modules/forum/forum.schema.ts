import { z } from 'zod';
import { errorResponseSchema } from '../auth/auth.schema.js';

export const forumCategorySchema = z.enum([
  'duvidas_seguranca',
  'troca_experiencias',
  'apoio_emocional',
  'privacidade',
  'direitos_digitais',
  'acessibilidade',
]);

export const listForumPostsQuerySchema = z.object({
  category: forumCategorySchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export const forumPostIdParamsSchema = z.object({
  postId: z.string().uuid('Identificador de publicação inválido.'),
});

export const moderationEventIdParamsSchema = z.object({
  eventId: z.string().uuid('Identificador de moderação inválido.'),
});

export const createForumPostBodySchema = z
  .object({
    category: forumCategorySchema,
    title: z.string().trim().min(5, 'Título deve ter ao menos 5 caracteres.').max(140),
    content: z.string().trim().min(10, 'Conteúdo deve ter ao menos 10 caracteres.').max(2000),
  })
  .strict();

export const updateForumPostBodySchema = z
  .object({
    category: forumCategorySchema.optional(),
    title: z.string().trim().min(5).max(140).optional(),
    content: z.string().trim().min(10).max(2000).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const createForumCommentBodySchema = z
  .object({
    content: z.string().trim().min(3, 'Comentário muito curto.').max(1000),
  })
  .strict();

export const createForumReportBodySchema = z
  .object({
    postId: z.string().uuid().optional(),
    commentId: z.string().uuid().optional(),
    reason: z.string().trim().min(3).max(80),
    details: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.postId) || Boolean(v.commentId), {
    message: 'Informe a publicação ou o comentário denunciado.',
  });

export const contestModerationBodySchema = z
  .object({
    contestMessage: z
      .string()
      .trim()
      .min(8, 'Explique brevemente o motivo da contestação.')
      .max(500),
  })
  .strict();

export const forumCommentDtoSchema = z.object({
  id: z.string().uuid(),
  postId: z.string().uuid(),
  authorAvatar: z.string(),
  isMine: z.boolean(),
  content: z.string(),
  isDemo: z.boolean(),
  createdAt: z.date(),
});

export const forumPostDtoSchema = z.object({
  id: z.string().uuid(),
  category: forumCategorySchema,
  categoryLabel: z.string(),
  authorAvatar: z.string(),
  isMine: z.boolean(),
  title: z.string(),
  content: z.string(),
  moderationStatus: z.enum([
    'visible',
    'flagged',
    'hidden_auto',
    'hidden_moderator',
    'restored',
  ]),
  isDemo: z.boolean(),
  commentsCount: z.number().int().nonnegative(),
  comments: z.array(forumCommentDtoSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const listForumPostsResponseSchema = z.object({
  anonymityNotice: z.string(),
  posts: z.array(forumPostDtoSchema),
});

export const forumPostResponseSchema = z.object({
  post: forumPostDtoSchema,
});

export const forumCommentResponseSchema = z.object({
  comment: forumCommentDtoSchema,
});

export const forumReportResponseSchema = z.object({
  reportId: z.string().uuid(),
  message: z.string(),
});

export const forumMyActivityResponseSchema = z.object({
  myPosts: z.array(forumPostDtoSchema),
  myCommentsCount: z.number().int().nonnegative(),
  myReports: z.array(
    z.object({
      id: z.string().uuid(),
      reason: z.string(),
      status: z.string(),
      createdAt: z.date(),
    })
  ),
  moderationEvents: z.array(
    z.object({
      id: z.string().uuid(),
      targetType: z.string(),
      triggerCode: z.string(),
      actionTaken: z.string(),
      reason: z.string(),
      contested: z.boolean(),
      contestMessage: z.string().nullable(),
      contestedAt: z.date().nullable(),
      createdAt: z.date(),
    })
  ),
});

export const contestModerationResponseSchema = z.object({
  message: z.string(),
  eventId: z.string().uuid(),
  contestedAt: z.date(),
});

export { errorResponseSchema };
