"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { sessionService } from "@/services/session.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { SheetCard } from "@/components/ui/SheetCard";
import { motion } from "framer-motion";

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const sessionId = params.id as string;
  const [session, setSession] = useState<any>(null);
  const [sheets, setSheets] = useState<any[]>([]);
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
        // Load sheets from session - sheets are already included in the response
        if (sessionData.sheets && sessionData.sheets.length > 0) {
          setSheets(sessionData.sheets);
        } else {
          setSheets([]);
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
      <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.STUDENT, UserRole.TA, UserRole.ADMIN]}>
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sheets.length > 0 ? (
              sheets.map((sheet, idx) => (
                <motion.div
                  key={sheet.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <SheetCard
                    sheet={sheet}
                    onClick={() => router.push(`/sheets/${sheet.id}?sessionId=${sessionId}`)}
                  />
                </motion.div>
              ))
            ) : (
              <GlassCard className="col-span-full">
                <p className="text-gray-400 text-center py-8">
                  No sheets available in this session
                </p>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

