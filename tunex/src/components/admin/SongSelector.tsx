"use client";

import { useState, useCallback, useRef, useMemo } from "react";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, Check, Music2 } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import SafeImage from "@/components/ui/SafeImage";

interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  cover_url?: string | null;
  duration?: number | null;
}

interface SongSelectorProps {
  songs: Song[];
  selectedSongIds: Set<string>;
  onSelectionChange: (songIds: Set<string>) => void;
  onAddSelected: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  addedSongIds?: Set<string>;
  searchPlaceholder?: string;
}

export default function SongSelector({
  songs,
  selectedSongIds,
  onSelectionChange,
  onAddSelected,
  isLoading = false,
  disabled = false,
  addedSongIds = new Set(),
  searchPlaceholder = "Search songs...",
}: SongSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const localSongs = useMemo(() => {
    if (!debouncedSearch.trim()) {
      return songs;
    }

    const term = debouncedSearch.toLowerCase();
    return songs.filter(
      (song) =>
        song.title.toLowerCase().includes(term) ||
        song.artist.toLowerCase().includes(term) ||
        (song.album && song.album.toLowerCase().includes(term))
    );
  }, [debouncedSearch, songs]);

  const toggleSong = useCallback(
    (songId: string) => {
      const newSelection = new Set(selectedSongIds);
      if (newSelection.has(songId)) {
        newSelection.delete(songId);
      } else {
        if (addedSongIds.has(songId)) return;
        newSelection.add(songId);
      }
      onSelectionChange(newSelection);
    },
    [selectedSongIds, addedSongIds, onSelectionChange]
  );

  const selectAll = useCallback(() => {
    const selectable = localSongs.filter((s) => !addedSongIds.has(s.id));
    const newSelection = new Set(selectedSongIds);
    selectable.forEach((s) => newSelection.add(s.id));
    onSelectionChange(newSelection);
  }, [localSongs, addedSongIds, selectedSongIds, onSelectionChange]);

  const clearSelection = useCallback(() => {
    onSelectionChange(new Set());
  }, [onSelectionChange]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/70" />
          <Input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
            >
              <span className="sr-only">Clear search</span>
              <svg
                className="size-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={selectAll}
          disabled={disabled || localSongs.length === 0}
          className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 shrink-0"
        >
          Select All
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={clearSelection}
          disabled={disabled || selectedSongIds.size === 0}
          className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 shrink-0"
        >
          Clear
        </Button>
      </div>

      <div className="rounded-xl border border-violet-500/20 bg-violet-950/40">
        <ScrollArea className="h-[300px] scrollbar-hidden">
          {isLoading ? (
            <div className="p-3 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full bg-violet-950/30" />
              ))}
            </div>
          ) : localSongs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-violet-300/50">
              <Music2 className="size-10 mb-3 text-violet-300/45" />
              <p className="text-sm">No songs found</p>
            </div>
          ) : (
            <div className="p-2">
              {localSongs.map((song) => {
                const isAdded = addedSongIds.has(song.id);
                const isSelected = selectedSongIds.has(song.id);

                return (
                  <div
                    key={song.id}
                    className={`flex items-center gap-3 rounded-lg p-2 transition-all ${
                      isAdded
                        ? "bg-emerald-500/5 border border-emerald-500/20"
                        : isSelected
                        ? "bg-cyan-500/10 border border-cyan-500/30"
                        : "hover:bg-violet-950/40 border border-transparent"
                    }`}
                  >
                    <div
                      className="flex items-center justify-center cursor-pointer"
                      onClick={() => toggleSong(song.id)}
                    >
                      {isAdded ? (
                        <div className="flex items-center justify-center size-5 rounded-full bg-emerald-500/20">
                          <Check className="size-3 text-emerald-400" />
                        </div>
                      ) : (
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSong(song.id)}
                          disabled={disabled}
                          className="border-violet-500/20/20 data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600"
                        />
                      )}
                    </div>

                    <div className="relative size-10 shrink-0 rounded-lg overflow-hidden bg-[#0f021a]">
                      {song.cover_url ? (
                        <SafeImage
                          src={song.cover_url}
                          alt={song.title}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Music2 className="size-4 text-violet-300/45" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isAdded ? "text-emerald-400" : "text-tx-primary"
                        }`}
                      >
                        {song.title}
                      </p>
                      <p className="text-xs text-violet-300/70 truncate">
                        {song.artist}
                        {song.album && ` • ${song.album}`}
                      </p>
                    </div>

                    <span className="text-xs text-violet-300/50 shrink-0">
                      {formatDuration(song.duration)}
                    </span>

                    {isAdded && (
                      <span className="text-xs text-emerald-400 font-medium shrink-0">
                        Added
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-violet-300/50">
          {selectedSongIds.size} song{selectedSongIds.size !== 1 ? "s" : ""} selected
        </span>
        <Button
          onClick={onAddSelected}
          disabled={disabled || selectedSongIds.size === 0}
          className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
        >
          <Plus className="mr-2 size-4" />
          Add Selected Songs
        </Button>
      </div>
    </div>
  );
}
