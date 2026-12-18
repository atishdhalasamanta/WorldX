"use client";

import { motion } from "framer-motion";
import { Play, Video, Heart, MoreHorizontal, Clock, Music2, Radio, Share2, Flag, ListMusic } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { useState, useCallback } from "react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { CardBadge } from "./CardBadge";
import { FavoriteButton } from "./FavoriteButton";
import { PlayButton } from "./PlayButton";
import { CardMenu } from "./CardMenu";
import { formatDuration } from "@/lib/utils";

export interface VideoSong {
  id: string;
  title: string;
  artist: string;
  video_thumbnail?: string;
  video_url: string;
  video_public_id?: string;
  duration?: number;
  plays: number;
  artist_id?: string;
  album?: string;
  has_lyrics?: boolean;
  video_duration?: number;
}

interface VideoCardProps {
  video: VideoSong;
  index?: number;
  onPlay?: (video: VideoSong) => void;
  onToggleLike?: (videoId: string) => void;
  isLiked?: boolean;
  isLoading?: boolean;
  onAddToQueue?: (video: VideoSong) => void;
  onShare?: (video: VideoSong) => void;
  onWatchVideo?: (video: VideoSong) => void;
  onStartRadio?: (video: VideoSong) => void;
  onAddToPlaylist?: (video: VideoSong) => void;
  onReport?: (video: VideoSong) => void;
  showQuickActions?: boolean;
}

