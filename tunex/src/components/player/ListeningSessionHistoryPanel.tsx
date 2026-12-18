"use client";

import { useState } from "react";
import { usePlayerStore, type Song } from "@/lib/playerStore";
import {
  Clock,
  Play,
  ListPlus,
  Radio,
  Trash2,
  X,
  Headphones,
  History,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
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
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ListeningSessionHistoryPanelProps {
  onClose?: () => void;
  className?: string;
  variant?: "drawer" | "embedded";
}

function formatSessionTime(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hours}h ${remMins}m`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return `${mins}m ago`;
  }
  const hours = Math.floor(diffSec / 3600);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ListeningSessionHistoryPanel({
  onClose,
  className,
  variant = "drawer",
}: ListeningSessionHistoryPanelProps) {
  const history = usePlayerStore((s) => s.listeningSessionHistory);
  const clearHistory = usePlayerStore((s) => s.clearListeningSessionHistory);
  const playSong = usePlayerStore((s) => s.playSong);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  // Compute session statistics
  const totalDuration = history.reduce((acc, item) => acc + (item.duration || 0), 0);
  const totalSongs = history.length;

  const handlePlay = (song: Song) => {
    playSong(song);
    toast.success(`Playing "${song.title}"`);
  };

  const handleAddToQueue = (song: Song) => {
    addToQueue(song, { isManual: true });
    toast.success(`Added "${song.title}" to queue`);
  };

  const handleStartRadio = (song: Song) => {
    usePlayerStore.getState().startRadio({
      type: "song",
      id: String(song.id),
      name: song.title,
    });
    toast.success(`Starting ${song.title} Radio`, {
      description: "Playing songs with matching artist, genre, and mood flow.",
    });
  };

  const handleClear = () => {
    clearHistory();
    fetch("/api/user/history?all=true", { method: "DELETE" }).catch(() => {});
    setIsConfirmClearOpen(false);
    toast.success("Listening history cleared");
  };

  const content = (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-cyan-500/20 px-5 py-4 bg-[#0A0B14]/80">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-cyan-100">
            <History className="size-4 text-cyan-400" />
            <h2 className="text-sm font-semibold uppercase tracking-[0.25em]">
              Session History
            </h2>
          </div>
          <p className="mt-1 text-xs text-cyan-300/50">
            {totalSongs} {totalSongs === 1 ? "track" : "tracks"}
            {" · "}
            {formatSessionTime(totalDuration)} listened this session
          </p>
        </div>

        <div className="flex items-center gap-1">
          {history.length > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setIsConfirmClearOpen(true)}
                  className="grid size-8 place-items-center rounded-full text-tx-muted hover:bg-rose-500/20 hover:text-rose-300 transition"
                  aria-label="Clear session history"
                >
                  <Trash2 className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">Clear history</TooltipContent>
            </Tooltip>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-full text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Metric Pills */}
      {totalSongs > 0 && (
        <div className="grid grid-cols-2 gap-2 p-3 bg-cyan-950/20 border-b border-cyan-500/10">
          <div className="flex items-center gap-2 rounded-xl bg-black/30 p-2.5 border border-cyan-500/10">
            <Headphones className="size-4 text-cyan-400" />
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-cyan-400/70">Tracks</p>
              <p className="text-sm font-semibold text-tx-primary">{totalSongs}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-black/30 p-2.5 border border-cyan-500/10">
            <Clock className="size-4 text-violet-400" />
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-violet-400/70">Time Heard</p>
              <p className="text-sm font-semibold text-tx-primary">{formatSessionTime(totalDuration)}</p>
            </div>
          </div>
        </div>
      )}

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-hidden">
        {history.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="size-12 rounded-2xl bg-cyan-950/40 border border-cyan-500/20 grid place-items-center text-cyan-400">
              <History className="size-6 opacity-60" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-cyan-100">No session history yet</h3>
              <p className="text-xs text-cyan-300/50 mt-1 max-w-xs">
                Songs played during your current listening session will appear here with time listened.
              </p>
            </div>
          </div>
        ) : (
          history.map((item, index) => {
            const isCurrentlyPlaying = currentSong && String(currentSong.id) === String(item.songId);
            const song = item.song || {
              id: item.songId,
              title: "Track",
              artist: "Artist",
              image: "/covers/default.png",
              audio: "",
            };

            return (
              <div
                key={`${item.songId}-${item.playedAt}-${index}`}
                className={cn(
                  "group flex items-center gap-3 rounded-xl p-2 transition border",
                  isCurrentlyPlaying
                    ? "border-cyan-400/30 bg-cyan-500/10"
                    : "border-transparent bg-white/[0.02] hover:bg-white/[0.05] hover:border-cyan-500/20"
                )}
              >
                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-black/50">
                  <SafeImage
                    src={song.image || song.cover_url || "/covers/default.png"}
                    alt={song.title}
                    fill
                    sizes="40px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handlePlay(song)}
                    className="absolute inset-0 grid place-items-center bg-black/60 opacity-0 group-hover:opacity-100 transition text-tx-primary"
                    aria-label={`Replay ${song.title}`}
                  >
                    <Play className="size-4 fill-current ml-0.5" />
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className={cn("truncate text-xs font-semibold", isCurrentlyPlaying ? "text-cyan-300" : "text-tx-primary")}>
                      {song.title}
                    </p>
                    {isCurrentlyPlaying && (
                      <span className="shrink-0 size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-tx-muted">
                    <span className="truncate max-w-[120px]">{song.artist}</span>
                    <span>•</span>
                    <span className="text-cyan-300/70">{formatRelativeTime(item.playedAt)}</span>
                    {item.duration > 0 && (
                      <>
                        <span>•</span>
                        <span>{formatSessionTime(item.duration)}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => handleStartRadio(song)}
                        className="grid size-7 place-items-center rounded-lg text-cyan-300 hover:bg-cyan-500/20 transition"
                        aria-label="Start Song Radio"
                      >
                        <Radio className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">Start Radio</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => handleAddToQueue(song)}
                        className="grid size-7 place-items-center rounded-lg text-tx-muted hover:bg-white/10 hover:text-tx-hover transition"
                        aria-label="Add to Queue"
                      >
                        <ListPlus className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">Add to Queue</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirmation Dialog for Clearing History */}
      <AlertDialog open={isConfirmClearOpen} onOpenChange={setIsConfirmClearOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-rose-400">Clear Listening History?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              This will remove all tracks from your listening history session. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClear}
              className="bg-rose-600 hover:bg-rose-500 text-white font-medium"
            >
              Clear History
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  if (variant === "embedded") {
    return <div className={cn("h-full w-full", className)}>{content}</div>;
  }

  return (
    <aside
      aria-label="Listening session history"
      className={cn(
        "pointer-events-auto absolute inset-y-0 right-0 z-40 flex w-full max-w-[min(26rem,100vw)] flex-col border-l border-cyan-500/20 bg-[#07080F]/95 shadow-[-30px_0_80px_rgba(0,0,0,0.7)] backdrop-blur-2xl",
        className
      )}
    >
      {content}
    </aside>
  );
}
