import type { PrismaClient, ReminderFrequency, ReminderPeriod } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';

const DELIVERY_LIMITATION_NOTICE =
  'Limitação atual do MVP: os lembretes utilizam conteúdos pré-cadastrados (sem geração por IA) e são entregues internamente na plataforma e no Dashboard, pois não há serviço externo de push/SMS/e-mail configurado neste ambiente.';

export interface ReminderPreferencesDto {
  morningEnabled: boolean;
  morningTime: string;
  afternoonEnabled: boolean;
  afternoonTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  frequency: ReminderFrequency;
  quietHoursStart: string;
  quietHoursEnd: string;
  paused: boolean;
  updatedAt: Date;
}

export interface ReminderLogItemDto {
  id: string;
  period: ReminderPeriod;
  title: string;
  message: string;
  actionTip: string;
  scheduledFor: Date;
  viewedAt: Date | null;
  deliveryChannel: string;
  createdAt: Date;
}

export interface RemindersService {
  getOverview(userId: string): Promise<{
    deliveryLimitationNotice: string;
    preferences: ReminderPreferencesDto;
    unreadCount: number;
    logs: ReminderLogItemDto[];
  }>;
  updatePreferences(
    userId: string,
    input: Omit<ReminderPreferencesDto, 'updatedAt'>
  ): Promise<ReminderPreferencesDto>;
  generateInternalReminder(
    userId: string,
    requestedPeriod?: ReminderPeriod
  ): Promise<ReminderLogItemDto>;
  markAsViewed(userId: string, logId: string): Promise<ReminderLogItemDto>;
  countUnreadReminders(userId: string): Promise<number>;
}

function mapLog(row: {
  id: string;
  period: ReminderPeriod;
  scheduledFor: Date;
  viewedAt: Date | null;
  deliveryChannel: string;
  createdAt: Date;
  content: {
    title: string;
    message: string;
    actionTip: string;
  };
}): ReminderLogItemDto {
  return {
    id: row.id,
    period: row.period,
    title: row.content.title,
    message: row.content.message,
    actionTip: row.content.actionTip,
    scheduledFor: row.scheduledFor,
    viewedAt: row.viewedAt,
    deliveryChannel: row.deliveryChannel,
    createdAt: row.createdAt,
  };
}

/**
 * Cria o serviço de Lembretes de Autocuidado e Segurança com entrega interna persistida.
 */
export function createRemindersService(prisma: PrismaClient): RemindersService {
  async function getOrCreatePreferences(userId: string): Promise<ReminderPreferencesDto> {
    const record = await prisma.userReminderPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    return {
      morningEnabled: record.morningEnabled,
      morningTime: record.morningTime,
      afternoonEnabled: record.afternoonEnabled,
      afternoonTime: record.afternoonTime,
      eveningEnabled: record.eveningEnabled,
      eveningTime: record.eveningTime,
      frequency: record.frequency,
      quietHoursStart: record.quietHoursStart,
      quietHoursEnd: record.quietHoursEnd,
      paused: record.paused,
      updatedAt: record.updatedAt,
    };
  }

  return {
    async getOverview(userId) {
      const [preferences, logsRaw, unreadCount] = await Promise.all([
        getOrCreatePreferences(userId),
        prisma.userReminderLog.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: {
            content: {
              select: { title: true, message: true, actionTip: true },
            },
          },
        }),
        prisma.userReminderLog.count({
          where: { userId, viewedAt: null },
        }),
      ]);

      return {
        deliveryLimitationNotice: DELIVERY_LIMITATION_NOTICE,
        preferences,
        unreadCount,
        logs: logsRaw.map(mapLog),
      };
    },

    async updatePreferences(userId, input) {
      const updated = await prisma.userReminderPreference.upsert({
        where: { userId },
        create: {
          userId,
          ...input,
        },
        update: {
          ...input,
        },
      });

      return {
        morningEnabled: updated.morningEnabled,
        morningTime: updated.morningTime,
        afternoonEnabled: updated.afternoonEnabled,
        afternoonTime: updated.afternoonTime,
        eveningEnabled: updated.eveningEnabled,
        eveningTime: updated.eveningTime,
        frequency: updated.frequency,
        quietHoursStart: updated.quietHoursStart,
        quietHoursEnd: updated.quietHoursEnd,
        paused: updated.paused,
        updatedAt: updated.updatedAt,
      };
    },

    async generateInternalReminder(userId, requestedPeriod) {
      const prefs = await getOrCreatePreferences(userId);
      if (prefs.paused) {
        throw new ConflictError(
          'Seus lembretes estão pausados no momento. Desative a pausa nas preferências para gerar um novo lembrete.'
        );
      }

      const period: ReminderPeriod =
        requestedPeriod ??
        (prefs.morningEnabled
          ? 'morning'
          : prefs.afternoonEnabled
            ? 'afternoon'
            : prefs.eveningEnabled
              ? 'evening'
              : 'morning');

      const candidates = await prisma.reminderContent.findMany({
        where: { period, active: true },
        orderBy: { orderIndex: 'asc' },
      });

      if (candidates.length === 0) {
        throw new NotFoundError('Nenhum conteúdo pré-cadastrado disponível para este período.');
      }

      const existingCount = await prisma.userReminderLog.count({
        where: { userId, period },
      });
      const chosen = candidates[existingCount % candidates.length]!;

      const created = await prisma.userReminderLog.create({
        data: {
          userId,
          contentId: chosen.id,
          period,
          deliveryChannel: 'internal_dashboard',
        },
        include: {
          content: {
            select: { title: true, message: true, actionTip: true },
          },
        },
      });

      return mapLog(created);
    },

    async markAsViewed(userId, logId) {
      const existing = await prisma.userReminderLog.findFirst({
        where: { id: logId, userId },
      });

      if (!existing) {
        throw new NotFoundError('Lembrete não encontrado.');
      }

      const updated = await prisma.userReminderLog.update({
        where: { id: existing.id },
        data: {
          viewedAt: existing.viewedAt ?? new Date(),
        },
        include: {
          content: {
            select: { title: true, message: true, actionTip: true },
          },
        },
      });

      return mapLog(updated);
    },

    async countUnreadReminders(userId) {
      return prisma.userReminderLog.count({
        where: { userId, viewedAt: null },
      });
    },
  };
}
