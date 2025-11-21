import React from "react";
import { TargetIcon, FireIcon, StarIcon, XPIcon } from "./index";

interface BadgeIconProps {
  badgeId: string;
  size?: number;
  color?: string;
  className?: string;
}

export const BadgeIcon: React.FC<BadgeIconProps> = ({
  badgeId,
  size = 24,
  color = "currentColor",
  className = "",
}) => {
  const iconMap: Record<string, React.ReactNode> = {
    "badge-1": <TargetIcon size={size} color={color} className={className} />,
    "badge-2": <FireIcon size={size} color={color} className={className} />,
    "badge-3": <StarIcon size={size} color={color} className={className} />,
    "badge-4": <XPIcon size={size} color={color} className={className} />,
  };

  return <>{iconMap[badgeId] || <StarIcon size={size} color={color} className={className} />}</>;
};

