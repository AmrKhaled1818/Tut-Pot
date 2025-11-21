import {
  UserGamificationStats,
  LeaderboardEntry,
  Badge,
  BadgeRarity,
  UserBadge,
  XPTransaction,
} from "@/types";
import { User } from "@/types/user.types";

// Mock badges - Using icon IDs instead of emojis
const mockBadges: Badge[] = [
  {
    id: "badge-1",
    name: "First Solve",
    description: "Solved your first question",
    icon: "badge-1", // Icon ID for BadgeIcon component
    rarity: BadgeRarity.COMMON,
  },
  {
    id: "badge-2",
    name: "Streak Master",
    description: "Maintained a 7-day streak",
    icon: "badge-2", // Icon ID for BadgeIcon component
    rarity: BadgeRarity.RARE,
  },
  {
    id: "badge-3",
    name: "Perfect Score",
    description: "Achieved 100% on a session",
    icon: "badge-3", // Icon ID for BadgeIcon component
    rarity: BadgeRarity.EPIC,
  },
  {
    id: "badge-4",
    name: "Speed Demon",
    description: "Solved 10 questions in one day",
    icon: "badge-4", // Icon ID for BadgeIcon component
    rarity: BadgeRarity.LEGENDARY,
  },
];

// Mock user stats
const mockUserStats: Record<string, UserGamificationStats> = {
  "student-1": {
    userId: "student-1",
    xp: 2850,
    level: 12,
    currentLevelXP: 2850,
    nextLevelXP: 3000,
    streak: 5,
    longestStreak: 7,
    totalSolved: 45,
    badges: [
      {
        ...mockBadges[0],
        unlockedAt: new Date("2024-11-01"),
      },
      {
        ...mockBadges[2],
        unlockedAt: new Date("2024-11-15"),
      },
    ] as UserBadge[],
    rank: 1,
  },
};

// Mock leaderboard
const mockLeaderboard: LeaderboardEntry[] = [
  {
    userId: "student-1",
    rank: 1,
    xp: 2850,
    level: 12,
    badges: [
      {
        ...mockBadges[0],
        unlockedAt: new Date("2024-11-01"),
      },
      {
        ...mockBadges[2],
        unlockedAt: new Date("2024-11-15"),
      },
    ] as UserBadge[],
    streak: 5,
    totalSolved: 45,
  },
  {
    userId: "student-2",
    rank: 2,
    xp: 2700,
    level: 11,
    badges: [
      {
        ...mockBadges[0],
        unlockedAt: new Date("2024-11-02"),
      },
    ] as UserBadge[],
    streak: 3,
    totalSolved: 38,
  },
  {
    userId: "student-3",
    rank: 3,
    xp: 2550,
    level: 10,
    badges: [] as UserBadge[],
    streak: 2,
    totalSolved: 32,
  },
];

class GamificationService {
  async getUserStats(userId: string): Promise<UserGamificationStats | null> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockUserStats[userId] || null;
  }

  async getLeaderboard(
    courseId?: string,
    period: "week" | "month" | "all" = "all"
  ): Promise<LeaderboardEntry[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Mock: return leaderboard data
    return mockLeaderboard;
  }

  async addXP(
    userId: string,
    amount: number,
    reason: string,
    sessionId?: string,
    questionId?: string
  ): Promise<XPTransaction> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const transaction: XPTransaction = {
      id: `xpt-${Date.now()}`,
      userId,
      amount,
      reason,
      sessionId,
      questionId,
      createdAt: new Date(),
    };

    // Update user stats
    if (mockUserStats[userId]) {
      mockUserStats[userId].xp += amount;
      // Recalculate level (simple: 250 XP per level)
      mockUserStats[userId].level = Math.floor(
        mockUserStats[userId].xp / 250
      );
      mockUserStats[userId].currentLevelXP = mockUserStats[userId].xp % 250;
      mockUserStats[userId].nextLevelXP = 250;
    }

    return transaction;
  }

  async unlockBadge(userId: string, badgeId: string): Promise<UserBadge> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const badge = mockBadges.find((b) => b.id === badgeId);
    if (!badge) throw new Error("Badge not found");

    const userBadge: UserBadge = {
      ...badge,
      unlockedAt: new Date(),
    };

    if (mockUserStats[userId]) {
      if (!mockUserStats[userId].badges.find((b) => b.id === badgeId)) {
        mockUserStats[userId].badges.push(userBadge);
      }
    }

    return userBadge;
  }

  async getAllBadges(): Promise<Badge[]> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return mockBadges;
  }

  async updateStreak(userId: string, increment: boolean = true): Promise<number> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (mockUserStats[userId]) {
      if (increment) {
        mockUserStats[userId].streak += 1;
        if (mockUserStats[userId].streak > mockUserStats[userId].longestStreak) {
          mockUserStats[userId].longestStreak = mockUserStats[userId].streak;
        }
      } else {
        mockUserStats[userId].streak = 0;
      }
      return mockUserStats[userId].streak;
    }
    return 0;
  }
}

export const gamificationService = new GamificationService();

