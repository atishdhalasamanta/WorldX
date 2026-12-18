"use client";

import SafeImage from "@/components/ui/SafeImage";
import {
  Play,
  Pause,
  Shuffle,
  RotateCcw,
  Bookmark,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Clock,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import type { Song } from "@/types";
import type {
  ArchitectGenerationResult,
  ArchitectSongMatch,
} from "@/types/playlist-architect";

interface TracklistPreviewProps {
  result: ArchitectGenerationResult | null;
  trackMatches: ArchitectSongMatch[];
  onUpdateTracks: (newTracks: ArchitectSongMatch[]) => void;
  onOpenAddModal: () => void;
  onOpenReplaceModal: (song: Song) => void;
  onOpenSaveModal: () => void;
  onRegenerate: () => void;
  isGenerating: boolean;
}

export function TracklistPreview({
  result,
  trackMatches,
  onUpdateTracks,
  onOpenAddModal,
  onOpenReplaceModal,
  onOpenSaveModal,
  onRegenerate,
  isGenerating,
}: TracklistPreviewProps) {
  const { playSong, playCollection } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  // Compute live duration from current trackMatches
  const totalDurationSeconds = trackMatches.reduce((acc, match) => {
    const d = match.song.duration && match.song.duration > 0 ? match.song.duration : 210;
    return acc + d;
  }, 0);

  const targetDurationSeconds = result?.targetDurationSeconds || 30 * 60;
  const percentageFilled = Math.min(
    100,
    Math.round((totalDurationSeconds / targetDurationSeconds) * 100)
  );

  const formatDuration = (sec: number) => {
    if (!sec || sec <= 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const formatTotalTime = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
  };

  // Move track up
  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    const newTracks = [...trackMatches];
    const temp = newTracks[index - 1];
    newTracks[index - 1] = newTracks[index];
    newTracks[index] = temp;
    // update positions
    newTracks.forEach((t, i) => {
      t.position = i;
    });
    onUpdateTracks(newTracks);
  };

  // Move track down
  const handleMoveDown = (index: number) => {
    if (index >= trackMatches.length - 1) return;
    const newTracks = [...trackMatches];
    const temp = newTracks[index + 1];
    newTracks[index + 1] = newTracks[index];
    newTracks[index] = temp;
    newTracks.forEach((t, i) => {
      t.position = i;
    });
    onUpdateTracks(newTracks);
  };

  // Remove track
  const handleRemoveTrack = (index: number) => {
    const newTracks = trackMatches.filter((_, i) => i !== index);
    newTracks.forEach((t, i) => {
      t.position = i;
    });
    onUpdateTracks(newTracks);
  };

  // Shuffle preview order
  const handleShuffle = () => {
    const shuffled = [...trackMatches].sort(() => Math.random() - 0.5);
    shuffled.forEach((t, i) => {
      t.position = i;
    });
    onUpdateTracks(shuffled);
  };

  // Play All
  const handlePlayAll = () => {
    if (trackMatches.length === 0) return;
    const playerSongs = trackMatches
      .map((t) => mapDbSongToPlayer(t.song))
      .filter(Boolean);
    playCollection(playerSongs, 0);
  };

  // Preview single song
  const handlePlaySingle = (song: Song) => {
    const playerSong = mapDbSongToPlayer(song);
    playSong(playerSong);
  };

  if (!result && trackMatches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-3xl bg-[#060417]/40 border border-violet-500/15 backdrop-blur-xl">
        <div className="size-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 grid place-items-center mb-4 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
          <Sparkles className="size-8 animate-pulse" />
        </div>
        <h3 className="text-lg font-bold text-tx-heading mb-1.5">Playlist Studio Ready</h3>
        <p className="text-xs text-violet-300/70 max-w-sm mb-6">
          Configure your mood, language, target duration, and preferred artists on the left, then click
          &ldquo;Architect Smart Playlist&rdquo; to synthesize your custom mix.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Studio Header Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-b from-violet-950/40 via-[#07051a] to-[#040212] border border-violet-500/25 shadow-[0_12px_45px_rgba(0,0,0,0.4)] backdrop-blur-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/25">
                Studio Synthesis
              </span>
              <span className="text-xs text-violet-300/60 font-mono">
                {trackMatches.length} Tracks
              </span>
            </div>
            <h2 className="text-xl font-black text-tx-heading truncate tracking-tight">
              {result?.suggestedTitle || "Architect Generated Tracklist"}
            </h2>
            <p className="text-xs text-violet-300/70 line-clamp-2 mt-0.5">
              {result?.suggestedDescription || "Custom smart playlist generated from real catalogue metadata."}
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              onClick={handlePlayAll}
              disabled={trackMatches.length === 0}
              size="sm"
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            >
              <Play className="size-3.5 fill-black mr-1.5" /> Play All
            </Button>
            <Button
              onClick={handleShuffle}
              disabled={trackMatches.length === 0}
              size="sm"
              variant="outline"
              className="bg-white/[0.04] border-violet-500/25 text-violet-200 hover:text-tx-hover rounded-xl"
            >
              <Shuffle className="size-3.5 mr-1.5" /> Shuffle
            </Button>
            <Button
              onClick={onRegenerate}
              disabled={isGenerating}
              size="sm"
              variant="outline"
              className="bg-white/[0.04] border-violet-500/25 text-violet-200 hover:text-tx-hover rounded-xl"
            >
              <RotateCcw className={`size-3.5 mr-1.5 ${isGenerating ? "animate-spin" : ""}`} />{" "}
              Regenerate
            </Button>
            <Button
              onClick={onOpenSaveModal}
              disabled={trackMatches.length === 0}
              size="sm"
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-tx-primary font-semibold rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.3)]"
            >
              <Bookmark className="size-3.5 mr-1.5" /> Save Playlist
            </Button>
          </div>
        </div>

        {/* Duration Fitting Progress Bar */}
        <div className="p-3.5 rounded-2xl bg-black/40 border border-violet-500/20 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-violet-200 flex items-center gap-1.5">
              <Clock className="size-3.5 text-cyan-400" /> Duration Fit:
              <span className="font-mono text-cyan-300 ml-1">
                {formatTotalTime(totalDurationSeconds)}
              </span>
              <span className="text-violet-400/60 font-mono">
                / {Math.round(targetDurationSeconds / 60)}m target
              </span>
            </span>

            <span className="font-mono text-xs font-bold text-cyan-400">
              {percentageFilled}% Filled
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-violet-950/60 overflow-hidden relative">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 transition-all duration-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]"
              style={{ width: `${percentageFilled}%` }}
            />
          </div>
        </div>

        {/* Catalogue Availability Explanation Notice */}
        {result?.catalogueNotice && (
          <div className="mt-3 p-3 rounded-2xl bg-cyan-950/20 border border-cyan-500/30 flex items-start gap-2.5 text-xs text-cyan-200">
            <Info className="size-4 text-cyan-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-semibold text-cyan-300">Catalogue Availability Notice</div>
              <p className="text-[11px] text-cyan-200/80 mt-0.5 leading-relaxed">
                {result.catalogueNotice}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tracklist Items Card */}
      <div className="p-4 rounded-3xl bg-[#060417]/70 border border-violet-500/20 backdrop-blur-xl space-y-3">
        <div className="flex items-center justify-between px-2 pb-1 border-b border-violet-500/15">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-300/80">
            Curated Tracks ({trackMatches.length})
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={onOpenAddModal}
            className="text-xs text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 rounded-xl font-semibold flex items-center gap-1.5"
          >
            <Plus className="size-3.5" /> Add Track
          </Button>
        </div>

        {trackMatches.length === 0 ? (
          <div className="py-12 text-center text-violet-400/60 text-xs">
            No tracks in current mix. Click &ldquo;Add Track&rdquo; or adjust filters to regenerate.
          </div>
        ) : (
          <div className="space-y-2">
            {trackMatches.map((match, index) => {
              const song = match.song;
              const isCurrentSong = currentSong && String(currentSong.id) === String(song.id);
              const isPlayingThis = isCurrentSong && isPlaying;
              const coverUrl =
                song.cover_url ||
                (song as unknown as { image_url?: string }).image_url ||
                (song as unknown as { image?: string }).image ||
                "https://res.cloudinary.com/dwmu4vsdb/image/upload/v1792650379/tunex/artists/cover/xvwf2q7lyvawostjsrqo.jpg";

              return (
                <div
                  key={`${song.id}-${index}`}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-2xl border transition-all gap-3 group ${
                    isPlayingThis
                      ? "bg-cyan-500/10 border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                      : "bg-white/[0.02] hover:bg-violet-500/10 border-violet-500/10 hover:border-violet-500/30"
                  }`}
                >
                  {/* Left: Reorder Controls + Cover + Info */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Index & Reordering */}
                    <div className="flex flex-col items-center justify-center gap-0.5 shrink-0 text-violet-400/50">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        title="Move Up"
                        className="hover:text-cyan-300 disabled:opacity-20 p-0.5"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <span className="font-mono text-[11px] font-bold text-violet-400/80">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMoveDown(index)}
                        disabled={index === trackMatches.length - 1}
                        title="Move Down"
                        className="hover:text-cyan-300 disabled:opacity-20 p-0.5"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                    </div>

                    {/* Artwork + Play Hover Overlay */}
                    <div
                      className="relative size-12 rounded-xl overflow-hidden shrink-0 bg-violet-950/40 border border-violet-500/20 cursor-pointer group/art"
                      onClick={() => handlePlaySingle(song)}
                    >
                      <SafeImage
                        src={coverUrl}
                        alt={song.title}
                        fill
                        className="object-cover transition-transform group-hover/art:scale-105"
                        sizes="48px"
                      />
                      <div className="absolute inset-0 bg-black/40 grid place-items-center opacity-0 group-hover/art:opacity-100 transition-opacity">
                        {isPlayingThis ? (
                          <Pause className="size-5 text-cyan-300 fill-cyan-300" />
                        ) : (
                          <Play className="size-5 text-cyan-300 fill-cyan-300" />
                        )}
                      </div>
                      {isPlayingThis && (
                        <div className="absolute bottom-1 right-1 size-2 rounded-full bg-cyan-400 animate-ping" />
                      )}
                    </div>

                    {/* Title + Artist + Match Badge */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`text-sm font-semibold truncate ${
                            isPlayingThis ? "text-cyan-300" : "text-tx-heading group-hover:text-cyan-200"
                          }`}
                        >
                          {song.title}
                        </h4>
                        {song.has_video && (
                          <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                            VIDEO
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-violet-300/70 truncate">{song.artist}</p>

                      {/* Reason a song matches filters */}
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-medium flex items-center gap-1 shadow-sm">
                          <Sparkles className="size-2.5 text-cyan-400" />
                          <span>{match.matchExplanation}</span>
                        </span>
                        {match.matchTags?.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="text-[9px] px-1.5 py-0.2 rounded bg-violet-500/10 border border-violet-500/20 text-violet-300/80"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Duration + Replace + Remove Buttons */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-violet-500/10">
                    <span className="text-xs font-mono text-violet-300/70 flex items-center gap-1">
                      <Clock className="size-3 text-cyan-400/60" />{" "}
                      {formatDuration(song.duration && song.duration > 0 ? song.duration : 210)}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => onOpenReplaceModal(song)}
                        title="Replace Track"
                        className="size-7 rounded-lg text-violet-300/60 hover:text-cyan-300 hover:bg-violet-500/15"
                      >
                        <RefreshCw className="size-3.5" />
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleRemoveTrack(index)}
                        title="Remove from Playlist"
                        className="size-7 rounded-lg text-rose-300/60 hover:text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
