"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sessionService } from "@/services/session.service";
import { gamificationService } from "@/services/gamification.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { PointsRing } from "@/components/ui/PointsRing";
import { XPBadge } from "@/components/ui/XPBadge";
import { Badge } from "@/components/ui/Badge";
import { SessionCard } from "@/components/ui/SessionCard";
import { LeaderboardPodium } from "@/components/ui/LeaderboardPodium";
import { FireIcon, CheckIcon, TrophyIcon } from "@/components/icons";
import { motion } from "framer-motion";
import Link from "next/link";
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = ["#7C5BFF", "#B94BFF", "#4AC9FF", "#00D68F"];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  const [accuracyData, setAccuracyData] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const sessions = await sessionService.getActiveSessionsForStudent(user!.id);
      // Deduplicate sessions by ID to prevent duplicate key errors
      const uniqueSessions = Array.from(
        new Map(sessions.map((session) => [session.id, session])).values()
      );
      setActiveSessions(uniqueSessions);

      const userStats = await gamificationService.getUserStats(user!.id);
      
      // Provide default stats if userStats is null
      const defaultStats = {
        userId: user!.id,
        xp: 0,
        level: 1,
        currentLevelXP: 0,
        nextLevelXP: 250,
        streak: 0,
        longestStreak: 0,
        totalSolved: 0,
        badges: [],
        rank: undefined,
      };
      
      setStats(userStats || defaultStats);

      const leaderboardData = await gamificationService.getLeaderboard();
      setLeaderboard(leaderboardData.slice(0, 3));

    // Performance data - empty for now (backend doesn't have these endpoints)
    setPerformanceData([
      { day: "Mon", attempts: 0 },
      { day: "Tue", attempts: 0 },
      { day: "Wed", attempts: 0 },
      { day: "Thu", attempts: 0 },
      { day: "Fri", attempts: 0 },
      { day: "Sat", attempts: 0 },
      { day: "Sun", attempts: 0 },
    ]);

    setAccuracyData([
      { name: "Correct", value: 0, color: "#00D68F" },
      { name: "Incorrect", value: 0, color: "#FF5A79" },
    ]);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      // Set default stats on error
      setStats({
        userId: user!.id,
        xp: 0,
        level: 1,
        currentLevelXP: 0,
        nextLevelXP: 250,
        streak: 0,
        longestStreak: 0,
        totalSolved: 0,
        badges: [],
        rank: undefined,
      });
    }
  };

  if (!stats) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Hero Section */}
          <motion.div
            className="glass-card rounded-2xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <PointsRing
                  xp={stats.xp}
                  currentLevelXP={stats.currentLevelXP}
                  nextLevelXP={stats.nextLevelXP}
                  size={120}
                />
                <div>
                  <h1 className="text-3xl font-bold text-white mb-2">
                    Welcome, {user?.name}!
                  </h1>
                  <div className="flex items-center gap-4 mb-4">
                    <XPBadge xp={stats.xp} size="md" />
                    <span className="text-gray-400">Level {stats.level}</span>
                    <span className="text-gray-400 flex items-center gap-1">
                      <FireIcon size={16} color="currentColor" />
                      {stats.streak} day streak
                    </span>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-gray-400">
                    <span className="flex items-center gap-1">
                      <CheckIcon size={16} color="currentColor" />
                      {stats.totalSolved} solved
                    </span>
                    <span className="flex items-center gap-1">
                      <TrophyIcon size={16} color="currentColor" />
                      Rank #{stats.rank || "N/A"}
                    </span>
                  </div>
                </div>
              </div>
              {/* Daily Quest Card */}
              <GlassCard className="p-6 min-w-[200px]">
                <div className="mb-2">
                  <FireIcon size={32} color="#FFC657" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-1">
                  Daily Quest
                </h3>
                <p className="text-sm text-gray-400 mb-3">
                  Solve 3 problems today
                </p>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <div className="bg-gradient-primary h-2 rounded-full" style={{ width: "60%" }} />
                </div>
                <span className="text-xs text-gray-400 mt-2">2/3 completed</span>
              </GlassCard>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Sessions */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-2xl font-bold text-white">Active Sessions</h2>
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {activeSessions.length > 0 ? (
                  activeSessions.map((session, idx) => (
                    <motion.div
                      key={`${session.id}-${idx}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      <SessionCard
                        session={session}
                        onClick={() => {
                          window.location.href = `/sessions/${session.id}`;
                        }}
                        onJoin={() => {
                          window.location.href = `/sessions/${session.id}`;
                        }}
                        showActions
                      />
                    </motion.div>
                  ))
                ) : (
                  <GlassCard>
                    <p className="text-gray-400 text-center py-8">
                      No active sessions available
                    </p>
                  </GlassCard>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Leaderboard Preview */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Top Performers</h2>
                <LeaderboardPodium topThree={leaderboard} />
                <Link
                  href="/leaderboard"
                  className="mt-4 block text-center text-purple-400 hover:text-purple-300 transition-colors"
                >
                  View Full Leaderboard →
                </Link>
              </div>

              {/* Badges Carousel */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Badges</h2>
                <GlassCard>
                  <div className="flex flex-wrap gap-4 justify-center">
                    {stats.badges && stats.badges.length > 0 ? (
                      stats.badges.map((badge: any) => (
                        <Badge
                          key={badge.id}
                          id={badge.id}
                          name={badge.name}
                          rarity={badge.rarity}
                          unlocked
                          unlockedAt={badge.unlockedAt}
                          size="md"
                        />
                      ))
                    ) : (
                      <p className="text-gray-400 text-center py-4">
                        No badges unlocked yet
                      </p>
                    )}
                  </div>
                </GlassCard>
              </div>

              {/* Recent Performance */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Performance</h2>
                <GlassCard className="p-4">
                  <h3 className="text-sm font-semibold text-gray-400 mb-3">Attempts Over Time</h3>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="day" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                          borderRadius: "8px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="attempts"
                        stroke="#7C5BFF"
                        strokeWidth={2}
                        dot={{ fill: "#B94BFF" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </GlassCard>
              </div>

              {/* Accuracy Chart */}
              <div>
                <GlassCard className="p-4">
                  <h3 className="text-sm font-semibold text-gray-400 mb-3">Accuracy</h3>
                  <ResponsiveContainer width="100%" height={150}>
                    <PieChart>
                      <Pie
                        data={accuracyData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={60}
                        dataKey="value"
                      >
                        {accuracyData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </GlassCard>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

