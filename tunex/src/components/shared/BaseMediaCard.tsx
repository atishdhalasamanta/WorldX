"use client";

import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { useState } from "react";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { MoreHorizontal } from "lucide-react";

interface BaseMediaCardProps {
  imageSrc?: string;
  imageAlt?: string;
  aspectRatio?: "square" | "video" | "poster";
  isLoading?: boolean;
  isPlayingNow?: boolean;
  progress?: number;
  badges?: React.ReactNode;
  duration?: string | number;
  onPlay?: () => void;
  onLike?: () => void;
  isLiked?: boolean;
  showQuickActions?: boolean;
  menuItems?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  glowColor?: string;
  index?: number;
}

export function BaseMediaCard({
  imageSrc,
  imageAlt = "",
  aspectRatio = "square",
  isLoading = false,
  isPlayingNow = false,
  progress = 0,
  badges,
  duration,
  onPlay,
  onLike,
  isLiked = false,
  showQuickActions = true,
  menuItems,
  children,
  className = "",
  glowColor = "rgba(124, 56, 237,0.4)",
  index = 0,
}: BaseMediaCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const aspectClass =
    aspectRatio === "video"
      ? "aspect-video"
      : aspectRatio === "poster"
        ? "aspect-[2/3]"
        : "aspect-square";

  if (isLoading) {
    return (
      <div className={`group ${className}`}>
        <div className={`relative ${aspectClass} rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3`}>
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        </div>
        <div className="h-4 bg-[#0f021a]/50 rounded animate-pulse mb-1.5 w-3/4" />
        <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse w-1/2" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className={`group relative ${className}`}
    >
      <div
        className={`relative ${aspectClass} rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3 cursor-pointer border border-transparent hover:border-violet-500/20 transition-all duration-300 ${
          isPlayingNow ? "border-2 shadow-[0_0_30px_${glowColor}]" : ""
        }`}
        onClick={onPlay}
      >
        {imageSrc ? (
          <SafeImage
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-all duration-500 ${
              isPlayingNow ? "scale-110" : "group-hover:scale-105"
            } ${imageLoaded ? "opacity-100" : "opacity-0"}`}
            onLoad={() => setImageLoaded(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0f021a]/50 to-violet-950/50 flex items-center justify-center">
            <PlayButton isPlaying={false} onClick={onPlay || (() => {})} size={48} />
          </div>
        )}

        {!imageLoaded && imageSrc && (
          <div className="absolute inset-0 bg-[#0f021a]/50 animate-pulse" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {badges}
        </div>

        {/* Duration */}
        {duration && (
          <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/60 text-tx-metadata text-[10px] font-medium backdrop-blur-sm">
            {duration}
          </div>
        )}

        {/* Playing indicator */}
        {isPlayingNow && (
          <div className="absolute bottom-2 left-2 flex items-center gap-0.5 z-10">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="w-1 bg-violet-500 rounded-full"
                animate={{ height: [8, 16, 8, 12, 8] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
              />
            ))}
          </div>
        )}

        {/* Progress bar */}
        {isPlayingNow && progress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-violet-950/30 z-10">
            <motion.div
              className="h-full bg-violet-500"
              style={{ width: `${progress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        )}

        {/* Quick actions */}
        {showQuickActions && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 hidden sm:flex">
            <PlayButton
              isPlaying={isPlayingNow}
              onClick={onPlay || (() => {})}
              showEqualizer={isPlayingNow}
              size={48}
            />
            {onLike && (
              <FavoriteButton
                isFavorited={isLiked}
                onToggle={onLike}
                size={16}
                className={`size-10 ${isLiked ? "bg-violet-500/90 text-tx-primary shadow-lg shadow-violet-500/30" : "bg-black/40 text-tx-primary hover:bg-black/60"}`}
              />
            )}
          </div>
        )}

        {/* Glow effect */}
        <div
          className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${
            isPlayingNow ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
          style={{ boxShadow: `0 0 30px ${glowColor}` }}
        />
      </div>

      {/* Content */}
      <div className="px-0.5">
        {children}
      </div>

      {/* Menu */}
      {menuItems && (
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu((prev) => !prev);
            }}
            className="p-1 rounded-lg text-violet-300/50 hover:text-tx-hover hover:bg-violet-950/30 transition-all opacity-0 group-hover:opacity-100"
            aria-label="More options"
          >
            <MoreHorizontal className="size-3.5" />
          </button>
          <CardMenu isOpen={showMenu} onClose={() => setShowMenu(false)}>
            {menuItems}
          </CardMenu>
        </div>
      )}
    </motion.div>
  );
}
