"use client";

import { useState, useEffect, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, Check, AlertCircle, X, Music, Loader2 } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchPartyMixCatalogue, addSongToPartyMixQueue } from "@/app/actions/partymix";
import type { Song } from "@/lib/playerStore";
import type { PartyMixQueueItem } from "@/types/partymix";
import { formatDuration } from "@/lib/utils";
import { toast } from "sonner";

interface AddSongModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  currentSongId: string | null;
  existingQueue: PartyMixQueueItem[];
  onSongAdded: () => void;
}

export function AddSongModal({
  isOpen,
  onClose,
  roomId,
  currentSongId,
  existingQueue,
  onSongAdded,
}: AddSongModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Song[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Load initial popular songs on open
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) setIsLoading(true);
    });

    searchPartyMixCatalogue("").then((songs) => {
      if (isMounted) {
        setResults(songs);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        setIsLoading(true);
        const songs = await searchPartyMixCatalogue(query);
        setResults(songs);
        setIsLoading(false);
      });
    }, 280);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleAddTrack = async (song: Song) => {
    try {
      setAddingId(song.id);
      const res = await addSongToPartyMixQueue(roomId, song.id);

      if (res.success) {
        toast.success(`Added "${song.title}" to PartyMix queue!`);
        onSongAdded();
        onClose();
      } else {
        toast.error(res.error || "Failed to add song to queue");
      }
    } catch (err) {
      toast.error("Failed to add song to queue");
      console.error(err);
    } finally {
      setAddingId(null);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative flex flex-col w-full max-w-xl max-h-[85vh] overflow-hidden rounded-3xl border border-violet-500/25 bg-[#090314]/95 p-6 shadow-[0_0_50px_rgba(139,92,246,0.3)] backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-violet-500/15">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-tx-heading flex items-center gap-2">
                <Music className="h-5 w-5 text-cyan-400" /> Add to PartyMix Queue
              </h2>
              <p className="text-xs text-violet-300/70">
                Search the genuine TuneX catalogue and suggest tracks for the room
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-2 text-violet-400 hover:bg-violet-500/10 hover:text-tx-hover transition"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative mt-4">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-violet-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by song title, artist, or album..."
              autoFocus
              className="pl-10 pr-4 py-2.5 rounded-xl border-violet-500/30 bg-violet-950/20 text-tx-metadata placeholder:text-violet-400/40 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40"
            />
            {isLoading && (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-cyan-400 animate-spin" />
            )}
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto mt-4 pr-1 space-y-2 min-h-[300px]">
            {results.length === 0 && !isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-violet-400/60">
                <Music className="h-10 w-10 mb-2 opacity-40" />
                <p className="text-sm">No tracks found matching &quot;{query}&quot;</p>
              </div>
            ) : (
              results.map((song) => {
                const isCurrentlyPlaying = song.id === currentSongId;
                const isAlreadyQueued = existingQueue.some(
                  (i) => i.songId === song.id && (i.status === "pending" || i.status === "playing")
                );
                const isAdding = addingId === song.id;

                return (
                  <div
                    key={song.id}
                    className="group flex items-center justify-between p-2.5 rounded-2xl border border-violet-500/10 bg-violet-950/20 hover:bg-violet-900/30 hover:border-violet-500/30 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative h-12 w-12 flex-shrink-0 rounded-xl overflow-hidden bg-violet-950 border border-violet-500/20">
                        <SafeImage
                          src={song.image || "/covers/default.png"}
                          alt={song.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="font-medium text-tx-metadata truncate text-sm">
                          {song.title}
                        </div>
                        <div className="text-xs text-violet-300/60 truncate flex items-center gap-2">
                          <span>{song.artist}</span>
                          {song.duration ? (
                            <>
                              <span>•</span>
                              <span>{formatDuration(song.duration)}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Action / Warning Badge */}
                    <div>
                      {isCurrentlyPlaying ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 px-2.5 py-1 rounded-full">
                          <Check className="h-3 w-3" /> Playing Now
                        </span>
                      ) : isAlreadyQueued ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 bg-amber-950/40 border border-amber-500/30 px-2.5 py-1 rounded-full">
                          <AlertCircle className="h-3 w-3" /> In Queue
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isAdding}
                          onClick={() => handleAddTrack(song)}
                          className="rounded-xl bg-violet-600 hover:bg-violet-500 text-tx-primary text-xs px-3 py-1.5 shadow-[0_0_12px_rgba(139,92,246,0.4)] flex items-center gap-1.5"
                        >
                          {isAdding ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          Queue
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
