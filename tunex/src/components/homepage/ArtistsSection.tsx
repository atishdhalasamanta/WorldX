"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, User, CheckCircle2, Sparkles } from "lucide-react";

export interface Artist {
  id: string;
  name: string;
  slug?: string | null;
  display_name?: string | null;
  photo_url?: string | null;
  image?: string | null;
  cover_image_url?: string | null;
  bio?: string | null;
  country?: string | null;
  genres?: string[];
  followers: number;
  is_featured: boolean;
  is_verified?: boolean;
  custom_theme?: Record<string, unknown> | null;
  theme_color?: string | null;
}

interface ArtistsSectionProps {
  artists: Artist[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  isLoading?: boolean;
}

function getFallbackGradient(name: string): string {
  const palettes = [
    ["#7c3aed", "#06B6D4"],
    ["#3b82f6", "#8b5cf6"],
    ["#06b6d4", "#3b82f6"],
    ["#d946ef", "#06b6d4"],
    ["#8b5cf6", "#d946ef"],
    ["#0ea5e9", "#a855f7"],
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % palettes.length;
  return `linear-gradient(135deg, ${palettes[idx][0]}, ${palettes[idx][1]})`;
}

function ArtistCardSkeleton() {
  return (
    <div className="shrink-0 snap-start w-[120px] sm:w-[140px] md:w-[150px] text-center">
      <div className="relative aspect-square rounded-full overflow-hidden mb-3 mx-auto w-24 sm:w-28 bg-white/5 animate-pulse" />
      <div className="h-3.5 bg-white/5 rounded-md mb-2 w-3/4 mx-auto animate-pulse" />
      <div className="h-3 bg-white/5 rounded-md w-1/2 mx-auto animate-pulse" />
    </div>
  );
}

function ArtistCard({ artist, index }: { artist: Artist; index: number }) {
  const shouldReduceMotion = useReducedMotion();
  const fallbackGradient = getFallbackGradient(artist.name);
  const imageSrc = artist.cover_image_url || artist.photo_url || artist.image || null;
  const isVerified = Boolean(artist.is_verified);

  return (
    <Link
      href={`/artists/${artist.slug || artist.id}`}
      className="group block relative shrink-0 snap-start w-[120px] sm:w-[140px] md:w-[150px] text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090b18] select-none"
      aria-label={`View ${artist.display_name || artist.name}`}
    >
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
        whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-20px" }}
        transition={{ duration: 0.35, delay: index * 0.04 }}
      >
        {/* Circular Portrait Frame */}
        <div className="relative mx-auto size-24 sm:size-28 mb-3">
          {/* Glowing neon aura on hover */}
          <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-400 opacity-25 group-hover:opacity-75 blur-md transition-opacity duration-300" />

          {/* Outer Ring */}
          <div className="relative size-full rounded-full p-[2.5px] bg-gradient-to-tr from-violet-500/40 via-indigo-500/20 to-cyan-400/40 transition-transform duration-300 group-hover:scale-105">
            <div className="relative size-full rounded-full overflow-hidden bg-[#060412] border border-violet-500/20">
              {imageSrc ? (
                <SafeImage
                  src={imageSrc}
                  alt={artist.display_name || artist.name}
                  fill
                  sizes="120px"
                  className={`object-cover transition-transform duration-500 ${
                    shouldReduceMotion ? "" : "group-hover:scale-110"
                  }`}
                />
              ) : (
                <div
                  className="size-full flex items-center justify-center"
                  style={{ background: fallbackGradient }}
                >
                  <User className="size-8 text-tx-primary" strokeWidth={1} />
                </div>
              )}
            </div>
          </div>

          {/* Verified Badge */}
          {isVerified && (
            <div
              title="Verified Artist"
              className="absolute bottom-0 right-0 grid size-6 place-items-center rounded-full bg-[#111A32] border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
            >
              <CheckCircle2 className="size-4 text-cyan-300 fill-cyan-950" />
            </div>
          )}
        </div>

        {/* Artist Name & Followers */}
        <div className="px-1">
          <h3 className="font-display text-xs sm:text-sm font-semibold tracking-tight text-tx-heading truncate transition-colors duration-200 group-hover:text-cyan-300">
            {artist.display_name || artist.name}
          </h3>
          <p className="font-mono text-numeric text-[11px] text-slate-400/80 truncate mt-0.5">
            {(artist.followers ?? 0).toLocaleString()} followers
          </p>
        </div>
      </motion.div>
    </Link>
  );
}

export function ArtistsSection({
  artists,
  title = "Featured Artists",
  subtitle = "Discover the creators shaping the TuneX universe",
  viewAllHref = "/artists",
  isLoading = false,
}: ArtistsSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Deduplicate artists by id
  const uniqueArtists = useMemo(() => {
    const seen = new Set<string>();
    return (artists || []).filter((artist) => {
      if (!artist?.id || seen.has(artist.id)) return false;
      seen.add(artist.id);
      return true;
    });
  }, [artists]);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 5);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, uniqueArtists]);

  const scroll = useCallback((direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.65;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  }, [shouldReduceMotion]);

  if (!isLoading && uniqueArtists.length === 0) return null;

  return (
    <div className="w-full">
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="size-4 text-violet-400" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-slate-400 font-normal">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-300 hover:text-cyan-200 transition-colors mr-2 hidden sm:block"
            >
              View All
            </Link>
          )}
          <button
            type="button"
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            aria-label="Scroll artists left"
            className="grid size-8 place-items-center rounded-xl border border-violet-500/20 bg-[#070517] text-violet-200 transition-all hover:bg-violet-500/20 hover:text-cyan-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            aria-label="Scroll artists right"
            className="grid size-8 place-items-center rounded-xl border border-violet-500/20 bg-[#070517] text-violet-200 transition-all hover:bg-violet-500/20 hover:text-cyan-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-hidden snap-x snap-mandatory pb-2 pt-1"
      >
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <ArtistCardSkeleton key={`skeleton-${i}`} />
            ))
          : uniqueArtists.map((artist, index) => (
              <ArtistCard key={artist.id} artist={artist} index={index} />
            ))}
      </div>
    </div>
  );
}
