"use client";

import { useState, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { RefreshCw, Search, X, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Song } from "@/types";

interface ReplaceSongModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSong: Song | null;
  availableSongs: Song[];
  existingSongIds: string[];
  onReplace: (newSong: Song) => void;
}

export function ReplaceSongModal({
  isOpen,
  onClose,
  targetSong,
  availableSongs,
  existingSongIds,
  onReplace,
}: ReplaceSongModalProps) {
  const [query, setQuery] = useState("");

  const existingSet = useMemo(() => new Set(existingSongIds), [existingSongIds]);

  const replacementCandidates = useMemo(() => {
    const q = query.toLowerCase().trim();
    return availableSongs
      .filter((s) => {
        // Can't replace with itself
        if (targetSong && String(s.id) === String(targetSong.id)) return false;
        // Don't show songs already in tracklist unless searching
        if (!q && existingSet.has(String(s.id))) return false;

        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          (s.genre && s.genre.toLowerCase().includes(q)) ||
          (s.language && s.language.toLowerCase().includes(q))
        );
      })
      .slice(0, 15);
  }, [availableSongs, targetSong, existingSet, query]);

  const formatDuration = (sec?: number) => {
    if (!sec || sec <= 0) return "3:30";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-[#060417]/95 border-violet-500/25 text-tx-heading backdrop-blur-2xl p-0 overflow-hidden shadow-[0_20px_70px_rgba(139,92,246,0.3)] rounded-2xl">
        <DialogHeader className="p-5 pb-3 border-b border-violet-500/15">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
            <RefreshCw className="size-5 text-cyan-400" /> Replace Track
          </DialogTitle>
          {targetSong && (
            <p className="text-xs text-violet-300/70 mt-1">
              Replacing: <span className="text-tx-heading font-semibold">{targetSong.title}</span> by{" "}
              {targetSong.artist}
            </p>
          )}
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-400/60" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search replacement track..."
              className="pl-9 pr-8 bg-black/40 border-violet-500/30 text-tx-primary placeholder:text-violet-400/50 rounded-xl focus-visible:ring-cyan-500/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-400/60 hover:text-tx-hover"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </DialogHeader>

        <div className="max-h-[360px] overflow-y-auto p-4 space-y-2 scrollbar-thin">
          {replacementCandidates.length === 0 ? (
            <div className="text-center py-10 text-violet-400/60 text-sm">
              No alternative replacement candidates available.
            </div>
          ) : (
            replacementCandidates.map((song) => {
              const coverUrl =
                song.cover_url ||
                (song as unknown as { image_url?: string }).image_url ||
                (song as unknown as { image?: string }).image ||
                "https://res.cloudinary.com/dwmu4vsdb/image/upload/v1792650379/tunex/artists/cover/xvwf2q7lyvawostjsrqo.jpg";

              return (
                <div
                  key={song.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] hover:bg-violet-500/10 border border-violet-500/10 hover:border-cyan-500/30 transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div className="relative size-11 rounded-lg overflow-hidden shrink-0 bg-violet-950/40 border border-violet-500/20">
                      <SafeImage
                        src={coverUrl}
                        alt={song.title}
                        fill
                        className="object-cover"
                        sizes="44px"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-tx-heading truncate group-hover:text-cyan-200 transition-colors">
                        {song.title}
                      </h4>
                      <p className="text-xs text-violet-300/70 truncate">{song.artist}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono text-violet-400/70 flex items-center gap-1">
                      <Clock className="size-3" /> {formatDuration(song.duration)}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => {
                        onReplace(song);
                        onClose();
                      }}
                      className="bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 hover:border-cyan-400/50"
                    >
                      Swap Track
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