export function VideoCard({
  video,
  index = 0,
  onPlay,
  onToggleLike,
  isLoading = false,
  onAddToQueue,
  onShare,
  onWatchVideo,
  onStartRadio,
  onAddToPlaylist,
  onReport,
  showQuickActions = true,
  isLiked = false,
}: VideoCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const { playSong: requestPlaySong } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);

  const isPlayingNow = !!(currentSong && isPlaying && String(currentSong.id) === String(video.id));

  const formatPlays = (plays: number) => {
    if (plays >= 1000000) return `${(plays / 1000000).toFixed(1)}M`;
    if (plays >= 1000) return `${(plays / 1000).toFixed(1)}K`;
    return plays.toString();
  };

  const handlePlay = useCallback(() => {
    if (onPlay) {
      onPlay(video);
    } else {
      void requestPlaySong(
        {
          id: video.id,
          title: video.title,
          artist: video.artist,
          image: video.video_thumbnail || "/covers/default.png",
          audio: "",
          album: video.album,
          videoUrl: video.video_url,
          videoPublicId: video.video_public_id,
          videoThumbnail: video.video_thumbnail,
          hasVideo: true,
          videoDuration: video.video_duration || video.duration,
          hasLyrics: video.has_lyrics,
          plays: video.plays,
        },
        { openFullScreen: true, startInVideoMode: true }
      );
    }
  }, [video, onPlay, requestPlaySong]);

  const handleLike = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleLike?.(video.id);
  }, [video.id, onToggleLike]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu((prev) => !prev);
  }, []);

  const handleAddToQueue = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToQueue?.(video);
    setShowMenu(false);
  }, [video, onAddToQueue]);

  const handleShare = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onShare?.(video);
    setShowMenu(false);
  }, [video, onShare]);

  const handleWatchVideo = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onWatchVideo?.(video);
    setShowMenu(false);
  }, [video, onWatchVideo]);

  const handleStartRadio = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onStartRadio?.(video);
    setShowMenu(false);
  }, [video, onStartRadio]);

  const handleAddToPlaylist = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToPlaylist?.(video);
    setShowMenu(false);
  }, [video, onAddToPlaylist]);

  const handleReport = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onReport?.(video);
    setShowMenu(false);
  }, [video, onReport]);

  const progress = isPlayingNow && duration > 0 ? (currentTime / duration) * 100 : 0;

  if (isLoading) {
    return (
      <div className="group">
        <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#0f021a]/50 mb-3">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
          <div className="absolute bottom-3 left-3 right-3">
            <div className="h-3 bg-[#0f021a]/50 rounded animate-pulse mb-2" />
            <div className="h-2 bg-[#0f021a]/30 rounded animate-pulse w-2/3" />
          </div>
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
        className={`relative aspect-video rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3 cursor-pointer transition-all duration-300 ${
          isPlayingNow
            ? "border-2 border-violet-500 shadow-[0_0_30px_rgba(124, 56, 237,0.4)]"
            : "border border-transparent hover:border-violet-500/20"
        }`}
        onClick={handlePlay}
      >
        {video.video_thumbnail ? (
          <SafeImage
            src={video.video_thumbnail}
            alt={video.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-all duration-500 ${
              isPlayingNow ? "scale-110" : "group-hover:scale-105"
            } ${imageLoaded ? "opacity-100" : "opacity-0"}`}
            onLoad={() => setImageLoaded(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-cyan-600/20 to-violet-800/20 flex items-center justify-center">
            <Video className="w-12 h-12 text-violet-400/40" />
          </div>
        )}

        {!imageLoaded && video.video_thumbnail && (
          <div className="absolute inset-0 bg-[#0f021a]/50 animate-pulse" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-2 left-2">
          <CardBadge variant="video">VIDEO</CardBadge>
        </div>

        {video.duration && (
          <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/60 text-tx-metadata text-[10px] font-medium backdrop-blur-sm flex items-center gap-1">
            <Clock className="size-3" />
            {formatDuration(video.duration)}
          </div>
        )}

        {isPlayingNow && (
          <div className="absolute bottom-2 left-2 flex items-center gap-0.5 z-10">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="w-1 bg-violet-500 rounded-full"
                animate={{
                  height: isPlaying ? [8, 16, 8, 12, 8] : 8,
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.1,
                }}
              />
            ))}
          </div>
        )}

        {isPlayingNow && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-violet-950/30 z-10">
            <motion.div
              className="h-full bg-violet-500"
              style={{ width: `${progress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        )}

        {showQuickActions && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 hidden sm:flex">
            <PlayButton
              isPlaying={isPlayingNow}
              onClick={handlePlay}
              showEqualizer={isPlayingNow}
              size={48}
            />
            <FavoriteButton
              isFavorited={isLiked}
              onToggle={() => {}}
              size={16}
              className={`size-10 ${isLiked ? "bg-violet-500/90 text-tx-primary shadow-lg shadow-violet-500/30" : "bg-black/40 text-tx-primary hover:bg-black/60"}`}
            />
            {onAddToQueue && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddToQueue(e);
                }}
                className="grid size-10 place-items-center rounded-full bg-black/40 text-tx-primary backdrop-blur-xl transition-all hover:bg-black/60"
                aria-label="Add to queue"
              >
                <ListMusic className="size-4" />
              </motion.button>
            )}
          </div>
        )}

        <div className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${
          isPlayingNow
            ? "shadow-[0_0_40px_rgba(124, 56, 237,0.3)] opacity-100"
            : "shadow-[0_0_30px_rgba(124, 56, 237,0.15)] opacity-0 group-hover:opacity-100"
        }`} />
      </div>

      <div className="px-0.5">
        <h3 className={`font-display truncate text-sm font-semibold tracking-tight transition-colors ${
          isPlayingNow ? "text-cyan-300" : "text-tx-heading group-hover:text-tx-hover"
        }`}>
          {video.title}
        </h3>
        <p className="font-sans truncate text-xs text-tx-secondary/80 group-hover:text-tx-hover transition-colors mt-0.5">
          {video.artist}
        </p>
        {video.album && (
          <p className="font-display text-eyebrow text-[9px] text-cyan-400/60 truncate mt-0.5">
            {video.album}
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <p className="font-mono text-numeric text-[11px] text-tx-metadata">
            {formatPlays(video.plays)} plays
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
                Play Now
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
              {onStartRadio && (
                <button
                  onClick={handleStartRadio}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Radio className="size-3.5" />
                  Start Radio
                </button>
              )}
              <div className="border-t border-violet-500/20 my-1" />
              <button
                onClick={handleLike}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
              >
                <Heart className={`size-3.5 ${isLiked ? "fill-violet-400 text-violet-400" : ""}`} />
                {isLiked ? "Unlike" : "Like"}
              </button>
              {onAddToPlaylist && (
                <button
                  onClick={handleAddToPlaylist}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <ListMusic className="size-3.5" />
                  Add to Playlist
                </button>
              )}
              {onWatchVideo && (
                <button
                  onClick={handleWatchVideo}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Video className="size-3.5" />
                  Watch Video
                </button>
              )}
              {onShare && (
                <button
                  onClick={handleShare}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-tx-primary hover:bg-violet-950/30 transition-colors"
                >
                  <Share2 className="size-3.5" />
                  Share
                </button>
              )}
              {onReport && (
                <button
                  onClick={handleReport}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-violet-300/70 hover:bg-violet-950/30 transition-colors"
                >
                  <Flag className="size-3.5" />
                  Report
                </button>
              )}
            </CardMenu>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="group">
      <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#0f021a]/30 mb-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f021a]/80 to-violet-950/80 animate-pulse" />
        <div className="absolute bottom-3 left-3 right-3 space-y-2">
          <div className="h-3 bg-[#0f021a]/30 rounded animate-pulse" />
          <div className="h-2 bg-[#0f021a]/20 rounded animate-pulse w-2/3" />
        </div>
      </div>
      <div className="h-4 bg-[#0f021a]/30 rounded animate-pulse mb-1.5 w-3/4" />
      <div className="h-3 bg-[#0f021a]/20 rounded animate-pulse w-1/2" />
    </div>
  );
}
