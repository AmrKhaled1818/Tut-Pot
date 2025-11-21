"use client";

import React from "react";
import { motion } from "framer-motion";

interface PointsRingProps {
  xp: number;
  currentLevelXP: number;
  nextLevelXP: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export const PointsRing: React.FC<PointsRingProps> = ({
  xp,
  currentLevelXP,
  nextLevelXP,
  size = 120,
  strokeWidth = 8,
  className = "",
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(currentLevelXP / nextLevelXP, 1);
  const offset = circumference - progress * circumference;

  const center = size / 2;

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          stroke="url(#gradient)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C5BFF" />
            <stop offset="50%" stopColor="#B94BFF" />
            <stop offset="100%" stopColor="#4AC9FF" />
          </linearGradient>
        </defs>
      </svg>
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          {xp.toLocaleString()}
        </div>
        <div className="text-xs text-gray-400">XP</div>
      </div>
    </div>
  );
};

