"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { courseService } from "@/services/course.service";
import { sheetService } from "@/services/sheet.service";
import { sessionService } from "@/services/session.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { SheetCard } from "@/components/ui/SheetCard";
import { CheckCircleIcon } from "@/components/icons";
import { motion, AnimatePresence } from "framer-motion";

interface SessionFormData {
  title: string;
  description: string;
  courseId: string;
  sheetIds: string[];
  opensAt: string;
  closesAt: string;
  timeLimitMinutes?: number;
  maxAttempts?: number;
  xpReward: number;
  rules?: string;
}

function EditSessionPageContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const sessionId = params.id as string;
  const [step, setStep] = useState(1);
  const [courses, setCourses] = useState<any[]>([]);
  const [availableSheets, setAvailableSheets] = useState<any[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState<SessionFormData>({
    title: "",
    description: "",
    courseId: "",
    sheetIds: [],
    opensAt: "",
    closesAt: "",
    timeLimitMinutes: undefined,
    maxAttempts: undefined,
    xpReward: 100,
    rules: "",
  });

  useEffect(() => {
    if (sessionId) {
      loadSessionData();
    }
  }, [sessionId]);

  useEffect(() => {
    if (user) {
      loadCourses();
    }
  }, [user]);

  useEffect(() => {
    if (formData.courseId) {
      loadSheets();
    }
  }, [formData.courseId]);

  const loadSessionData = async () => {
    setLoading(true);
    try {
      const session = await sessionService.getSessionById(sessionId);
      if (!session) {
        alert("Session not found");
        router.back();
        return;
      }

      // Format dates for datetime-local input (YYYY-MM-DDTHH:mm)
      const formatDateTime = (date: Date) => {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      };

      setFormData({
        title: session.title || "",
        description: session.description || "",
        courseId: session.courseId,
        sheetIds: session.sheetIds || [],
        opensAt: formatDateTime(session.opensAt),
        closesAt: formatDateTime(session.closesAt),
        timeLimitMinutes: session.timeLimitMinutes,
        maxAttempts: session.maxAttempts,
        xpReward: session.xpReward || 100,
        rules: session.rules || "",
      });

      // Set selected sheets
      if (session.sheets && session.sheets.length > 0) {
        setSelectedSheets(session.sheets);
      }
    } catch (error) {
      console.error("Failed to load session:", error);
      alert("Failed to load session data");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    if (!user) return;
    const data = user.role === UserRole.ADMIN 
      ? await courseService.getAllCourses()
      : await courseService.getCoursesByTA(user.id);
    setCourses(data);
  };

  const loadSheets = async () => {
    if (!user) return;
    try {
      const [mySheets, publicSheets] = await Promise.all([
        sheetService.getMySheets(formData.courseId, user.id),
        sheetService.getPublicSheets(formData.courseId, user.id),
      ]);
      const allSheets = [...mySheets, ...publicSheets];
      const uniqueSheets = Array.from(
        new Map(allSheets.map((sheet) => [sheet.id, sheet])).values()
      );
      setAvailableSheets(uniqueSheets);
    } catch (error) {
      console.error("Failed to load sheets:", error);
    }
  };

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const toggleSheet = (sheet: any) => {
    const isSelected = selectedSheets.some((s) => s.id === sheet.id);
    if (isSelected) {
      setSelectedSheets(selectedSheets.filter((s) => s.id !== sheet.id));
      setFormData({
        ...formData,
        sheetIds: formData.sheetIds.filter((id) => id !== sheet.id),
      });
    } else {
      setSelectedSheets([...selectedSheets, sheet]);
      setFormData({
        ...formData,
        sheetIds: [...formData.sheetIds, sheet.id],
      });
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.courseId || formData.sheetIds.length === 0) {
      alert("Please fill in all required fields");
      return;
    }

    setSaving(true);
    try {
      await sessionService.updateSession(sessionId, {
        title: formData.title,
        description: formData.description,
        courseId: formData.courseId,
        sheetIds: formData.sheetIds,
        opensAt: new Date(formData.opensAt),
        closesAt: new Date(formData.closesAt),
        timeLimitMinutes: formData.timeLimitMinutes,
        maxAttempts: formData.maxAttempts,
        xpReward: formData.xpReward,
        rules: formData.rules,
      });

      router.push(`/courses/${formData.courseId}`);
    } catch (error: any) {
      console.error("Failed to update session:", error);
      const errorMessage = error.message || "Failed to update session. Please try again.";
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    { number: 1, title: "Session Details" },
    { number: 2, title: "Select Sheets" },
    { number: 3, title: "Rules & Timing" },
    { number: 4, title: "Review & Save" },
  ];

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Progress Steps */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-8">
              {steps.map((s, idx) => (
                <React.Fragment key={s.number}>
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                        step >= s.number
                          ? "bg-gradient-primary text-white"
                          : "bg-gray-700 text-gray-400"
                      }`}
                    >
                      {step > s.number ? (
                        <CheckCircleIcon size={20} color="currentColor" />
                      ) : (
                        s.number
                      )}
                    </div>
                    <span
                      className={`text-xs mt-2 ${
                        step >= s.number ? "text-white" : "text-gray-400"
                      }`}
                    >
                      {s.title}
                    </span>
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 transition-all ${
                        step > s.number
                          ? "bg-gradient-primary"
                          : "bg-gray-700"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <GlassCard className="p-8">
                {/* Step 1: Session Details */}
                {step === 1 && (
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white mb-6">
                      Session Details
                    </h2>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Session Title *
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                        placeholder="Enter session title"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Description
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                        placeholder="Enter session description"
                        rows={4}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Course *
                      </label>
                      <select
                        value={formData.courseId}
                        onChange={(e) =>
                          setFormData({ ...formData, courseId: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                        required
                      >
                        <option value="">Select a course</option>
                        {courses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.name} ({course.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Step 2: Select Sheets */}
                {step === 2 && (
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white mb-6">
                      Select Sheets
                    </h2>
                    {formData.courseId ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto">
                        {availableSheets.map((sheet, idx) => {
                          const isSelected = selectedSheets.some(
                            (s) => s.id === sheet.id
                          );
                          return (
                            <motion.div
                              key={`${sheet.id}-${idx}`}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => toggleSheet(sheet)}
                              className={`cursor-pointer ${
                                isSelected ? "ring-2 ring-purple-500" : ""
                              }`}
                            >
                              <SheetCard
                                sheet={sheet}
                                isOwnSheet={sheet.creatorId === user?.id}
                              />
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-400 text-center py-8">
                        Please select a course in Step 1
                      </p>
                    )}
                    {selectedSheets.length > 0 && (
                      <div className="mt-4 p-4 rounded-lg bg-purple-500/20 border border-purple-500/30">
                        <p className="text-white font-semibold">
                          {selectedSheets.length} sheet(s) selected
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Rules & Timing */}
                {step === 3 && (
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white mb-6">
                      Rules & Timing
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Opens At *
                        </label>
                        <input
                          type="datetime-local"
                          value={formData.opensAt}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              opensAt: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Closes At *
                        </label>
                        <input
                          type="datetime-local"
                          value={formData.closesAt}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              closesAt: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Time Limit (minutes)
                        </label>
                        <input
                          type="number"
                          value={formData.timeLimitMinutes || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              timeLimitMinutes: e.target.value
                                ? parseInt(e.target.value)
                                : undefined,
                            })
                          }
                          className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                          placeholder="Optional"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Max Attempts
                        </label>
                        <input
                          type="number"
                          value={formData.maxAttempts || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              maxAttempts: e.target.value
                                ? parseInt(e.target.value)
                                : undefined,
                            })
                          }
                          className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                          placeholder="Optional"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        XP Reward *
                      </label>
                      <input
                        type="number"
                        value={formData.xpReward}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            xpReward: parseInt(e.target.value) || 0,
                          })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Rules
                      </label>
                      <textarea
                        value={formData.rules}
                        onChange={(e) =>
                          setFormData({ ...formData, rules: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                        placeholder="Enter session rules (optional)"
                        rows={4}
                      />
                    </div>
                  </div>
                )}

                {/* Step 4: Review & Save */}
                {step === 4 && (
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white mb-6">
                      Review & Save
                    </h2>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-gray-400">
                          Title
                        </label>
                        <p className="text-white text-lg">{formData.title}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-400">
                          Description
                        </label>
                        <p className="text-white">
                          {formData.description || "No description"}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-400">
                          Selected Sheets
                        </label>
                        <p className="text-white">
                          {selectedSheets.length} sheet(s)
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-400">
                            Opens At
                          </label>
                          <p className="text-white">
                            {new Date(formData.opensAt).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-400">
                            Closes At
                          </label>
                          <p className="text-white">
                            {new Date(formData.closesAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-400">
                          XP Reward
                        </label>
                        <p className="text-white">{formData.xpReward} XP</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex justify-between mt-8">
                  <GradientButton
                    variant="secondary"
                    onClick={handleBack}
                    disabled={step === 1}
                  >
                    Back
                  </GradientButton>
                  {step < 4 ? (
                    <GradientButton onClick={handleNext}>Next</GradientButton>
                  ) : (
                    <GradientButton onClick={handleSubmit} disabled={saving}>
                      {saving ? "Saving..." : "Save Changes"}
                    </GradientButton>
                  )}
                </div>
              </GlassCard>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function EditSessionPage() {
  return (
    <Suspense fallback={
      <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    }>
      <EditSessionPageContent />
    </Suspense>
  );
}

