"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { gamificationService } from "@/services/gamification.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { LeaderboardPodium } from "@/components/ui/LeaderboardPodium";
import { Badge } from "@/components/ui/Badge";
import { FireIcon } from "@/components/icons";
import { motion } from "framer-motion";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "week" | "month">("all");
  const [courseFilter, setCourseFilter] = useState<string>("");

  useEffect(() => {
    loadLeaderboard();
  }, [filter, courseFilter]);

  const loadLeaderboard = async () => {
    try {
      const data = await gamificationService.getLeaderboard(
        courseFilter || undefined,
        filter
      );
      setLeaderboard(data);
    } catch (error) {
      console.error("Failed to load leaderboard:", error);
    }
  };

  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">Leaderboard</h1>
            <p className="text-gray-400">Top performers on the platform</p>
          </motion.div>

          {/* Filters */}
          <GlassCard className="p-4">
            <div className="flex flex-wrap gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Time Period
                </label>
                <select
                  value={filter}
                  onChange={(e) =>
                    setFilter(e.target.value as "all" | "week" | "month")
                  }
                  className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="all">All Time</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Course
                </label>
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">All Courses</option>
                  <option value="course-1">Data Structures</option>
                  <option value="course-2">OOP</option>
                </select>
              </div>
            </div>
          </GlassCard>

          {/* Top 3 Podium */}
          {topThree.length >= 3 && (
            <div className="py-8">
              <LeaderboardPodium topThree={topThree} />
            </div>
          )}

          {/* Rest of Leaderboard */}
          <GlassCard className="p-6">
            <h2 className="text-2xl font-bold text-white mb-4">
              Full Rankings
            </h2>
            <div className="space-y-3">
              {rest.map((entry, idx) => {
                const isCurrentUser = entry.userId === user?.id;
                return (
                  <motion.div
                    key={entry.userId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                      isCurrentUser
                        ? "bg-purple-500/20 border-purple-500/50"
                        : "bg-white/5 border-white/10"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-white">
                        {entry.rank}
                      </div>
                      <div className="w-12 h-12 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-white">
                        {entry.user?.name?.charAt(0) || "?"}
                      </div>
                      <div>
                        <div className="font-semibold text-white">
                          {entry.user?.name || "Unknown"}
                          {isCurrentUser && (
                            <span className="ml-2 text-xs text-purple-300">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-400">
                          Level {entry.level} • {entry.totalSolved} solved
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="flex gap-2">
                        {entry.badges.slice(0, 3).map((badge: any) => (
                          <Badge
                            key={badge.id}
                            id={badge.id}
                            name={badge.name}
                            rarity={badge.rarity}
                            unlocked
                            size="sm"
                          />
                        ))}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-white text-lg">
                          {entry.xp.toLocaleString()} XP
                        </div>
                        <div className="text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <FireIcon size={14} color="currentColor" />
                            {entry.streak} day streak
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>
    </ProtectedRoute>
  );
}

