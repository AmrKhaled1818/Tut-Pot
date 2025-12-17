"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sessionService } from "@/services/session.service";
import { gamificationService } from "@/services/gamification.service";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";
import { 
  Brain, 
  TrendingUp, 
  BookOpen, 
  Award, 
  Users, 
  Zap, 
  Target,
  BarChart3,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  PlayCircle,
  Star,
  Activity
} from "lucide-react";
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#7C5BFF", "#B94BFF", "#4AC9FF", "#00D68F"];

// Floating Card Component with Soft UI
const FloatingCard = ({ 
  children, 
  className = "", 
  delay = 0,
  span = "col-span-1",
  rowSpan = "row-span-1"
}: { 
  children: React.ReactNode; 
  className?: string; 
  delay?: number;
  span?: string;
  rowSpan?: string;
}) => {
  return (
    <motion.div
      className={`glass-card rounded-2xl p-4 md:p-6 backdrop-blur-xl border border-white/10 ${span} ${rowSpan} ${className}`}
      style={{
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      whileHover={{ 
        y: -8,
        boxShadow: "0 16px 48px rgba(124, 91, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
        transition: { duration: 0.3 }
      }}
    >
      {children}
    </motion.div>
  );
};

// Stat Card Component
const StatCard = ({ 
  icon: Icon, 
  label, 
  value, 
  change, 
  trend,
  gradient 
}: { 
  icon: any; 
  label: string; 
  value: string | number; 
  change?: string;
  trend?: "up" | "down";
  gradient?: string;
}) => {
  return (
    <FloatingCard>
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl ${gradient || "bg-gradient-to-br from-primary-start/20 to-primary-end/20"}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {change && (
          <span className={`text-sm font-medium ${trend === "up" ? "text-success-green" : "text-fail-red"}`}>
            {change}
          </span>
        )}
      </div>
      <div>
        <p className="text-gray-400 text-sm mb-1">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
      </div>
    </FloatingCard>
  );
};

export default function ModernDashboard() {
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
      const uniqueSessions = Array.from(
        new Map(sessions.map((session) => [session.id, session])).values()
      );
      setActiveSessions(uniqueSessions);

      const userStats = await gamificationService.getUserStats(user!.id);
      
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
      setLeaderboard(leaderboardData.slice(0, 5));

      setPerformanceData([
        { day: "Mon", attempts: 12, accuracy: 85 },
        { day: "Tue", attempts: 15, accuracy: 90 },
        { day: "Wed", attempts: 18, accuracy: 88 },
        { day: "Thu", attempts: 10, accuracy: 92 },
        { day: "Fri", attempts: 20, accuracy: 87 },
        { day: "Sat", attempts: 14, accuracy: 89 },
        { day: "Sun", attempts: 16, accuracy: 91 },
      ]);

      setAccuracyData([
        { name: "Correct", value: 75, color: "#00D68F" },
        { name: "Incorrect", value: 25, color: "#FF5A79" },
      ]);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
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

  const progressPercentage = stats.nextLevelXP > 0 
    ? (stats.currentLevelXP / stats.nextLevelXP) * 100 
    : 0;

  return (
    <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
      <div className="min-h-screen bg-deep-navy p-4 md:p-6 lg:p-8 relative overflow-hidden">
        {/* Background gradient effects */}
        <div className="fixed inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-start/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-end/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-electric-blue/5 rounded-full blur-3xl" />
        </div>
        <div className="max-w-7xl mx-auto space-y-6 relative z-10">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8"
          >
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 bg-gradient-to-r from-primary-start to-primary-end bg-clip-text text-transparent">
                Welcome back, {user?.name?.split(" ")[0]}! 👋
              </h1>
              <p className="text-gray-400 text-lg">Continue your AI learning journey</p>
            </div>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link
                href="/courses"
                className="glass-card rounded-xl px-6 py-3 flex items-center gap-2 text-white hover:bg-white/10 transition-all"
              >
                <BookOpen className="w-5 h-5" />
                <span>Browse Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </motion.div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 auto-rows-fr">
            {/* Hero Card - Large */}
            <FloatingCard span="col-span-1 md:col-span-2" rowSpan="row-span-1 md:row-span-2" delay={0.1} className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary-start/20 to-primary-end/20 rounded-full blur-3xl -z-10" />
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-primary-start/30 to-primary-end/30">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Learning Progress</h2>
                    <p className="text-sm text-gray-400">Level {stats.level} • {stats.xp} XP</p>
                  </div>
                </div>
                
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Progress to Level {stats.level + 1}</span>
                    <span className="text-sm font-medium text-white">{Math.round(progressPercentage)}%</span>
                  </div>
                  <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-primary rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercentage}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                    <span>{stats.currentLevelXP} / {stats.nextLevelXP} XP</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white mb-1">{stats.streak}</div>
                    <div className="text-xs text-gray-400">Day Streak</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white mb-1">{stats.totalSolved}</div>
                    <div className="text-xs text-gray-400">Solved</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white mb-1">#{stats.rank || "N/A"}</div>
                    <div className="text-xs text-gray-400">Rank</div>
                  </div>
                </div>
              </div>
            </FloatingCard>

            {/* Quick Stats */}
            <StatCard
              icon={Brain}
              label="AI Concepts Mastered"
              value={stats.totalSolved || 0}
              change="+12%"
              trend="up"
              gradient="bg-gradient-to-br from-electric-blue/20 to-primary-start/20"
            />

            <StatCard
              icon={TrendingUp}
              label="Accuracy Rate"
              value="87%"
              change="+5%"
              trend="up"
              gradient="bg-gradient-to-br from-success-green/20 to-electric-blue/20"
            />

            {/* Active Sessions Card */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.2}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-start/20 to-primary-end/20">
                  <PlayCircle className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Active Sessions</h3>
              </div>
              <div className="space-y-3 max-h-[200px] overflow-y-auto">
                {activeSessions.length > 0 ? (
                  activeSessions.slice(0, 3).map((session, idx) => (
                    <Link
                      key={session.id}
                      href={`/sessions/${session.id}`}
                      className="block p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all border border-white/5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">
                            {(session as any).title || `Session ${session.id.substring(0, 8)}`}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {(session as any).course?.name || "Course"}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-gray-400 text-sm text-center py-4">No active sessions</p>
                )}
              </div>
              {activeSessions.length > 3 && (
                <Link
                  href="/student-dashboard"
                  className="mt-4 block text-center text-sm text-primary-start hover:text-primary-end transition-colors"
                >
                  View all sessions →
                </Link>
              )}
            </FloatingCard>

            {/* Performance Chart */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.3}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-electric-blue/20 to-primary-start/20">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Weekly Performance</h3>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={performanceData}>
                  <defs>
                    <linearGradient id="colorAttempts" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C5BFF" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#7C5BFF" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="day" stroke="#9CA3AF" fontSize={12} />
                  <YAxis stroke="#9CA3AF" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "1px solid #374151",
                      borderRadius: "8px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="attempts"
                    stroke="#7C5BFF"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAttempts)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </FloatingCard>

            {/* Accuracy Chart */}
            <FloatingCard span="col-span-1" delay={0.4}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-success-green/20 to-electric-blue/20">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Accuracy</h3>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={accuracyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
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
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {accuracyData.map((entry, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-gray-400">{entry.name}</span>
                    </div>
                    <span className="text-white font-medium">{entry.value}%</span>
                  </div>
                ))}
              </div>
            </FloatingCard>

            {/* Leaderboard Preview */}
            <FloatingCard span="col-span-1" delay={0.5}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-warning-yellow/20 to-primary-end/20">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Top Learners</h3>
              </div>
              <div className="space-y-3">
                {leaderboard.slice(0, 5).map((entry, idx) => (
                  <div
                    key={entry.userId || idx}
                    className="flex items-center gap-3 p-2 rounded-lg bg-white/5"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      idx === 0 ? "bg-gradient-primary text-white" :
                      idx === 1 ? "bg-electric-blue/30 text-white" :
                      idx === 2 ? "bg-success-green/30 text-white" :
                      "bg-white/10 text-gray-400"
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {entry.name || `User ${entry.userId}`}
                      </p>
                      <p className="text-xs text-gray-400">{entry.xp || 0} XP</p>
                    </div>
                    {idx < 3 && (
                      <Star className="w-4 h-4 text-warning-yellow" />
                    )}
                  </div>
                ))}
              </div>
              <Link
                href="/leaderboard"
                className="mt-4 block text-center text-sm text-primary-start hover:text-primary-end transition-colors"
              >
                View full leaderboard →
              </Link>
            </FloatingCard>

            {/* Daily Goals */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.6}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-end/20 to-electric-blue/20">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Today's Goals</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                  <div className="p-2 rounded-lg bg-success-green/20">
                    <CheckCircle2 className="w-5 h-5 text-success-green" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Complete 3 practice problems</p>
                    <div className="mt-2 w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-success-green to-electric-blue" style={{ width: "66%" }} />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">2 of 3 completed</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                  <div className="p-2 rounded-lg bg-primary-start/20">
                    <Clock className="w-5 h-5 text-primary-start" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Maintain your streak</p>
                    <p className="text-xs text-gray-400 mt-1">{stats.streak} days and counting! 🔥</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                  <div className="p-2 rounded-lg bg-electric-blue/20">
                    <Activity className="w-5 h-5 text-electric-blue" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Reach 90% accuracy</p>
                    <div className="mt-2 w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-electric-blue to-primary-start" style={{ width: "87%" }} />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">87% current accuracy</p>
                  </div>
                </div>
              </div>
            </FloatingCard>

            {/* Quick Actions */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.7}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-start/20 to-primary-end/20">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Quick Actions</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/courses"
                  className="p-4 rounded-xl bg-gradient-to-br from-primary-start/10 to-primary-end/10 border border-primary-start/20 hover:border-primary-start/40 transition-all group"
                >
                  <BookOpen className="w-6 h-6 text-primary-start mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">Browse Courses</p>
                  <p className="text-xs text-gray-400 mt-1">Explore new topics</p>
                </Link>
                <Link
                  href="/leaderboard"
                  className="p-4 rounded-xl bg-gradient-to-br from-electric-blue/10 to-primary-start/10 border border-electric-blue/20 hover:border-electric-blue/40 transition-all group"
                >
                  <Award className="w-6 h-6 text-electric-blue mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">Leaderboard</p>
                  <p className="text-xs text-gray-400 mt-1">See rankings</p>
                </Link>
                <Link
                  href="/profile"
                  className="p-4 rounded-xl bg-gradient-to-br from-success-green/10 to-electric-blue/10 border border-success-green/20 hover:border-success-green/40 transition-all group"
                >
                  <Activity className="w-6 h-6 text-success-green mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">View Profile</p>
                  <p className="text-xs text-gray-400 mt-1">Your stats</p>
                </Link>
                <Link
                  href="/student-dashboard"
                  className="p-4 rounded-xl bg-gradient-to-br from-primary-end/10 to-electric-blue/10 border border-primary-end/20 hover:border-primary-end/40 transition-all group"
                >
                  <BarChart3 className="w-6 h-6 text-primary-end mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">Analytics</p>
                  <p className="text-xs text-gray-400 mt-1">Deep insights</p>
                </Link>
              </div>
            </FloatingCard>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

