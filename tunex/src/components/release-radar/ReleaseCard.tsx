"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Play,
  Pause,
  ListPlus,
  Bell,
  BellRing,
  Lock,
  Sparkles,
  Calendar,
  Disc,
} from "lucide-react";
import { toast } from "sonner";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore, type Song as PlayerSong } from "@/lib/playerStore";
import type { ReleaseRadarItem } from "@/types/release-radar";

interface ReleaseCardProps {
  release: ReleaseRadarItem;
  onOpenReminderModal: (release: ReleaseRadarItem) => void;
  onToggleFollowArtist?: (artistId: string) => void;
}

export function ReleaseCard({
  release,
  onOpenReminderModal,
}: ReleaseCardProps) {
  const [imageError, setImageError] = useState(false);
  const { playSong, addToQueue } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const isCurrentTrack = Boolean(currentSong && currentSong.id === release.id);
  const isCurrentlyPlaying = isCurrentTrack && isPlaying;

  const handlePlayClick = () => {
    if (!release.isPlayable) {
      if (release.status === "upcoming") {
        toast.info(
          `"${release.title}" is an upcoming release scheduled for ${new Date(
            release.releaseDate
          ).toLocaleDateString()}. Audio will unlock on release date.`
        );
      } else {
        toast.info("Audio preview is currently unavailable for this release.");
      }
      return;
    }

    // Adapt ReleaseRadarItem to PlayerSong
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

  const handleQueueClick = () => {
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

    if (addToQueue(playerSong)) {
      toast.success(`Added "${release.title}" to queue`);
    }
  };

  const formattedDate = new Date(release.releaseDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      className={`group relative flex flex-col rounded-2xl border transition-all duration-300 p-3.5 backdrop-blur-xl ${
        release.status === "upcoming"
          ? "border-fuchsia-500/20 bg-gradient-to-b from-fuchsia-950/20 via-[#0a0515]/60 to-[#05010c]/80 hover:border-fuchsia-400/40 hover:shadow-[0_0_30px_rgba(217,70,239,0.15)]"
          : "border-cyan-500/20 bg-gradient-to-b from-cyan-950/20 via-[#040915]/60 to-[#02050c]/80 hover:border-cyan-400/40 hover:shadow-[0_0_30px_rgba(6,182,212,0.15)]"
      }`}
    >
      {/* Artwork Container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/60 border border-white/5">
        <SafeImage
          src={
            imageError || !release.coverUrl
              ? "/images/default-album.png"
              : release.coverUrl
          }
          alt={release.title}
          fill
          unoptimized
          onError={() => setImageError(true)}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />

        {/* Ambient Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-80 group-hover:opacity-60 transition-opacity" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <span
            className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${
              release.type === "album"
                ? "border-purple-400/40 bg-purple-950/70 text-purple-200"
                : release.type === "ep"
                ? "border-amber-400/40 bg-amber-950/70 text-amber-200"
                : "border-cyan-400/40 bg-cyan-950/70 text-cyan-200"
            }`}
          >
            {release.type}
          </span>

          {release.status === "upcoming" ? (
            <span className="flex items-center gap-1 rounded-lg border border-fuchsia-400/50 bg-fuchsia-950/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300 backdrop-blur-md animate-pulse">
              <Sparkles className="size-3" />
              <span>
                {release.daysUntilRelease && release.daysUntilRelease > 0
                  ? `${release.daysUntilRelease}d left`
                  : "Upcoming"}
              </span>
            </span>
          ) : (
            <span className="rounded-lg border border-emerald-400/40 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-md">
              Out Now
            </span>
          )}
        </div>

        {/* Action Overlay Button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/40 backdrop-blur-[2px]">
          {release.status === "upcoming" ? (
            <button
              type="button"
              onClick={() => onOpenReminderModal(release)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 px-4 py-2.5 text-xs font-bold text-tx-metadata shadow-[0_0_20px_rgba(217,70,239,0.4)] hover:brightness-110 active:scale-95 transition"
            >
              <Bell className="size-4" />
              <span>{release.hasReminder ? "Edit Reminder" : "Get Reminded"}</span>
            </button>
          ) : release.isPlayable ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayClick}
                aria-label={isCurrentlyPlaying ? "Pause song" : "Play song"}
                className="grid size-12 place-items-center rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 text-tx-active shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition"
              >
                {isCurrentlyPlaying ? (
                  <Pause className="size-5 fill-current" />
                ) : (
                  <Play className="size-5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleQueueClick}
                aria-label="Add to queue"
                className="grid size-10 place-items-center rounded-full border border-white/20 bg-black/60 text-tx-primary hover:bg-white/20 transition"
              >
                <ListPlus className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/80 px-3 py-1.5 text-xs font-medium text-tx-muted">
              <Disc className="size-3.5 text-cyan-400" />
              <span>View Details</span>
            </div>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="mt-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <h3
              title={release.title}
              className="font-bold text-sm text-tx-heading group-hover:text-cyan-300 transition-colors line-clamp-1"
            >
              {release.title}
            </h3>
            {release.status === "upcoming" && (
              <span title="Unlocks on release date" className="shrink-0 mt-1">
                <Lock className="size-3 text-fuchsia-400" />
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center justify-between text-xs">
            {release.artistSlug ? (
              <Link
                href={`/artists/${release.artistSlug}`}
                className="text-tx-muted hover:text-tx-hover transition-colors truncate max-w-[160px]"
                title={release.artist}
              >
                {release.artist}
              </Link>
            ) : (
              <span className="text-tx-muted truncate max-w-[160px]" title={release.artist}>
                {release.artist}
              </span>
            )}

            {release.isFollowedArtist && (
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-cyan-300">
                Followed
              </span>
            )}
          </div>
        </div>

        {/* Footer with Date & Reminder / Play Action */}
        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5 text-tx-muted">
            <Calendar className="size-3 text-cyan-400/80" />
            <span>{formattedDate}</span>
          </div>

          {release.status === "upcoming" ? (
            <button
              type="button"
              onClick={() => onOpenReminderModal(release)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition ${
                release.hasReminder
                  ? "border border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200"
                  : "border border-white/15 bg-white/5 text-tx-muted hover:border-fuchsia-400/40 hover:text-tx-hover"
              }`}
            >
              {release.hasReminder ? (
                <>
                  <BellRing className="size-3 text-fuchsia-400" />
                  <span>Reminded</span>
                </>
              ) : (
                <>
                  <Bell className="size-3" />
                  <span>Remind Me</span>
                </>
              )}
            </button>
          ) : release.isPlayable ? (
            <button
              type="button"
              onClick={handlePlayClick}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition"
            >
              {isCurrentlyPlaying ? (
                <>
                  <Pause className="size-3 fill-current" />
                  <span>Playing</span>
                </>
              ) : (
                <>
                  <Play className="size-3 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>
          ) : release.albumId ? (
            <Link
              href={`/albums/${release.albumId}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-400 hover:text-purple-300 transition"
            >
              <span>View Album</span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
