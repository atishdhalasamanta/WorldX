"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Info,
  Music2,
  Tag,
  Clock,
  Disc,
  User,
  Film,
  Heart,
  X,
  GitFork,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";

type SongDetailsPanelProps = {
  song: Song;
  onClose?: () => void;
};

function formatTime(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function SongDetailsPanel({ song, onClose }: SongDetailsPanelProps) {
  const { isLiked, toggleLike } = useLikedSongs();
  const liked = isLiked(String(song.id));
  const quality = getGenuineAudioQuality(song.audio, song);

  // Artist list
  const artistList =
    song.artists && song.artists.length > 0
      ? song.artists
      : [{ id: song.artist_id || "default", name: song.artist, slug: song.artist_slug || song.artist }];

  const albumHref = song.album_slug
    ? `/albums/${song.album_slug}`
    : song.album_id
      ? `/albums/${song.album_id}`
      : null;

  const movieHref = song.movie_slug
    ? `/movies/${song.movie_slug}`
    : song.movie_id
      ? `/movies/${song.movie_id}`
      : null;

  return (
    <div className="flex h-full flex-col overflow-y-auto p-5 scrollbar-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/15 pb-3">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Info className="size-4" />
          </div>
          <h3 className="text-sm font-bold tracking-tight text-tx-heading">
            Track Specifications
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-xl text-cyan-200/50 hover:bg-cyan-500/15 hover:text-tx-hover transition"
            aria-label="Close track details"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Track Overview Card */}
      <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-cyan-500/20 bg-black/40 p-3.5 backdrop-blur-xl">
        <div className="relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border border-cyan-500/20 bg-black">
          {song.image ? (
            <SafeImage
              src={song.image}
              alt={song.title}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-cyan-400/40">
              <Music2 className="size-6" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-tx-heading">{song.title}</p>
          <p className="truncate text-xs text-cyan-200/70">{song.artist}</p>
          <div className="mt-1 flex items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2 py-0.2 text-[9px] font-black uppercase tracking-wider border",
                quality.colorClass
              )}
            >
              {quality.badge}
            </span>
            <button
              type="button"
              onClick={() => toggleLike(String(song.id))}
              className="flex items-center gap-1 text-[11px] text-cyan-200/60 hover:text-tx-hover transition"
            >
              <Heart
                className={cn(
                  "size-3",
                  liked ? "fill-rose-500 text-rose-500" : "text-cyan-200/40"
                )}
              />
              <span>{liked ? "Favorited" : "Favorite"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metadata Specification Table */}
      <div className="mt-5 space-y-2.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/50 px-1">
          Metadata Details
        </span>

        {/* Associated Artists */}
        <div className="flex items-start justify-between rounded-2xl border border-cyan-500/10 bg-black/30 p-3">
          <div className="flex items-center gap-2.5 text-xs text-cyan-200/60">
            <User className="size-4 text-cyan-400" />
            <span>Artists</span>
          </div>
          <div className="flex flex-wrap justify-end gap-1 text-right text-xs max-w-[60%]">
            {artistList.map((artist, idx) => (
              <span key={artist.id || idx}>
                <Link
                  href={`/artists/${artist.slug || artist.id || encodeURIComponent(artist.name)}`}
                  className="font-medium text-cyan-300 hover:text-tx-hover hover:underline transition"
                >
                  {artist.name}
                </Link>
                {idx < artistList.length - 1 && <span className="text-cyan-200/40">, </span>}
              </span>
            ))}
          </div>
        </div>

        {/* Album */}
        {song.album && (
          <div className="flex items-center justify-between rounded-2xl border border-cyan-500/10 bg-black/30 p-3">
            <div className="flex items-center gap-2.5 text-xs text-cyan-200/60">
              <Disc className="size-4 text-violet-400" />
              <span>Album</span>
            </div>
            {albumHref ? (
              <Link
                href={albumHref}
                className="font-medium text-xs text-cyan-300 hover:text-tx-hover hover:underline truncate max-w-[60%]"
              >
                {song.album}
              </Link>
            ) : (
              <span className="font-medium text-xs text-tx-metadata truncate max-w-[60%]">
                {song.album}
              </span>
            )}
          </div>
        )}

        {/* Movie */}
        {(song.movie_id || song.movie_slug) && (
          <div className="flex items-center justify-between rounded-2xl border border-cyan-500/10 bg-black/30 p-3">
            <div className="flex items-center gap-2.5 text-xs text-cyan-200/60">
              <Film className="size-4 text-magenta-400" />
              <span>Featured Movie</span>
            </div>
            {movieHref ? (
              <Link
                href={movieHref}
                className="font-medium text-xs text-cyan-300 hover:text-tx-hover hover:underline"
              >
                View Motion Picture
              </Link>
            ) : (
              <span className="font-medium text-xs text-tx-primary">Movie Soundtrack</span>
            )}
          </div>
        )}

        {/* Genre */}
        {song.genre && (
          <div className="flex items-center justify-between rounded-2xl border border-cyan-500/10 bg-black/30 p-3">
            <div className="flex items-center gap-2.5 text-xs text-cyan-200/60">
              <Tag className="size-4 text-cyan-400" />
              <span>Genre</span>
            </div>
            <span className="font-medium text-xs text-tx-metadata capitalize">
              {song.genre}
            </span>
          </div>
        )}

        {/* Duration */}
        <div className="flex items-center justify-between rounded-2xl border border-cyan-500/10 bg-black/30 p-3">
          <div className="flex items-center gap-2.5 text-xs text-cyan-200/60">
            <Clock className="size-4 text-cyan-400" />
            <span>Duration</span>
          </div>
          <span className="font-mono text-xs text-cyan-200">
            {formatTime(song.duration)}
          </span>
        </div>
      </div>

      {/* Technical Audio Stream Specs */}
      <div className="mt-5 space-y-2.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/50 px-1">
          Stream Specifications
        </span>

        <div className="rounded-2xl border border-cyan-500/15 bg-black/40 p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-cyan-200/60">Audio Encoding</span>
            <span className="font-mono font-bold text-tx-metadata">{quality.codec}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-cyan-200/60">Bitrate Estimate</span>
            <span className="font-mono text-cyan-300">{quality.bitrateEstimate}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-cyan-200/60">Lossless Master</span>
            <span className="font-medium text-tx-metadata">
              {quality.isLossless ? "Yes (Bit-Perfect)" : "High Fidelity Compressed"}
            </span>
          </div>
          {song.audioPublicId && (
            <div className="flex items-center justify-between border-t border-cyan-500/10 pt-2">
              <span className="text-cyan-200/60">Cloud Asset ID</span>
              <span className="font-mono text-[10px] text-cyan-300/60 truncate max-w-[140px]">
                {song.audioPublicId}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Explore Song DNA Action */}
      <div className="mt-5">
        <Link
          href={`/song-dna?id=${song.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 p-3 text-xs font-bold text-tx-active shadow-[0_0_20px_rgba(6,182,212,0.15)] hover:border-cyan-400 hover:brightness-110 transition active:scale-[0.98]"
        >
          <GitFork className="size-4 text-cyan-400" />
          <span>Explore Song DNA Genome</span>
        </Link>
      </div>
    </div>
  );
}

export default SongDetailsPanel;
