"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Search, Plus, Check, Loader2, Music2, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface DbSong {
  id: string;
  title: string;
  artist: string;
  album?: string;
  cover_url?: string;
  duration?: number;
  lyrics?: string;
  lyrics_type?: string;
  has_video?: boolean;
}

interface AddSongsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistId: string;
  existingSongIds: Set<string>;
  onSongsAdded: (newSongs: DbSong[]) => void;
}

export function AddSongsDialog({
  open,
  onOpenChange,
  playlistId,
  existingSongIds,
  onSongsAdded,
}: AddSongsDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [songs, setSongs] = useState<DbSong[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSongs = useCallback(async (query: string) => {
    setLoading(true);
    try {
      let req = supabase
        .from("songs")
        .select("id, title, artist, album, cover_url, duration, lyrics, lyrics_type, has_video")
        .eq("published", true)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(60);

      const q = query.trim();
      if (q) {
        req = req.or(`title.ilike.%${q}%,artist.ilike.%${q}%,album.ilike.%${q}%`);
      }

      const { data, error } = await req;
      if (error) throw error;
      setSongs((data as DbSong[]) || []);
    } catch (err) {
      console.error("[AddSongsDialog] Failed to fetch catalogue songs:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setSelectedIds(new Set());
      setSearchQuery("");
      /* eslint-enable react-hooks/set-state-in-effect */
      void fetchSongs("");
    }
  }, [open, fetchSongs]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      fetchSongs(value);
    }, 250);
  };

  const toggleSelect = (songId: string) => {
    if (existingSongIds.has(songId)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  };

  const selectAll = () => {
    const selectable = songs.filter((s) => !existingSongIds.has(s.id)).map((s) => s.id);
    setSelectedIds(new Set(selectable));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleAddSelected = async () => {
    if (selectedIds.size === 0 || isSubmitting) return;

    setIsSubmitting(true);
    const idsToAdd = Array.from(selectedIds);
    const addedSongs: DbSong[] = [];

    try {
      for (const songId of idsToAdd) {
        const res = await fetch(`/api/playlists/${playlistId}/songs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ song_id: songId }),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          const songObj = songs.find((s) => s.id === songId);
          if (songObj) addedSongs.push(songObj);
        }
      }

      if (addedSongs.length > 0) {
        toast.success(`Added ${addedSongs.length} track${addedSongs.length === 1 ? "" : "s"} to playlist`);
        onSongsAdded(addedSongs);
        onOpenChange(false);
      } else {
        toast.error("Could not add selected tracks. Please try again.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add songs");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-full bg-[#0D1426] border border-[#263451] text-[#F8FAFC] shadow-2xl p-6 rounded-3xl flex flex-col max-h-[85vh]">
        <DialogHeader className="space-y-1 pb-3 border-b border-[#263451]/60 shrink-0">
          <DialogTitle className="text-lg font-bold font-display tracking-tight text-[#F8FAFC] flex items-center gap-2">
            <Plus className="size-5 text-[#06B6D4]" />
            Add Songs to Playlist
          </DialogTitle>
          <DialogDescription className="text-xs text-[#8291AA]">
            Select multiple tracks from the verified TuneX audio catalogue
          </DialogDescription>
        </DialogHeader>

        {/* Search Bar & Multi-Select Controls */}
        <div className="py-3 space-y-2 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#8291AA]" />
            <Input
              placeholder="Search by song title, artist, or album..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="h-10 pl-9 bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] placeholder:text-[#64748B] rounded-xl focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            />
          </div>

          <div className="flex items-center justify-between text-xs px-1">
            <span className="text-[#8291AA] font-mono text-[11px]">
              {selectedIds.size > 0 ? (
                <span className="text-[#06B6D4] font-semibold">{selectedIds.size} tracks selected</span>
              ) : (
                "Tap tracks to select"
              )}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={selectAll}
                className="h-6 px-2 text-[10px] text-[#06B6D4] hover:bg-[#111A32]"
              >
                Select All
              </Button>
              {selectedIds.size > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={deselectAll}
                  className="h-6 px-2 text-[10px] text-[#8291AA] hover:bg-[#111A32]"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Song Results List */}
        <ScrollArea className="flex-1 pr-3 -mr-3">
          {loading ? (
            <div className="space-y-2 py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-[#111A32]/60 border border-[#263451] animate-pulse" />
              ))}
            </div>
          ) : songs.length === 0 ? (
            <div className="text-center py-12">
              <Music2 className="size-10 text-[#8291AA]/40 mx-auto mb-2" />
              <p className="text-xs text-[#8291AA]">No songs found in the catalogue</p>
            </div>
          ) : (
            <div className="space-y-1.5 py-1">
              {songs.map((song) => {
                const isAlreadyIn = existingSongIds.has(song.id);
                const isSelected = selectedIds.has(song.id);

                return (
                  <div
                    key={song.id}
                    onClick={() => toggleSelect(song.id)}
                    className={cn(
                      "flex items-center gap-3 p-2.5 rounded-xl border transition-all duration-200 select-none",
                      isAlreadyIn
                        ? "bg-[#111A32]/30 border-transparent opacity-60 cursor-not-allowed"
                        : isSelected
                        ? "bg-[#06B6D4]/15 border-[#06B6D4]/50 shadow-[0_0_12px_rgba(6,182,212,0.15)] cursor-pointer"
                        : "bg-[#111A32] border-[#263451] hover:border-[#6366F1]/50 cursor-pointer"
                    )}
                  >
                    {/* Checkbox / Indicator */}
                    <div className="size-5 shrink-0 grid place-items-center">
                      {isAlreadyIn ? (
                        <Check className="size-3.5 text-[#8291AA]" />
                      ) : isSelected ? (
                        <CheckSquare className="size-4 text-[#06B6D4]" />
                      ) : (
                        <Square className="size-4 text-[#64748B]" />
                      )}
                    </div>

                    {/* Artwork */}
                    <div className="relative size-10 rounded-lg overflow-hidden bg-[#0B1020] shrink-0 border border-[#263451]">
                      {song.cover_url ? (
                        <SafeImage
                          src={song.cover_url}
                          alt={song.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="size-full grid place-items-center bg-cyan-950/40">
                          <Music2 className="size-4 text-cyan-400" />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-xs font-semibold truncate", isSelected ? "text-[#06B6D4]" : "text-[#F8FAFC]")}>
                        {song.title}
                      </p>
                      <p className="text-[11px] text-[#8291AA] truncate">
                        {song.artist}
                        {song.album && ` • ${song.album}`}
                      </p>
                    </div>

                    {/* Duration / Status */}
                    <div className="text-right shrink-0">
                      {isAlreadyIn ? (
                        <span className="text-[10px] font-mono text-[#8291AA] bg-[#0E1528] px-2 py-0.5 rounded border border-[#263451]">
                          In Playlist
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-[#8291AA]">
                          {formatDuration(song.duration)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="pt-3 border-t border-[#263451]/60 sm:justify-between items-center gap-2 shrink-0">
          <span className="text-xs text-[#8291AA] hidden sm:inline">
            {selectedIds.size > 0 ? `${selectedIds.size} ready to add` : "Select tracks above"}
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-9 text-xs text-[#8291AA] hover:text-[#F8FAFC]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddSelected}
              disabled={isSubmitting || selectedIds.size === 0}
              className="h-9 px-5 text-xs font-semibold rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white hover:opacity-90 shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Adding {selectedIds.size}...
                </>
              ) : (
                <>
                  <Plus className="size-3.5 mr-1.5" />
                  Add Selected ({selectedIds.size})
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
