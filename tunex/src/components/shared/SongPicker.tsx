"use client";

import * as React from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchInput } from "./SearchInput";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { registerActivePreviewAudio } from "@/lib/playback/timeline";
import { Music2, Plus, Check, Play, Pause, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface SongPickerTrack {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
  audio_url?: string | null;
}

export interface SongPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectSong?: (song: SongPickerTrack) => void;
  onSelectMultiple?: (songs: SongPickerTrack[]) => void;
  alreadySelectedIds?: string[];
  title?: string;
  description?: string;
  multiSelect?: boolean;
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function SongPicker({
  open,
  onOpenChange,
  onSelectSong,
  onSelectMultiple,
  alreadySelectedIds = [],
  title = "Select Songs from Catalogue",
  description = "Search and select tracks to add from the verified TuneX catalogue.",
  multiSelect = false,
}: SongPickerProps) {
  const [query, setQuery] = React.useState("");
  const debouncedQuery = useDebounce(query, 300);
  const [isSearching, setIsSearching] = React.useState(false);
  const [results, setResults] = React.useState<SongPickerTrack[]>([]);
  const [selectedTracks, setSelectedTracks] = React.useState<SongPickerTrack[]>([]);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const { isSignedIn, requestPlayback } = usePlaybackAccess();

  // Audio Preview State
  const [previewingId, setPreviewingId] = React.useState<string | null>(null);
  const audioPreviewRef = React.useRef<HTMLAudioElement | null>(null);

  // Search catalogue
  React.useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    let isCancelled = false;

    fetch(`/api/search?type=song&q=${encodeURIComponent(trimmed)}&limit=15`)
      .then((res) => {
        if (!res.ok) throw new Error("Search failed");
        return res.json();
      })
      .then((data) => {
        if (isCancelled) return;
        const songs = (data?.results?.songs || data?.data?.songs || []) as Array<{
          id: string;
          title: string;
          artist: string;
          cover_url?: string;
          duration?: number;
          audio_url?: string;
        }>;
        setResults(
          songs.map((s) => ({
            id: String(s.id),
            title: s.title,
            artist: s.artist,
            cover_url: s.cover_url || null,
            duration: s.duration || null,
            audio_url: s.audio_url || null,
          }))
        );
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error("[SongPicker] Search failed:", err);
        setSearchError("Failed to fetch catalogue tracks.");
      })
      .finally(() => {
        if (!isCancelled) setIsSearching(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim().length >= 2) {
      setIsSearching(true);
      setSearchError(null);
    } else {
      setIsSearching(false);
      setResults([]);
      setSearchError(null);
    }
  };

  const toggleSelect = (song: SongPickerTrack) => {
    if (alreadySelectedIds.includes(song.id)) {
      toast.info(`"${song.title}" is already added.`);
      return;
    }

    if (!multiSelect) {
      onSelectSong?.(song);
      onOpenChange(false);
      return;
    }

    setSelectedTracks((prev) => {
      const exists = prev.some((s) => s.id === song.id);
      if (exists) {
        return prev.filter((s) => s.id !== song.id);
      }
      return [...prev, song];
    });
  };

  const handleConfirmBatch = () => {
    if (selectedTracks.length > 0) {
      onSelectMultiple?.(selectedTracks);
      setSelectedTracks([]);
      onOpenChange(false);
    }
  };

  const togglePreview = (song: SongPickerTrack, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSignedIn) {
      requestPlayback(() => {}, {
        songId: String(song.id),
        songTitle: song.title,
      });
      return;
    }
    if (!song.audio_url) {
      toast.info("No audio preview available for this track");
      return;
    }

    if (previewingId === song.id) {
      audioPreviewRef.current?.pause();
      registerActivePreviewAudio(null);
      setPreviewingId(null);
    } else {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      const audio = new Audio(song.audio_url);
      audioPreviewRef.current = audio;
      registerActivePreviewAudio(audio, () => {
        setPreviewingId(null);
      });
      audio.play().catch(() => toast.error("Unable to play preview"));
      audio.onended = () => {
        registerActivePreviewAudio(null);
        setPreviewingId(null);
      };
      setPreviewingId(song.id);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      registerActivePreviewAudio(null);
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      setPreviewingId(null);
      setQuery("");
      setResults([]);
      setSelectedTracks([]);
    }
    onOpenChange(isOpen);
  };

  React.useEffect(() => {
    return () => {
      registerActivePreviewAudio(null);
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
    };
  }, []);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl border-cyan-500/25 bg-[#05010e]/98 text-cyan-50 shadow-2xl backdrop-blur-3xl rounded-2xl flex flex-col max-h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-cyan-500/10">
          <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
            <Music2 className="size-5 text-cyan-400" />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-violet-300/60 mt-1">
            {description}
          </DialogDescription>

          <div className="pt-3">
            <SearchInput
              value={query}
              onChange={handleQueryChange}
              placeholder="Search by title or artist..."
              isLoading={isSearching}
              className="h-10 text-xs"
            />
          </div>
        </DialogHeader>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5 min-h-[240px]">
          {searchError ? (
            <p className="p-4 text-center text-xs text-rose-400">{searchError}</p>
          ) : isSearching ? (
            <div className="flex items-center justify-center p-8 gap-2 text-xs text-cyan-200/60">
              <Loader2 className="size-4 animate-spin text-cyan-400" />
              <span>Querying verified catalogue...</span>
            </div>
          ) : query.trim().length >= 2 && results.length === 0 ? (
            <div className="p-8 text-center text-xs text-violet-300/50">
              No catalogue tracks found matching &ldquo;{query}&rdquo;.
            </div>
          ) : query.trim().length < 2 ? (
            <div className="p-8 text-center text-xs text-violet-300/40">
              Type at least 2 characters to search the TuneX audio database.
            </div>
          ) : (
            results.map((song) => {
              const isAlreadyAdded = alreadySelectedIds.includes(song.id);
              const isSelected = selectedTracks.some((s) => s.id === song.id);
              const isPlayingThis = previewingId === song.id;

              return (
                <div
                  key={song.id}
                  onClick={() => !isAlreadyAdded && toggleSelect(song)}
                  className={cn(
                    "flex items-center justify-between p-2.5 rounded-xl border transition-all select-none",
                    isAlreadyAdded
                      ? "opacity-50 border-white/5 bg-white/[0.01] cursor-not-allowed"
                      : isSelected
                      ? "border-cyan-500/50 bg-cyan-500/10 cursor-pointer shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                      : "border-cyan-500/15 bg-black/40 hover:border-cyan-500/35 hover:bg-black/60 cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Cover art / play preview */}
                    <div className="relative size-10 rounded-lg overflow-hidden shrink-0 border border-cyan-500/20 bg-black group/art">
                      {song.cover_url ? (
                        <SafeImage
                          src={song.cover_url}
                          alt={song.title}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="size-full flex items-center justify-center bg-cyan-950/40 text-cyan-400/50">
                          <Music2 className="size-4" />
                        </div>
                      )}

                      {song.audio_url && (
                        <button
                          type="button"
                          onClick={(e) => togglePreview(song, e)}
                          className="absolute inset-0 bg-black/60 flex items-center justify-center text-cyan-300 opacity-0 group-hover/art:opacity-100 transition-opacity"
                          aria-label={isPlayingThis ? "Pause preview" : "Play preview"}
                        >
                          {isPlayingThis ? (
                            <Pause className="size-4 text-cyan-400 fill-cyan-400" />
                          ) : (
                            <Play className="size-4 text-cyan-400 fill-cyan-400 ml-0.5" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {song.title}
                      </p>
                      <p className="truncate text-[11px] text-cyan-200/60 mt-0.5">
                        {song.artist}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <span className="font-mono text-[10px] text-violet-300/50">
                      {formatDuration(song.duration)}
                    </span>

                    {isAlreadyAdded ? (
                      <Badge variant="outline" className="text-[10px] border-white/10 text-white/40">
                        Added
                      </Badge>
                    ) : multiSelect ? (
                      <div
                        className={cn(
                          "size-5 rounded-md border flex items-center justify-center transition-colors",
                          isSelected
                            ? "bg-cyan-500 border-cyan-400 text-black"
                            : "border-cyan-500/30 bg-black/40"
                        )}
                      >
                        {isSelected && <Check className="size-3.5 stroke-[3]" />}
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-200"
                      >
                        <Plus className="size-3 mr-1" />
                        Select
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer for multi-select */}
        {multiSelect && (
          <DialogFooter className="p-4 border-t border-cyan-500/10 flex items-center justify-between sm:justify-between bg-black/40">
            <span className="text-xs text-cyan-200/70 font-mono">
              {selectedTracks.length} tracks chosen
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-8 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmBatch}
                disabled={selectedTracks.length === 0}
                className="h-8 px-4 text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-black hover:opacity-90"
              >
                Add {selectedTracks.length} Selected
              </Button>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
