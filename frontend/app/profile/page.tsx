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
      <div className="min-h-screen bg-deep-navy p-4 md:p-6 lg:p-8 relative overflow-hidden">
        {/* Background gradient effects */}
        <div className="fixed inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-start/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-end/10 rounded-full blur-3xl" />
        </div>
        
        <div className="max-w-7xl mx-auto space-y-6 relative z-10">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
            style={{
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
            }}
          >
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
              <PointsRing
                xp={stats.xp}
                currentLevelXP={stats.currentLevelXP}
                nextLevelXP={stats.nextLevelXP}
                size={150}
              />
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 bg-gradient-to-r from-primary-start to-primary-end bg-clip-text text-transparent">
                  {user.name}
                </h1>
                <p className="text-gray-400 mb-4 text-lg">{user.email}</p>
                {isStudent && (
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                    <div className="px-4 py-2 rounded-xl bg-gradient-to-br from-primary-start/20 to-primary-end/20 text-white border border-primary-start/30 text-sm font-medium">
                      Level {stats.level}
                    </div>
                    <div className="text-gray-400 text-sm flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                      <FireIcon size={16} color="currentColor" />
                      {stats.streak} day streak
                    </div>
                    <div className="text-gray-400 text-sm flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                      <CheckIcon size={16} color="currentColor" />
                      {stats.totalSolved} solved
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {isStudent && (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                {[
                  { label: "Total XP", value: stats.xp.toLocaleString(), subtitle: `${stats.currentLevelXP}/${stats.nextLevelXP} to next level`, gradient: "from-primary-start/20 to-primary-end/20" },
                  { label: "Longest Streak", value: `${stats.longestStreak} days`, gradient: "from-electric-blue/20 to-primary-start/20" },
                  { label: "Total Solved", value: stats.totalSolved, gradient: "from-success-green/20 to-electric-blue/20" },
                ].map((stat, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="glass-card rounded-2xl p-6 backdrop-blur-xl border border-white/10"
                    style={{
                      boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                    }}
                    whileHover={{ 
                      y: -8,
                      boxShadow: "0 16px 48px rgba(124, 91, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
                      transition: { duration: 0.3 }
                    }}
                  >
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} w-fit mb-4`}>
                      <div className="text-sm text-gray-400 mb-2">{stat.label}</div>
                      <div className="text-3xl font-bold text-white mb-1">
                        {stat.value}
                      </div>
                      {stat.subtitle && (
                        <div className="text-xs text-gray-400 mt-2">
                          {stat.subtitle}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Badges */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
                style={{
                  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                }}
              >
                <h2 className="text-2xl font-bold text-white mb-6">Badges</h2>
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
              </motion.div>
            </>
          )}

          {!isStudent && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
              style={{
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
              }}
            >
              <h2 className="text-2xl font-bold text-white mb-4">TA Profile</h2>
              <p className="text-gray-400">
                Manage courses and sessions from your dashboard.
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

