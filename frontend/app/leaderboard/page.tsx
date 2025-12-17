"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { gamificationService } from "@/services/gamification.service";
import { courseService } from "@/services/course.service";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/types";
import { GlassCard } from "@/components/ui/GlassCard";
import { LeaderboardPodium } from "@/components/ui/LeaderboardPodium";
import { Badge } from "@/components/ui/Badge";
import { FireIcon } from "@/components/icons";
import { motion } from "framer-motion";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "week" | "month">("all");
  const [courseFilter, setCourseFilter] = useState<string>("");
  const [loadingCourses, setLoadingCourses] = useState(true);

  useEffect(() => {
    loadCourses();
  }, [user]);

  useEffect(() => {
    loadLeaderboard();
  }, [filter, courseFilter]);

  const loadCourses = async () => {
    if (!user) return;
    
    setLoadingCourses(true);
    try {
      let coursesData;
      if (user.role === UserRole.ADMIN) {
        coursesData = await courseService.getAllCourses();
      } else if (user.role === UserRole.TA) {
        coursesData = await courseService.getCoursesByTA(user.id);
      } else {
        coursesData = await courseService.getCoursesByStudent(user.id);
      }
      setCourses(coursesData);
    } catch (error) {
      console.error("Failed to load courses:", error);
    } finally {
      setLoadingCourses(false);
    }
  };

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
      <div className="min-h-screen bg-deep-navy p-4 md:p-6 lg:p-8 relative overflow-hidden">
        {/* Background gradient effects */}
        <div className="fixed inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-start/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-end/10 rounded-full blur-3xl" />
        </div>
        
        <div className="max-w-7xl mx-auto space-y-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 bg-gradient-to-r from-primary-start to-primary-end bg-clip-text text-transparent">
              Leaderboard
            </h1>
            <p className="text-gray-400 text-lg">Top performers on the platform</p>
          </motion.div>

          {/* Filters */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-4 md:p-6 backdrop-blur-xl border border-white/10"
            style={{
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
            }}
          >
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
                  disabled={loadingCourses}
                >
                  <option value="">All Courses</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name} ({course.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </motion.div>

          {/* Top 3 Podium */}
          {topThree.length >= 3 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="py-8"
            >
              <LeaderboardPodium topThree={topThree} />
            </motion.div>
          )}

          {/* Rest of Leaderboard */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
            style={{
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
            }}
          >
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
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isCurrentUser
                        ? "bg-gradient-to-r from-primary-start/20 to-primary-end/20 border-primary-start/50 shadow-lg shadow-primary-start/10"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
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
          </motion.div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

