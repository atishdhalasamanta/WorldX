"use client";

import { usePlayerStore } from "@/lib/playerStore";
import { List, X, Pause } from "lucide-react";
import { MediaImage } from "@/components/media";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TuneXFlowControlBanner, WhyThisSongBadge } from "@/components/player/TuneXFlow";

type LibrarySong = {
  id: string;
  title: string;
  artist: string;
  cover_url: string | null;
  duration: number | null;
};

function toLibrarySong(song: {
  id: string | number;
  title: string;
  artist?: string;
  image?: string;
  duration?: number;
  cover_url?: string | null;
}): LibrarySong {
  return {
    id: String(song.id),
    title: song.title,
    artist: song.artist || "Unknown Artist",
    cover_url:
      song.cover_url ||
      song.image ||
      null,
    duration: song.duration ?? null,
  };
}

export default function QueueTab() {
  const queueEntries = usePlayerStore((state) => state.queueEntries);
  const songs = usePlayerStore((state) => state.songs);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const [isClearing, setIsClearing] = useState(false);

  const librarySongs = useMemo(
    () => queueEntries.map((entry) => ({
      ...toLibrarySong(entry.song),
      entryId: entry.id,
      explanation: entry.explanation,
    })),
    [queueEntries],
  );

  const handleRemove = (entryId: string) => {
    removeFromQueue(entryId);
  };

  const handleClearUpcoming = () => {
    setIsClearing(true);
    const store = usePlayerStore.getState();
    if (!store.currentSong) {
      store.clearQueue();
    } else {
      const currentSong = store.currentSong;
      store.clearQueue();
      store.setSongs([currentSong]);
      store.setCurrentSong(currentSong);
    }
    setTimeout(() => setIsClearing(false), 300);
  };

  if (songs.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-12 text-center rounded-3xl border border-cyan-500/10 bg-[#060a1a]/30">
        <div className="mb-6 grid size-24 place-items-center rounded-full bg-gradient-to-br from-cyan-950/40 to-indigo-950/30 border border-cyan-500/10">
          <List className="size-10 text-cyan-400/40" />
        </div>
        <h3 className="text-xl font-bold text-cyan-100 mb-2">Queue is empty</h3>
        <p className="text-sm text-cyan-200/50 max-w-sm">
          Add songs to your queue to start listening. Songs you queue will appear here in order.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-cyan-500/10 px-4 py-4">
        <div>
          <h2 className="text-2xl font-bold text-cyan-100">Queue</h2>
          <p className="text-sm text-cyan-300/50 mt-0.5">{songs.length} songs</p>
        </div>
        <button
          onClick={handleClearUpcoming}
          disabled={isClearing}
          className="flex items-center gap-2 text-sm text-cyan-300/70 hover:text-red-400/80 transition-colors disabled:opacity-50"
        >
          <X className="size-4" />
          <span>Clear Queue</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 scrollbar-hidden">
        <TuneXFlowControlBanner className="mb-3" />
        <div className="space-y-1.5">
          {librarySongs.map((song, idx) => {
            const isCurrent =
              currentSong && String(currentSong.id) === String(song.id);
            const isNowPlaying = isCurrent && isPlaying;

            return (
              <motion.div
                key={song.entryId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ delay: idx * 0.02 }}
                className={cn(
                  "flex items-center gap-4 rounded-xl border p-3 transition-all duration-200 group",
                  isCurrent
                    ? "border-cyan-400/30 bg-gradient-to-r from-cyan-900/15 to-transparent shadow-[0_0_20px_rgba(6,182,212,0.08)]"
                    : "border-cyan-500/10 bg-[#060a1a]/30 hover:bg-[#060a1a]/50 hover:border-cyan-500/20",
                )}
              >
                <div className="flex items-center justify-center w-8 text-cyan-300/40 text-xs font-medium shrink-0">
                  {isCurrent ? (
                    <Pause className="w-3 h-3 text-cyan-400 animate-pulse" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                <div className="relative size-12 shrink-0 rounded-lg overflow-hidden border border-cyan-500/10">
                  <MediaImage
                    src={song.cover_url}
                    alt={song.title}
                    aspectRatio="square"
                    fallbackType="song"
                    className="object-cover w-full h-full"
                    sizes="48px"
                    unoptimized
                  />
                  {isNowPlaying && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="w-2 h-2 bg-cyan-300 rounded-full animate-pulse" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "truncate text-sm font-medium",
                      isCurrent ? "text-cyan-200" : "text-cyan-100",
                    )}
                  >
                    {song.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="truncate text-xs text-cyan-300/50 max-w-[120px]">
                      {song.artist}
                    </p>
                    {song.explanation && (
                      <WhyThisSongBadge explanation={song.explanation} compact />
                    )}
                  </div>
                </div>

                {song.duration && (
                  <span className="text-xs text-cyan-300/40 font-mono shrink-0">
                    {Math.floor(song.duration / 60)}:{Math.floor(song.duration % 60).toString().padStart(2, "0")}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(song.entryId)}
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-cyan-300/40 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100",
                    isCurrent && "opacity-100",
                  )}
                  aria-label="Remove from queue"
                >
                  <X className="size-4" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
