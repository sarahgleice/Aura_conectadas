import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../shared/errors/app-error.js';
import type { AgentService } from '../agent/agent.service.js';
import type { KnowledgeService } from '../knowledge/knowledge.service.js';
import {
  PREFERENCES_SELECT,
  toPreferencesData,
  type PreferencesService,
} from '../preferences/preferences.service.js';
import { PROTECTION_GUIDES } from '../protection/protection.data.js';
import type {
  DashboardAlert,
  DashboardData,
  DashboardModuleOverview,
} from './dashboard.types.js';

export const MODULE_STATUS_LEGEND: DashboardData['moduleStatusLegend'] = {
  planned: 'Módulo estruturado na navegação da AURA, com motor em preparação para próximas etapas.',
  in_development: 'Módulo ativo com adaptador demonstrativo local quando não há IA externa conectada.',
  available: 'Módulo funcional, integrado e persistido no PostgreSQL.',
  unavailable: 'Módulo temporariamente indisponível por falha ou ausência de configuração do provedor externo.',
};

const PLATFORM_MODULES_CATALOG: DashboardModuleOverview[] = [
  {
    key: 'learning_tracks',
    name: 'Trilhas de Aprendizado',
    description:
      'Formação estruturada com cursos gratuitos de plataformas oficiais organizados por temas, módulos e níveis.',
    path: '/trilhas',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'knowledge_pills',
    name: 'Pílulas do Conhecimento',
    description:
      'Publicações editoriais curtas, histórias cotidianas e reflexões para estimular pensamento crítico e autonomia.',
    path: '/pills',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'aura_agent',
    name: 'Agente AURA',
    description: 'Assistente conversacional contextualizado com suporte a anexos, sinais e recomendações.',
    path: '/agent',
    status: 'in_development',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'behavioral_intelligence',
    name: 'Inteligência Comportamental',
    description: 'Acompanhamento consentido de padrões internos e evolução de competências.',
    path: '/modules/behavioral-intelligence',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'social_intelligence',
    name: 'Inteligência Social',
    description: 'Painel agregado e anonimizado de temas recorrentes e dúvidas coletivas.',
    path: '/modules/social-intelligence',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'threat_intelligence',
    name: 'Inteligência de Ameaças',
    description: 'Base restrita e auditada de indicadores, campanhas e correlações de golpes.',
    path: '/modules/threat-intelligence',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'safety_bumps',
    name: 'Lombadas de Segurança',
    description: 'Análise preventiva de mensagens e capturas antes de compartilhar códigos ou Pix.',
    path: '/modules/safety-bumps',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'reminders',
    name: 'Lembretes',
    description: 'Rotinas programadas de autocuidado e revisão de privacidade com entrega interna.',
    path: '/modules/reminders',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'threat_radar',
    name: 'Radar de Ameaças',
    description: 'Catálogo pesquisável de golpes recorrentes, sinais e medidas de proteção.',
    path: '/modules/threat-radar',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'support_forum',
    name: 'Fórum de Apoio',
    description: 'Comunidade anônima por avatar com proteção automática contra exposição e abuso.',
    path: '/modules/support-forum',
    status: 'available',
    metrics: { itemsCount: 0, pendingAlertsCount: 0 },
  },
  {
    key: 'help_protection_center',
    name: 'Central de Ajuda e Proteção',
    description: 'Canais oficiais (180, 190, DEAM) e guias para preservação de evidências.',
    path: '/modules/protection-center',
    status: 'available',
    metrics: { itemsCount: PROTECTION_GUIDES.length, pendingAlertsCount: 0 },
  },
];

export interface DashboardService {
  getDashboard(userId: string): Promise<DashboardData>;
}

/**
 * Cria o serviço consolidado do Dashboard da participante autenticada.
 */
