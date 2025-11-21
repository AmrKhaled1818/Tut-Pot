"use client";

import React from "react";
import { motion } from "framer-motion";
import { LeaderboardEntry } from "@/types";
import { CrownIcon } from "@/components/icons";

interface LeaderboardPodiumProps {
  topThree: LeaderboardEntry[];
  className?: string;
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({
  topThree,
  className = "",
}) => {
  const positions = [
    { rank: 2, height: "h-32", z: "z-10" },
    { rank: 1, height: "h-40", z: "z-20" },
    { rank: 3, height: "h-24", z: "z-10" },
  ];

  const getEntryByRank = (rank: number) =>
    topThree.find((entry) => entry.rank === rank);

  return (
    <div className={`flex items-end justify-center gap-4 ${className}`}>
      {positions.map(({ rank, height, z }) => {
        const entry = getEntryByRank(rank);
        if (!entry) return null;

        return (
          <motion.div
            key={rank}
            className={`flex flex-col items-center ${z}`}
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: rank * 0.1, duration: 0.5 }}
          >
            {/* Avatar */}
            <motion.div
              className={`w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center text-2xl font-bold mb-2 border-4 border-deep-navy ${
                rank === 1 ? "w-20 h-20 text-3xl" : ""
              }`}
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              {entry.user?.name?.charAt(0) || "?"}
            </motion.div>

            {/* Crown for 1st place */}
            {rank === 1 && (
              <motion.div
                className="mb-2"
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 5, -5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <CrownIcon size={32} color="#FFC657" />
              </motion.div>
            )}

            {/* Podium */}
            <motion.div
              className={`${height} w-20 rounded-t-lg bg-gradient-primary flex flex-col items-center justify-end p-4 shadow-neon-purple`}
              whileHover={{ scale: 1.05 }}
            >
              <div className="text-2xl font-bold mb-1">#{rank}</div>
              <div className="text-sm font-semibold truncate max-w-full">
                {entry.user?.name || "Unknown"}
              </div>
              <div className="text-xs text-purple-200 mt-1">
                {entry.xp.toLocaleString()} XP
              </div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
};

