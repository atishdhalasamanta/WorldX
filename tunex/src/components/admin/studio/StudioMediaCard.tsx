"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { MediaImage } from "@/components/media/MediaImage";

export interface StudioMediaCardProps {
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  icon?: React.ReactNode;
  actions?: ReactNode;
  onClick?: () => void;
  aspectRatio?: "square" | "video";
  fallbackType?: "artist" | "song" | "banner";
  size?: "sm" | "md" | "lg";
}

export function StudioMediaCard({
  title,
  subtitle,
  imageUrl,
  icon,
  actions,
  onClick,
  aspectRatio = "square",
  fallbackType = "artist",
  size = "md",
}: StudioMediaCardProps) {
  const sizeClasses = {
    sm: "size-12",
    md: "size-16",
    lg: "size-24",
  };

  return (
    <motion.div
      layout
      className={`
        group relative flex items-center gap-4 rounded-xl border border-violet-500/20 bg-violet-950/40 p-3
        transition-all duration-200
        ${onClick ? "cursor-pointer hover:border-violet-500/40 hover:bg-violet-950/50" : ""}
      `}
      onClick={onClick}
    >
      <div className="flex-shrink-0 overflow-hidden rounded-lg">
        {imageUrl ? (
          <div className={`${sizeClasses[size]} overflow-hidden`}>
            <MediaImage
              src={imageUrl}
              alt={title}
              aspectRatio={aspectRatio}
              fallbackType={fallbackType}
              className="border-0"
            />
          </div>
        ) : (
          <div className={`${sizeClasses[size]} grid place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600`}>
            {icon || <span className="text-tx-heading font-bold text-xs">{title?.charAt(0)}</span>}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-tx-heading truncate">{title}</p>
        {subtitle && <p className="text-xs text-violet-300/70 truncate">{subtitle}</p>}
      </div>

      {actions && <div className="flex-shrink-0 flex items-center gap-1">{actions}</div>}
    </motion.div>
  );
}
