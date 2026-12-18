"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Compass,
  Play,
  Pause,
  Sparkles,
  Zap,
  Moon,
  Coffee,
  Activity,
  ArrowRight,
} from "lucide-react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore, type Song as PlayerSong } from "@/lib/playerStore";
import { mapDbSongsToPlayer } from "@/lib/player/mapSongToPlayer";
import type { Song as DbSong } from "@/types";
import { ArtworkImage } from "@/components/shared/ArtworkLoadingState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SmartMusicDiscoveryProps {
  songs: DbSong[];
  title?: string;
  subtitle?: string;
  className?: string;
  limit?: number;
}

type DiscoveryVibe = "all" | "energy" | "chill" | "focus" | "electronic";

const VIBE_CATEGORIES: { id: DiscoveryVibe; label: string; icon: typeof Zap }[] = [
  { id: "all", label: "All Frequencies", icon: Sparkles },
  { id: "energy", label: "Peak Energy", icon: Activity },
  { id: "chill", label: "Late Night", icon: Moon },
  { id: "focus", label: "Deep Flow", icon: Coffee },
  { id: "electronic", label: "Cyber Electro", icon: Zap },
];

export function SmartMusicDiscovery({
  songs,
  title = "Smart Music Discovery",
  subtitle = "Calibrated audio recommendations tailored to your sonic preferences",
  className,
  limit = 8,
}: SmartMusicDiscoveryProps) {
  const [activeVibe, setActiveVibe] = useState<DiscoveryVibe>("all");
  const { playCollection, playSong } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const filteredSongs = useMemo(() => {
    if (!songs || songs.length === 0) return [];
    if (activeVibe === "all") return songs.slice(0, limit);

    return songs
      .filter((s) => {
        const genre = (s.genre || "").toLowerCase();
        const mood = (s.mood || "").toLowerCase();
        const title = s.title.toLowerCase();

        if (activeVibe === "energy") {
          return mood.includes("energetic") || genre.includes("pop") || genre.includes("dance");
        }
        if (activeVibe === "chill") {
          return mood.includes("chill") || genre.includes("lo-fi") || genre.includes("acoustic");
        }
        if (activeVibe === "focus") {
          return mood.includes("focus") || genre.includes("ambient") || genre.includes("classical");
        }
        if (activeVibe === "electronic") {
          return genre.includes("electronic") || genre.includes("dance") || title.includes("remix");
        }
        return true;
      })
      .slice(0, limit);
  }, [songs, activeVibe, limit]);

  const handlePlayAll = () => {
    if (!filteredSongs.length || !playCollection) return;
    const mapped = mapDbSongsToPlayer(filteredSongs as Parameters<typeof mapDbSongsToPlayer>[0]);
    if (mapped.length > 0) {
      playCollection(mapped, 0);
    }
  };

  const handlePlaySong = (song: DbSong, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!playSong) return;
    const mapped = mapDbSongsToPlayer([song] as Parameters<typeof mapDbSongsToPlayer>[0]);
    if (mapped[0]) {
      playSong(mapped[0]);
    }
  };

  if (!songs || songs.length === 0) return null;

  return (
    <div
      className={cn(
        "rounded-3xl border border-[#263451] bg-[#0D1426]/90 p-5 sm:p-7 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-5",
        className
      )}
    >
      {/* Header and Actions */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Compass className="size-5 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-[#8291AA]">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handlePlayAll}
            disabled={filteredSongs.length === 0}
            className="h-8 px-3 gap-1.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold shadow-[0_0_12px_rgba(6,182,212,0.25)] hover:opacity-90"
          >
            <Play className="size-3 fill-current" />
            <span>Play Session</span>
          </Button>

          <Link
            href="/explore"
            className="flex items-center gap-1 text-xs font-semibold text-[#06B6D4] hover:text-cyan-200 transition-colors py-1 px-2"
          >
            <span>Explore All</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* Vibe Selection Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hidden">
        {VIBE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeVibe === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveVibe(cat.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 border",
                isActive
                  ? "bg-[#06B6D4]/15 border-[#06B6D4]/40 text-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                  : "bg-[#111A32]/60 border-[#263451] text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#17213B]"
              )}
            >
              <Icon className="size-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid of Discovered Tracks */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
        {filteredSongs.map((song) => {
          const isCurrent = currentSong?.id === song.id && isPlaying;

          return (
            <div
              key={song.id}
              className="group relative rounded-2xl border border-[#263451] bg-[#111A32]/70 p-3 transition-all duration-300 hover:border-[#06B6D4]/40 hover:bg-[#111A32] hover:shadow-[0_8px_25px_rgba(6,182,212,0.12)] flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#080B16] mb-2.5 border border-[#263451]/60">
                  <ArtworkImage
                    src={song.cover_url || (song as unknown as PlayerSong).image}
                    alt={song.title}
                    fallbackIcon="disc"
                    className="size-full"
                  />

                  {/* Play Action Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={(e) => handlePlaySong(song, e)}
                      aria-label={`Play ${song.title}`}
                      className="size-10 rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white grid place-items-center shadow-[0_0_15px_rgba(6,182,212,0.5)] hover:scale-105 transition-transform"
                    >
                      {isCurrent ? (
                        <Pause className="size-4 fill-current" />
                      ) : (
                        <Play className="size-4 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                </div>

                <p
                  title={song.title}
                  className="font-display text-xs font-semibold text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors"
                >
                  {song.title}
                </p>
                <p className="text-[11px] font-sans text-[#8291AA] truncate mt-0.5">
                  {song.artist || "TuneX Artist"}
                </p>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#263451]/50 text-[10px] text-[#8291AA]">
                <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 border-[#263451] text-[#8291AA]">
                  {song.genre || "Soundscape"}
                </Badge>
                {isCurrent && (
                  <span className="text-[#06B6D4] font-semibold animate-pulse">Playing</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SmartMusicDiscovery;
