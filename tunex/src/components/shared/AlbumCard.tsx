"use client";

import { motion } from "framer-motion";
import { Play, Heart, MoreHorizontal, Music2, Share2, Shuffle, ListMusic } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { CardBadge } from "./CardBadge";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { MediaImage } from "@/components/media";
import { formatDuration } from "@/lib/utils";

export interface Album {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  cover_url?: string;
  release_year?: number;
  song_count?: number;
  duration?: number;
  genre?: string;
}

interface AlbumCardProps {
  album: Album;
  index?: number;
  onPlay?: (album: Album) => void;
  onToggleLike?: (albumId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
  onAddToQueue?: (album: Album) => void;
  onShare?: (album: Album) => void;
  onAddToPlaylist?: (album: Album) => void;
  onShuffle?: (album: Album) => void;
  showQuickActions?: boolean;
}

export function AlbumCard({
  album,
  index = 0,
  onPlay,
  onToggleLike,
  isLiked = false,
  isLoading = false,
  onAddToQueue,
  onShare,
  onAddToPlaylist,
  onShuffle,
  showQuickActions = true,
}: AlbumCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [localLiked, setLocalLiked] = useState(isLiked);

  useEffect(() => {
    queueMicrotask(() => {
      setLocalLiked(isLiked);
    });
  }, [isLiked]);

  const handlePlay = useCallback(() => {
    onPlay?.(album);
  }, [album, onPlay]);

  const handleLike = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setLocalLiked((prev) => !prev);
    onToggleLike?.(album.id);
  }, [album.id, onToggleLike]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu((prev) => !prev);
  }, []);

  const handleAddToQueue = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToQueue?.(album);
    setShowMenu(false);
  }, [album, onAddToQueue]);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(album);
    setShowMenu(false);
  }, [album, onShare]);

  const handleAddToPlaylist = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToPlaylist?.(album);
    setShowMenu(false);
  }, [album, onAddToPlaylist]);

  const handleShuffle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShuffle?.(album);
    setShowMenu(false);
  }, [album, onShuffle]);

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
    >
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-[#111A32] mb-3 cursor-pointer border border-[#263451] hover:border-[#6366F1]/50 transition-all duration-300"
        onClick={handlePlay}
      >
        <MediaImage
          src={album.cover_url}
          alt={album.title}
          aspectRatio="square"
          fallbackType="album"
          priority={index < 6}
          className={`transition-all duration-500 group-hover:scale-105 ${
            imageLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setImageLoaded(true)}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2">
          <CardBadge variant="new">ALBUM</CardBadge>
        </div>

        {album.release_year && (
          <div className="absolute top-2 right-2">
            <CardBadge variant="trending">{album.release_year}</CardBadge>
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
              isFavorited={localLiked}
              onToggle={() => {}}
              size={16}
              className={`size-10 ${localLiked ? "bg-cyan-500/90 text-tx-primary shadow-lg shadow-cyan-500/30" : "bg-black/40 text-tx-primary hover:bg-black/60"}`}
            />
          </div>
        )}

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shadow-[0_0_30px_(rgba(10,218,219),0.15)]" />
      </div>

      <div className="px-0.5">
        <h3 className="font-display truncate text-sm font-semibold tracking-tight text-tx-heading group-hover:text-tx-hover transition-colors">
          {album.title}
        </h3>
        <p className="font-sans truncate text-xs text-tx-secondary/80 group-hover:text-tx-hover transition-colors mt-0.5">
          {album.artist}
        </p>
        {album.genre && (
          <p className="font-display text-eyebrow text-[9px] text-cyan-400/60 truncate mt-0.5">
            {album.genre}
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <p className="font-mono text-numeric text-[11px] text-tx-metadata">
            {album.song_count || 0} tracks
            {album.duration && ` • ${formatDuration(album.duration)}`}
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
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-metadata hover:bg-violet-950/30 transition-colors"
              >
                <Play className="size-3.5" />
                Play Album
              </button>
              {onShuffle && (
                <button
                  onClick={handleShuffle}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-metadata hover:bg-violet-950/30 transition-colors"
                >
                  <Shuffle className="size-3.5" />
                  Shuffle
                </button>
              )}
              {onAddToQueue && (
                <button
                  onClick={handleAddToQueue}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Music2 className="size-3.5" />
                  Add to Queue
                </button>
              )}
              {onAddToPlaylist && (
                <button
                  onClick={handleAddToPlaylist}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <ListMusic className="size-3.5" />
                  Add to Playlist
                </button>
              )}
              <div className="border-t border-violet-500/20 my-1" />
              <button
                onClick={handleLike}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
              >
                <Heart className={`size-3.5 ${localLiked ? "fill-cyan-400 text-cyan-400" : ""}`} />
                {localLiked ? "Unlike" : "Like"}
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

export function AlbumCardSkeleton() {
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

