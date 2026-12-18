"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  getPlaylistById,
  searchAvailableSongs,
  addSongToPlaylist,
} from "@/app/admin/actions/playlists";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";
import { toast } from "sonner";
import SafeImage from "@/components/ui/SafeImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Music2,
  Search,
  Plus,
  Check,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils/cn";

interface SongItem {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
}

export default function AdminPlaylistAddSongPage() {
  useAdminAuth();
  const params = useParams();
  const router = useRouter();
  const playlistId = params.id as string;

  const [playlist, setPlaylist] = useState<{ id: string; title: string } | null>(null);
  const [songs, setSongs] = useState<SongItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPlaylist = useCallback(async () => {
    try {
      const data = await getPlaylistById(playlistId);
      setPlaylist({ id: data.id, title: data.title });
    } catch {
      setError("Failed to load playlist");
    } finally {
      setLoading(false);
    }
  }, [playlistId]);

  const fetchSongs = useCallback(async (query: string) => {
    setSearching(true);
    setError(null);
    try {
      const result = await searchAvailableSongs(playlistId, query, 50);
      setSongs(result.songs);
      if (result.error) {
        setError(result.error);
      }
    } catch {
      setSongs([]);
      setError("Failed to load songs");
    } finally {
      setSearching(false);
    }
  }, [playlistId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPlaylist();
    fetchSongs("");
  }, [fetchPlaylist, fetchSongs]);

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    if (searchQuery.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        fetchSongs(searchQuery.trim());
      }, 300);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchSongs("");
    }

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery, fetchSongs]);

  const toggleSelect = useCallback((songId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (prev.size === songs.length && songs.length > 0) {
        return new Set();
      }
      return new Set(songs.map(s => s.id));
    });
  }, [songs]);

  const handleAddSelected = useCallback(async () => {
    if (selectedIds.size === 0 || submitting) return;

    setSubmitting(true);
    setError(null);
    const ids = Array.from(selectedIds);
    let added = 0;
    let failed = 0;

    try {
      for (const songId of ids) {
        const result = await addSongToPlaylist(playlistId, songId);
        if (result.success) {
          added++;
        } else {
          failed++;
        }
      }

      if (added > 0) {
        toast.success(`Added ${added} song${added !== 1 ? "s" : ""} to playlist`);
      }
      if (failed > 0) {
        toast.error(`Failed to add ${failed} song${failed !== 1 ? "s" : ""}`);
      }

      router.push(`/admin/playlists/${playlistId}`);
    } catch {
      setError("Failed to add songs to playlist");
      setSubmitting(false);
    }
  }, [selectedIds, submitting, playlistId, router]);

  const handleBack = useCallback(() => {
    router.push(`/admin/playlists/${playlistId}`);
  }, [playlistId, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-8 animate-spin text-violet-300/70" />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-violet-300/50">
        <Music2 className="size-12 mb-3 text-violet-300/45" />
        <p className="text-lg font-medium text-violet-300/70">Playlist not found</p>
        <Button
          onClick={() => router.push("/admin/playlists")}
          className="mt-4 border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
        >
          Back to Playlists
        </Button>
      </div>
    );
  }

  const allSelected = songs.length > 0 && selectedIds.size === songs.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="text-violet-300/70 hover:text-tx-hover"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-tx-heading">
              Add Songs to <span className="text-cyan-400">{playlist.title}</span>
            </h1>
            <p className="text-xs text-violet-400/60 mt-1">
              {selectedIds.size > 0
                ? `${selectedIds.size} song${selectedIds.size !== 1 ? "s" : ""} selected`
                : "Search and select songs to add"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleBack}
            className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddSelected}
            disabled={selectedIds.size === 0 || submitting}
            className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="size-4 mr-2" />
                Add Selected ({selectedIds.size})
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </motion.div>
      )}

      <div className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden">
        <div className="p-4 border-b border-violet-500/10">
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
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-violet-400/60">
              {searching ? "Searching..." : `${songs.length} song${songs.length !== 1 ? "s" : ""} available`}
            </p>
            {songs.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSelectAll}
                className="h-7 text-[11px] text-violet-300/60 hover:text-tx-hover"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </Button>
            )}
          </div>
        </div>

        {searching ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-2.5">
                <Skeleton className="size-10 rounded-lg bg-violet-950/50 shrink-0" />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <Skeleton className="h-4 w-3/4 bg-violet-950/50 rounded-md" />
                  <Skeleton className="h-3 w-1/2 bg-violet-950/30 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-violet-300/50">
            <Music2 className="size-10 mb-3 text-violet-300/40" />
            <p className="text-sm font-medium text-violet-300/70">No songs found</p>
            <p className="text-xs text-violet-300/45 mt-1">Try a different search term</p>
          </div>
        ) : (
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="p-2">
              <AnimatePresence mode="popLayout">
                {songs.map((song, index) => {
                  const isSelected = selectedIds.has(song.id);

                  return (
                    <motion.div
                      key={song.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: index * 0.02 }}
                      className={cn(
                        "flex items-center gap-3 p-2.5 rounded-xl transition-all duration-200 cursor-pointer",
                        isSelected
                          ? "bg-cyan-500/10 border border-cyan-500/20"
                          : "bg-violet-950/20 border border-transparent hover:bg-violet-950/40 hover:border-violet-500/10"
                      )}
                      onClick={() => toggleSelect(song.id)}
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
                        <p className={cn("text-sm font-medium truncate", isSelected ? "text-cyan-300" : "text-tx-metadata")}>
                          {song.title}
                        </p>
                        <p className="text-xs text-violet-300/60 truncate">{song.artist}</p>
                      </div>

                      <span className="text-xs text-violet-300/40 tabular-nums shrink-0 hidden sm:block">
                        {formatDuration(song.duration)}
                      </span>

                      {isSelected ? (
                        <Badge className="bg-cyan-500/15 text-cyan-400 border-0 gap-1 shrink-0">
                          <Check className="size-3" />
                          <span className="text-xs font-medium">Selected</span>
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 text-violet-400/60 hover:text-violet-200 shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelect(song.id);
                          }}
                        >
                          <Plus className="size-4" />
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
    </div>
  );
}
