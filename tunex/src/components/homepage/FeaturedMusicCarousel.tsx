"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Pause, Sparkles, Volume2 } from "lucide-react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface CarouselSong {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  cover_url?: string;
  audio_url?: string;
  duration?: number;
  genre?: string;
  plays?: number;
  artists?: Array<{ id: string; name: string; slug: string }>;
  [key: string]: unknown;
}

interface FeaturedMusicCarouselProps {
  songs: CarouselSong[];
  title?: string;
  subtitle?: string;
}

export function FeaturedMusicCarousel({
  songs,
  title = "Spotlight Releases",
  subtitle = "Handpicked tracks trending across the TuneX universe",
}: FeaturedMusicCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const { playSong } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlayerPlaying = usePlayerStore((state) => state.isPlaying);

  const checkScroll = useCallback(() => {
    if (!containerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  }, []);

  useEffect(() => {
    checkScroll();
    const node = containerRef.current;
    if (node) {
      node.addEventListener("scroll", checkScroll, { passive: true });
      return () => node.removeEventListener("scroll", checkScroll);
    }
  }, [checkScroll, songs]);

  const scrollByAmount = (direction: "left" | "right") => {
    if (!containerRef.current) return;
    const scrollAmount = containerRef.current.clientWidth * 0.75;
    containerRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  };

  const handlePlaySong = (song: CarouselSong, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    playSong(playerSong);
  };

  if (!songs || songs.length === 0) return null;

  return (
    <section className="relative mb-12">
      {/* Header with Title and Scroll Controls */}
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="size-4 text-cyan-400" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-violet-300/60 font-normal">
              {subtitle}
            </p>
          )}
        </div>

        {/* Carousel Arrow Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => scrollByAmount("left")}
            disabled={!canScrollLeft}
            aria-label="Scroll left"
            className={cn(
              "grid size-9 place-items-center rounded-xl border border-violet-500/20 bg-[#070517] text-violet-200 transition-all",
              canScrollLeft
                ? "hover:bg-violet-500/20 hover:text-cyan-300 hover:border-cyan-500/30 active:scale-95 shadow-[0_0_15px_rgba(139,92,246,0.15)]"
                : "opacity-35 cursor-not-allowed"
            )}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            onClick={() => scrollByAmount("right")}
            disabled={!canScrollRight}
            aria-label="Scroll right"
            className={cn(
              "grid size-9 place-items-center rounded-xl border border-violet-500/20 bg-[#070517] text-violet-200 transition-all",
              canScrollRight
                ? "hover:bg-violet-500/20 hover:text-cyan-300 hover:border-cyan-500/30 active:scale-95 shadow-[0_0_15px_rgba(139,92,246,0.15)]"
                : "opacity-35 cursor-not-allowed"
            )}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Carousel Track */}
      <div
        ref={containerRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto pb-3 pt-1 scrollbar-hidden snap-x snap-mandatory scroll-smooth"
        tabIndex={0}
        role="region"
        aria-label="Featured music carousel"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") scrollByAmount("left");
          if (e.key === "ArrowRight") scrollByAmount("right");
        }}
      >
        {songs.map((song, index) => {
          const isCurrentlyPlaying =
            currentSong?.id === song.id && isPlayerPlaying;
          const artistName =
            song.artists?.[0]?.name || song.artist || "Unknown Artist";
          const artistHref = song.artists?.[0]?.slug
            ? `/artists/${song.artists[0].slug}`
            : song.artist_id
              ? `/artists/${song.artist_id}`
              : "/artists";

          return (
            <div
              key={song.id || index}
              className="snap-start shrink-0 w-[210px] sm:w-[240px] md:w-[260px] group select-none"
            >
              <div className="relative rounded-[22px] border border-violet-500/15 bg-gradient-to-b from-white/[0.04] to-transparent p-3 backdrop-blur-xl transition-all duration-300 hover:border-violet-500/35 hover:bg-white/[0.06] hover:shadow-[0_12px_35px_rgba(139,92,246,0.2)]">
                {/* Artwork */}
                <div className="relative aspect-square rounded-[18px] overflow-hidden bg-[#17152e] mb-3.5">
                  {song.cover_url ? (
                    <SafeImage
                      src={song.cover_url}
                      alt={song.title}
                      fill
                      className={`object-cover transition-transform duration-500 ${
                        shouldReduceMotion ? "" : "group-hover:scale-105"
                      }`}
                      sizes="(max-width: 640px) 210px, (max-width: 768px) 240px, 260px"
                    />
                  ) : (
                    <div className="size-full flex items-center justify-center bg-gradient-to-br from-violet-900/40 via-indigo-900/30 to-cyan-900/40">
                      <span className="text-3xl text-cyan-400/40">♫</span>
                    </div>
                  )}

                  {/* Dark gradient shadow */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity" />

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                    {song.genre ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#111A32]/80 text-cyan-300 border border-cyan-500/25 backdrop-blur-md">
                        {song.genre}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#111A32]/80 text-violet-300 border border-violet-500/25 backdrop-blur-md">
                        TuneX
                      </span>
                    )}

                    {song.duration ? (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-black/60 text-violet-200/90 backdrop-blur-md">
                        {formatDuration(song.duration)}
                      </span>
                    ) : null}
                  </div>

                  {/* Hover / Active Play Button */}
                  <div
                    className={cn(
                      "absolute inset-0 flex items-center justify-center transition-all duration-300",
                      isCurrentlyPlaying
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                    )}
                  >
                    <motion.button
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={(e) => handlePlaySong(song, e)}
                      aria-label={isCurrentlyPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                      className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-tx-primary shadow-[0_0_25px_rgba(139,92,246,0.6)] backdrop-blur-md"
                    >
                      {isCurrentlyPlaying ? (
                        <Pause className="size-5 fill-current" />
                      ) : (
                        <Play className="size-5 fill-current ml-0.5" />
                      )}
                    </motion.button>
                  </div>

                  {/* Now Playing Glow Ring */}
                  {isCurrentlyPlaying && (
                    <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 backdrop-blur-md">
                      <Volume2 className="size-3 text-cyan-300 animate-pulse" />
                      <span className="text-[9px] font-bold text-cyan-200">PLAYING</span>
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div>
                  <h3
                    title={song.title}
                    className="truncate text-sm font-semibold text-tx-heading group-hover:text-cyan-200 transition-colors"
                  >
                    {song.title}
                  </h3>
                  <Link
                    href={artistHref}
                    onClick={(e) => e.stopPropagation()}
                    className="truncate block text-xs text-violet-300/60 hover:text-cyan-300 transition-colors mt-0.5"
                  >
                    {artistName}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
