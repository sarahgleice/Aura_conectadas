import type {
  HierarchyOverview,
  KnowledgeBadgeItem,
  KnowledgePillSummary,
} from '../knowledge/knowledge.types.js';
import type { UserPreferencesData } from '../preferences/preferences.types.js';

export type DashboardModuleStatus = 'planned' | 'in_development' | 'available' | 'unavailable';

export type DashboardModuleKey =
  | 'learning_tracks'
  | 'knowledge_pills'
  | 'aura_agent'
  | 'behavioral_intelligence'
  | 'social_intelligence'
  | 'threat_intelligence'
  | 'safety_bumps'
  | 'reminders'
  | 'threat_radar'
  | 'support_forum'
  | 'help_protection_center';

export interface DashboardProfile {
  id: string;
  avatarName: string;
  createdAt: Date;
}

export interface DashboardModuleOverview {
  key: DashboardModuleKey;
  name: string;
  description: string;
  path: string;
  status: DashboardModuleStatus;
  metrics: {
    itemsCount: number;
    pendingAlertsCount: number;
  };
}

export interface DashboardProgressSummary {
  points: number;
  pillsRead: number;
  totalPills: number;
  quizzesPassed: number;
  categoriesExplored: number;
  totalCategories: number;
  earnedBadges: number;
  totalBadges: number;
}

export interface DashboardAlert {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'attention';
  actionPath: string;
}

export interface DashboardData {
  greeting: string;
  profile: DashboardProfile;
  preferences: UserPreferencesData;
  hierarchy: HierarchyOverview;
  progress: DashboardProgressSummary;
  recentBadges: KnowledgeBadgeItem[];
  recommendedPills: KnowledgePillSummary[];
  recentHistory: Array<{
    id: string;
    type: 'read' | 'quiz';
    title: string;
    detail: string;
    date: Date;
  }>;
  alerts: DashboardAlert[];
  moduleStatusLegend: Record<DashboardModuleStatus, string>;
  modules: DashboardModuleOverview[];
}
