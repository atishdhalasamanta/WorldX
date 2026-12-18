"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Play, Pause, Volume2, Music2, ListPlus, Heart } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { formatDuration } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Song } from "@/components/shared/SongCard";

interface TrendingSectionProps {
  songs: Song[];
  viewAllHref?: string;
}

export function TrendingSection({ songs }: TrendingSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSong, addToQueue } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const { isLiked, toggleLike } = useLikedSongs();

  const handlePlaySong = (song: Song, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    void playSong(playerSong);
  };

  const handleAddToQueue = (song: Song, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    if (addToQueue(playerSong, { isManual: true })) {
      toast.success(`Added "${song.title}" to queue`);
    }
  };

  const handleToggleLike = (song: Song, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleLike(song.id);
  };

  if (!songs || songs.length === 0) {
    return (
      <div className="rounded-[24px] border border-[#263451] bg-[#111A32] p-8 text-center">
        <Music2 className="size-8 mx-auto text-[#8291AA] mb-2" />
        <p className="text-sm text-[#B8C4D9] font-medium">No trending songs found right now.</p>
        <p className="text-xs text-[#8291AA] mt-1">Check back soon for the latest trending tracks.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
        {songs.slice(0, 9).map((song, index) => {
          const isCurrent = Boolean(currentSong?.id === song.id && isPlaying);
          const favorited = isLiked(song.id);
          const artistName =
            (song as { artists?: Array<{ name: string }> }).artists?.[0]?.name ||
            song.artist ||
            "Unknown Artist";
          const artistSlug = (song as { artists?: Array<{ slug: string }> }).artists?.[0]?.slug;
          const artistHref = artistSlug
            ? `/artists/${artistSlug}`
            : (song as { artist_id?: string }).artist_id
              ? `/artists/${(song as { artist_id?: string }).artist_id}`
              : "/artists";

          return (
            <motion.div
              key={song.id}
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
              whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              onClick={(e) => handlePlaySong(song, e)}
              className={cn(
                "group relative flex items-center gap-3 rounded-[20px] p-2.5 transition-all duration-300 cursor-pointer border select-none overflow-hidden",
                isCurrent
                  ? "border-[#06B6D4]/60 bg-gradient-to-r from-[#17213B] to-[#111A32] shadow-[0_0_25px_rgba(6,182,212,0.22)]"
                  : "border-[#263451] bg-[#111A32]/80 hover:bg-[#17213B] hover:border-[#6366F1]/50 hover:shadow-[0_8px_30px_rgba(99,102,241,0.18)]"
              )}
            >
              {/* Cyber Rank Indicator */}
              <div className="w-7 text-center shrink-0">
                <span
                  className={cn(
                    "font-mono text-numeric text-xs font-black",
                    index === 0
                      ? "text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]"
                      : index === 1
                        ? "text-slate-200 drop-shadow-[0_0_8px_rgba(167,139,250,0.5)]"
                        : index === 2
                          ? "text-[#06B6D4] drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                          : "text-[#8291AA]"
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              {/* Cover Artwork (54x54) with Equalizer & Hover Play */}
              <div className="relative size-13 sm:size-14 shrink-0 rounded-xl overflow-hidden bg-[#111A32] border border-[#263451]">
                {song.cover_url ? (
                  <SafeImage
                    src={song.cover_url}
                    alt={song.title}
                    fill
                    className={`object-cover transition-transform duration-500 ${
                      shouldReduceMotion ? "" : "group-hover:scale-110"
                    }`}
                    sizes="56px"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center bg-violet-950/40">
                    <Music2 className="size-5 text-violet-400/40" />
                  </div>
                )}

                {/* Animated Equalizer when Playing */}
                {isCurrent && (
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center gap-0.5 z-10">
                    {[10, 16, 8, 14].map((h, i) => (
                      <motion.div
                        key={i}
                        className="w-1 bg-cyan-300 rounded-full shadow-[0_0_6px_#06b6d4]"
                        animate={{
                          height: shouldReduceMotion ? [6, 12, 6] : [4, h, 6, h * 0.7, 4],
                        }}
                        transition={{
                          duration: 0.8,
                          repeat: Infinity,
                          delay: i * 0.15,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Play Button Overlay (when not playing) */}
                {!isCurrent && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="size-4 text-cyan-200 fill-current ml-0.5" />
                  </div>
                )}
              </div>

              {/* Title & Artist Info */}
              <div className="min-w-0 flex-1 pr-1">
                <div className="flex items-center gap-1.5">
                  <h3
                    title={song.title}
                    className={cn(
                      "font-display truncate text-xs sm:text-sm font-semibold tracking-tight transition-colors",
                      isCurrent ? "text-[#06B6D4]" : "text-[#F8FAFC] group-hover:text-[#06B6D4]"
                    )}
                  >
                    {song.title}
                  </h3>
                  {isCurrent && (
                    <Volume2 className="size-3 text-[#06B6D4] shrink-0 animate-pulse" />
                  )}
                </div>

                <div className="flex items-center gap-2 mt-0.5 text-xs text-[#8291AA] font-sans">
                  <Link
                    href={artistHref}
                    onClick={(e) => e.stopPropagation()}
                    className="truncate hover:text-[#06B6D4] transition-colors font-medium max-w-[140px]"
                  >
                    {artistName}
                  </Link>
                  {song.duration ? (
                    <>
                      <span className="text-[#263451]">•</span>
                      <span className="font-mono text-numeric text-[11px] shrink-0 text-[#06B6D4]/70">
                        {formatDuration(song.duration)}
                      </span>
                    </>
                  ) : null}
                  {song.plays ? (
                    <>
                      <span className="text-[#263451] hidden sm:inline">•</span>
                      <span className="font-mono text-numeric text-[11px] shrink-0 text-[#8291AA] hidden sm:inline">
                        {Number(song.plays).toLocaleString()} plays
                      </span>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Quick Hover Actions (Like, Queue, Play) */}
              <div className="shrink-0 flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => handleToggleLike(song, e)}
                      aria-label={favorited ? "Unlike track" : "Like track"}
                      className={cn(
                        "grid size-7.5 place-items-center rounded-lg transition-all",
                        favorited
                          ? "text-rose-400 bg-rose-500/15"
                          : "opacity-0 group-hover:opacity-100 text-violet-400/60 hover:text-rose-400 hover:bg-rose-500/10"
                      )}
                    >
                      <Heart className={cn("size-3.5", favorited && "fill-rose-400")} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-[#17152e] text-cyan-200 border-violet-500/30 text-xs">
                    {favorited ? "Liked" : "Like Song"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => handleAddToQueue(song, e)}
                      aria-label="Add to Queue"
                      className="opacity-0 group-hover:opacity-100 grid size-7.5 place-items-center rounded-lg text-violet-400/60 hover:text-cyan-300 hover:bg-violet-500/15 transition-all"
                    >
                      <ListPlus className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-[#17152e] text-cyan-200 border-violet-500/30 text-xs">
                    Add to Queue
                  </TooltipContent>
                </Tooltip>

                <button
                  type="button"
                  onClick={(e) => handlePlaySong(song, e)}
                  aria-label={isCurrent ? `Pause ${song.title}` : `Play ${song.title}`}
                  className={cn(
                    "grid size-8 place-items-center rounded-full transition-all",
                    isCurrent
                      ? "bg-cyan-500/25 text-cyan-300 border border-cyan-400/40"
                      : "text-violet-400/40 group-hover:text-cyan-300 group-hover:bg-violet-500/15"
                  )}
                >
                  {isCurrent ? (
                    <Pause className="size-3.5 fill-current" />
                  ) : (
                    <Play className="size-3.5 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
