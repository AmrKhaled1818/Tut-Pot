import React from "react";
import { motion } from "framer-motion";
import { BadgeRarity } from "@/types";
import { BadgeIcon } from "@/components/icons/BadgeIcons";
import { StarIcon } from "@/components/icons";

interface BadgeProps {
  id?: string;
  icon?: string;
  name: string;
  rarity: BadgeRarity;
  unlocked?: boolean;
  unlockedAt?: Date;
  className?: string;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

export const Badge: React.FC<BadgeProps> = ({
  id,
  icon,
  name,
  rarity,
  unlocked = false,
  unlockedAt,
  className = "",
  size = "md",
  onClick,
}) => {
  const rarityClasses = {
    [BadgeRarity.COMMON]: "border-gray-400 bg-gray-400/20",
    [BadgeRarity.RARE]: "border-blue-400 bg-blue-400/20",
    [BadgeRarity.EPIC]: "border-purple-400 bg-purple-400/20",
    [BadgeRarity.LEGENDARY]: "border-yellow-400 bg-yellow-400/20 shadow-neon-purple",
  };

  const sizeClasses = {
    sm: "w-12 h-12 text-xl",
    md: "w-16 h-16 text-2xl",
    lg: "w-20 h-20 text-3xl",
  };

  const content = (
    <div
      className={`relative flex flex-col items-center justify-center rounded-full border-2 p-3 transition-all ${
        unlocked ? rarityClasses[rarity] : "border-gray-600 bg-gray-600/10 opacity-50"
      } ${sizeClasses[size]} ${onClick ? "cursor-pointer" : ""} ${className}`}
      onClick={onClick}
    >
      <div className={`${!unlocked ? "grayscale" : ""}`}>
        {id ? (
          <BadgeIcon badgeId={id} size={size === "sm" ? 20 : size === "md" ? 24 : 32} color={unlocked ? "currentColor" : "#666"} />
        ) : icon ? (
          <div className="text-2xl">{icon}</div>
        ) : (
          <StarIcon size={size === "sm" ? 20 : size === "md" ? 24 : 32} color={unlocked ? "currentColor" : "#666"} />
        )}
      </div>
      {size !== "sm" && (
        <div className="mt-1 text-xs font-medium text-center truncate max-w-full">
          {name}
        </div>
      )}
      {unlocked && unlockedAt && size !== "sm" && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-success-green rounded-full border-2 border-deep-navy" />
      )}
    </div>
  );

  if (onClick || unlocked) {
    return (
      <motion.div
        whileHover={unlocked ? { scale: 1.1, rotate: 5 } : {}}
        whileTap={unlocked ? { scale: 0.95 } : {}}
        initial={unlocked && unlockedAt ? { scale: 0 } : false}
        animate={unlocked && unlockedAt ? { scale: 1 } : {}}
        transition={{ type: "spring", stiffness: 200 }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
};

