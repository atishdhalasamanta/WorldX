"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Play,
  Pause,
  Compass,
  Music2,
  Volume2,
  ArrowUpRight,
  ListPlus,
  Radio,
  Heart,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useCallback, useState, useEffect, useMemo } from "react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { formatDuration } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";

interface Banner {
  id: string | number;
  title?: string;
  description?: string;
  image_url?: string;
  link_url?: string;
  link_text?: string;
}

export interface HeroFeaturedSong {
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

interface HeroSectionProps {
  banners?: Banner[];
  featuredSong?: HeroFeaturedSong | null;
  featuredSongs?: HeroFeaturedSong[];
}

function AudioFrequencyVisualizer({ isPlaying = false }: { isPlaying?: boolean }) {
  const bars = 14;
  const shouldReduceMotion = useReducedMotion();
  const barHeights = [4, 9, 15, 22, 16, 26, 18, 24, 14, 20, 12, 17, 8, 5];

  return (
    <div className="flex items-end gap-1 h-6 px-3 py-1 rounded-full bg-[#111A32]/80 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.2)] backdrop-blur-md">
      {Array.from({ length: bars }).map((_, i) => {
        const targetHeight = barHeights[i] ?? 14;
        return (
          <motion.div
            key={i}
            className="w-1 rounded-full bg-gradient-to-t from-violet-500 via-indigo-400 to-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.5)]"
            animate={
              shouldReduceMotion
                ? { height: targetHeight }
                : isPlaying
                  ? {
                      height: [
                        4,
                        targetHeight,
                        Math.max(5, targetHeight * 0.4),
                        targetHeight * 0.85,
                        4,
                      ],
                    }
                  : { height: [3, 6, 3] }
            }
            transition={{
              duration: isPlaying ? 0.95 : 2.5,
              repeat: Infinity,
              delay: i * 0.08,
              ease: "easeInOut",
            }}
          />
        );
      })}
    </div>
  );
}

export function HeroSection({ banners = [], featuredSong, featuredSongs = [] }: HeroSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSong, addToQueue, startTuneXFlow } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlayerPlaying = usePlayerStore((state) => state.isPlaying);
  const { isLiked, toggleLike } = useLikedSongs();
  const [imageError, setImageError] = useState(false);

