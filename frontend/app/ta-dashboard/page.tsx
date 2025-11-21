"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { courseService } from "@/services/course.service";
import { sessionService } from "@/services/session.service";
import { submissionService } from "@/services/submission.service";
import { analyticsService } from "@/services/analytics.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { UsersIcon, ChartIcon, CheckCircleIcon, XCircleIcon } from "@/components/icons";
import { motion } from "framer-motion";
import Link from "next/link";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";

const COLORS = ["#7C5BFF", "#B94BFF", "#4AC9FF", "#00D68F"];

export default function TADashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [questionAnalytics, setQuestionAnalytics] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    const taCourses = await courseService.getCoursesByTA(user!.id);
    setCourses(taCourses);

    const sessions = await sessionService.getAllSessions();
    if (sessions.length > 0) {
      const submissions = await submissionService.getSubmissionsBySession(sessions[0].id);
      setRecentSubmissions(submissions.slice(0, 5));

      const sessionAnalytics = await analyticsService.getSessionAnalytics(sessions[0].id);
      setAnalytics(sessionAnalytics);

      setQuestionAnalytics(sessionAnalytics.questionAnalytics || []);
    }
  };

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">
              Welcome, {user?.name}!
            </h1>
            <p className="text-gray-400">
              {user?.role === UserRole.ADMIN 
                ? "Manage courses, sessions, and view analytics (Admin)" 
                : "Manage courses, sessions, and view analytics"}
            </p>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlassCard className="p-6">
              <h2 className="text-2xl font-bold text-white mb-4">Quick Actions</h2>
              <div className={`grid gap-4 ${user?.role === UserRole.ADMIN ? 'grid-cols-1 md:grid-cols-4' : 'grid-cols-1 md:grid-cols-4'}`}>
                {user?.role === UserRole.ADMIN && (
                  <Link href="/courses/create">
                    <GradientButton className="w-full text-center">
                      Create Course
                    </GradientButton>
                  </Link>
                )}
                {user?.role === UserRole.TA && (
                  <>
                    <Link href="/sessions/create">
                      <GradientButton className="w-full text-center">
                        Create Session
                      </GradientButton>
                    </Link>
                    <Link href="/sheets/select-course">
                      <GradientButton className="w-full text-center">
                        Create Sheet
                      </GradientButton>
                    </Link>
                  </>
                )}
                <Link href="/courses">
                  <GradientButton variant="secondary" className="w-full text-center">
                    Manage Sheets
                  </GradientButton>
                </Link>
                <Link href="/analytics">
                  <GradientButton variant="secondary" className="w-full text-center">
                    View Analytics
                  </GradientButton>
                </Link>
              </div>
            </GlassCard>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Course List */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-2xl font-bold text-white">Your Courses</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map((course, idx) => (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Link href={`/courses/${course.id}`}>
                      <GlassCard hover className="h-full">
                        <h3 className="text-xl font-bold text-white mb-2">
                          {course.name}
                        </h3>
                        <p className="text-sm text-gray-400 mb-4">
                          {course.code}
                        </p>
                        <div className="flex items-center justify-between text-sm text-gray-400">
                          <span className="flex items-center gap-1">
                            <UsersIcon size={16} color="currentColor" />
                            {course.studentCount} students
                          </span>
                          <span className="flex items-center gap-1">
                            <ChartIcon size={16} color="currentColor" />
                            {course.activeSessionsCount} active
                          </span>
                        </div>
                        <div className="mt-3 pt-3 border-t border-white/10">
                          <span className="text-xs text-gray-400">
                            {course.todayActivity} activities today
                          </span>
                        </div>
                      </GlassCard>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Sidebar - Analytics Widget */}
            <div className="space-y-6">
              {/* Session Analytics */}
              {analytics && (
                <div>
                  <h2 className="text-2xl font-bold text-white mb-4">
                    Session Analytics
                  </h2>
                  <GlassCard className="p-6">
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm text-gray-400 mb-1">
                          Total Submissions
                        </div>
                        <div className="text-2xl font-bold text-white">
                          {analytics.totalSubmissions}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">
                          Participants
                        </div>
                        <div className="text-2xl font-bold text-white">
                          {analytics.uniqueParticipants}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">
                          Average Score
                        </div>
                        <div className="text-2xl font-bold text-white">
                          {analytics.averageScore.toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">
                          Completion Rate
                        </div>
                        <div className="text-2xl font-bold text-white">
                          {analytics.completionRate.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                </div>
              )}

              {/* Question Accuracy */}
              {questionAnalytics.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-white mb-4">
                    Question Accuracy
                  </h2>
                  <GlassCard className="p-4">
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={questionAnalytics}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                          dataKey="questionId"
                          stroke="#9CA3AF"
                          tick={{ fontSize: 10 }}
                        />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1F2937",
                            border: "1px solid #374151",
                            borderRadius: "8px",
                          }}
                        />
                        <Bar dataKey="accuracy" fill="#7C5BFF" />
                      </BarChart>
                    </ResponsiveContainer>
                  </GlassCard>
                </div>
              )}

              {/* Recent Submissions */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">
                  Recent Submissions
                </h2>
                <GlassCard className="p-4">
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {recentSubmissions.length > 0 ? (
                      recentSubmissions.map((submission, idx) => (
                        <motion.div
                          key={submission.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                        >
                          <div>
                            <div className="text-sm font-medium text-white">
                              Student Submission
                            </div>
                            <div className="text-xs text-gray-400">
                              {submission.language || "N/A"}
                            </div>
                          </div>
                          <div className="text-right">
                            <div
                              className={`${
                                submission.status === "PASSED"
                                  ? "text-success-green"
                                  : "text-fail-red"
                              }`}
                            >
                              {submission.status === "PASSED" ? (
                                <CheckCircleIcon size={20} color="currentColor" />
                              ) : (
                                <XCircleIcon size={20} color="currentColor" />
                              )}
                            </div>
                            <div className="text-xs text-gray-400">
                              {submission.score}/{submission.maxScore}
                            </div>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <p className="text-gray-400 text-center py-4 text-sm">
                        No recent submissions
                      </p>
                    )}
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

