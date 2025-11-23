"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sheetService } from "@/services/sheet.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";

function CreateSheetPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const courseId = searchParams.get("courseId") || "";

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    isPublic: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId) {
      setError("Course ID is required");
    }
  }, [courseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !user) {
      setError("Course ID and user information are required");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const sheet = await sheetService.createSheet(
        {
          title: formData.title,
          description: formData.description || undefined,
          courseId,
          isPublic: formData.isPublic,
        },
        user.id
      );

      router.push(`/sheets/${sheet.id}`);
    } catch (error: any) {
      setError(error.message || "Failed to create sheet. Please try again.");
      console.error("Failed to create sheet:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">
              Create New Sheet
            </h1>
            <p className="text-gray-400">
              Create a new question sheet for your course
            </p>
          </motion.div>

          <GlassCard className="p-8">
            {error && (
              <div className="mb-6 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Sheet Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="e.g., Array Problems - Week 1"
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
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="Enter sheet description (optional)"
                  rows={4}
                />
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPublic}
                    onChange={(e) =>
                      setFormData({ ...formData, isPublic: e.target.checked })
                    }
                    className="w-5 h-5 rounded bg-white/5 border border-white/10 text-purple-500 focus:ring-purple-500 focus:ring-2"
                  />
                  <span className="text-sm font-medium text-gray-300">
                    Make this sheet public
                  </span>
                </label>
                <p className="text-xs text-gray-400 mt-1 ml-8">
                  Public sheets can be viewed and cloned by other TAs
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <GradientButton
                  type="submit"
                  className="flex-1"
                  disabled={loading || !courseId}
                >
                  {loading ? "Creating..." : "Create Sheet"}
                </GradientButton>
                <GradientButton
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (courseId) {
                      router.push(`/courses/${courseId}/sheets`);
                    } else {
                      router.back();
                    }
                  }}
                  disabled={loading}
                >
                  Cancel
                </GradientButton>
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function CreateSheetPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-deep-navy flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    }>
      <CreateSheetPageContent />
    </Suspense>
  );
}

