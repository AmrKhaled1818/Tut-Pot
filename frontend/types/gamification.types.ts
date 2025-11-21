import { User } from "./user.types";

export enum BadgeRarity {
  COMMON = "COMMON",
  RARE = "RARE",
  EPIC = "EPIC",
  LEGENDARY = "LEGENDARY",
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: BadgeRarity;
  unlockedAt?: Date;
}

export interface UserBadge extends Badge {
  unlockedAt: Date;
}

export interface LeaderboardEntry {
  userId: string;
  user?: User;
  rank: number;
  xp: number;
  level: number;
  badges: UserBadge[];
  streak: number;
  totalSolved: number;
}

export interface XPTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  sessionId?: string;
  questionId?: string;
  createdAt: Date;
}

export interface UserGamificationStats {
  userId: string;
  user?: User;
  xp: number;
  level: number;
  currentLevelXP: number;
  nextLevelXP: number;
  streak: number;
  longestStreak: number;
  totalSolved: number;
  badges: UserBadge[];
  rank?: number;
}

