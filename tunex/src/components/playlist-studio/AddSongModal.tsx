"use client";

import { useState, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Search, X, Plus, Music2, Check, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Song } from "@/types";

interface AddSongModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableSongs: Song[];
  existingSongIds: string[];
  onAddSong: (song: Song) => void;
}

export function AddSongModal({
  isOpen,
  onClose,
  availableSongs,
  existingSongIds,
  onAddSong,
}: AddSongModalProps) {
  const [query, setQuery] = useState("");

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const existingSet = useMemo(() => new Set(existingSongIds), [existingSongIds]);

  const filteredSongs = useMemo(() => {
    if (!query.trim()) return availableSongs;
    const q = query.toLowerCase().trim();
    return availableSongs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        (s.album && s.album.toLowerCase().includes(q)) ||
        (s.genre && s.genre.toLowerCase().includes(q)) ||
        (s.language && s.language.toLowerCase().includes(q))
    );
  }, [availableSongs, query]);

  const formatDuration = (sec?: number) => {
    if (!sec || sec <= 0) return "3:30";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl bg-[#060417]/95 border-violet-500/25 text-tx-heading backdrop-blur-2xl p-0 overflow-hidden shadow-[0_20px_70px_rgba(6,182,212,0.25)] rounded-2xl">
        <DialogHeader className="p-5 pb-3 border-b border-violet-500/15">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 bg-gradient-to-r from-cyan-300 via-violet-200 to-indigo-200 bg-clip-text text-transparent">
            <Music2 className="size-5 text-cyan-400" /> Add Track to Architect Playlist
          </DialogTitle>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-400/60" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by song, artist, album, language..."
              className="pl-9 pr-8 bg-black/40 border-violet-500/30 text-tx-metadata placeholder:text-violet-400/50 rounded-xl focus-visible:ring-cyan-500/40"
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

        <div className="max-h-[380px] overflow-y-auto p-4 space-y-2 scrollbar-thin">
          {filteredSongs.length === 0 ? (
            <div className="text-center py-12 text-violet-400/60 text-sm">
              No matching tracks found in catalogue.
            </div>
          ) : (
            filteredSongs.map((song) => {
              const alreadyAdded = existingSet.has(String(song.id));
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
                    <div className="relative size-12 rounded-lg overflow-hidden shrink-0 bg-violet-950/40 border border-violet-500/20">
                      <SafeImage
                        src={coverUrl}
                        alt={song.title}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-tx-heading truncate group-hover:text-cyan-200 transition-colors">
                        {song.title}
                      </h4>
                      <p className="text-xs text-violet-300/70 truncate">{song.artist}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-cyan-400/70">
                        {song.language && (
                          <span className="px-1.5 py-0.2 rounded bg-cyan-500/10 border border-cyan-500/20">
                            {song.language}
                          </span>
                        )}
                        {song.genre && (
                          <span className="px-1.5 py-0.2 rounded bg-violet-500/10 border border-violet-500/20 truncate max-w-[140px]">
                            {song.genre}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono text-violet-400/70 flex items-center gap-1">
                      <Clock className="size-3" /> {formatDuration(song.duration)}
                    </span>
                    <Button
                      size="sm"
                      variant={alreadyAdded ? "secondary" : "default"}
                      disabled={alreadyAdded}
                      onClick={() => {
                        onAddSong(song);
                        handleClose();
                      }}
                      className={
                        alreadyAdded
                          ? "bg-violet-900/30 text-violet-300/50 cursor-default"
                          : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-semibold shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                      }
                    >
                      {alreadyAdded ? (
                        <>
                          <Check className="size-3.5 mr-1" /> Added
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5 mr-1" /> Add
                        </>
                      )}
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
