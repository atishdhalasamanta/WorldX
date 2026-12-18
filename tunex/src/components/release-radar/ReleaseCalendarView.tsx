"use client";

import { useState, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Sparkles,
  Play,
  Pause,
  Bell,
  BellRing,
  Lock,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore, type Song as PlayerSong } from "@/lib/playerStore";
import type { ReleaseRadarItem, ReleaseType } from "@/types/release-radar";

interface ReleaseCalendarViewProps {
  items: ReleaseRadarItem[];
  onOpenReminderModal: (release: ReleaseRadarItem) => void;
}

export function ReleaseCalendarView({
  items,
  onOpenReminderModal,
}: ReleaseCalendarViewProps) {
  const [selectedType, setSelectedType] = useState<"all" | ReleaseType>("all");
  const [selectedMonthOffset, setSelectedMonthOffset] = useState<number>(0);

  const { playSong } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  // Active month date calculation
  const currentMonthDate = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + selectedMonthOffset);
    return d;
  }, [selectedMonthOffset]);

  const monthYearLabel = currentMonthDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  // Filter items for current month and type
  const monthItems = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();

    return items.filter((item) => {
      const itemDate = new Date(item.releaseDate);
      const inMonth =
        itemDate.getFullYear() === year && itemDate.getMonth() === month;
      if (!inMonth) return false;
      if (selectedType !== "all" && item.type !== selectedType) return false;
      return true;
    });
  }, [items, currentMonthDate, selectedType]);

  // Group items chronologically by date
  const groupedByDate = useMemo(() => {
    const map = new Map<string, ReleaseRadarItem[]>();
    // Sort items chronologically
    const sorted = [...monthItems].sort((a, b) =>
      a.releaseDate.localeCompare(b.releaseDate)
    );

    for (const item of sorted) {
      const existing = map.get(item.releaseDate) || [];
      existing.push(item);
      map.set(item.releaseDate, existing);
    }

    return Array.from(map.entries());
  }, [monthItems]);

  const handlePlay = (release: ReleaseRadarItem) => {
    if (!release.isPlayable) return;
    const playerSong: PlayerSong = {
      id: release.id,
      title: release.title,
      artist: release.artist,
      artist_id: release.artistId || undefined,
      audio: release.audioUrl || "",
      audio_url: release.audioUrl || "",
      image: release.coverUrl || "/images/default-album.png",
      cover_url: release.coverUrl || "/images/default-album.png",
      album: release.albumName || undefined,
      duration: release.duration || 180,
    };
    playSong(playerSong);
  };

  return (
    <div className="space-y-6">
      {/* Month Navigation & Filter Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur-xl">
        {/* Month Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedMonthOffset((prev) => prev - 1)}
              className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonthOffset((prev) => prev + 1)}
              className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <CalendarIcon className="size-4 text-cyan-400" />
            <span className="text-base font-bold text-tx-primary">
              {monthYearLabel}
            </span>
            {selectedMonthOffset !== 0 && (
              <button
                type="button"
                onClick={() => setSelectedMonthOffset(0)}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold ml-1"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Release Type Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-tx-muted flex items-center gap-1">
            <Filter className="size-3 text-purple-400" />
            <span>Type:</span>
          </span>
          <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-0.5">
            {(["all", "single", "album"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                  selectedType === t
                    ? "bg-gradient-to-r from-cyan-500 to-purple-600 text-tx-primary shadow-sm"
                    : "text-tx-muted hover:text-tx-hover"
                }`}
              >
                {t === "all" ? "All" : t === "single" ? "Singles" : "Albums"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chronological Timeline Container (Mobile Responsive, No Horizontal Overflow) */}
      {groupedByDate.length === 0 ? (
        <div className="text-center py-16 rounded-3xl border border-cyan-500/10 bg-[#060a1a]/30 p-8">
          <CalendarIcon className="size-14 text-cyan-400/40 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-tx-heading">
            No releases scheduled in {monthYearLabel}
          </h3>
          <p className="text-sm text-cyan-200/50 mt-1 max-w-md mx-auto">
            Switch months using the arrows above or view other tabs to explore available releases.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 border-l border-cyan-500/20 space-y-8">
          {groupedByDate.map(([dateStr, dateItems]) => {
            const dateObj = new Date(dateStr);
            const isToday =
              new Date().toISOString().split("T")[0] === dateStr;

            return (
              <div key={dateStr} className="relative group">
                {/* Timeline node */}
                <div
                  className={`absolute -left-[31px] sm:-left-[39px] top-1.5 grid size-6 sm:size-7 place-items-center rounded-full border transition ${
                    isToday
                      ? "border-cyan-400 bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.6)]"
                      : "border-purple-500/40 bg-[#070210] text-purple-300"
                  }`}
                >
                  <span className="text-[10px] sm:text-xs font-bold">
                    {dateObj.getDate()}
                  </span>
                </div>

                {/* Date Header */}
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-sm sm:text-base font-bold text-tx-heading">
                    {dateObj.toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </h3>
                  {isToday && (
                    <span className="rounded-md border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Today
                    </span>
                  )}
                  <span className="text-xs text-tx-muted">
                    ({dateItems.length} {dateItems.length === 1 ? "release" : "releases"})
                  </span>
                </div>

                {/* Cards Grid for this date */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dateItems.map((release) => {
                    const isCurrent = currentSong?.id === release.id;
                    const isPlay = isCurrent && isPlaying;

                    return (
                      <div
                        key={release.id}
                        className={`flex items-center gap-3 rounded-2xl border p-3 backdrop-blur-xl transition ${
                          release.status === "upcoming"
                            ? "border-fuchsia-500/20 bg-gradient-to-r from-fuchsia-950/20 to-black/40 hover:border-fuchsia-400/40"
                            : "border-cyan-500/20 bg-gradient-to-r from-cyan-950/20 to-black/40 hover:border-cyan-400/40"
                        }`}
                      >
                        {/* Cover Image */}
                        <div className="relative size-14 shrink-0 rounded-xl overflow-hidden bg-black/60 border border-white/10">
                          <SafeImage
                            src={release.coverUrl || "/images/default-album.png"}
                            alt={release.title}
                            fill
                            unoptimized
                            className="object-cover"
                            sizes="56px"
                          />
                        </div>

                        {/* Title & Artist */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="rounded px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider border border-white/10 bg-white/5 text-tx-muted">
                              {release.type}
                            </span>
                            {release.status === "upcoming" ? (
                              <span className="text-[10px] font-bold text-fuchsia-400 flex items-center gap-0.5">
                                <Sparkles className="size-2.5" />
                                <span>Upcoming</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-emerald-400">
                                Released
                              </span>
                            )}
                          </div>

                          <h4
                            title={release.title}
                            className="text-xs font-bold text-tx-heading truncate"
                          >
                            {release.title}
                          </h4>

                          {release.artistSlug ? (
                            <Link
                              href={`/artists/${release.artistSlug}`}
                              className="text-[11px] text-tx-muted hover:text-tx-hover truncate block transition"
                            >
                              {release.artist}
                            </Link>
                          ) : (
                            <p className="text-[11px] text-tx-muted truncate">
                              {release.artist}
                            </p>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="shrink-0 flex items-center gap-1.5">
                          {release.status === "upcoming" ? (
                            <button
                              type="button"
                              onClick={() => onOpenReminderModal(release)}
                              title={
                                release.hasReminder
                                  ? "Edit reminder"
                                  : "Set reminder"
                              }
                              className={`grid size-8 place-items-center rounded-xl border transition ${
                                release.hasReminder
                                  ? "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-300"
                                  : "border-white/15 bg-white/5 text-tx-muted hover:bg-white/15 hover:text-tx-hover"
                              }`}
                            >
                              {release.hasReminder ? (
                                <BellRing className="size-3.5" />
                              ) : (
                                <Bell className="size-3.5" />
                              )}
                            </button>
                          ) : release.isPlayable ? (
                            <button
                              type="button"
                              onClick={() => handlePlay(release)}
                              className="grid size-8 place-items-center rounded-xl bg-cyan-500 text-black hover:bg-cyan-400 transition shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                              aria-label={isPlay ? "Pause" : "Play"}
                            >
                              {isPlay ? (
                                <Pause className="size-3.5 fill-current" />
                              ) : (
                                <Play className="size-3.5 fill-current ml-0.5" />
                              )}
                            </button>
                          ) : release.albumId ? (
                            <Link
                              href={`/albums/${release.albumId}`}
                              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-tx-metadata hover:bg-white/15 transition"
                            >
                              Album
                            </Link>
                          ) : (
                            <Lock className="size-3.5 text-tx-muted" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
