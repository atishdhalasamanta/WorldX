"use client";

import { useMemo, useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Reorder } from "framer-motion";
import {
  ListMusic,
  Play,
  X,
  GripVertical,
  Shuffle,
  Trash2,
  Sparkles,
  Heart,
  History,
  Music2,
  Repeat,
  Repeat1,
  Film,
} from "lucide-react";
import { toast } from "sonner";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { usePlayerStore, type Song, type QueueEntry } from "@/lib/playerStore";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { ListeningSessionHistoryPanel } from "@/components/player/ListeningSessionHistoryPanel";
import { SmartQueueDJ } from "./SmartQueueDJ";

type QueuePanelProps = {
  onClose?: () => void;
};

function formatTime(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function QueuePanel({ onClose }: QueuePanelProps) {
  const [activeTab, setActiveTab] = useState<"queue" | "history">("queue");
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const songs = usePlayerStore((s) => s.songs);
  const queueEntries = usePlayerStore((s) => s.queueEntries);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const autoplayEnabled = usePlayerStore((s) => s.autoplayEnabled);
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const playSong = usePlayerStore((s) => s.playSong);
  const setSongs = usePlayerStore((s) => s.setSongs);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const addToQueueNext = usePlayerStore((s) => s.addToQueueNext);
  const shuffleQueue = usePlayerStore((s) => s.shuffleQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const sessionHistory = usePlayerStore((s) => s.listeningSessionHistory);

  const { isLiked, toggleLike } = useLikedSongs();

  const totalDuration = useMemo(
    () => songs.reduce((acc, s) => acc + (s.duration || 0), 0),
    [songs]
  );

  const handleClearUpcoming = () => {
    if (!currentSong) {
      clearQueue();
    } else {
      clearQueue();
      setSongs([currentSong]);
    }
    toast.success("Upcoming queue cleared");
  };

  const handleShuffle = () => {
    shuffleQueue();
    toast.success("Queue shuffled");
  };



  const handlePlaySong = (song: Song) => {
    playSong(song, { openFullScreen: true });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between border-b border-cyan-500/15 px-5 py-3 bg-black/40 backdrop-blur-xl">
        <div className="flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-950/30 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("queue")}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition",
              activeTab === "queue"
                ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
          >
            <ListMusic className="size-3.5" />
            <span>Queue</span>
            <span className="rounded-full bg-cyan-950/60 px-1.5 py-0.2 text-[9px] text-cyan-300">
              {songs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition",
              activeTab === "history"
                ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
          >
            <History className="size-3.5" />
            <span>History</span>
            {sessionHistory.length > 0 && (
              <span className="rounded-full bg-violet-950/60 px-1.5 py-0.2 text-[9px] text-violet-300">
                {sessionHistory.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "queue" && (
          <div className="flex items-center gap-1">
            {/* Autoplay */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleAutoplay}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl border transition",
                    autoplayEnabled
                      ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                      : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:text-tx-hover"
                  )}
                  aria-label={autoplayEnabled ? "Disable autoplay" : "Enable autoplay"}
                >
                  <Sparkles className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Autoplay: {autoplayEnabled ? "On" : "Off"}</TooltipContent>
            </Tooltip>

            {/* Shuffle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleShuffle}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl border transition",
                    isShuffle
                      ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-300"
                      : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:text-tx-hover"
                  )}
                  aria-label="Shuffle queue"
                >
                  <Shuffle className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Shuffle Queue</TooltipContent>
            </Tooltip>

            {/* Repeat */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={cycleRepeatMode}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl border transition",
                    repeatMode !== "off"
                      ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                      : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:text-tx-hover"
                  )}
                  aria-label={`Repeat: ${repeatMode}`}
                >
                  {repeatMode === "one" ? (
                    <Repeat1 className="size-3.5" />
                  ) : (
                    <Repeat className="size-3.5" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>Repeat: {repeatMode.toUpperCase()}</TooltipContent>
            </Tooltip>

            {/* Clear Upcoming with Confirmation */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setIsConfirmClearOpen(true)}
                  disabled={songs.length === 0}
                  className="grid size-8 place-items-center rounded-xl border border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:border-rose-500/30 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-40 transition"
                  aria-label="Clear upcoming queue"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Clear Upcoming Queue</TooltipContent>
            </Tooltip>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="grid size-8 place-items-center rounded-xl text-cyan-200/60 hover:text-tx-hover transition ml-1"
                aria-label="Close queue"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {activeTab === "history" ? (
        <div className="flex-1 overflow-y-auto">
          <ListeningSessionHistoryPanel variant="embedded" />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hidden">
          {/* Currently Playing Card */}
          {currentSong && (
            <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-950/30 via-black/40 to-violet-950/20 p-3 shadow-[0_10px_30px_rgba(0,0,0,0.4)] backdrop-blur-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400 flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  Now Playing
                </span>
                <span className="text-[10px] font-mono text-cyan-300/50">
                  {formatTime(currentSong.duration)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative aspect-square w-12 shrink-0 overflow-hidden rounded-xl border border-cyan-500/20 bg-black">
                  {currentSong.image ? (
                    <SafeImage
                      src={currentSong.image}
                      alt={currentSong.title}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-cyan-400/40">
                      <Music2 className="size-5" />
                    </div>
                  )}
                  {isPlaying && (
                    <div className="absolute inset-0 grid place-items-center bg-black/40">
                      <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-tx-primary">
                    {currentSong.title}
                  </p>
                  <p className="truncate text-xs text-cyan-200/60">
                    {currentSong.artist}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Upcoming Queue Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-200/70">
                Next In Queue ({songs.length})
              </span>
              <span className="text-[11px] font-mono text-cyan-300/40">
                {formatTime(totalDuration)}
              </span>
            </div>

            {songs.length === 0 ? (
              <div className="rounded-2xl border border-cyan-500/10 bg-black/30 p-8 text-center space-y-2">
                <ListMusic className="size-8 text-cyan-400/40 mx-auto" />
                <p className="text-sm font-semibold text-tx-primary">Queue is empty</p>
                <p className="text-xs text-cyan-200/50">
                  Play songs or check recommendations below to add to your flow.
                </p>
              </div>
            ) : (
              <Reorder.Group
                axis="y"
                values={songs}
                onReorder={(newOrder) => setSongs(newOrder)}
                className="space-y-1.5"
              >
                {songs.map((song, index) => {
                  const active =
                    currentSong && String(currentSong.id) === String(song.id);
                  const entry = queueEntries.find(
                    (e: QueueEntry) => String(e.songId) === String(song.id)
                  );
                  const songLiked = isLiked(String(song.id));

                  return (
                    <Reorder.Item
                      key={entry ? entry.id : `${song.id}-${index}`}
                      value={song}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-2xl border p-2.5 transition backdrop-blur-lg select-none",
                        active
                          ? "border-cyan-400/40 bg-cyan-500/15 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                          : "border-cyan-500/10 bg-black/40 text-cyan-100 hover:border-cyan-500/25 hover:bg-white/[0.04]"
                      )}
                      whileDrag={{ scale: 1.02, zIndex: 20 }}
                    >
                      {/* Drag Handle & Index */}
                      <div className="flex items-center gap-1 text-cyan-300/40 cursor-grab active:cursor-grabbing pl-0.5">
                        <GripVertical className="size-4 opacity-0 group-hover:opacity-100 transition" />
                        <span className="w-5 text-right font-mono text-xs text-cyan-300/50">
                          {index + 1}
                        </span>
                      </div>

                      {/* Artwork */}
                      <div className="relative aspect-square w-10 shrink-0 overflow-hidden rounded-xl bg-black border border-cyan-500/15">
                        {song.image ? (
                          <SafeImage
                            src={song.image}
                            alt={song.title}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-cyan-400/40">
                            <Music2 className="size-4" />
                          </div>
                        )}
                        {active && isPlaying && (
                          <div className="absolute inset-0 grid place-items-center bg-black/40">
                            <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
                          </div>
                        )}
                      </div>

                      {/* Title & Artist */}
                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => handlePlaySong(song)}
                      >
                        <p
                          className={cn(
                            "truncate text-sm font-semibold",
                            active ? "text-cyan-300" : "text-tx-primary"
                          )}
                        >
                          {song.title}
                        </p>
                        <p className="truncate text-xs text-cyan-200/50">
                          {song.artist}
                        </p>
                      </div>

                      {/* Duration */}
                      <span className="text-xs font-mono text-cyan-300/40 tabular-nums shrink-0">
                        {formatTime(song.duration)}
                      </span>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-0.5">
                        {/* Video Mode (only when song genuinely has video) */}
                        {song.hasVideo && song.videoUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playSong(song, { openFullScreen: true, startInVideoMode: true });
                            }}
                            className="grid size-7 place-items-center rounded-xl text-cyan-300/70 hover:bg-cyan-500/20 hover:text-cyan-200 transition opacity-0 group-hover:opacity-100"
                            aria-label="Play in Video Mode"
                            title="Play in Video Mode"
                          >
                            <Film className="size-3.5" />
                          </button>
                        )}
                        {/* Like */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLike(String(song.id));
                          }}
                          className={cn(
                            "grid size-7 place-items-center rounded-xl transition",
                            songLiked
                              ? "text-rose-400"
                              : "text-cyan-200/40 hover:text-tx-hover opacity-0 group-hover:opacity-100"
                          )}
                          aria-label={songLiked ? "Unlike" : "Like"}
                        >
                          <Heart className={cn("size-3.5", songLiked && "fill-current")} />
                        </button>

                        {/* Play Next */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addToQueueNext(song);
                            toast.success(`Playing "${song.title}" next`);
                          }}
                          className="grid size-7 place-items-center rounded-xl text-cyan-200/50 hover:bg-cyan-500/20 hover:text-cyan-100 transition opacity-0 group-hover:opacity-100"
                          aria-label="Play next"
                          title="Play next"
                        >
                          <Play className="size-3 fill-current ml-0.5" />
                        </button>

                        {/* Remove */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const entryId = entry?.id || `${song.id}-${index}`;
                            removeFromQueue(entryId);
                          }}
                          className="grid size-7 place-items-center rounded-xl text-cyan-200/50 hover:bg-rose-500/20 hover:text-rose-400 transition opacity-0 group-hover:opacity-100"
                          aria-label="Remove from queue"
                          title="Remove from queue"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </Reorder.Item>
                  );
                })}
              </Reorder.Group>
            )}
          </div>

          {/* 4. Smart Queue DJ Continuity Assistant */}
          <div className="pt-2 border-t border-cyan-500/15">
            <SmartQueueDJ />
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Clearing Queue */}
      <AlertDialog open={isConfirmClearOpen} onOpenChange={setIsConfirmClearOpen}>
        <AlertDialogContent className="border border-violet-500/30 bg-[#111A32]/98 text-slate-100 rounded-2xl shadow-2xl backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-tx-heading flex items-center gap-2">
              <Trash2 className="size-4.5 text-rose-400" />
              <span>Clear Playback Queue?</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70 text-xs sm:text-sm">
              This will remove all upcoming tracks from your current playback queue. Your currently playing track will continue playing uninterrupted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel className="rounded-xl border-violet-500/20 bg-white/5 hover:bg-white/10 text-violet-200">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleClearUpcoming();
                setIsConfirmClearOpen(false);
              }}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-[0_0_15px_rgba(244,63,94,0.4)]"
            >
              Clear Queue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default QueuePanel;
