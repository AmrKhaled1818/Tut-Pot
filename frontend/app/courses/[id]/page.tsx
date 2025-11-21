"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { courseService } from "@/services/course.service";
import { sessionService } from "@/services/session.service";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/types";
import { GlassCard } from "@/components/ui/GlassCard";
import { SessionCard } from "@/components/ui/SessionCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";
import Link from "next/link";

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"sessions" | "sheets" | "performance">("sessions");
  const [loading, setLoading] = useState(true);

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
    } catch (error) {
      console.error("Failed to load course:", error);
    } finally {
      setLoading(false);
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
                    >
                      <SessionCard
                        session={session}
                        onClick={() => {
                          if (user?.role === UserRole.STUDENT) {
                            router.push(`/sessions/${session.id}`);
                          }
                        }}
                        showActions={user?.role === UserRole.STUDENT}
                      />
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
              <Link href={`/courses/${courseId}/sheets`}>
                <GradientButton className="mb-4">
                  Manage Sheets
                </GradientButton>
              </Link>
              <GlassCard>
                <p className="text-gray-400 text-center py-8">
                  Sheet management coming soon
                </p>
              </GlassCard>
            </div>
          )}

          {activeTab === "performance" && isTA && (
            <div className="space-y-4">
              <Link href={`/analytics?courseId=${courseId}`}>
                <GradientButton className="mb-4">
                  View Full Analytics
                </GradientButton>
              </Link>
              <GlassCard>
                <p className="text-gray-400 text-center py-8">
                  Performance analytics coming soon
                </p>
              </GlassCard>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

