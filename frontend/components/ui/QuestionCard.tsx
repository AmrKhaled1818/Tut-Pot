import React from "react";
import { motion } from "framer-motion";
import { Question, Difficulty } from "@/types";
import { GlassCard } from "./GlassCard";
import { DiamondIcon } from "@/components/icons";

interface QuestionCardProps {
  question: Question;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  onClick,
  onEdit,
  onDelete,
  showActions = false,
}) => {
  const difficultyColors = {
    [Difficulty.EASY]: "bg-success-green",
    [Difficulty.MEDIUM]: "bg-warning-yellow",
    [Difficulty.HARD]: "bg-fail-red",
  };

  return (
    <GlassCard
      className="relative overflow-hidden"
      hover
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-white mb-1">{question.title}</h3>
          <p className="text-sm text-gray-400 line-clamp-2">{question.description}</p>
        </div>
        <div
          className={`px-2 py-1 rounded-full text-xs font-semibold ${difficultyColors[question.difficulty]}`}
        >
          {question.difficulty}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-400 mb-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <DiamondIcon size={16} color="currentColor" />
            {question.points} pts
          </span>
          <span>{question.type}</span>
          {question.language && <span>{question.language}</span>}
        </div>
      </div>

      {question.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {question.tags.map((tag, idx) => (
            <span
              key={idx}
              className="px-2 py-1 rounded-full text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {showActions && (onEdit || onDelete) && (
        <div className="flex gap-2 mt-3">
          {onEdit && (
            <motion.button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="px-3 py-1 text-sm bg-blue-500/20 text-blue-300 rounded-lg border border-blue-500/30 hover:bg-blue-500/30"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Edit
            </motion.button>
          )}
          {onDelete && (
            <motion.button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="px-3 py-1 text-sm bg-red-500/20 text-red-300 rounded-lg border border-red-500/30 hover:bg-red-500/30"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Delete
            </motion.button>
          )}
        </div>
      )}

      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-primary opacity-10 rounded-full blur-xl -z-10" />
    </GlassCard>
  );
};

