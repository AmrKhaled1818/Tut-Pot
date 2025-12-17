"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { courseService } from "@/services/course.service";
import { sessionService } from "@/services/session.service";
import { submissionService } from "@/services/submission.service";
import { analyticsService } from "@/services/analytics.service";
import { questionService } from "@/services/question.service";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import Link from "next/link";
import { 
  BookOpen, 
  Users, 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  XCircle,
  Plus,
  FileText,
  Activity,
  ArrowRight,
  Sparkles,
  Target,
  Zap
} from "lucide-react";
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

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

export default function TADashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [questionAnalytics, setQuestionAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const taCourses = await courseService.getCoursesByTA(user!.id);
      setCourses(taCourses);

      // Fetch all sessions
      const sessions = await sessionService.getAllSessions();
      
      // Fetch recent submissions from all sessions
      try {
        // Get all submissions and sort by most recent
        const allSubmissions = await submissionService.getAllSubmissions();
        
        // Sort by submittedAt (most recent first) and take top 5
        const recentSubs = allSubmissions
          .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
          .slice(0, 5);
        setRecentSubmissions(recentSubs);
      } catch (error) {
        console.error("Failed to load recent submissions:", error);
        setRecentSubmissions([]);
      }

      // Get analytics from the first session if available
      if (sessions.length > 0) {
        try {
          const sessionAnalytics = await analyticsService.getSessionAnalytics(sessions[0].id);
          setAnalytics(sessionAnalytics);

          // Fetch question names for each question in analytics
          const questionAnalyticsWithNames = await Promise.all(
            (sessionAnalytics.questionAnalytics || []).map(async (qa: any) => {
              try {
                const question = await questionService.getQuestionById(qa.questionId);
                return {
                  ...qa,
                  questionName: question?.title || `Question ${qa.questionId.slice(0, 8)}`,
                };
              } catch (error) {
                return {
                  ...qa,
                  questionName: `Question ${qa.questionId.slice(0, 8)}`,
                };
              }
            })
          );

          setQuestionAnalytics(questionAnalyticsWithNames);
        } catch (error) {
          console.error("Failed to load analytics:", error);
        }
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  const totalStudents = courses.reduce((sum, course) => sum + (course.studentCount || 0), 0);
  const totalSessions = courses.reduce((sum, course) => sum + (course.activeSessionsCount || 0), 0);

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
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
              <p className="text-gray-400 text-lg">
                {user?.role === UserRole.ADMIN 
                  ? "Manage courses, sessions, and view analytics (Admin)" 
                  : "Manage courses, sessions, and view analytics"}
              </p>
            </div>
            <div className="flex gap-3">
              {user?.role === UserRole.ADMIN && (
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/courses/create"
                    className="glass-card rounded-xl px-6 py-3 flex items-center gap-2 text-white hover:bg-white/10 transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Create Course</span>
                  </Link>
                </motion.div>
              )}
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  href="/analytics"
                  className="glass-card rounded-xl px-6 py-3 flex items-center gap-2 text-white hover:bg-white/10 transition-all"
                >
                  <BarChart3 className="w-5 h-5" />
                  <span>Analytics</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
            </div>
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
                    <h2 className="text-xl font-bold text-white">Overview</h2>
                    <p className="text-sm text-gray-400">Your teaching dashboard</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Total Courses</p>
                    <p className="text-3xl font-bold text-white">{courses.length}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Total Students</p>
                    <p className="text-3xl font-bold text-white">{totalStudents}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Active Sessions</p>
                    <p className="text-3xl font-bold text-white">{totalSessions}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Recent Activity</p>
                    <p className="text-3xl font-bold text-white">{recentSubmissions.length}</p>
                  </div>
                </div>

                {analytics && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <span className="text-sm text-gray-400">Average Score</span>
                      <span className="text-lg font-bold text-white">{analytics.averageScore?.toFixed(1) || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <span className="text-sm text-gray-400">Completion Rate</span>
                      <span className="text-lg font-bold text-white">{analytics.completionRate?.toFixed(1) || 0}%</span>
                    </div>
                  </div>
                )}
              </div>
            </FloatingCard>

            {/* Quick Stats */}
            <StatCard
              icon={BookOpen}
              label="Your Courses"
              value={courses.length}
              gradient="bg-gradient-to-br from-primary-start/20 to-primary-end/20"
            />

            <StatCard
              icon={Users}
              label="Total Students"
              value={totalStudents}
              change="+5%"
              trend="up"
              gradient="bg-gradient-to-br from-electric-blue/20 to-primary-start/20"
            />

            {/* Quick Actions */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.2}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-start/20 to-primary-end/20">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Quick Actions</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {user?.role === UserRole.TA && (
                  <>
                    <Link
                      href="/sessions/create"
                      className="p-4 rounded-xl bg-gradient-to-br from-primary-start/10 to-primary-end/10 border border-primary-start/20 hover:border-primary-start/40 transition-all group"
                    >
                      <Activity className="w-6 h-6 text-primary-start mb-2 group-hover:scale-110 transition-transform" />
                      <p className="text-sm font-medium text-white">Create Session</p>
                      <p className="text-xs text-gray-400 mt-1">Start new session</p>
                    </Link>
                    <Link
                      href="/sheets/select-course"
                      className="p-4 rounded-xl bg-gradient-to-br from-electric-blue/10 to-primary-start/10 border border-electric-blue/20 hover:border-electric-blue/40 transition-all group"
                    >
                      <FileText className="w-6 h-6 text-electric-blue mb-2 group-hover:scale-110 transition-transform" />
                      <p className="text-sm font-medium text-white">Create Sheet</p>
                      <p className="text-xs text-gray-400 mt-1">New problem set</p>
                    </Link>
                  </>
                )}
                <Link
                  href="/courses"
                  className="p-4 rounded-xl bg-gradient-to-br from-success-green/10 to-electric-blue/10 border border-success-green/20 hover:border-success-green/40 transition-all group"
                >
                  <BookOpen className="w-6 h-6 text-success-green mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">Manage Courses</p>
                  <p className="text-xs text-gray-400 mt-1">View all courses</p>
                </Link>
                <Link
                  href="/analytics"
                  className="p-4 rounded-xl bg-gradient-to-br from-primary-end/10 to-electric-blue/10 border border-primary-end/20 hover:border-primary-end/40 transition-all group"
                >
                  <BarChart3 className="w-6 h-6 text-primary-end mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-medium text-white">View Analytics</p>
                  <p className="text-xs text-gray-400 mt-1">Deep insights</p>
                </Link>
              </div>
            </FloatingCard>

            {/* Courses List */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.3}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-start/20 to-primary-end/20">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Your Courses</h3>
              </div>
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {courses.length > 0 ? (
                  courses.map((course, idx) => (
                    <Link
                      key={course.id}
                      href={`/courses/${course.id}`}
                      className="block p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-all border border-white/5 hover:border-primary-start/30 group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="text-base font-semibold text-white mb-1 group-hover:text-primary-start transition-colors">
                            {course.name}
                          </h4>
                          <p className="text-xs text-gray-400 mb-2">{course.code}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {course.studentCount || 0} students
                            </span>
                            <span className="flex items-center gap-1">
                              <Activity className="w-3 h-3" />
                              {course.activeSessionsCount || 0} active
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-start transition-colors" />
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">No courses yet</p>
                )}
              </div>
            </FloatingCard>

            {/* Analytics Chart */}
            {analytics && (
              <FloatingCard span="col-span-1 md:col-span-2" delay={0.4}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-electric-blue/20 to-primary-start/20">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Session Analytics</h3>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Total Submissions</p>
                    <p className="text-2xl font-bold text-white">{analytics.totalSubmissions || 0}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Participants</p>
                    <p className="text-2xl font-bold text-white">{analytics.uniqueParticipants || 0}</p>
                  </div>
                </div>
                {questionAnalytics.length > 0 && (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={questionAnalytics}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="questionName"
                        stroke="#9CA3AF"
                        fontSize={10}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1F2937",
                          border: "1px solid #374151",
                          borderRadius: "8px",
                        }}
                        formatter={(value: any, name: string, props: any) => [
                          `${value}%`,
                          "Accuracy",
                        ]}
                        labelFormatter={(label) => `Question: ${label}`}
                      />
                      <Bar dataKey="accuracy" fill="#7C5BFF" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </FloatingCard>
            )}

            {/* Recent Submissions */}
            <FloatingCard span="col-span-1 md:col-span-2" delay={0.5}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-success-green/20 to-electric-blue/20">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white">Recent Submissions</h3>
              </div>
              <div className="space-y-3 max-h-[250px] overflow-y-auto">
                {recentSubmissions.length > 0 ? (
                  recentSubmissions.map((submission, idx) => (
                    <div
                      key={submission.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">Student Submission</p>
                        <p className="text-xs text-gray-400 mt-1">{submission.language || "N/A"}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          submission.status === "PASSED"
                            ? "bg-success-green/20 text-success-green"
                            : "bg-fail-red/20 text-fail-red"
                        }`}>
                          {submission.status === "PASSED" ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <XCircle className="w-4 h-4" />
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-white">
                            {submission.score}/{submission.maxScore}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-sm text-center py-4">No recent submissions</p>
                )}
              </div>
            </FloatingCard>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
