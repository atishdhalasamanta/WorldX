"use client";

import SafeImage from "@/components/ui/SafeImage";
import {
  Play,
  Pause,
  Plus,
  Heart,
  GitFork,
  Sparkles,
  Music2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import type { SongWithDna } from "@/lib/song-dna/types";

interface SongDnaCardProps {
  item: SongWithDna;
  onPivotSong: (songId: string) => void;
  index?: number;
}

function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function SongDnaCard({ item, onPivotSong, index: _index = 0 }: SongDnaCardProps) {
  const { song, dna } = item;
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playSong, togglePlay, addToQueueNext } = usePlaybackAccess();

  const { isLiked, toggleLike } = useLikedSongs();
  const liked = isLiked(String(song.id));
  const isActive = currentSong && String(currentSong.id) === String(song.id);

  const handlePlayToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isActive) {
      togglePlay(song);
    } else {
      void playSong(song);
    }
  };

  const handleQueueNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (addToQueueNext(song)) {
      toast.success(`Queued "${song.title}" next`);
    }
  };

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleLike(String(song.id));
  };

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-cyan-500/15 bg-black/40 p-4 transition-all duration-300 hover:border-cyan-400/40 hover:bg-black/60 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)] backdrop-blur-xl">
      {/* Glow highlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full bg-cyan-500/10 blur-2xl group-hover:bg-cyan-500/20 transition duration-500" />

      {/* Top Section: Artwork & Quick Play */}
      <div>
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-cyan-500/20 bg-black">
          {song.image ? (
            <SafeImage
              src={song.image}
              alt={song.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-cyan-400/40">
              <Music2 className="size-12" />
            </div>
          )}

          {/* DNA Match Percentage Badge Overlay */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full border border-cyan-400/50 bg-black/75 px-2.5 py-1 backdrop-blur-md shadow-lg">
            <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-mono text-xs font-black text-cyan-200">
              {dna.overallScore}%
            </span>
          </div>

          {/* Badge Label (e.g. Direct DNA, Soundtrack Kin, Serendipity) */}
          <div className="absolute top-2.5 right-2.5">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-md",
                dna.badgeColor
              )}
            >
              {dna.badgeLabel}
            </span>
          </div>

          {/* Hover Play Button Overlay */}
          <button
            type="button"
            onClick={handlePlayToggle}
            aria-label={isActive && isPlaying ? "Pause track" : "Play track"}
            className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          >
            <div className="grid size-12 place-items-center rounded-2xl bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.6)] transform scale-90 group-hover:scale-100 transition duration-200">
              {isActive && isPlaying ? (
                <Pause className="size-5 fill-current" />
              ) : (
                <Play className="size-5 fill-current ml-0.5" />
              )}
            </div>
          </button>
        </div>

        {/* Title, Artist, & Album Info */}
        <div className="mt-3">
          <h3 className="truncate text-sm font-bold text-tx-heading tracking-tight group-hover:text-cyan-300 transition">
            {song.title}
          </h3>
          <p className="truncate text-xs text-cyan-200/60 mt-0.5">
            {song.artist}
          </p>
        </div>

        {/* Primary Explanation Pill */}
        <div className="mt-2.5 rounded-xl border border-cyan-500/10 bg-cyan-950/20 px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-200">
            <Sparkles className="size-3 text-cyan-400 shrink-0" />
            <span className="truncate">{dna.primaryExplanation}</span>
          </div>
          {dna.serendipityBridge && (
            <p className="mt-1 text-[10px] text-amber-300/80 italic line-clamp-1">
              {dna.serendipityBridge}
            </p>
          )}
        </div>

        {/* Mini Dimension Breakdown Tags */}
        <div className="mt-2 flex flex-wrap gap-1">
          {dna.dimensions.artist.score > 0 && (
            <span className="rounded-lg border border-violet-500/25 bg-violet-950/30 px-1.5 py-0.5 text-[9px] text-violet-300">
              Artist Kin
            </span>
          )}
          {dna.dimensions.genre.score > 0 && (
            <span className="rounded-lg border border-cyan-500/25 bg-cyan-950/30 px-1.5 py-0.5 text-[9px] text-cyan-300">
              Genre Kin
            </span>
          )}
          {dna.dimensions.project.score > 0 && (
            <span className="rounded-lg border border-fuchsia-500/25 bg-fuchsia-950/30 px-1.5 py-0.5 text-[9px] text-fuchsia-300">
              Soundtrack
            </span>
          )}
          {dna.dimensions.language.score > 0 && (
            <span className="rounded-lg border border-blue-500/25 bg-blue-950/30 px-1.5 py-0.5 text-[9px] text-blue-300">
              {song.language || "Language"}
            </span>
          )}
        </div>
      </div>

      {/* Footer Controls: Queue, Like, Pivot DNA */}
      <div className="mt-4 flex items-center justify-between pt-3 border-t border-cyan-500/10">
        <span className="font-mono text-[10px] text-cyan-300/40">
          {formatDuration(song.duration)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleQueueNext}
            className="grid size-7 place-items-center rounded-lg border border-cyan-500/20 bg-cyan-950/20 text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition"
            title="Play next in queue"
          >
            <Plus className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={handleLike}
            className={cn(
              "grid size-7 place-items-center rounded-lg border transition",
              liked
                ? "border-rose-500/40 bg-rose-500/20 text-rose-400"
                : "border-cyan-500/20 bg-cyan-950/20 text-cyan-300 hover:text-tx-hover"
            )}
            title={liked ? "Unlike" : "Like"}
          >
            <Heart className={cn("size-3.5", liked && "fill-current")} />
          </button>

          <button
            type="button"
            onClick={() => onPivotSong(String(song.id))}
            className="flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-950/30 px-2 py-1 text-[10px] font-bold text-violet-200 hover:bg-violet-500/20 hover:border-violet-400 transition"
            title="Explore this track's Song DNA"
          >
            <GitFork className="size-3 text-violet-400" />
            <span>DNA</span>
          </button>
        </div>
      </div>
    </div>
  );
}
