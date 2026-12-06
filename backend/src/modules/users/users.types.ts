import type { UserRole } from '@prisma/client';
import type { UserPreferencesData } from '../preferences/preferences.types.js';

export interface UserProfile {
  id: string;
  avatarName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProgressSummary {
  points: number;
  completedLessons: number;
  activeTracks: number;
  earnedCertificates: number;
}

export interface UserProfileDetails {
  user: UserProfile;
  preferences: UserPreferencesData;
  progress: UserProgressSummary;
}

export interface UpdateAvatarInput {
  userId: string;
  avatarName: string;
}