  // Combine featured songs list for carousel
  const carouselItems = useMemo(() => {
    if (featuredSongs && featuredSongs.length > 0) {
      return featuredSongs.slice(0, 5);
    }
    if (featuredSong) {
      return [featuredSong];
    }
    return [];
  }, [featuredSongs, featuredSong]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Active slide item
  const activeSong = carouselItems[currentIndex] || featuredSong || null;

  // Auto rotation every 7 seconds, pauses on mouse hover
  useEffect(() => {
    if (carouselItems.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % carouselItems.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [carouselItems.length, isPaused]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? carouselItems.length - 1 : prev - 1));
  }, [carouselItems.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % carouselItems.length);
  }, [carouselItems.length]);

  const isCurrentPlaying = Boolean(
    activeSong && currentSong?.id === activeSong.id && isPlayerPlaying,
  );

  const isFavorited = activeSong ? isLiked(activeSong.id) : false;

  // Artwork resolution using real database fields
  const artworkUrl =
    !imageError && (activeSong?.cover_url || banners[0]?.image_url)
      ? (activeSong?.cover_url || banners[0]?.image_url)!
      : "/covers/default.png";

  const artistName =
    activeSong?.artists?.[0]?.name || activeSong?.artist || "Featured Artist";
  const artistHref = activeSong?.artists?.[0]?.slug
    ? `/artists/${activeSong.artists[0].slug}`
    : activeSong?.artist_id
      ? `/artists/${activeSong.artist_id}`
      : "/artists";

  const handlePlayHeroSong = useCallback(() => {
    if (!activeSong) return;
    const playerSong = mapDbSongToPlayer(
      activeSong as unknown as Parameters<typeof mapDbSongToPlayer>[0],
    );
    playSong(playerSong);
  }, [activeSong, playSong]);

  const handleAddToQueue = useCallback(() => {
    if (!activeSong) return;
    const playerSong = mapDbSongToPlayer(
      activeSong as unknown as Parameters<typeof mapDbSongToPlayer>[0],
    );
    if (addToQueue(playerSong, { isManual: true })) {
      toast.success(`Added "${activeSong.title}" to queue`);
    }
  }, [activeSong, addToQueue]);

  const handleStartFlow = useCallback(async () => {
    if (!activeSong) return;
    try {
      const playerSong = mapDbSongToPlayer(
        activeSong as unknown as Parameters<typeof mapDbSongToPlayer>[0],
      );
      const started = await startTuneXFlow(playerSong, { startPlayback: true });
      if (started) {
        toast.success(`TuneX Flow initiated from "${activeSong.title}"`);
      }
    } catch (err) {
      console.error("Failed to start radio:", err);
      toast.error("Unable to start flow right now");
    }
  }, [activeSong, startTuneXFlow]);

  const handleToggleFavorite = useCallback(() => {
    if (!activeSong) return;
    toggleLike(activeSong.id);
  }, [activeSong, toggleLike]);

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden rounded-[28px] border border-[#263451] bg-[#111A32]/95 p-5 sm:p-7 lg:p-8 shadow-[0_16px_60px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
    >
      {/* Cinematic Ambient Artwork Background Backdrop */}
      {artworkUrl && (
        <div className="pointer-events-none absolute inset-0 opacity-[0.14] blur-3xl scale-125 overflow-hidden">
          <SafeImage
            src={artworkUrl}
            alt=""
            fill
            className="object-cover"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Ambient background glow accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 size-88 rounded-full bg-[#6366F1]/20 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 size-88 rounded-full bg-[#06B6D4]/15 blur-[110px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-[#6366F1]/10 blur-[130px]" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Column: Metadata & Interactive Actions */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          {/* Eyebrow Badges, Live Frequency Visualizer & Carousel Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full font-display text-eyebrow bg-gradient-to-r from-[#6366F1]/15 via-[#6366F1]/10 to-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                <Logo variant="icon" size={16} glow alt="TuneX Logo" />
                <span>TuneX Spotlight • Powered by WorldX Team</span>
              </span>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider text-[#B8C4D9] bg-[#111A32] border border-[#263451]">
                <Zap className="size-3 text-[#06B6D4]" />
                <span>SPATIAL AUDIO • LOSSLESS 24-BIT</span>
              </span>

              <AudioFrequencyVisualizer isPlaying={isCurrentPlaying} />
            </div>

            {/* Carousel navigation controls */}
            {carouselItems.length > 1 && (
              <div className="flex items-center gap-1.5 bg-[#17213B]/80 px-2 py-1 rounded-xl border border-[#263451]">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="size-7 rounded-lg border border-[#263451] bg-[#111A32] hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#06B6D4] flex items-center justify-center transition-all cursor-pointer"
                      aria-label="Previous Spotlight"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Previous Spotlight</TooltipContent>
                </Tooltip>

                <div className="flex items-center gap-1 px-1">
                  {carouselItems.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                        idx === currentIndex ? "w-4 bg-[#06B6D4]" : "w-1.5 bg-[#263451] hover:bg-[#8291AA]"
                      )}
                      aria-label={`Slide ${idx + 1}`}
                    />
                  ))}
                </div>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="size-7 rounded-lg border border-[#263451] bg-[#111A32] hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#06B6D4] flex items-center justify-center transition-all cursor-pointer"
                      aria-label="Next Spotlight"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Next Spotlight</TooltipContent>
                </Tooltip>
              </div>
            )}
          </div>

          {/* Headline */}
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.08] mb-4">
            <span className="bg-gradient-to-r from-white via-slate-100 to-[#06B6D4] bg-clip-text text-transparent">
              Your Sound.
            </span>{" "}
            <span className="bg-gradient-to-r from-[#6366F1] via-[#06B6D4] to-cyan-300 bg-clip-text text-transparent">
              Your Universe.
            </span>
          </h1>

          {/* Description or Featured Track Details */}
          {activeSong ? (
            <div className="mb-6 rounded-2xl border border-[#263451] bg-[#17213B] p-4 max-w-xl shadow-[0_4px_20px_rgba(0,0,0,0.3)] backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Music2 className="size-4.5 text-[#06B6D4] shrink-0" />
                  <span className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] truncate">
                    {activeSong.title}
                  </span>
                </div>
                {activeSong.genre && (
                  <span className="px-2.5 py-0.5 rounded-md bg-[#06B6D4]/10 text-[10px] font-mono font-bold uppercase tracking-wider text-[#06B6D4] border border-[#06B6D4]/25 shrink-0">
                    {activeSong.genre}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#8291AA] font-sans flex-wrap">
                <Link
                  href={artistHref}
                  className="hover:text-[#06B6D4] transition-colors font-medium text-[#B8C4D9] truncate max-w-[200px]"
                >
                  {artistName}
                </Link>
                {activeSong.duration ? (
                  <>
                    <span className="text-[#263451]">•</span>
                    <span className="font-mono text-numeric text-[#06B6D4]/80">
                      {formatDuration(activeSong.duration)}
                    </span>
                  </>
                ) : null}
                {activeSong.plays ? (
                  <>
                    <span className="text-[#263451]">•</span>
                    <span className="font-mono text-numeric text-[#B8C4D9]/80">
                      {Number(activeSong.plays).toLocaleString()} plays
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="font-sans text-sm sm:text-base text-[#8291AA] max-w-xl leading-relaxed mb-6 font-normal">
              Immerse yourself in lossless spatial audio, discover original indie creators, and explore the infinite frequencies of the TuneX universe.
            </p>
          )}

          {/* Call to Actions (100% Real, Functional Operations) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Primary Action - Real Playback */}
            {activeSong && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handlePlayHeroSong}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-[#F8FAFC] font-display font-semibold text-sm shadow-[0_0_25px_rgba(99,102,241,0.4)] hover:shadow-[0_0_35px_rgba(6,182,212,0.5)] transition-all cursor-pointer"
              >
                {isCurrentPlaying ? (
                  <Pause className="size-4 text-[#F8FAFC] fill-current" />
                ) : (
                  <Play className="size-4 text-[#F8FAFC] fill-current" />
                )}
                <span>{isCurrentPlaying ? "Pause Track" : "Play Spotlight"}</span>
              </motion.button>
            )}

            {/* Add To Queue Action */}
            {activeSong && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAddToQueue}
                    className="inline-flex items-center gap-2 px-3.5 py-3 rounded-2xl border border-[#263451] bg-[#111A32] hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#06B6D4] font-display font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                    aria-label="Add to Queue"
                  >
                    <ListPlus className="size-4 text-[#06B6D4]" />
                    <span className="hidden sm:inline">Add to Queue</span>
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs">
                  Queue Spotlight Track
                </TooltipContent>
              </Tooltip>
            )}

            {/* Start Flow / Radio Action */}
            {activeSong && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleStartFlow}
                    className="inline-flex items-center gap-2 px-3.5 py-3 rounded-2xl border border-[#263451] bg-[#06B6D4]/10 hover:bg-[#06B6D4]/20 text-[#06B6D4] font-display font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                    aria-label="Start TuneX Flow"
                  >
                    <Radio className="size-4 text-[#06B6D4]" />
                    <span className="hidden sm:inline">Start Flow</span>
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs">
                  Launch Continuous TuneX Flow
                </TooltipContent>
              </Tooltip>
            )}

            {/* Like Song Action */}
            {activeSong && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={handleToggleFavorite}
                    className={`grid size-11 place-items-center rounded-2xl border transition-all cursor-pointer ${
                      isFavorited
                        ? "border-rose-500/40 bg-rose-500/20 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                        : "border-[#263451] bg-[#111A32] text-[#8291AA] hover:text-rose-400 hover:bg-rose-500/10"
                    }`}
                    aria-label={isFavorited ? "Unlike track" : "Like track"}
                  >
                    <Heart
                      className={`size-4.5 ${isFavorited ? "fill-rose-400 text-rose-400" : ""}`}
                    />
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs">
                  {isFavorited ? "Remove from Liked" : "Save to Liked Songs"}
                </TooltipContent>
              </Tooltip>
            )}

            {/* View Details Action */}
            {activeSong ? (
              <Link
                href={`/search?q=${encodeURIComponent(activeSong.title)}`}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border border-[#263451] bg-[#111A32] hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#06B6D4] font-display font-semibold text-xs sm:text-sm transition-all ml-auto sm:ml-0"
              >
                <span>Details</span>
                <ArrowUpRight className="size-3.5 text-[#06B6D4]" />
              </Link>
            ) : (
              <Link href="/discover">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center gap-2 px-4.5 py-3 rounded-2xl border border-[#263451] bg-[#111A32] hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#06B6D4] font-display font-semibold text-sm transition-all"
                >
                  <Compass className="size-4 text-[#06B6D4]" />
                  <span>Explore Discover</span>
                </motion.button>
              </Link>
            )}
          </div>
        </div>

        {/* Right Column: Single Prominent 3D Holographic Artwork Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="relative w-full max-w-[280px] sm:max-w-[320px]">
            {/* Ambient artwork backlight */}
            <div className="absolute -inset-2.5 rounded-[32px] bg-gradient-to-tr from-[#6366F1]/30 via-[#6366F1]/20 to-[#06B6D4]/30 blur-2xl opacity-75 animate-pulse" />

            {/* Artwork Frame */}
            <div className="relative aspect-square rounded-[26px] overflow-hidden border border-[#263451] bg-[#111A32] shadow-[0_20px_50px_rgba(0,0,0,0.7)] group">
              <SafeImage
                src={artworkUrl}
                alt={activeSong?.title || "Featured Artwork"}
                fill
                onError={() => setImageError(true)}
                className={`object-cover transition-transform duration-700 ${
                  shouldReduceMotion ? "scale-100" : "group-hover:scale-105"
                }`}
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 320px"
                priority
              />

              {/* Gradient overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#080B16]/90 via-[#080B16]/20 to-transparent" />

              {/* Lossless Quality Badge on Top-Left */}
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-wider bg-[#111A32]/90 text-[#06B6D4] border border-[#06B6D4]/40 backdrop-blur-md shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                  24-BIT LOSSLESS
                </span>
              </div>

              {/* Centered Play Button Overlay */}
              {activeSong && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.button
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={handlePlayHeroSong}
                    aria-label={isCurrentPlaying ? "Pause spotlight track" : "Play spotlight track"}
                    className="grid size-15 place-items-center rounded-full bg-gradient-to-br from-[#6366F1] to-[#06B6D4] text-[#F8FAFC] shadow-[0_0_35px_rgba(99,102,241,0.6)] backdrop-blur-md transition-all group-hover:shadow-[0_0_45px_rgba(6,182,212,0.75)] cursor-pointer"
                  >
                    {isCurrentPlaying ? (
                      <Pause className="size-6 fill-current" />
                    ) : (
                      <Play className="size-6 fill-current ml-0.5" />
                    )}
                  </motion.button>
                </div>
              )}

              {/* Bottom Meta Overlay Chip */}
              <div className="absolute bottom-3 left-3 right-3 p-3 rounded-2xl bg-[#111A32]/95 backdrop-blur-xl border border-[#263451] shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#F8FAFC] truncate">
                      {activeSong?.title || "TuneX Spotlight"}
                    </p>
                    <p className="text-[11px] text-[#06B6D4] truncate font-medium">
                      {artistName}
                    </p>
                  </div>
                  {isCurrentPlaying ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/35 shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                      <Volume2 className="size-3 text-[#06B6D4] animate-pulse" />
                      <span className="text-[9px] font-bold text-[#F8FAFC] tracking-wider">LIVE</span>
                    </div>
                  ) : (
                    <div className="text-[10px] font-mono text-[#8291AA]">
                      {activeSong?.duration ? formatDuration(activeSong.duration) : "HQ"}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
