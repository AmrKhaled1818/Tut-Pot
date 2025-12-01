import {
  UserGamificationStats,
  LeaderboardEntry,
  Badge,
  BadgeRarity,
  UserBadge,
  XPTransaction,
} from "@/types";
import { User } from "@/types/user.types";

class GamificationService {
  async getUserStats(userId: string): Promise<UserGamificationStats | null> {
    // Backend doesn't have gamification endpoints yet, return null
    // Frontend will handle this with default stats
    return null;
  }

  async getLeaderboard(
    courseId?: string,
    period: "week" | "month" | "all" = "all"
  ): Promise<LeaderboardEntry[]> {
    // Backend doesn't have leaderboard endpoint yet, return empty array
    return [];
  }

  async addXP(
    userId: string,
    amount: number,
    reason: string,
    sessionId?: string,
    questionId?: string
  ): Promise<XPTransaction> {
    // Backend doesn't have XP endpoint yet
    const transaction: XPTransaction = {
      id: `xpt-${Date.now()}`,
      userId,
      amount,
      reason,
      sessionId,
      questionId,
      createdAt: new Date(),
    };
    return transaction;
  }

  async unlockBadge(userId: string, badgeId: string): Promise<UserBadge> {
    // Backend doesn't have badge endpoint yet
    throw new Error("Badge system not implemented in backend");
  }

  async getAllBadges(): Promise<Badge[]> {
    // Backend doesn't have badges endpoint yet, return empty array
    return [];
  }

  async updateStreak(userId: string, increment: boolean = true): Promise<number> {
    // Backend doesn't have streak endpoint yet
    return 0;
  }
}

export const gamificationService = new GamificationService();

