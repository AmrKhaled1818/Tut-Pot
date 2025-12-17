"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { analyticsService } from "@/services/analytics.service";
import { sessionService } from "@/services/session.service";
import { questionService } from "@/services/question.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
  ComposedChart,
} from "recharts";

const COLORS = ["#7C5BFF", "#B94BFF", "#4AC9FF", "#00D68F", "#FF5A79"];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>("");
  const [participationData, setParticipationData] = useState<any[]>([]);
  const [questionAnalytics, setQuestionAnalytics] = useState<any[]>([]);
  const [timeToSolve, setTimeToSolve] = useState<any[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [sessionAnalytics, setSessionAnalytics] = useState<any>(null);

  useEffect(() => {
    loadSessions();
  }, [user]);

  useEffect(() => {
    if (selectedSession) {
      loadAnalytics();
    }
  }, [selectedSession]);

  const loadSessions = async () => {
    if (!user) return;
    const data = await sessionService.getAllSessions();
    setSessions(data);
    if (data.length > 0) {
      setSelectedSession(data[0].id);
    }
  };

  const loadAnalytics = async () => {
    try {
      const [participation, qAnalytics, timeData, heatmap, top, session] =
        await Promise.all([
          analyticsService.getParticipationData(selectedSession, 7),
          analyticsService.getQuestionAnalytics(selectedSession),
          analyticsService.getTimeToSolveData(selectedSession),
          analyticsService.getSubmissionHeatmap(selectedSession),
          analyticsService.getTopStudents(selectedSession, 10),
          analyticsService.getSessionAnalytics(selectedSession),
        ]);

      // Fetch question names for each question in analytics
      const questionAnalyticsWithNames = await Promise.all(
        qAnalytics.map(async (qa: any) => {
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

      setParticipationData(participation);
      setQuestionAnalytics(questionAnalyticsWithNames);
      setTimeToSolve(timeData);
      setHeatmapData(heatmap);
      setTopStudents(top);
      setSessionAnalytics(session);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    }
  };

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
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
              Analytics
            </h1>
            <p className="text-gray-400 text-lg">View detailed session analytics</p>
          </motion.div>

          {/* Session Selector */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-4 md:p-6 backdrop-blur-xl border border-white/10"
            style={{
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
            }}
          >
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Select Session
            </label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
            >
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.title}
                </option>
              ))}
            </select>
          </motion.div>

          {sessionAnalytics && (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">
                {[
                  {
                    label: "Total Submissions",
                    value: sessionAnalytics.totalSubmissions,
                    gradient: "from-primary-start/20 to-primary-end/20",
                  },
                  {
                    label: "Participants",
                    value: sessionAnalytics.uniqueParticipants,
                    gradient: "from-electric-blue/20 to-primary-start/20",
                  },
                  {
                    label: "Average Score",
                    value: `${sessionAnalytics.averageScore.toFixed(1)}%`,
                    gradient: "from-success-green/20 to-electric-blue/20",
                  },
                  {
                    label: "Completion Rate",
                    value: `${sessionAnalytics.completionRate.toFixed(1)}%`,
                    gradient: "from-primary-end/20 to-electric-blue/20",
                  },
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
                      <div className="text-sm text-gray-400 mb-2">
                        {stat.label}
                      </div>
                      <div className="text-3xl font-bold text-white">
                        {stat.value}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Participation Chart */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
                style={{
                  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                }}
              >
                <h2 className="text-2xl font-bold text-white mb-4">
                  Participation Over Time
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={participationData}>
                    <defs>
                      <linearGradient
                        id="colorSubmissions"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#7C5BFF" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#7C5BFF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="date" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1F2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="submissions"
                      stroke="#7C5BFF"
                      fillOpacity={1}
                      fill="url(#colorSubmissions)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Question Accuracy */}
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
                    Accuracy by Question
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={questionAnalytics}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="questionName"
                        stroke="#9CA3AF"
                        tick={{ fontSize: 10 }}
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
                </motion.div>

                {/* Time to Solve */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
                  style={{
                    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                  }}
                >
                  <h2 className="text-2xl font-bold text-white mb-4">
                    Time to Solve
                  </h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={timeToSolve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="questionTitle"
                        stroke="#9CA3AF"
                        angle={-45}
                        textAnchor="end"
                        height={100}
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
                      <Bar dataKey="minTime" fill="#4AC9FF" />
                      <Bar dataKey="maxTime" fill="#B94BFF" />
                      <Line
                        type="monotone"
                        dataKey="avgTime"
                        stroke="#00D68F"
                        strokeWidth={2}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </motion.div>
              </div>

              {/* Top Students */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="glass-card rounded-2xl p-6 md:p-8 backdrop-blur-xl border border-white/10"
                style={{
                  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                }}
              >
                <h2 className="text-2xl font-bold text-white mb-4">
                  Top Students
                </h2>
                <div className="space-y-3">
                  {topStudents.map((student, idx) => (
                    <motion.div
                      key={student.userId}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-white">
                          {idx + 1}
                        </div>
                        <div>
                          <div className="font-semibold text-white">
                            {student.name}
                          </div>
                          <div className="text-sm text-gray-400">
                            {student.submissionsCount} submissions
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-white">
                          {student.totalScore} pts
                        </div>
                        <div className="text-sm text-gray-400">
                          Avg: {student.averageScore.toFixed(1)}%
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

