"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { courseService } from "@/services/course.service";
import { sessionService } from "@/services/session.service";
import { sheetService } from "@/services/sheet.service";
import { analyticsService } from "@/services/analytics.service";
import { questionService } from "@/services/question.service";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/types";
import { GlassCard } from "@/components/ui/GlassCard";
import { SessionCard } from "@/components/ui/SessionCard";
import { SheetCard } from "@/components/ui/SheetCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [mySheets, setMySheets] = useState<any[]>([]);
  const [publicSheets, setPublicSheets] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"sessions" | "sheets" | "performance">("sessions");
  const [sheetsTab, setSheetsTab] = useState<"my-sheets" | "public-sheets">("my-sheets");
  const [loading, setLoading] = useState(true);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [sessionAnalytics, setSessionAnalytics] = useState<any>(null);
  const [questionAnalytics, setQuestionAnalytics] = useState<any[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const courseId = params.id as string;
  const isTA = user?.role === UserRole.TA;

  useEffect(() => {
    if (courseId) {
      loadCourseData();
    }
  }, [courseId]);

  const loadCourseData = async () => {
    setLoading(true);
    try {
      const courseData = await courseService.getCourseById(courseId);
      setCourse(courseData);

      const sessionsData = await sessionService.getAllSessions(courseId);
      // Deduplicate sessions by ID to prevent duplicate key errors
      const uniqueSessions = Array.from(
        new Map(sessionsData.map((session) => [session.id, session])).values()
      );
      setSessions(uniqueSessions);

      // Load sheets if user is TA
      if (user && isTA) {
        await loadSheets();
      }

      // Set default selected session for analytics
      if (uniqueSessions.length > 0) {
        setSelectedSessionId(uniqueSessions[0].id);
      }
    } catch (error) {
      console.error("Failed to load course:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSessionId && isTA) {
      loadSessionAnalytics();
    }
  }, [selectedSessionId, isTA]);

  const loadSessionAnalytics = async () => {
    if (!selectedSessionId) return;
    setLoadingAnalytics(true);
    try {
      const [analytics, qAnalytics] = await Promise.all([
        analyticsService.getSessionAnalytics(selectedSessionId),
        analyticsService.getQuestionAnalytics(selectedSessionId),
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

      setSessionAnalytics(analytics);
      setQuestionAnalytics(questionAnalyticsWithNames);
    } catch (error) {
      console.error("Failed to load session analytics:", error);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const loadSheets = async () => {
    if (!user) return;
    try {
      const [mySheetsData, publicSheetsData] = await Promise.all([
        sheetService.getMySheets(courseId, user.id),
        sheetService.getPublicSheets(courseId, user.id),
      ]);
      setMySheets(mySheetsData);
      setPublicSheets(publicSheetsData);
    } catch (error) {
      console.error("Failed to load sheets:", error);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm("Are you sure you want to delete this session? This action cannot be undone.")) {
      return;
    }
    try {
      await sessionService.deleteSession(sessionId);
      loadCourseData(); // Reload sessions after deletion
    } catch (error: any) {
      alert(error.message || "Failed to delete session. Please try again.");
      console.error("Failed to delete session:", error);
    }
  };

  const handleDeleteSheet = async (sheetId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!user) return;
    if (!confirm("Are you sure you want to delete this sheet? This action cannot be undone.")) {
      return;
    }
    try {
      await sheetService.deleteSheet(sheetId);
      loadSheets(); // Reload sheets after deletion
    } catch (error: any) {
      alert(error.message || "Failed to delete sheet. Please try again.");
      console.error("Failed to delete sheet:", error);
    }
  };

  const handleCloneSheet = async (sheetId: string) => {
    if (!user) return;
    try {
      const clonedSheet = await sheetService.cloneSheet(sheetId, user.id);
      router.push(`/sheets/${clonedSheet.id}`);
    } catch (error) {
      console.error("Failed to clone sheet:", error);
    }
  };

  if (loading || !course) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">{course.name}</h1>
            <p className="text-gray-400">{course.code} • {course.description}</p>
          </motion.div>

          {/* Tabs */}
          <div className="flex items-center justify-between">
            <div className="flex gap-4 border-b border-white/10">
              <button
                onClick={() => setActiveTab("sessions")}
                className={`px-4 py-2 font-semibold transition-colors ${
                  activeTab === "sessions"
                    ? "text-purple-300 border-b-2 border-purple-500"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Sessions
              </button>
              {isTA && (
                <>
                  <button
                    onClick={() => setActiveTab("sheets")}
                    className={`px-4 py-2 font-semibold transition-colors ${
                      activeTab === "sheets"
                        ? "text-purple-300 border-b-2 border-purple-500"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    Sheets
                  </button>
                  <button
                    onClick={() => setActiveTab("performance")}
                    className={`px-4 py-2 font-semibold transition-colors ${
                      activeTab === "performance"
                        ? "text-purple-300 border-b-2 border-purple-500"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    Performance
                  </button>
                </>
              )}
            </div>
            {(user?.role === UserRole.ADMIN || user?.role === UserRole.TA) && (
              <Link href={`/courses/${courseId}/enroll`}>
                <GradientButton variant="secondary" size="sm">
                  Manage {user?.role === UserRole.ADMIN ? "TAs" : "Students"}
                </GradientButton>
              </Link>
            )}
          </div>

          {/* Tab Content */}
          {activeTab === "sessions" && (
            <div className="space-y-4">
              {isTA && (
                <Link href="/sessions/create">
                  <GradientButton className="mb-4">
                    Create New Session
                  </GradientButton>
                </Link>
              )}
              <div className="space-y-4">
                {sessions.length > 0 ? (
                  sessions.map((session, idx) => (
                    <motion.div
                      key={`${session.id}-${idx}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="relative group"
                    >
                      <SessionCard
                        session={session}
                        onClick={() => {
                          router.push(`/sessions/${session.id}`);
                        }}
                        showActions={user?.role === UserRole.STUDENT}
                      />
                      {isTA && (
                        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/sessions/${session.id}/edit`);
                            }}
                            className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-400"
                            title="Edit session"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSession(session.id);
                            }}
                            className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400"
                            title="Delete session"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))
                ) : (
                  <GlassCard>
                    <p className="text-gray-400 text-center py-8">
                      No sessions available
                    </p>
                  </GlassCard>
                )}
              </div>
            </div>
          )}

          {activeTab === "sheets" && isTA && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <GradientButton onClick={() => router.push(`/sheets/new?courseId=${courseId}`)}>
                  Create Sheet
                </GradientButton>
              </div>

              {/* Sheets Tabs */}
              <div className="flex gap-4 border-b border-white/10">
                <button
                  onClick={() => setSheetsTab("my-sheets")}
                  className={`px-4 py-2 font-semibold transition-colors ${
                    sheetsTab === "my-sheets"
                      ? "text-purple-300 border-b-2 border-purple-500"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  My Sheets ({mySheets.length})
                </button>
                <button
                  onClick={() => setSheetsTab("public-sheets")}
                  className={`px-4 py-2 font-semibold transition-colors ${
                    sheetsTab === "public-sheets"
                      ? "text-purple-300 border-b-2 border-purple-500"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Public Sheets ({publicSheets.length})
                </button>
              </div>

              {/* Sheets Content */}
              {sheetsTab === "my-sheets" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mySheets.length > 0 ? (
                    mySheets.map((sheet, idx) => (
                      <motion.div
                        key={sheet.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        className="relative group"
                      >
                        <SheetCard
                          sheet={sheet}
                          onClick={() => router.push(`/sheets/${sheet.id}`)}
                          isOwnSheet
                        />
                        <button
                          onClick={(e) => handleDeleteSheet(sheet.id, e)}
                          className="absolute top-2 right-2 p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                          title="Delete sheet"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                          </svg>
                        </button>
                      </motion.div>
                    ))
                  ) : (
                    <GlassCard className="col-span-full">
                      <p className="text-gray-400 text-center py-8">
                        No sheets created yet. Create your first sheet!
                      </p>
                    </GlassCard>
                  )}
                </div>
              )}

              {sheetsTab === "public-sheets" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {publicSheets.length > 0 ? (
                    publicSheets.map((sheet, idx) => (
                      <motion.div
                        key={sheet.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                      >
                        <SheetCard
                          sheet={sheet}
                          onClick={() => router.push(`/sheets/${sheet.id}`)}
                          onClone={() => handleCloneSheet(sheet.id)}
                          showCloneButton
                          isOwnSheet={false}
                        />
                      </motion.div>
                    ))
                  ) : (
                    <GlassCard className="col-span-full">
                      <p className="text-gray-400 text-center py-8">
                        No public sheets available from other TAs
                      </p>
                    </GlassCard>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "performance" && isTA && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <label className="text-white font-medium">Select Session:</label>
                  <select
                    value={selectedSessionId}
                    onChange={(e) => setSelectedSessionId(e.target.value)}
                    className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                  >
                    {sessions.map((session) => (
                      <option key={session.id} value={session.id} className="bg-deep-navy">
                        {session.title || `Session ${session.id.slice(0, 8)}`}
                      </option>
                    ))}
                  </select>
                </div>
                <Link href={`/analytics?courseId=${courseId}`}>
                  <GradientButton variant="secondary" size="sm">
                    View Full Analytics
                  </GradientButton>
                </Link>
              </div>

              {loadingAnalytics ? (
                <GlassCard>
                  <p className="text-gray-400 text-center py-8">Loading analytics...</p>
                </GlassCard>
              ) : sessionAnalytics ? (
                <div className="space-y-6">
                  {/* Session Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <GlassCard className="p-4">
                      <p className="text-gray-400 text-sm mb-1">Total Submissions</p>
                      <p className="text-2xl font-bold text-white">{sessionAnalytics.totalSubmissions || 0}</p>
                    </GlassCard>
                    <GlassCard className="p-4">
                      <p className="text-gray-400 text-sm mb-1">Participants</p>
                      <p className="text-2xl font-bold text-white">{sessionAnalytics.uniqueParticipants || 0}</p>
                    </GlassCard>
                    <GlassCard className="p-4">
                      <p className="text-gray-400 text-sm mb-1">Average Score</p>
                      <p className="text-2xl font-bold text-white">
                        {sessionAnalytics.averageScore ? `${sessionAnalytics.averageScore.toFixed(1)}%` : "0%"}
                      </p>
                    </GlassCard>
                    <GlassCard className="p-4">
                      <p className="text-gray-400 text-sm mb-1">Completion Rate</p>
                      <p className="text-2xl font-bold text-white">
                        {sessionAnalytics.completionRate ? `${(sessionAnalytics.completionRate * 100).toFixed(1)}%` : "0%"}
                      </p>
                    </GlassCard>
                  </div>

                  {/* Question Analytics */}
                  {questionAnalytics.length > 0 && (
                    <GlassCard className="p-6">
                      <h3 className="text-xl font-bold text-white mb-4">Question Performance</h3>
                      <ResponsiveContainer width="100%" height={400}>
                        <BarChart data={questionAnalytics}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                          <XAxis 
                            dataKey="questionName" 
                            stroke="#ffffff60"
                            angle={-45}
                            textAnchor="end"
                            height={100}
                          />
                          <YAxis stroke="#ffffff60" />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: '#1a1a2e', 
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '8px'
                            }}
                          />
                          <Legend />
                          <Bar dataKey="totalAttempts" fill="#7C5BFF" name="Total Attempts" />
                          <Bar dataKey="correctAttempts" fill="#00D68F" name="Correct Attempts" />
                          <Bar dataKey="accuracy" fill="#4AC9FF" name="Accuracy %" />
                        </BarChart>
                      </ResponsiveContainer>
                    </GlassCard>
                  )}

                  {questionAnalytics.length === 0 && (
                    <GlassCard>
                      <p className="text-gray-400 text-center py-8">
                        No analytics data available for this session yet
                      </p>
                    </GlassCard>
                  )}
                </div>
              ) : (
                <GlassCard>
                  <p className="text-gray-400 text-center py-8">
                    Select a session to view analytics
                  </p>
                </GlassCard>
              )}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

