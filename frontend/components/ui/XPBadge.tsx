import React from "react";
import { motion } from "framer-motion";
import { XPIcon } from "@/components/icons";

interface XPBadgeProps {
  xp: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  animated?: boolean;
}

export const XPBadge: React.FC<XPBadgeProps> = ({
  xp,
  className = "",
  size = "md",
  animated = false,
}) => {
  const sizeClasses = {
    sm: "text-xs px-2 py-1",
    md: "text-sm px-3 py-1.5",
    lg: "text-base px-4 py-2",
  };

  const content = (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-primary font-semibold text-white ${sizeClasses[size]} ${className}`}
    >
      <XPIcon size={size === "sm" ? 14 : size === "md" ? 16 : 18} color="currentColor" />
      <span>{xp.toLocaleString()} XP</span>
    </div>
  );

  if (animated) {
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
};