export function createDashboardService(
  prisma: PrismaClient,
  preferencesService: PreferencesService,
  knowledgeService: KnowledgeService,
  agentService: AgentService
): DashboardService {
  return {
    async getDashboard(userId: string): Promise<DashboardData> {
      const [
        user,
        knowledgeSummary,
        agentConversationsCount,
        behavioralEventsCount,
        safetyChecksCount,
        unreadRemindersCount,
        totalRemindersCount,
        radarCount,
        corroboratedThreatsCount,
        forumPostsCount,
        learningTracksCount,
      ] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            avatarName: true,
            createdAt: true,
            preferences: {
              select: PREFERENCES_SELECT,
            },
          },
        }),
        knowledgeService.getDashboardSummary(userId),
        agentService.countUserConversations(userId),
        prisma.behavioralEvent.count({ where: { userId } }),
        prisma.safetyCheck.count({ where: { userId } }),
        prisma.userReminderLog.count({ where: { userId, viewedAt: null } }),
        prisma.userReminderLog.count({ where: { userId } }),
        prisma.threatRadarItem.count({ where: { published: true } }),
        prisma.threatIndicator.count({
          where: { verificationStatus: { in: ['corroborated', 'verified_authority'] } },
        }),
        prisma.forumPost.count({ where: { moderationStatus: { in: ['visible', 'restored'] } } }),
        prisma.learningTrack.count({ where: { status: 'published' } }),
      ]);

      if (!user) {
        throw new NotFoundError('Usuária não encontrada.');
      }

      const preferences = user.preferences
        ? toPreferencesData(user.preferences)
        : await preferencesService.getOrCreatePreferences(user.id);

      const agentAvailability = agentService.getModuleAvailability();

      const alerts: DashboardAlert[] = [];
      if (unreadRemindersCount > 0) {
        alerts.push({
          id: 'unread-internal-reminders',
          title: `Você tem ${unreadRemindersCount} lembrete(s) interno(s) não visualizado(s)`,
          description:
            'Confira seus lembretes de autocuidado e segurança digital na entrega interna da plataforma.',
          severity: 'info',
          actionPath: '/modules/reminders',
        });
      }
      if (knowledgeSummary.pillsRead === 0 && knowledgeSummary.totalPills > 0) {
        alerts.push({
          id: 'start-first-pill',
          title: 'Comece sua primeira Pílula do Conhecimento',
          description:
            'Escolha qualquer tema livremente, leia no seu ritmo e pratique com 3 perguntas de compreensão.',
          severity: 'info',
          actionPath: '/pills',
        });
      }
      if (agentAvailability.status === 'in_development') {
        alerts.push({
          id: 'agent-simulated-mode',
          title: 'Agente AURA em modo demonstrativo local',
          description:
            'O diálogo persiste histórico, analisa sinais contextuais e valida anexos; em risco imediato, acione os canais oficiais na Central de Proteção.',
          severity: 'attention',
          actionPath: '/modules/protection-center',
        });
      }

      return {
        greeting: `Olá, ${user.avatarName}. Bem-vinda à AURA.`,
        profile: {
          id: user.id,
          avatarName: user.avatarName,
          createdAt: user.createdAt,
        },
        preferences,
        hierarchy: knowledgeSummary.hierarchy,
        progress: {
          points: knowledgeSummary.totalPoints,
          pillsRead: knowledgeSummary.pillsRead,
          totalPills: knowledgeSummary.totalPills,
          quizzesPassed: knowledgeSummary.quizzesPassed,
          categoriesExplored: knowledgeSummary.categoriesExplored,
          totalCategories: knowledgeSummary.totalCategories,
          earnedBadges: knowledgeSummary.earnedBadges,
          totalBadges: knowledgeSummary.totalBadges,
        },
        recentBadges: knowledgeSummary.recentBadges,
        recommendedPills: knowledgeSummary.recommendedPills,
        recentHistory: knowledgeSummary.recentHistory,
        alerts,
        moduleStatusLegend: { ...MODULE_STATUS_LEGEND },
        modules: PLATFORM_MODULES_CATALOG.map((moduleItem) => {
          switch (moduleItem.key) {
            case 'learning_tracks':
              return {
                ...moduleItem,
                metrics: { itemsCount: learningTracksCount, pendingAlertsCount: 0 },
              };
            case 'knowledge_pills':
              return {
                ...moduleItem,
                metrics: { itemsCount: knowledgeSummary.totalPills, pendingAlertsCount: 0 },
              };
            case 'aura_agent':
              return {
                ...moduleItem,
                status: agentAvailability.status,
                metrics: { itemsCount: agentConversationsCount, pendingAlertsCount: 0 },
              };
            case 'behavioral_intelligence':
              return {
                ...moduleItem,
                metrics: { itemsCount: behavioralEventsCount, pendingAlertsCount: 0 },
              };
            case 'social_intelligence':
              return {
                ...moduleItem,
                metrics: {
                  itemsCount: knowledgeSummary.totalCategories,
                  pendingAlertsCount: 0,
                },
              };
            case 'threat_intelligence':
              return {
                ...moduleItem,
                metrics: { itemsCount: corroboratedThreatsCount, pendingAlertsCount: 0 },
              };
            case 'safety_bumps':
              return {
                ...moduleItem,
                metrics: { itemsCount: safetyChecksCount, pendingAlertsCount: 0 },
              };
            case 'reminders':
              return {
                ...moduleItem,
                metrics: {
                  itemsCount: totalRemindersCount,
                  pendingAlertsCount: unreadRemindersCount,
                },
              };
            case 'threat_radar':
              return {
                ...moduleItem,
                metrics: { itemsCount: radarCount, pendingAlertsCount: 0 },
              };
            case 'support_forum':
              return {
                ...moduleItem,
                metrics: { itemsCount: forumPostsCount, pendingAlertsCount: 0 },
              };
            default:
              return {
                ...moduleItem,
                metrics: { ...moduleItem.metrics },
              };
          }
        }),
      };
    },
  };
}
