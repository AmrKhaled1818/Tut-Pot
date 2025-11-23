"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sheetService } from "@/services/sheet.service";
import { questionService } from "@/services/question.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { QuestionCard } from "@/components/ui/QuestionCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";

function SheetDetailPageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [sheet, setSheet] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(true);

  const sheetId = params.id as string;
  const sessionId = searchParams.get("sessionId");

  useEffect(() => {
    if (sheetId) {
      loadSheet();
    }
  }, [sheetId]);

  const loadSheet = async () => {
    setLoading(true);
    try {
      const sheetData = await sheetService.getSheetById(sheetId);
      if (sheetData) {
        setSheet(sheetData);
        setTitle(sheetData.title);
        setDescription(sheetData.description || "");
        setIsPublic(sheetData.isPublic);
        if (sheetData.questionIds && sheetData.questionIds.length > 0) {
          const questionsData = await Promise.all(
            sheetData.questionIds.map((qId: string) =>
              questionService.getQuestionById(qId)
            )
          );
          setQuestions(questionsData.filter((q) => q !== null));
        }
      }
    } catch (error) {
      console.error("Failed to load sheet:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!sheet) return;
    try {
      await sheetService.updateSheet(sheet.id, {
        title,
        description,
        isPublic,
      });
      setEditing(false);
      await loadSheet();
    } catch (error) {
      console.error("Failed to update sheet:", error);
    }
  };

  const handleAddQuestion = () => {
    router.push(`/questions/new?sheetId=${sheetId}`);
  };

  if (loading || !sheet) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  // TAs and Admins can always edit sheets and add questions
  const canEdit = user?.role === UserRole.TA || user?.role === UserRole.ADMIN;

  return (
    <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div className="flex-1">
              {editing ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-3xl font-bold focus:outline-none focus:border-purple-500"
                    placeholder="Sheet Title"
                  />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                    placeholder="Description"
                    rows={3}
                  />
                  <label className="flex items-center gap-2 text-white">
                    <input
                      type="checkbox"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                      className="w-4 h-4 rounded"
                    />
                    Make this sheet public
                  </label>
                  <div className="flex gap-2">
                    <GradientButton onClick={handleSave}>Save</GradientButton>
                    <GradientButton
                      variant="secondary"
                      onClick={() => {
                        setEditing(false);
                        setTitle(sheet.title);
                        setDescription(sheet.description || "");
                        setIsPublic(sheet.isPublic);
                      }}
                    >
                      Cancel
                    </GradientButton>
                  </div>
                </div>
              ) : (
                <div>
                  <h1 className="text-4xl font-bold text-white mb-2">
                    {sheet.title}
                  </h1>
                  {sheet.description && (
                    <p className="text-gray-400">{sheet.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        sheet.isPublic
                          ? "bg-blue-500/20 text-blue-400"
                          : "bg-gray-500/20 text-gray-400"
                      }`}
                    >
                      {sheet.isPublic ? "Public" : "Private"}
                    </span>
                    <span className="text-gray-400">
                      {questions.length} questions
                    </span>
                  </div>
                </div>
              )}
            </div>
            {canEdit && !editing && (
              <GradientButton
                variant="secondary"
                onClick={() => setEditing(true)}
              >
                Edit
              </GradientButton>
            )}
          </motion.div>

          {/* Questions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Questions</h2>
              {canEdit && (
                <GradientButton onClick={handleAddQuestion}>
                  Add Question
                </GradientButton>
              )}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {questions.length > 0 ? (
                questions.map((question, idx) => (
                  <motion.div
                    key={question.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <QuestionCard
                      question={question}
                      showActions={canEdit}
                      onClick={
                        !canEdit && sessionId && user?.role === UserRole.STUDENT
                          ? () => router.push(`/sessions/${sessionId}/questions/${question.id}`)
                          : undefined
                      }
                      onEdit={() => router.push(`/questions/${question.id}/edit`)}
                      onDelete={async () => {
                        if (confirm("Are you sure you want to delete this question?")) {
                          await questionService.deleteQuestion(question.id);
                          await loadSheet();
                        }
                      }}
                    />
                  </motion.div>
                ))
              ) : (
                <GlassCard className="col-span-full">
                  <p className="text-gray-400 text-center py-8">
                    No questions yet. Add your first question!
                  </p>
                </GlassCard>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function SheetDetailPage() {
  return (
    <Suspense fallback={
      <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    }>
      <SheetDetailPageContent />
    </Suspense>
  );
}

