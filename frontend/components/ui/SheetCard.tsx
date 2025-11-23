import React from "react";
import { motion } from "framer-motion";
import { Sheet } from "@/types";
import { GlassCard } from "./GlassCard";
import { GradientButton } from "./GradientButton";
import { DocumentIcon } from "@/components/icons";

interface SheetCardProps {
  sheet: Sheet;
  onClick?: () => void;
  onClone?: () => void;
  showCloneButton?: boolean;
  isOwnSheet?: boolean;
}

export const SheetCard: React.FC<SheetCardProps> = ({
  sheet,
  onClick,
  onClone,
  showCloneButton = false,
  isOwnSheet = false,
}) => {
  return (
    <GlassCard
      className="relative overflow-hidden"
      hover
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white mb-1">{sheet.title}</h3>
          {sheet.description && (
            <p className="text-sm text-gray-400 line-clamp-2">{sheet.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {sheet.isPublic ? (
            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500">
              Public
            </span>
          ) : (
            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-500/20 text-gray-400 border border-gray-500">
              Private
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <DocumentIcon size={16} color="currentColor" />
            {sheet.questionCount || 0} questions
          </span>
          {!isOwnSheet && sheet.creator && (
            <span>By {sheet.creator.name}</span>
          )}
        </div>
        <span className="text-xs">
          {new Date(sheet.updatedAt).toLocaleDateString()}
        </span>
      </div>

      {showCloneButton && !isOwnSheet && sheet.isPublic && onClone && (
        <GradientButton
          onClick={(e) => {
            e?.stopPropagation();
            onClone();
          }}
          variant="secondary"
          size="sm"
          className="w-full"
        >
          Clone Sheet
        </GradientButton>
      )}

      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-primary opacity-10 rounded-full blur-2xl -z-10" />
    </GlassCard>
  );
};

