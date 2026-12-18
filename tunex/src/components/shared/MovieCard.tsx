"use client";

import { motion } from "framer-motion";
import { Play, Heart, MoreHorizontal, Calendar, Music2, Share2 } from "lucide-react";
import { useState, useCallback } from "react";
import { CardBadge } from "./CardBadge";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { MediaImage } from "@/components/media";

export interface Movie {
  id: string;
  title: string;
  release_year?: number;
  poster_url?: string;
  song_count?: number;
  popular_song?: string;
  popular_song_title?: string;
  has_videos?: boolean;
  genre?: string;
  director?: string;
}

interface MovieCardProps {
  movie: Movie;
  index?: number;
  onPlay?: (movie: Movie) => void;
  onToggleLike?: (movieId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
  onAddToQueue?: (movie: Movie) => void;
  onShare?: (movie: Movie) => void;
  showQuickActions?: boolean;
}

export function MovieCard({
  movie,
  index = 0,
  onPlay,
  onToggleLike,
  isLoading = false,
  onAddToQueue,
  onShare,
  showQuickActions = true,
  isLiked = false,
}: MovieCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const handlePlay = useCallback(() => {
    onPlay?.(movie);
  }, [movie, onPlay]);

  const handleLike = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleLike?.(movie.id);
  }, [movie.id, onToggleLike]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu((prev) => !prev);
  }, []);

  const handleAddToQueue = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToQueue?.(movie);
    setShowMenu(false);
  }, [movie, onAddToQueue]);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(movie);
    setShowMenu(false);
  }, [movie, onShare]);

  if (isLoading) {
    return (
      <div className="group">
        <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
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
      className="group relative"
    >
      <div
        className="relative aspect-[2/3] rounded-2xl overflow-hidden mb-3 cursor-pointer border border-transparent hover:border-violet-500/20 transition-all duration-300"
        onClick={handlePlay}
      >
        <MediaImage
          src={movie.poster_url}
          alt={movie.title}
          aspectRatio="portrait"
          fallbackType="movie"
          priority={index < 6}
          className={`transition-all duration-500 group-hover:scale-105 ${
            imageLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setImageLoaded(true)}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2">
          <CardBadge variant="new">MOVIE</CardBadge>
        </div>

        <div className="absolute top-2 right-2 flex flex-col gap-1">
          {movie.has_videos && (
            <CardBadge variant="video">VIDEOS</CardBadge>
          )}
        </div>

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
              className={`size-10 ${isLiked ? "bg-purple-500/90 text-tx-primary shadow-lg shadow-purple-500/30" : "bg-black/40 text-tx-primary hover:bg-black/60"}`}
            />
          </div>
        )}

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shadow-[0_0_30px_rgba(168,85,247,0.15)]" />
      </div>

      <div className="px-0.5">
        <h3
          className="font-display truncate text-sm font-semibold tracking-tight text-tx-heading group-hover:text-cyan-300 transition-colors"
        >
          {movie.title}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          {movie.release_year && (
            <p
              className="font-mono text-numeric text-xs text-cyan-300/60 flex items-center gap-1"
            >
              <Calendar className="size-3 text-cyan-400" />
              {movie.release_year}
            </p>
          )}
          {movie.genre && (
            <p
              className="font-display text-eyebrow text-[9px] text-cyan-400/60"
            >
              {movie.genre}
            </p>
          )}
        </div>
        {movie.director && (
          <p className="font-sans truncate text-[11px] text-tx-secondary/80 mt-0.5">
            Dir. {movie.director}
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <p className="font-mono text-numeric text-[11px] text-tx-metadata">
            {movie.song_count || 0} tracks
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
                Play Movie Songs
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
                <Heart className={`size-3.5 ${isLiked ? "fill-purple-400 text-purple-400" : ""}`} />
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
            </CardMenu>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function MovieCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
      </div>
      <div className="h-4 bg-[#0f021a]/30 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/20 rounded animate-pulse w-1/2" />
    </div>
  );
}
