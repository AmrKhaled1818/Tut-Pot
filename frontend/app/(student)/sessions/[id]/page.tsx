"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sessionService } from "@/services/session.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { SessionCard } from "@/components/ui/SessionCard";
import { motion } from "framer-motion";
import Link from "next/link";

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const sessionId = params.id as string;
  const [session, setSession] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionId) {
      loadSession();
    }
  }, [sessionId]);

  const loadSession = async () => {
    setLoading(true);
    try {
      const sessionData = await sessionService.getSessionById(sessionId);
      if (sessionData) {
        setSession(sessionData);
        // Load questions from sheets
        if (sessionData.sheets && sessionData.sheets.length > 0) {
          const allQuestions: any[] = [];
          for (const sheet of sessionData.sheets) {
            if (sheet.questionIds && sheet.questionIds.length > 0) {
              const { questionService } = await import("@/services/question.service");
              const sheetQuestions = await Promise.all(
                sheet.questionIds.map((qId: string) => questionService.getQuestionById(qId))
              );
              allQuestions.push(...sheetQuestions.filter((q) => q !== null));
            }
          }
          setQuestions(allQuestions);
        }
      }
    } catch (error) {
      console.error("Failed to load session:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !session) {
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
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">
              {session.title}
            </h1>
            {session.description && (
              <p className="text-gray-400">{session.description}</p>
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {questions.length > 0 ? (
              questions.map((question, idx) => (
                <motion.div
                  key={question.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Link href={`/sessions/${sessionId}/questions/${question.id}`}>
                    <GlassCard hover className="h-full">
                      <h3 className="text-xl font-bold text-white mb-2">
                        {question.title}
                      </h3>
                      <div className="flex items-center gap-2 mb-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            question.difficulty === "EASY"
                              ? "bg-success-green"
                              : question.difficulty === "MEDIUM"
                              ? "bg-warning-yellow"
                              : "bg-fail-red"
                          }`}
                        >
                          {question.difficulty}
                        </span>
                        <span className="text-gray-400 text-sm">
                          {question.points} pts
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 line-clamp-2">
                        {question.description}
                      </p>
                    </GlassCard>
                  </Link>
                </motion.div>
              ))
            ) : (
              <GlassCard className="col-span-full">
                <p className="text-gray-400 text-center py-8">
                  No questions available in this session
                </p>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

