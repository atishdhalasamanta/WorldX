"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Play, Pause, Volume2, Music2, Sparkles, ListPlus } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Song } from "@/types";

interface QuickPicksProps {
  songs: Song[];
  title?: string;
  subtitle?: string;
}

export function QuickPicks({
  songs,
  title = "Quick Picks",
  subtitle = "Instant soundscapes crafted for your current session",
}: QuickPicksProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSong, addToQueue } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  const displaySongs = (songs || []).slice(0, 8);

  if (displaySongs.length === 0) return null;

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

  return (
    <section className="w-full">
      <div className="flex items-end justify-between mb-4 sm:mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="size-4 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-[#8291AA] font-normal">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* 2-row compact horizontal music tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {displaySongs.map((song, index) => {
          const isCurrent = Boolean(currentSong?.id === song.id && isPlaying);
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
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 12 }}
              whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.03 }}
              onClick={(e) => handlePlaySong(song, e)}
              className={cn(
                "group relative flex items-center gap-3 rounded-2xl p-2.5 transition-all duration-200 cursor-pointer border select-none overflow-hidden",
                isCurrent
                  ? "border-[#06B6D4]/60 bg-gradient-to-r from-[#17213B] to-[#111A32] shadow-[0_0_20px_rgba(6,182,212,0.25)]"
                  : "border-[#263451] bg-[#111A32]/80 hover:bg-[#17213B] hover:border-[#6366F1]/50 hover:shadow-[0_4px_25px_rgba(99,102,241,0.15)]"
              )}
            >
              {/* Cover Artwork (52x52) with Equalizer Overlay */}
              <div className="relative size-13 shrink-0 rounded-xl overflow-hidden bg-[#111A32] border border-[#263451]">
                {song.cover_url ? (
                  <SafeImage
                    src={song.cover_url}
                    alt={song.title}
                    fill
                    className={`object-cover transition-transform duration-500 ${
                      shouldReduceMotion ? "" : "group-hover:scale-105"
                    }`}
                    sizes="52px"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center bg-[#17213B]">
                    <Music2 className="size-5 text-[#8291AA]" />
                  </div>
                )}

                {/* Animated Mini-Equalizer inside artwork when currently playing */}
                {isCurrent && (
                  <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] flex items-center justify-center gap-0.5 z-10">
                    {[12, 18, 10, 16].map((h, i) => (
                      <motion.div
                        key={i}
                        className="w-1 bg-[#06B6D4] rounded-full shadow-[0_0_6px_#06b6d4]"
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

                {/* Hover Play Button Overlay (when not playing) */}
                {!isCurrent && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="size-4 text-[#06B6D4] fill-current ml-0.5" />
                  </div>
                )}
              </div>

              {/* Title & Artist */}
              <div className="min-w-0 flex-1 pr-1">
                <div className="flex items-center gap-1.5">
                  <p
                    title={song.title}
                    className={cn(
                      "font-display truncate text-xs sm:text-sm font-semibold tracking-tight transition-colors",
                      isCurrent ? "text-[#06B6D4]" : "text-[#F8FAFC] group-hover:text-[#06B6D4]"
                    )}
                  >
                    {song.title}
                  </p>
                  {isCurrent && (
                    <Volume2 className="size-3 text-[#06B6D4] shrink-0 animate-pulse" />
                  )}
                </div>

                <Link
                  href={artistHref}
                  onClick={(e) => e.stopPropagation()}
                  className="font-sans text-[11px] text-[#8291AA] hover:text-[#06B6D4] transition-colors truncate block mt-0.5"
                >
                  {artistName}
                </Link>
              </div>

              {/* Quick Actions (Add to queue + Play/Pause Pill) */}
              <div className="shrink-0 flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => handleAddToQueue(song, e)}
                      aria-label="Add to Queue"
                      className="opacity-0 group-hover:opacity-100 grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B] transition-all"
                    >
                      <ListPlus className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs">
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
                      ? "bg-[#06B6D4]/20 text-[#06B6D4] border border-[#06B6D4]/40 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                      : "text-[#8291AA] group-hover:text-[#06B6D4] group-hover:bg-[#17213B]"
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
    </section>
  );
}
