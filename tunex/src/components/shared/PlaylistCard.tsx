"use client";

import { motion } from "framer-motion";
import { Play, Heart, MoreHorizontal, ListMusic, Share2, Copy, Music2 } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { useState, useCallback, useMemo } from "react";
import { CardBadge } from "./CardBadge";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { formatDuration } from "@/lib/utils";
import { resolveTuneXTheme } from "@/lib/theme/resolver";
import { themeToCssVariables } from "@/lib/theme/hooks";

export interface Playlist {
  id: string;
  title: string;
  owner: string;
  owner_id?: string;
  cover_url?: string;
  song_count?: number;
  duration?: number;
  visibility?: "public" | "private" | "unlisted";
  is_collaborative?: boolean;
  created_at?: string;
  custom_theme?: Record<string, unknown> | null;
}

interface PlaylistCardProps {
  playlist: Playlist;
  index?: number;
  onPlay?: (playlist: Playlist) => void;
  onToggleLike?: (playlistId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
  onAddToQueue?: (playlist: Playlist) => void;
  onShare?: (playlist: Playlist) => void;
  onDuplicate?: (playlist: Playlist) => void;
  isOwner?: boolean;
  showQuickActions?: boolean;
}

export function PlaylistCard({
  playlist,
  index = 0,
  onPlay,
  onToggleLike,
  isLoading = false,
  onAddToQueue,
  onShare,
  onDuplicate,
  showQuickActions = true,
  isLiked = false,
}: PlaylistCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const cssVars = useMemo(() => {
    const raw = playlist.custom_theme && typeof playlist.custom_theme === "object"
      ? playlist.custom_theme
      : { mode: "solid" as const, primary: "#6366f1", secondary: "#a855f7", accent: "#06B6D4" };
    return themeToCssVariables(resolveTuneXTheme(raw));
  }, [playlist.custom_theme]);

  const handlePlay = useCallback(() => {
    onPlay?.(playlist);
  }, [playlist, onPlay]);

  const handleLike = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleLike?.(playlist.id);
  }, [playlist.id, onToggleLike]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu((prev) => !prev);
  }, []);

  const handleAddToQueue = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToQueue?.(playlist);
    setShowMenu(false);
  }, [playlist, onAddToQueue]);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(playlist);
    setShowMenu(false);
  }, [playlist, onShare]);

  const handleDuplicate = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onDuplicate?.(playlist);
    setShowMenu(false);
  }, [playlist, onDuplicate]);

  if (isLoading) {
    return (
      <div className="group">
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#111A32] border border-[#263451] mb-3">
          <div className="absolute inset-0 bg-gradient-to-br from-[#111A32] to-[#17213B] animate-pulse" />
        </div>
        <div className="h-4 bg-[#111A32] rounded animate-pulse mb-1.5 w-3/4" />
        <div className="h-3 bg-[#111A32]/70 rounded animate-pulse w-1/2" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="group relative"
      style={cssVars as React.CSSProperties}
    >
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-[#111A32] mb-3 cursor-pointer border border-[#263451] hover:border-[#6366F1]/50 transition-all duration-300"
        onClick={handlePlay}
      >
        {playlist.cover_url ? (
          <SafeImage
            src={playlist.cover_url}
            alt={playlist.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-all duration-500 group-hover:scale-105 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImageLoaded(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-600/20 to-teal-800/20 flex items-center justify-center">
            <ListMusic className="w-12 h-12 text-emerald-400/40" />
          </div>
        )}

        {!imageLoaded && playlist.cover_url && (
          <div className="absolute inset-0 bg-[#0f021a]/50 animate-pulse" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2">
          <CardBadge variant="new">PLAYLIST</CardBadge>
        </div>

        <div className="absolute top-2 right-2 flex flex-col gap-1">
          {playlist.visibility === "private" && (
            <CardBadge variant="private">PRIVATE</CardBadge>
          )}
          {playlist.visibility === "public" && (
            <CardBadge variant="public">PUBLIC</CardBadge>
          )}
          {playlist.visibility === "unlisted" && (
            <CardBadge variant="unlisted">UNLISTED</CardBadge>
          )}
        </div>

        {playlist.is_collaborative && (
          <div className="absolute bottom-2 left-2">
            <CardBadge variant="collaborative">COLLABORATIVE</CardBadge>
          </div>
        )}

        {showQuickActions && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 hidden sm:flex">
            <PlayButton
              isPlaying={false}
              onClick={handlePlay}
              showEqualizer={false}
              size={48}
            />
            <FavoriteButton
              isFavorited={isLiked}
              onToggle={() => {}}
              size={16}
              className={`size-10 ${isLiked ? "bg-emerald-500/90 text-tx-primary shadow-lg shadow-emerald-500/30" : "bg-black/40 text-tx-primary hover:bg-black/60"}`}
            />
          </div>
        )}

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shadow-[0_0_30px_rgba(16,185,129,0.15)]" />
      </div>

      <div className="px-0.5">
        <h3
          className="font-display truncate text-sm font-semibold tracking-tight text-tx-heading group-hover:text-tx-hover transition-colors"
        >
          {playlist.title}
        </h3>
        <p
          className="font-sans truncate text-xs text-tx-secondary/80 group-hover:text-tx-hover transition-colors mt-0.5"
        >
          {playlist.owner}
        </p>
        <div className="flex items-center justify-between mt-1">
          <p className="font-mono text-numeric text-[11px] text-tx-metadata">
            {playlist.song_count || 0} tracks
            {playlist.duration && ` • ${formatDuration(playlist.duration)}`}
          </p>
          <div className="relative">
            <button
              onClick={handleMenuToggle}
              className="p-1 rounded-lg text-violet-300/50 hover:text-tx-hover hover:bg-violet-950/30 transition-all opacity-0 group-hover:opacity-100"
              aria-label="More options"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
            <CardMenu isOpen={showMenu} onClose={() => setShowMenu(false)}>
              <button
                onClick={(e) => { e.stopPropagation(); handlePlay(); setShowMenu(false); }}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
              >
                <Play className="size-3.5" />
                Play
              </button>
              {onAddToQueue && (
                <button
                  onClick={handleAddToQueue}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Music2 className="size-3.5" />
                  Add to Queue
                </button>
              )}
              <div className="border-t border-violet-500/20 my-1" />
              <button
                onClick={handleLike}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
              >
                <Heart className={`size-3.5 ${isLiked ? "fill-emerald-400 text-emerald-400" : ""}`} />
                {isLiked ? "Unlike" : "Like"}
              </button>
              {onShare && (
                <button
                  onClick={handleShare}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Share2 className="size-3.5" />
                  Share
                </button>
              )}
              {onDuplicate && (
                <button
                  onClick={handleDuplicate}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Copy className="size-3.5" />
                  Duplicate
                </button>
              )}
            </CardMenu>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function PlaylistCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#111A32] border border-[#263451] mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#111A32] to-[#17213B] animate-pulse" />
      </div>
      <div className="h-4 bg-[#111A32] rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#111A32]/70 rounded animate-pulse w-1/2" />
    </div>
  );
}
