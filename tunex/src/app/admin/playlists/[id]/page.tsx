"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import {
  getPlaylistById,
  getPlaylistSongs,
  removeSongFromPlaylist,
} from "@/app/admin/actions/playlists";
import { type Playlist } from "@/app/admin/actions/playlists";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";
import { toast } from "sonner";
import SafeImage from "@/components/ui/SafeImage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import {
  ArrowLeft,
  Music2,
  Plus,
  Trash2,
  Loader2,
  ListMusic,
  AlertCircle,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface PlaylistSongItem {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  created_at?: string;
  songs?: {
    id: string;
    title: string;
    artist: string;
    album?: string | null;
    cover_url?: string | null;
    image_url?: string | null;
    duration?: number | null;
    audio_url?: string | null;
    video_url?: string | null;
    has_video?: boolean | null;
    lyrics?: string | null;
    genre?: string | null;
    language?: string | null;
  } | null;
}

export default function AdminPlaylistSongsPage() {
  useAdminAuth();
  const params = useParams();
  const router = useRouter();
  const playlistId = params.id as string;

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<PlaylistSongItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [songsError, setSongsError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setSongsError(null);
    try {
      const [playlistData, songsData] = await Promise.all([
        getPlaylistById(playlistId),
        getPlaylistSongs(playlistId),
      ]);
      setPlaylist(playlistData);
      setSongs(songsData);
    } catch (err) {
      console.error("[AdminPlaylist] Failed to load data:", err);
      toast.error("Failed to load playlist data");
    } finally {
      setLoading(false);
    }
  }, [playlistId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!playlistId) return;

    const channel = supabase
      .channel(`admin-playlist-songs-${playlistId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "playlist_songs", filter: `playlist_id=eq.${playlistId}` },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlistId]);

  const handleRemoveSong = useCallback(
    (itemId: string) => {
      setDeleteTargetId(itemId);
      setDeleteConfirmOpen(true);
    },
    []
  );

  const confirmRemoveSong = useCallback(async () => {
    if (!deleteTargetId || !playlistId) return;
    setRemovingId(deleteTargetId);
    setDeleteConfirmOpen(false);

    try {
      const result = await removeSongFromPlaylist(playlistId, deleteTargetId);
      if (!result.success) {
        throw new Error(result.error || "Failed to remove song");
      }
      await fetchData();
      toast.success("Song removed from playlist");
    } catch (err) {
      console.error("Failed to remove song:", err);
      toast.error("Failed to remove song");
    } finally {
      setRemovingId(null);
      setDeleteTargetId(null);
    }
  }, [deleteTargetId, playlistId, fetchData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg bg-violet-950/30" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 bg-violet-950/30 rounded-lg" />
            <Skeleton className="h-4 w-32 bg-violet-950/30 rounded-lg" />
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full bg-violet-950/30 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-violet-300/50">
        <ListMusic className="size-12 mb-3 text-violet-300/45" />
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

  return (
    <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/admin/playlists")}
              className="text-violet-300/70 hover:text-tx-hover"
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div className="flex items-center gap-4">
              <div className="relative size-14 rounded-xl overflow-hidden bg-violet-950/40 border border-violet-500/20 shrink-0">
                {playlist.cover_url ? (
                  <SafeImage src={playlist.cover_url} alt={playlist.title} fill className="object-cover" sizes="56px" />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Music2 className="size-6 text-violet-300/50" />
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-tx-heading">{playlist.title}</h1>
                <p className="text-sm text-violet-300/70 line-clamp-1">{playlist.description || "No description"}</p>
                <p className="text-xs text-violet-300/50 mt-1">{songs.length} songs</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => router.push(`/admin/playlists/${playlistId}/add-song`)}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 w-full sm:w-auto"
            >
              <Plus className="mr-2 size-4" />
              Add Songs
            </Button>
          </div>
        </div>

      {songsError ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-violet-300/50"
        >
          <AlertCircle className="size-12 mb-3 text-red-400/45" />
          <p className="text-lg font-medium text-red-300/70">Failed to load songs</p>
          <p className="text-sm text-violet-300/45">{songsError}</p>
        </motion.div>
      ) : songs.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-violet-300/50"
        >
          <Music2 className="size-12 mb-3 text-violet-300/45" />
          <p className="text-lg font-medium text-violet-300/70">No songs in this playlist yet</p>
          <p className="text-sm text-violet-300/45">Add songs to start building this playlist</p>
        </motion.div>
      ) : (
        <div className="space-y-1.5">
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="space-y-1.5">
              <AnimatePresence mode="popLayout">
                {songs.map((item, index) => {
                  const song = item.songs;
                  const isRemoving = removingId === item.id;

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: index * 0.02 }}
                      className="flex items-center gap-3 rounded-xl border bg-violet-950/30 p-2.5 transition-all border-violet-500/10 hover:bg-violet-950/50 hover:border-violet-500/20"
                    >
                  {(() => {
                    const songCover = song?.image_url || song?.cover_url;
                    return (
                      <div className="relative size-10 rounded-lg overflow-hidden bg-violet-950/60 border border-violet-500/10 shrink-0">
                        {songCover ? (
                          <SafeImage
                            src={songCover}
                            alt={song.title || ""}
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
                    );
                  })()}

                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-tx-heading truncate font-medium">{song?.title || "Unknown Song"}</p>
                        <p className="text-xs text-violet-300/60 truncate">{song?.artist || "Unknown Artist"}</p>
                      </div>

                      <span className="text-xs text-violet-300/40 tabular-nums shrink-0 hidden sm:block">
                        {formatDuration(song?.duration)}
                      </span>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveSong(item.id)}
                        disabled={isRemoving}
                        className="h-8 w-8 text-red-400 hover:bg-red-500/10 shrink-0 disabled:opacity-50"
                        title="Remove from playlist"
                      >
                        {isRemoving ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </Button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </div>
      )}

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Song from Playlist</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to remove this song from the playlist? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoveSong} className="bg-cyan-600 hover:bg-cyan-700">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
