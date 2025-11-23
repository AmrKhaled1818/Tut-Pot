import React from "react";
import { motion } from "framer-motion";

interface GradientButtonProps {
  children: React.ReactNode;
  onClick?: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit" | "reset";
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  children,
  onClick,
  className = "",
  disabled = false,
  variant = "primary",
  size = "md",
  type = "button",
}) => {
  const sizeClasses = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };

  const variantClasses = {
    primary: "bg-gradient-primary text-white",
    secondary: "bg-transparent border-2 border-purple-500 text-purple-500 hover:bg-purple-500/10",
  };

  const baseClasses = `rounded-lg font-semibold transition-all duration-300 ${sizeClasses[size]} ${variantClasses[variant]} ${
    disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
  } ${className}`;

  if (onClick || type !== "button") {
    return (
      <motion.button
        type={type}
        className={baseClasses}
        onClick={onClick}
        disabled={disabled}
        whileHover={!disabled ? { scale: 1.05, boxShadow: "0 0 30px rgba(124, 91, 255, 0.6)" } : {}}
        whileTap={!disabled ? { scale: 0.95 } : {}}
      >
        {children}
      </motion.button>
    );
  }

  return <div className={baseClasses}>{children}</div>;
};

