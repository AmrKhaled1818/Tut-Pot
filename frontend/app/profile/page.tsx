"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { gamificationService } from "@/services/gamification.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { PointsRing } from "@/components/ui/PointsRing";
import { Badge } from "@/components/ui/Badge";
import { FireIcon, CheckIcon } from "@/components/icons";
import { motion } from "framer-motion";

export default function ProfilePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [allBadges, setAllBadges] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    try {
      const [userStats, badges] = await Promise.all([
        gamificationService.getUserStats(user.id),
        gamificationService.getAllBadges(),
      ]);
      setStats(userStats);
      setAllBadges(badges);
    } catch (error) {
      console.error("Failed to load profile:", error);
    }
  };

  if (!stats || !user) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  const isStudent = user.role === UserRole.STUDENT;
  const unlockedBadgeIds = stats.badges.map((b: any) => b.id);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-8"
          >
            <PointsRing
              xp={stats.xp}
              currentLevelXP={stats.currentLevelXP}
              nextLevelXP={stats.nextLevelXP}
              size={150}
            />
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                {user.name}
              </h1>
              <p className="text-gray-400 mb-4">{user.email}</p>
              {isStudent && (
                <div className="flex items-center gap-4">
                  <div className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-sm">
                    Level {stats.level}
                  </div>
                  <div className="text-gray-400 text-sm flex items-center gap-1">
                    <FireIcon size={16} color="currentColor" />
                    {stats.streak} day streak
                  </div>
                  <div className="text-gray-400 text-sm flex items-center gap-1">
                    <CheckIcon size={16} color="currentColor" />
                    {stats.totalSolved} solved
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {isStudent && (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <GlassCard className="p-6">
                  <div className="text-sm text-gray-400 mb-2">Total XP</div>
                  <div className="text-3xl font-bold text-white">
                    {stats.xp.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-400 mt-2">
                    {stats.currentLevelXP}/{stats.nextLevelXP} to next level
                  </div>
                </GlassCard>
                <GlassCard className="p-6">
                  <div className="text-sm text-gray-400 mb-2">Longest Streak</div>
                  <div className="text-3xl font-bold text-white">
                    {stats.longestStreak} days
                  </div>
                </GlassCard>
                <GlassCard className="p-6">
                  <div className="text-sm text-gray-400 mb-2">Total Solved</div>
                  <div className="text-3xl font-bold text-white">
                    {stats.totalSolved}
                  </div>
                </GlassCard>
              </div>

              {/* Badges */}
              <GlassCard className="p-6">
                <h2 className="text-2xl font-bold text-white mb-4">Badges</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {allBadges.map((badge) => {
                    const unlocked = unlockedBadgeIds.includes(badge.id);
                    const userBadge = stats.badges.find(
                      (b: any) => b.id === badge.id
                    );
                    return (
                      <Badge
                        key={badge.id}
                        id={badge.id}
                        name={badge.name}
                        rarity={badge.rarity}
                        unlocked={unlocked}
                        unlockedAt={userBadge?.unlockedAt}
                        size="md"
                      />
                    );
                  })}
                </div>
              </GlassCard>
            </>
          )}

          {!isStudent && (
            <GlassCard className="p-6">
              <h2 className="text-2xl font-bold text-white mb-4">TA Profile</h2>
              <p className="text-gray-400">
                Manage courses and sessions from your dashboard.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

