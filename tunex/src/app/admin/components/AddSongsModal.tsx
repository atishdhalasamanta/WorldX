"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { searchAvailableSongs, addSongToPlaylist } from "@/app/admin/actions";
import { AvailableSong } from "@/app/admin/actions/playlists";
import { formatDuration } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Music2,
  Search,
  Plus,
  Check,
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import SafeImage from "@/components/ui/SafeImage";

interface AddSongsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistId: string;
  onSongsUpdated: () => void;
}

export default function AddSongsModal({
  open,
  onOpenChange,
  playlistId,
  onSongsUpdated,
}: AddSongsModalProps) {
  const [songs, setSongs] = useState<AvailableSong[]>([]);
  const [totalSongs, setTotalSongs] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [hasSearched, setHasSearched] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchSongs = useCallback(
    async (query: string) => {
      setLoading(true);
      setHasSearched(true);
      setFetchError(null);
      try {
        const result = await searchAvailableSongs(playlistId, query, 50);
        setSongs(result.songs);
        setTotalSongs(result.totalSongs);
        setAddedIds(new Set(result.songs.map((s) => s.id)));
        if (result.error) {
          setFetchError(result.error);
        }
      } catch {
        setSongs([]);
        setTotalSongs(0);
        setAddedIds(new Set());
        setFetchError("Failed to load songs. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [playlistId]
  );

  const handleOpenChange = useCallback((newOpen: boolean) => {
    onOpenChange(newOpen);
    if (!newOpen) {
      setSearchQuery("");
      setSongs([]);
      setTotalSongs(0);
      setHasSearched(false);
      setAddedIds(new Set());
      setAddingId(null);
      setFetchError(null);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    }
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) return;

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    if (searchQuery.trim()) {
      searchTimeout.current = setTimeout(() => {
        fetchSongs(searchQuery.trim());
      }, 300);
    } else {
      setTimeout(() => fetchSongs(""), 0);
    }

    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [searchQuery, open, fetchSongs]);

  async function handleAddSong(song: AvailableSong) {
    if (addedIds.has(song.id)) return;

    setAddingId(song.id);
    try {
      const result = await addSongToPlaylist(playlistId, song.id);

      if (result.success) {
        setAddedIds((prev) => new Set(prev).add(song.id));
        setSongs((prev) => prev.filter((s) => s.id !== song.id));
        onSongsUpdated();
        toast.success("Song added to playlist", {
          description: `"${song.title}" has been added.`,
        });
      } else if (result.error === "Song already exists in this playlist") {
        setAddedIds((prev) => new Set(prev).add(song.id));
        toast.error("Already added", {
          description: `"${song.title}" is already in this playlist.`,
        });
      } else {
        toast.error(result.error || "Failed to add song");
      }
    } catch {
      toast.error("Failed to add song");
    } finally {
      setAddingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
          <DialogTitle className="text-lg font-semibold text-tx-heading flex items-center gap-2">
            <Music2 className="size-5 text-cyan-400" />
            Add Songs
          </DialogTitle>
          <DialogDescription className="text-violet-300/70 text-sm">
            Search and add songs to this playlist
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs by title or artist..."
              className="pl-9 pr-9 bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50 focus-visible:ring-violet-500 h-10"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-violet-300/50 hover:text-tx-hover transition-colors"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden px-6 pb-4">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-2.5">
                  <Skeleton className="size-10 rounded-lg bg-violet-950/50 shrink-0" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <Skeleton className="h-4 w-3/4 bg-violet-950/50 rounded-md" />
                    <Skeleton className="h-3 w-1/2 bg-violet-950/30 rounded-md" />
                  </div>
                  <Skeleton className="h-8 w-16 bg-violet-950/50 rounded-lg shrink-0" />
                </div>
              ))}
            </div>
          ) : fetchError ? (
            <div className="flex flex-col items-center justify-center py-12 text-violet-300/50">
              <AlertCircle className="size-10 mb-3 text-red-400/60" />
              <p className="text-sm font-medium text-red-300/80">Failed to load songs</p>
              <p className="text-xs text-violet-300/45 mt-1">{fetchError}</p>
            </div>
          ) : !hasSearched ? (
            <div className="flex flex-col items-center justify-center py-12 text-violet-300/50">
              <Music2 className="size-10 mb-3 text-violet-300/40" />
              <p className="text-sm text-violet-300/60">
                Type to search for songs
              </p>
            </div>
          ) : songs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-violet-300/50">
              {searchQuery ? (
                <>
                  <Search className="size-10 mb-3 text-violet-300/40" />
                  <p className="text-sm font-medium text-violet-300/70">No songs found</p>
                  <p className="text-xs text-violet-300/45 mt-1">Try a different search term</p>
                </>
              ) : totalSongs === 0 ? (
                <>
                  <Music2 className="size-10 mb-3 text-violet-300/40" />
                  <p className="text-sm font-medium text-violet-300/70">No songs available</p>
                  <p className="text-xs text-violet-300/45 mt-1">Upload songs to start building your library</p>
                </>
              ) : (
                <>
                  <Check className="size-10 mb-3 text-cyan-400/40" />
                  <p className="text-sm font-medium text-violet-300/70">All songs have been added to this playlist</p>
                </>
              )}
            </div>
          ) : (
            <ScrollArea className="h-[calc(85vh-180px)] pr-2">
              <div className="space-y-1">
                <AnimatePresence mode="popLayout">
                  {songs.map((song, index) => {
                    const isAdded = addedIds.has(song.id);
                    const isAdding = addingId === song.id;

                    return (
                      <motion.div
                        key={song.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: index * 0.02 }}
                        className={`
                          flex items-center gap-3 p-2.5 rounded-xl
                          transition-all duration-200 group
                          ${
                            isAdded
                              ? "bg-cyan-500/5 border border-cyan-500/10"
                              : "bg-violet-950/20 border border-violet-500/10 hover:bg-violet-950/40 hover:border-violet-500/20"
                          }
                        `}
                      >
                        <div className="relative size-10 rounded-lg overflow-hidden bg-violet-950/60 border border-violet-500/10 shrink-0">
                          {song.cover_url ? (
                            <SafeImage
                              src={song.cover_url}
                              alt={song.title}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Music2 className="size-4 text-violet-300/40" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isAdded
                                ? "text-cyan-300/80"
                                : "text-tx-primary"
                            }`}
                          >
                            {song.title}
                          </p>
                          <p className="text-xs text-violet-300/60 truncate">
                            {song.artist}
                          </p>
                        </div>

                        <span className="text-xs text-violet-300/40 tabular-nums shrink-0 hidden sm:block">
                          {formatDuration(song.duration)}
                        </span>

                        {isAdded ? (
                          <Badge
                            variant="secondary"
                            className="bg-cyan-500/15 text-cyan-400 border-0 gap-1 shrink-0"
                          >
                            <Check className="size-3" />
                            <span className="text-xs font-medium">Added</span>
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddSong(song)}
                            disabled={isAdding}
                            className="
                              h-8 px-3 border-violet-500/20
                              bg-violet-950/40 text-violet-200/90
                              hover:bg-violet-950/30 hover:text-tx-hover
                              disabled:opacity-50 shrink-0
                            "
                          >
                            {isAdding ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Plus className="size-3.5" />
                            )}
                            <span className="ml-1 text-xs hidden sm:inline">
                              {isAdding ? "Adding..." : "Add"}
                            </span>
                          </Button>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
