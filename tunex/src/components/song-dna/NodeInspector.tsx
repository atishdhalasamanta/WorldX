"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Play,
  Plus,
  Heart,
  X,
  ExternalLink,
  Sparkles,
  GitFork,
  Music2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import type { SongDnaNode, SongDnaScore } from "@/lib/song-dna/types";
import { calculateSongDnaScore } from "@/lib/song-dna/algorithm";

interface NodeInspectorProps {
  node: SongDnaNode | null;
  sourceSong: Song;
  onClose: () => void;
  onPivotSong: (songId: string) => void;
}

export function NodeInspector({
  node,
  sourceSong,
  onClose,
  onPivotSong,
}: NodeInspectorProps) {
  const { playSong, addToQueueNext } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const { isLiked, toggleLike } = useLikedSongs();

  if (!node) return null;

  const isSource = node.type === "source_song";
  const isArtist = node.type === "artist";
  const song = node.song;
  const isCurrentPlaying = song && currentSong && String(currentSong.id) === String(song.id);
  const liked = song ? isLiked(String(song.id)) : false;

  // Calculate detailed DNA score if this is a related song
  const dnaScore: SongDnaScore | null =
    song && !isSource ? calculateSongDnaScore(sourceSong, song) : null;

  const handlePlay = () => {
    if (!song) return;
    void playSong(song);
  };

  const handleQueueNext = () => {
    if (!song) return;
    if (addToQueueNext(song)) {
      toast.success(`Queued "${song.title}" next`);
    }
  };

  const handleLike = () => {
    if (!song) return;
    toggleLike(String(song.id));
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-[#060814]/90 p-5 shadow-[0_0_35px_rgba(6,182,212,0.18)] backdrop-blur-2xl transition-all duration-300">
      {/* Glow highlight */}
      <div
        className="pointer-events-none absolute -right-20 -top-20 size-48 rounded-full blur-3xl opacity-30"
        style={{ backgroundColor: node.color }}
      />

      {/* Header with Close */}
      <div className="flex items-center justify-between pb-3 border-b border-cyan-500/15">
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-full animate-pulse"
            style={{ backgroundColor: node.color }}
          />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
            {isSource
              ? "Center Track"
              : isArtist
              ? "Artist Network Node"
              : "Connected Musical Node"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-xl text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
          aria-label="Close inspector"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Main Node Body */}
      <div className="mt-4 flex items-start gap-4">
        {/* Visual Artwork / Avatar */}
        <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl border border-cyan-500/30 bg-black/60 shadow-lg">
          {node.imageUrl ? (
            <SafeImage
              src={node.imageUrl}
              alt={node.label}
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-cyan-400/40">
              {isArtist ? <User className="size-8" /> : <Music2 className="size-8" />}
            </div>
          )}
          {isCurrentPlaying && isPlaying && (
            <div className="absolute inset-0 grid place-items-center bg-black/50">
              <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
            </div>
          )}
        </div>

        {/* Text Info */}
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-base font-black text-tx-heading tracking-tight">
            {node.label}
          </h4>
          <p className="truncate text-xs font-medium text-cyan-200/70 mt-0.5">
            {node.subLabel}
          </p>

          {/* Badges */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {isSource ? (
              <span className="rounded-full border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                Current Anchor
              </span>
            ) : dnaScore ? (
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide",
                  dnaScore.badgeColor
                )}
              >
                {dnaScore.overallScore}% DNA Match
              </span>
            ) : null}

            {song?.genre && (
              <span className="rounded-full border border-violet-500/30 bg-violet-950/40 px-2 py-0.5 text-[10px] text-violet-300">
                {song.genre}
              </span>
            )}
            {song?.language && (
              <span className="rounded-full border border-blue-500/30 bg-blue-950/40 px-2 py-0.5 text-[10px] text-blue-300">
                {song.language}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Connection Rationale & Dimensional Scores */}
      {dnaScore && (
        <div className="mt-4 space-y-2 rounded-2xl border border-cyan-500/15 bg-black/40 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
            <Sparkles className="size-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">{dnaScore.primaryExplanation}</span>
          </div>

          {dnaScore.serendipityBridge && (
            <p className="text-[11px] italic text-amber-300/90 pl-5">
              {dnaScore.serendipityBridge}
            </p>
          )}

          {/* Dimension score meters */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-cyan-500/10 text-[11px]">
            <div>
              <div className="flex justify-between text-cyan-300/60 mb-1">
                <span>Artist Kinship</span>
                <span className="font-mono">{dnaScore.dimensions.artist.percentage}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-cyan-950/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-full"
                  style={{ width: `${dnaScore.dimensions.artist.percentage}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-cyan-300/60 mb-1">
                <span>Genre Kinship</span>
                <span className="font-mono">{dnaScore.dimensions.genre.percentage}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-cyan-950/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                  style={{ width: `${dnaScore.dimensions.genre.percentage}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-cyan-300/60 mb-1">
                <span>Language & Mood</span>
                <span className="font-mono">
                  {Math.round(
                    (dnaScore.dimensions.language.percentage +
                      dnaScore.dimensions.mood.percentage) /
                      2
                  )}
                  %
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-cyan-950/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full"
                  style={{
                    width: `${Math.round(
                      (dnaScore.dimensions.language.percentage +
                        dnaScore.dimensions.mood.percentage) /
                        2
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-cyan-300/60 mb-1">
                <span>Soundtrack / Era</span>
                <span className="font-mono">
                  {Math.round(
                    (dnaScore.dimensions.project.percentage +
                      dnaScore.dimensions.era.percentage) /
                      2
                  )}
                  %
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-cyan-950/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-fuchsia-500 to-amber-500 rounded-full"
                  style={{
                    width: `${Math.round(
                      (dnaScore.dimensions.project.percentage +
                        dnaScore.dimensions.era.percentage) /
                        2
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Controls for Song Nodes */}
      {song && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlay}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-bold text-tx-active shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:brightness-110 active:scale-95 transition"
          >
            <Play className="size-3.5 fill-current" />
            <span>Play Track</span>
          </button>

          <button
            type="button"
            onClick={handleQueueNext}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-cyan-950/30 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition active:scale-95"
            title="Queue next"
          >
            <Plus className="size-3.5" />
            <span>Queue</span>
          </button>

          <button
            type="button"
            onClick={handleLike}
            className={cn(
              "grid size-9 place-items-center rounded-xl border transition active:scale-95",
              liked
                ? "border-rose-500/40 bg-rose-500/20 text-rose-400"
                : "border-cyan-500/25 bg-cyan-950/30 text-cyan-300 hover:text-tx-hover"
            )}
            title={liked ? "Unlike" : "Like"}
          >
            <Heart className={cn("size-4", liked && "fill-current")} />
          </button>

          {!isSource && (
            <button
              type="button"
              onClick={() => onPivotSong(String(song.id))}
              className="flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-950/40 px-3 py-2 text-xs font-bold text-violet-200 hover:border-violet-400 hover:bg-violet-500/20 transition active:scale-95"
              title="Explore this track's DNA"
            >
              <GitFork className="size-3.5 text-violet-400" />
              <span>Pivot DNA</span>
            </button>
          )}
        </div>
      )}

      {/* Artist Node Actions */}
      {isArtist && (
        <div className="mt-4 flex items-center gap-2">
          <Link
            href={`/artists/${node.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-xs font-bold text-tx-metadata shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:brightness-110 transition"
          >
            <User className="size-3.5" />
            <span>View Artist Page</span>
            <ExternalLink className="size-3 ml-0.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
