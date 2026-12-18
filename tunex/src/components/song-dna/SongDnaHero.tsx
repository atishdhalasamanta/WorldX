"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Play,
  Pause,
  Search,
  Network,
  LayoutGrid,
  Info,
  Music2,
  Film,
  Disc,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { splitArtistCredits } from "@/lib/song-dna/artist-utils";

interface SongDnaHeroProps {
  sourceSong: Song;
  viewMode: "map" | "grid";
  onViewModeChange: (mode: "map" | "grid") => void;
  onOpenTrackPicker: () => void;
  totalAnalyzed: number;
}

export function SongDnaHero({
  sourceSong,
  viewMode,
  onViewModeChange,
  onOpenTrackPicker,
  totalAnalyzed,
}: SongDnaHeroProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playSong, togglePlay } = usePlaybackAccess();

  const isAnchorPlaying = currentSong && String(currentSong.id) === String(sourceSong.id) && isPlaying;
  const artists = splitArtistCredits(sourceSong.artist || "");

  const handlePlayToggle = () => {
    if (currentSong && String(currentSong.id) === String(sourceSong.id)) {
      togglePlay(sourceSong);
    } else {
      void playSong(sourceSong);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#0a0218]/90 via-[#05010f]/80 to-black/90 p-6 md:p-8 shadow-[0_0_60px_rgba(6,182,212,0.12)] backdrop-blur-2xl">
      {/* Radiant ambient backgrounds */}
      <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 -bottom-20 size-72 rounded-full bg-violet-600/15 blur-3xl" />

      {/* Top Banner Row: Branding, Subtitle & Track Picker Trigger */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-cyan-500/15 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-cyan-950/60 to-violet-950/60 px-3.5 py-1.5 shadow-[0_0_20px_rgba(6,182,212,0.25)]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400" />
            </span>
            <span className="text-xs font-black tracking-widest text-tx-primary">
              TUNEX SONG DNA
            </span>
            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-cyan-300">
              2.0
            </span>
          </div>

          <p className="hidden md:block text-xs text-cyan-200/60">
            Intelligent Musical Genome &amp; Multi-Attribute Connection Map
          </p>
        </div>

        {/* Change / Search Track Button */}
        <button
          type="button"
          onClick={onOpenTrackPicker}
          className="flex items-center gap-2 rounded-2xl border border-cyan-500/30 bg-cyan-950/30 px-3.5 py-1.5 text-xs font-bold text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.1)] active:scale-95"
        >
          <Search className="size-3.5 text-cyan-400" />
          <span>Switch Song</span>
        </button>
      </div>

      {/* Main Anchor Song Showcase */}
      <div className="relative z-10 mt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          {/* Cover Art with Ambient Glow */}
          <div className="relative aspect-square w-24 sm:w-28 shrink-0 overflow-hidden rounded-2xl border border-cyan-500/30 bg-black shadow-[0_0_30px_rgba(6,182,212,0.25)]">
            {sourceSong.image ? (
              <SafeImage
                src={sourceSong.image}
                alt={sourceSong.title}
                fill
                priority
                sizes="112px"
                className="object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-cyan-400/40">
                <Music2 className="size-10" />
              </div>
            )}

            {/* Play Button Overlay */}
            <button
              type="button"
              onClick={handlePlayToggle}
              aria-label={isAnchorPlaying ? "Pause anchor track" : "Play anchor track"}
              className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity"
            >
              <div className="grid size-10 place-items-center rounded-xl bg-cyan-400 text-black shadow-lg">
                {isAnchorPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current ml-0.5" />
                )}
              </div>
            </button>
          </div>

          {/* Song Metadata */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                Anchor Track
              </span>
              {sourceSong.genre && (
                <span className="rounded-full border border-violet-500/30 bg-violet-950/40 px-2 py-0.2 text-[10px] text-violet-300">
                  {sourceSong.genre}
                </span>
              )}
              {sourceSong.language && (
                <span className="rounded-full border border-blue-500/30 bg-blue-950/40 px-2 py-0.2 text-[10px] text-blue-300">
                  {sourceSong.language}
                </span>
              )}
            </div>

            <h1 className="truncate text-xl sm:text-2xl font-black tracking-tight text-tx-heading mt-1">
              {sourceSong.title}
            </h1>

            {/* Clickable Artists */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-cyan-200/70">
              <span>by</span>
              {artists.map((artist, i) => (
                <span key={artist} className="inline-flex items-center">
                  <Link
                    href={`/artists/${artist.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="font-semibold text-cyan-300 hover:text-tx-hover hover:underline transition"
                  >
                    {artist}
                  </Link>
                  {i < artists.length - 1 && <span className="mx-1 text-cyan-400/40">,</span>}
                </span>
              ))}
            </div>

            {/* Album or Movie association */}
            {(sourceSong.movie_name || sourceSong.album) && (
              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-cyan-300/50">
                {sourceSong.movie_name ? (
                  <span className="flex items-center gap-1">
                    <Film className="size-3 text-fuchsia-400" />
                    <span>OST: {sourceSong.movie_name}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Disc className="size-3 text-cyan-400" />
                    <span>Album: {sourceSong.album}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* View Mode Switcher (Map vs Grid) */}
        <div className="flex w-full md:w-auto items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-cyan-500/15">
          <div className="flex items-center gap-1 rounded-2xl border border-cyan-500/25 bg-black/60 p-1 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => onViewModeChange("map")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition",
                viewMode === "map"
                  ? "bg-gradient-to-r from-cyan-500/25 to-violet-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                  : "text-cyan-200/50 hover:text-tx-hover"
              )}
            >
              <Network className="size-3.5" />
              <span>Connection Map</span>
            </button>

            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition",
                viewMode === "grid"
                  ? "bg-gradient-to-r from-cyan-500/25 to-violet-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                  : "text-cyan-200/50 hover:text-tx-hover"
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span>Genome Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Transparent Algorithm Note */}
      <div className="relative z-10 mt-6 flex items-center gap-2 rounded-2xl border border-cyan-500/10 bg-cyan-950/20 px-3.5 py-2 text-[11px] text-cyan-200/70">
        <Info className="size-3.5 text-cyan-400 shrink-0" />
        <span>
          <strong>Transparent Discovery Engine:</strong> Kinships are ranked across {totalAnalyzed} catalogue tracks using verifiable metadata (shared collaborators, genre clusters, linguistic origin, and soundtracks) without opaque or fabricated AI metrics.
        </span>
      </div>
    </div>
  );
}
