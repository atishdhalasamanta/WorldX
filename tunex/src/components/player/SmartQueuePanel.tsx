"use client";

import { Reorder } from "framer-motion";
import {
  GripVertical,
  Play,
  Pause,
  X,
  ListMusic,
  Shuffle,
  Repeat2,
  Save,
  Trash2,
  Sparkles,
  Clock,
  Heart,
  History,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { usePlayerStore } from "@/lib/playerStore";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { toast } from "sonner";
import { useState } from "react";
import { TuneXFlowControlBanner, WhyThisSongBadge } from "@/components/player/TuneXFlow";
import { ListeningSessionHistoryPanel } from "@/components/player/ListeningSessionHistoryPanel";
import { cn } from "@/lib/utils";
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

export type SmartQueuePanelProps = {
  onSaveAsPlaylist?: () => void;
};

export function SmartQueuePanel({ onSaveAsPlaylist }: SmartQueuePanelProps) {
  const queueEntries = usePlayerStore((s) => s.queueEntries);
  const songs = usePlayerStore((s) => s.songs);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const autoplayEnabled = usePlayerStore((s) => s.autoplayEnabled);
  const autoplayLoading = usePlayerStore((s) => s.autoplayLoading);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleAutoplay = usePlayerStore((s) => s.toggleAutoplay);
  const addToQueueNext = usePlayerStore((s) => s.addToQueueNext);
  const listeningSessionHistory = usePlayerStore((s) => s.listeningSessionHistory);

  const { isLiked, toggleLike } = useLikedSongs();

  const [activeTab, setActiveTab] = useState<"queue" | "history">("queue");
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [, setIsDragging] = useState(false);

  const formatTime = (seconds?: number) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const totalDuration = songs.reduce(
    (acc, song) => acc + (song.duration || 0),
    0
  );

  const handlePlayPause = () => {
    if (!currentSong) return;
    togglePlay();
  };

  const handleRemove = (entryId: string) => {
    removeFromQueue(entryId);
    toast.success("Removed from queue");
  };

  const handleClearUpcoming = () => {
    const store = usePlayerStore.getState();
    if (!store.currentSong) {
      store.clearQueue();
    } else {
      const currentSong = store.currentSong;
      store.clearQueue();
      store.setSongs([currentSong]);
      store.setCurrentSong(currentSong);
    }
    toast.success("Upcoming queue cleared");
  };

  const handleShuffle = () => {
    usePlayerStore.getState().shuffleQueue();
    toast.success("Queue shuffled");
  };

  const handleRepeatCycle = () => {
    cycleRepeatMode();
  };

  const handlePlayNext = (songId: string | number) => {
    const song = songs.find((s) => String(s.id) === String(songId));
    if (!song) return;
    addToQueueNext(song);
    toast.success(`Playing "${song.title}" next`);
  };

  const getRepeatLabel = () => {
    if (repeatMode === "one") return "Repeat One";
    if (repeatMode === "all") return "Repeat All";
    return "Repeat Off";
  };

  const getRepeatColor = () => {
    if (repeatMode === "one") return "text-cyan-400";
    if (repeatMode === "all") return "text-violet-400";
    return "text-violet-300/70";
  };

  return (
    <div className="flex h-full flex-col">
      {/* Top Header & Tabs */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 px-4 py-2.5 bg-[#0A0B14]/60">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/40 border border-cyan-500/15">
          <button
            type="button"
            onClick={() => setActiveTab("queue")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 rounded-lg font-display text-xs font-semibold tracking-wide transition-all",
              activeTab === "queue"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-tx-muted hover:text-tx-hover"
            )}
          >
            <ListMusic className="size-3.5" />
            <span>Queue</span>
            <span className="rounded-full bg-cyan-950/60 px-1.5 py-0.2 font-mono text-numeric text-[10px] text-cyan-300">
              {songs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 rounded-lg font-display text-xs font-semibold tracking-wide transition-all",
              activeTab === "history"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-tx-muted hover:text-tx-hover"
            )}
          >
            <History className="size-3.5" />
            <span>History</span>
            {listeningSessionHistory.length > 0 && (
              <span className="rounded-full bg-violet-950/60 px-1.5 py-0.2 font-mono text-numeric text-[10px] text-violet-300">
                {listeningSessionHistory.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "queue" && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleAutoplay()}
              className={`grid size-8 place-items-center rounded-full transition ${
                autoplayEnabled
                  ? "text-cyan-400 bg-cyan-500/20"
                  : "text-cyan-300/70 hover:bg-cyan-950/30 hover:text-cyan-100"
              }`}
              aria-label={autoplayEnabled ? "Disable autoplay" : "Enable autoplay"}
              title={autoplayEnabled ? "Disable autoplay" : "Enable autoplay"}
            >
              <Sparkles className="size-4" />
            </button>
            {autoplayLoading && (
              <div className="grid size-8 place-items-center rounded-full">
                <svg
                  className="size-4 animate-spin text-cyan-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                </svg>
              </div>
            )}
            <button
              type="button"
              onClick={handleShuffle}
              className={`grid size-8 place-items-center rounded-full transition ${
                isShuffle
                  ? "text-cyan-400 bg-cyan-500/20"
                  : "text-cyan-300/70 hover:bg-cyan-950/30 hover:text-cyan-100"
              }`}
              aria-label="Shuffle"
              title="Shuffle"
            >
              <Shuffle className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleRepeatCycle}
              className={`grid size-8 place-items-center rounded-full transition ${getRepeatColor()}`}
              aria-label={getRepeatLabel()}
              title={getRepeatLabel()}
            >
              <Repeat2 className="size-4" />
            </button>
            {onSaveAsPlaylist && (
              <button
                type="button"
                onClick={onSaveAsPlaylist}
                className="grid size-8 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-950/30 hover:text-cyan-100 transition"
                aria-label="Save as playlist"
                title="Save as playlist"
              >
                <Save className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsConfirmClearOpen(true)}
              className="grid size-8 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-950/30 hover:text-red-400 transition"
              aria-label="Clear upcoming queue"
              title="Clear upcoming"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        )}
      </div>

      {activeTab === "history" ? (
        <div className="flex-1 min-h-0">
          <ListeningSessionHistoryPanel variant="embedded" />
        </div>
      ) : (
        <>
          {/* TuneX Flow Banner */}
          <div className="p-3 pb-0">
            <TuneXFlowControlBanner />
          </div>

          {/* Currently Playing */}
          {currentSong && (
            <div className="border-b border-cyan-500/10 px-4 py-3">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-tx-secondary">
                Now Playing
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="relative aspect-square w-12 shrink-0 overflow-hidden rounded-lg">
                  <SafeImage
                    src={currentSong.image || "/covers/default.png"}
                    alt={currentSong.title}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-sm font-semibold text-tx-metadata">
                    {currentSong.title}
                  </p>
                  <p className="font-sans truncate text-xs text-tx-secondary/80">
                    {currentSong.artist}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePlayPause}
                  className="grid size-9 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-950/30 hover:text-cyan-100 transition"
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="size-4" />
                  ) : (
                    <Play className="size-4 fill-current" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && songs.length <= 1 && (
            <div className="border-b border-cyan-500/10 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300/60">
                Recently Played
              </p>
              <div className="mt-2 space-y-1">
                {recentlyPlayed.slice(0, 3).map((song) => (
                  <div
                    key={song.id}
                    className="flex items-center gap-3 rounded-lg p-2 text-sm text-cyan-100/70 hover:bg-cyan-950/30 hover:text-cyan-100 transition cursor-pointer"
                    onClick={() => usePlayerStore.getState().playSong(song)}
                  >
                    <div className="relative aspect-square w-8 shrink-0 overflow-hidden rounded-md">
                      <SafeImage
                        src={song.image || "/covers/default.png"}
                        alt={song.title}
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    </div>
                    <span className="min-w-0 flex-1 truncate">{song.title}</span>
                    <span className="text-xs text-cyan-300/50">
                      {formatTime(song.duration)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Next Up */}
          <div className="flex-1 overflow-y-auto p-2 scrollbar-hidden">
            <div className="flex items-center justify-between px-2 mb-2">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-tx-secondary">
                Next Up
              </p>
              <span className="font-mono text-numeric text-[10px] text-tx-metadata">
                {formatTime(totalDuration)}
              </span>
            </div>

            {songs.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
                <ListMusic className="size-8 text-cyan-400/40" />
                <p className="font-display text-sm font-semibold text-tx-primary">Queue is empty</p>
                <p className="font-sans text-xs text-tx-muted">Play a song or start radio to fill the flow</p>
              </div>
            ) : (
              <Reorder.Group
                axis="y"
                values={songs}
                onReorder={(newOrder) => {
                  usePlayerStore.getState().setSongs(newOrder);
                }}
                className="space-y-1"
              >
                {songs.map((song, index) => {
                  const active =
                    currentSong && String(currentSong.id) === String(song.id);
                  const entry = queueEntries.find(
                    (e) => String(e.songId) === String(song.id)
                  );
                  const songIsLiked = isLiked(String(song.id));

                  return (
                    <Reorder.Item
                      key={entry ? entry.id : `${song.id}-${index}`}
                      value={song}
                      onDragStart={() => setIsDragging(true)}
                      onDragEnd={() => setIsDragging(false)}
                      className="group flex items-center gap-2 rounded-xl p-2 transition cursor-grab active:cursor-grabbing hover:bg-white/[0.04]"
                      whileDrag={{ scale: 1.02, zIndex: 10 }}
                    >
                      <div className="flex items-center gap-1 text-cyan-300/50 pl-1">
                        <GripVertical className="size-4 opacity-0 group-hover:opacity-100 transition" />
                        <span className="font-mono text-numeric text-xs text-cyan-300/60 w-5 text-right">
                          {index + 1}
                        </span>
                      </div>

                      <div className="relative aspect-square w-10 shrink-0 overflow-hidden rounded-lg bg-black/40">
                        <SafeImage
                          src={song.image || "/covers/default.png"}
                          alt={song.title}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                        {active && isPlaying && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                            <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
                          </div>
                        )}
                      </div>

                      <div
                        className="flex-1 cursor-pointer min-w-0"
                        onClick={() => {
                          if (active) return;
                          usePlayerStore.getState().playSong(song, {
                            context: usePlayerStore.getState().playbackContext ?? undefined,
                          });
                        }}
                      >
                        <div className="flex items-center gap-1.5">
                          <p
                            className={cn(
                              "font-display truncate text-sm font-medium tracking-tight",
                              active ? "text-cyan-300" : "text-tx-primary group-hover:text-cyan-200"
                            )}
                          >
                            {song.title}
                          </p>
                          {active && (
                            <span className="font-display text-[10px] font-semibold text-cyan-400 shrink-0">
                              • Playing
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="font-sans truncate text-xs text-tx-secondary/80 max-w-[120px]">
                            {song.artist}
                          </p>
                          {entry?.explanation && (
                            <WhyThisSongBadge explanation={entry.explanation} compact />
                          )}
                          {entry?.isManual && (
                            <span className="font-display text-[9px] text-tx-muted font-semibold uppercase">Added</span>
                          )}
                        </div>
                      </div>

                      <span className="font-mono text-numeric text-xs text-tx-metadata shrink-0">
                        {formatTime(song.duration)}
                      </span>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLike(String(song.id));
                          }}
                          className={cn(
                            "grid size-7 place-items-center rounded-full transition",
                            songIsLiked
                              ? "text-rose-400"
                              : "text-tx-muted hover:text-tx-hover opacity-0 group-hover:opacity-100"
                          )}
                          aria-label={songIsLiked ? "Unlike" : "Like"}
                          title={songIsLiked ? "Unlike" : "Like"}
                        >
                          <Heart className={cn("size-3.5", songIsLiked && "fill-current")} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlayNext(song.id)}
                          className="grid size-7 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-950/30 hover:text-cyan-100 transition opacity-0 group-hover:opacity-100"
                          aria-label="Play next"
                          title="Play next"
                        >
                          <Play className="size-3 fill-current ml-0.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const entryId =
                              entry?.id ||
                              `${song.id}-${index}`;
                            handleRemove(entryId);
                          }}
                          className="grid size-7 place-items-center rounded-full text-cyan-300/70 hover:bg-cyan-950/30 hover:text-red-400 transition opacity-0 group-hover:opacity-100"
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

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-cyan-500/20 px-4 py-2 font-mono text-numeric text-xs text-cyan-300/60">
            <div className="flex items-center gap-1 font-sans">
              <Clock className="size-3" />
              <span>Autoplay: {autoplayEnabled ? "On" : "Off"}</span>
            </div>
            <span><span className="font-mono text-numeric">{songs.length}</span> songs in queue</span>
          </div>
        </>
      )}

      {/* Confirmation Dialog for Clearing Queue */}
      <AlertDialog open={isConfirmClearOpen} onOpenChange={setIsConfirmClearOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-rose-400">Clear Upcoming Queue?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              This will remove all upcoming tracks from your queue. Your currently playing song will keep playing.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleClearUpcoming();
                setIsConfirmClearOpen(false);
              }}
              className="bg-rose-600 hover:bg-rose-500 text-white font-medium"
            >
              Clear Queue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}