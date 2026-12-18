"use client";

import Link from "next/link";
import { History, ArrowRight, Play } from "lucide-react";
import { SongCard, SongCardSkeleton } from "@/components/shared/SongCard";
import { EmptyRecentlyPlayedState } from "@/components/shared/PremiumEmptyState";
import { Button } from "@/components/ui/button";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongsToPlayer } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/types";
import { cn } from "@/lib/utils";

export interface RecentlyPlayedSectionProps {
  songs: Song[];
  isLoading?: boolean;
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  limit?: number;
  className?: string;
}

export function RecentlyPlayedSection({
  songs,
  isLoading = false,
  title = "Recently Played",
  subtitle = "Jump back into tracks and sessions you recently experienced",
  viewAllHref = "/recently-played",
  limit = 6,
  className,
}: RecentlyPlayedSectionProps) {
  const { playCollection } = usePlaybackAccess();

  const displayedSongs = songs.slice(0, limit);

  const handlePlayAll = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!playCollection || !displayedSongs.length) return;
    const mapped = mapDbSongsToPlayer(displayedSongs as unknown as Parameters<typeof mapDbSongsToPlayer>[0]);
    if (mapped.length > 0) {
      playCollection(mapped, 0);
    }
  };

  return (
    <section className={cn("space-y-4", className)}>
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <History className="size-4 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-[#8291AA]">
              {isLoading ? "Synchronizing listening history..." : subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {displayedSongs.length > 0 && !isLoading && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePlayAll}
              className="h-8 px-2.5 gap-1.5 rounded-xl border-[#263451] bg-[#111A32] text-xs font-semibold text-[#F8FAFC] hover:bg-[#17213B] hover:text-[#06B6D4] hover:border-[#06B6D4]/30 transition-all"
            >
              <Play className="size-3 fill-current text-[#06B6D4]" />
              <span>Play All</span>
            </Button>
          )}

          {viewAllHref && songs.length > limit && (
            <Link
              href={viewAllHref}
              className="flex items-center gap-1 text-xs font-semibold text-[#06B6D4] hover:text-[#F8FAFC] transition-colors py-1"
            >
              <span>View All</span>
              <ArrowRight className="size-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Grid or Skeletons or Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {Array.from({ length: limit }).map((_, i) => (
            <SongCardSkeleton key={`recent-skel-${i}`} />
          ))}
        </div>
      ) : displayedSongs.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {displayedSongs.map((song, index) => (
            <SongCard key={song.id} song={song} index={index} />
          ))}
        </div>
      ) : (
        <EmptyRecentlyPlayedState />
      )}
    </section>
  );
}

export default RecentlyPlayedSection;
