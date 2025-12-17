"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Session, SessionStatus } from "@/types";
import { GlassCard } from "./GlassCard";
import { GradientButton } from "./GradientButton";
import { XPIcon, DocumentIcon } from "@/components/icons";
import { formatDistance } from "date-fns";

interface SessionCardProps {
  session: Session;
  onClick?: () => void;
  onJoin?: () => void;
  showActions?: boolean;
}

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
  onClick,
  onJoin,
  showActions = false,
}) => {
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const closesAt = new Date(session.closesAt);
      if (closesAt > now) {
        setTimeRemaining(formatDistance(closesAt, now, { addSuffix: true }));
      } else {
        setTimeRemaining("Closed");
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [session.closesAt]);

  const statusColors = {
    [SessionStatus.DRAFT]: "bg-gray-500",
    [SessionStatus.UPCOMING]: "bg-warning-yellow",
    [SessionStatus.ACTIVE]: "bg-success-green",
    [SessionStatus.CLOSED]: "bg-fail-red",
  };

  return (
    <GlassCard
      className="relative overflow-hidden"
      hover
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white mb-1">
            {session.title || `Session ${session.id.substring(0, 8)}`}
          </h3>
          {session.description && (
            <p className="text-sm text-gray-400 line-clamp-2">{session.description}</p>
          )}
        </div>
        <div
          className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColors[session.status]}`}
        >
          {session.status}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <XPIcon size={16} color="currentColor" />
            {session.xpReward} XP
          </span>
          <span className="flex items-center gap-1">
            <DocumentIcon size={16} color="currentColor" />
            {((session as any).totalQuestions ?? 
              (session.sheets?.reduce((sum: number, sheet: any) => sum + (sheet.questionCount || 0), 0) ?? 0))} questions
          </span>
        </div>
        <span>{timeRemaining}</span>
      </div>

      {(session as any).studentProgress !== undefined && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>Progress</span>
            <span>{(session as any).studentProgress}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <motion.div
              className="bg-gradient-primary h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(session as any).studentProgress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}

      {showActions && onJoin && session.status === SessionStatus.ACTIVE && (
        <GradientButton onClick={onJoin} className="w-full">
          JOIN SESSION
        </GradientButton>
      )}

      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-primary opacity-10 rounded-full blur-2xl -z-10" />
    </GlassCard>
  );
};

