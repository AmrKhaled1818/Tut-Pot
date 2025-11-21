import React from "react";
import { motion } from "framer-motion";

interface NeonCardProps {
  children: React.ReactNode;
  className?: string;
  color?: "purple" | "blue" | "green";
  hover?: boolean;
  onClick?: () => void;
}

export const NeonCard: React.FC<NeonCardProps> = ({
  children,
  className = "",
  color = "purple",
  hover = true,
  onClick,
}) => {
  const colorClasses = {
    purple: "border-purple-500 shadow-neon-purple",
    blue: "border-electric-blue shadow-neon-blue",
    green: "border-success-green shadow-neon-green",
  };

  const baseClasses = `glass-card rounded-xl p-6 border-2 transition-all duration-300 ${colorClasses[color]}`;
  const hoverClasses = hover
    ? "hover:border-opacity-100 hover:shadow-lg cursor-pointer"
    : "";
  const classes = `${baseClasses} ${hoverClasses} ${className}`;

  if (onClick) {
    return (
      <motion.div
        className={classes}
        onClick={onClick}
        whileHover={hover ? { y: -4, rotate: -1 } : {}}
        whileTap={{ scale: 0.98 }}
      >
        {children}
      </motion.div>
    );
  }

  return <div className={classes}>{children}</div>;
};

