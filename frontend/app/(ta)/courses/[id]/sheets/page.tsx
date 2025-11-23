"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sheetService } from "@/services/sheet.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { SheetCard } from "@/components/ui/SheetCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";

export default function SheetsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [mySheets, setMySheets] = useState<any[]>([]);
  const [publicSheets, setPublicSheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"my-sheets" | "public-sheets">("my-sheets");

  const courseId = params.id as string;

  useEffect(() => {
    if (courseId && user) {
      loadSheets();
    }
  }, [courseId, user]);

  const loadSheets = async () => {
    setLoading(true);
    try {
      const [mySheetsData, publicSheetsData] = await Promise.all([
        sheetService.getMySheets(courseId, user!.id),
        sheetService.getPublicSheets(courseId, user!.id),
      ]);
      setMySheets(mySheetsData);
      setPublicSheets(publicSheetsData);
    } catch (error) {
      console.error("Failed to load sheets:", error);
    } finally {
      setLoading(false);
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

  const handleCreateSheet = () => {
    router.push(`/sheets/new?courseId=${courseId}`);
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

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Sheets</h1>
              <p className="text-gray-400">Manage your question sheets</p>
            </div>
            <GradientButton onClick={handleCreateSheet}>
              Create Sheet
            </GradientButton>
          </motion.div>

          {/* Tabs */}
          <div className="flex gap-4 border-b border-white/10">
            <button
              onClick={() => setActiveTab("my-sheets")}
              className={`px-4 py-2 font-semibold transition-colors ${
                activeTab === "my-sheets"
                  ? "text-purple-300 border-b-2 border-purple-500"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              My Sheets ({mySheets.length})
            </button>
            <button
              onClick={() => setActiveTab("public-sheets")}
              className={`px-4 py-2 font-semibold transition-colors ${
                activeTab === "public-sheets"
                  ? "text-purple-300 border-b-2 border-purple-500"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Public Sheets ({publicSheets.length})
            </button>
          </div>

          {/* Content */}
          {activeTab === "my-sheets" && (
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

          {activeTab === "public-sheets" && (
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
      </div>
    </ProtectedRoute>
  );
}

