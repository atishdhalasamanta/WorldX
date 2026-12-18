"use client";

import { useState, useEffect, useCallback, use, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  Play,
  Pause,
  Shuffle,
  ListMusic,
  Music2,
  ArrowLeft,
  Plus,
  Clock,
  MoreVertical,
  Trash2,
  Loader2,
  ArrowUp,
  ArrowDown,
  Users,
  Share2,
  Edit2,
  Copy,
  Sparkles,
  Globe,
  Lock,
  ArrowUpDown,
  Calendar,
  GripVertical,
  Download,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { AddSongsDialog } from "@/components/playlist/AddSongsDialog";
import { EditPlaylistDialog } from "@/components/playlist/EditPlaylistDialog";
import {
  reorderPlaylistSongs,
  getPlaylistCollaborators,
  type PlaylistCollaborator,
} from "@/app/actions/user-playlists";
import { cn } from "@/lib/utils";

interface Playlist {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  slug?: string;
  visibility: string;
  published?: boolean;
  is_active?: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  custom_theme?: string | null;
}

interface PlaylistSongItem {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at: string;
  songs?: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string;
    duration?: number;
    has_video?: boolean;
    has_lyrics?: boolean;
    video_url?: string;
    video_thumbnail?: string;
    lyrics?: string;
    lyrics_type?: string;
    album?: string;
    genre?: string;
    mood?: string;
    play_count?: number;
    plays?: number;
  } | null;
}

interface DbSong {
  id: string;
  title: string;
  artist: string;
  cover_url?: string;
  duration?: number;
  has_video?: boolean;
  has_lyrics?: boolean;
  video_url?: string;
  video_thumbnail?: string;
  lyrics?: string;
  lyrics_type?: string;
  album?: string;
  genre?: string;
  mood?: string;
  play_count?: number;
  plays?: number;
}

function normalizePlaylistSlug(value: string) {
  return value
    .trim()
    .replace(/^\/+/, "")
    .replace(/^playlist\//, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

export default function PlaylistDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || null;

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [playlistSongs, setPlaylistSongs] = useState<PlaylistSongItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Owner Profile Info
  const [ownerProfile, setOwnerProfile] = useState<{
    full_name?: string;
    avatar_url?: string;
    username?: string;
  } | null>(null);

  // Dialogs
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Collaborators
  const [collaborators, setCollaborators] = useState<PlaylistCollaborator[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [userRole, setUserRole] = useState<"owner" | "collaborator" | "viewer" | null>(null);

  // Smart suggestions & mood filtering
  const [suggestedSongs, setSuggestedSongs] = useState<DbSong[]>([]);
  const [addingSuggestionId, setAddingSuggestionId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"custom" | "recent" | "alpha">("custom");
  const [activeMoodFilter] = useState<string | null>(null);

  const [removingSongId, setRemovingSongId] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const { slug } = use(params);

  const { playCollection: requestPlayCollection } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  const loadPlaylist = useCallback(async () => {
    setLoading(true);
    setError(null);

    const routeSlug = slug;
    const normalizedSlug = normalizePlaylistSlug(routeSlug);
    const databaseSlug = `/playlist/${normalizedSlug}`;

    try {
      let playlistData: Playlist | null = null;

      // 1. Try slug match
      const { data: slugData } = await supabase
        .from("playlists")
        .select("*")
        .or(`slug.eq.${normalizedSlug},slug.eq.${databaseSlug}`)
        .is("deleted_at", null)
        .maybeSingle();

      if (slugData) {
        playlistData = slugData as Playlist;
      } else {
        // 2. Try ID match
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalizedSlug);
        if (isUuid) {
          const { data: idData } = await supabase
            .from("playlists")
            .select("*")
            .eq("id", normalizedSlug)
            .is("deleted_at", null)
            .maybeSingle();

          playlistData = idData as Playlist | null;
        }
      }

      if (!playlistData) {
        setError("Playlist not found");
        setLoading(false);
        return;
      }

      setPlaylist(playlistData);

      // Load owner profile
      if (playlistData.user_id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, username")
          .or(`id.eq.${playlistData.user_id},clerk_user_id.eq.${playlistData.user_id}`)
          .maybeSingle();

        if (prof) setOwnerProfile(prof);
      }

      // Load playlist songs
      const { data: playlistRows, error: playlistSongsError } = await supabase
        .from("playlist_songs")
        .select("id, playlist_id, song_id, position, added_at")
        .eq("playlist_id", playlistData.id)
        .order("position", { ascending: true });

      if (playlistSongsError) {
        setError("Could not load playlist songs. Try again.");
        setLoading(false);
        return;
      }

      const songIds = (playlistRows ?? []).map((row) => row.song_id).filter(Boolean);

      if (songIds.length === 0) {
        setPlaylistSongs([]);
        setLoading(false);
        return;
      }

      const { data: songsData, error: songsError } = await supabase
        .from("songs")
        .select(`
          id,
          title,
          artist,
          album,
          audio_url,
          video_url,
          cover_url,
          image_url,
          duration,
          video_duration,
          has_video,
          lyrics,
          lyrics_type,
          genre,
          mood,
          play_count,
          plays
        `)
        .in("id", songIds);

      if (songsError || !songsData) {
        setPlaylistSongs([]);
        setLoading(false);
        return;
      }

      const songsMap = new Map(songsData.map((s) => [s.id, s]));

      const orderedSongs: PlaylistSongItem[] = [];
      for (const row of playlistRows ?? []) {
        const song = songsMap.get(row.song_id);
        if (song) {
          orderedSongs.push({
            id: row.id,
            playlist_id: row.playlist_id,
            song_id: row.song_id,
            position: row.position,
            added_at: row.added_at,
            songs: song as unknown as PlaylistSongItem["songs"],
          });
        }
      }

      setPlaylistSongs(orderedSongs);

      // Load Smart Suggestions based on playlist artists/genres
      const artists = Array.from(new Set(songsData.map((s) => s.artist).filter(Boolean)));
      if (artists.length > 0) {
        const { data: suggested } = await supabase
          .from("songs")
          .select("id, title, artist, album, cover_url, duration")
          .not("id", "in", `(${songIds.join(",")})`)
          .eq("published", true)
          .is("deleted_at", null)
          .limit(4);

        if (suggested) {
          setSuggestedSongs(suggested as DbSong[]);
        }
      }
    } catch (err) {
      console.error("[PlaylistDetail] Error loading playlist:", err);
      setError(err instanceof Error ? err.message : "Failed to load playlist");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPlaylist();
  }, [loadPlaylist]);

  // Load collaborators
  const loadCollaborators = useCallback(async () => {
    if (!playlist || !currentUserId) return;
    try {
      const res = await getPlaylistCollaborators(playlist.id, currentUserId);
      if (res.success) {
        setCollaborators(res.collaborators);
        setIsOwner(res.isOwner);
        setUserRole(res.userRole);
      }
    } catch (err) {
      console.warn("[PlaylistDetail] Collaborator load warning:", err);
    }
  }, [playlist, currentUserId]);

  useEffect(() => {
    if (playlist && currentUserId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadCollaborators();
    }
  }, [playlist, currentUserId, loadCollaborators]);

  const isOwnerCalculated = isOwner || (Boolean(currentUserId) && playlist?.user_id === currentUserId);
  const canEdit = isOwnerCalculated || userRole === "collaborator" || userRole === "owner";

  // Dynamic 4-cover collage candidates
  const candidateSongCovers = useMemo(() => {
    return playlistSongs
      .map((s) => s.songs?.cover_url)
      .filter((url): url is string => Boolean(url));
  }, [playlistSongs]);

  // Track actions
  const handleRemoveSong = useCallback(
    async (songId: string) => {
      if (!playlist || removingSongId) return;

      setRemovingSongId(songId);
      try {
        const res = await fetch(`/api/playlists/${playlist.id}/songs`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ song_id: songId }),
        });

        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || "Failed to remove song");
        }

        setPlaylistSongs((prev) => prev.filter((s) => s.song_id !== songId));
        toast.success("Track removed from playlist");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to remove track");
      } finally {
        setRemovingSongId(null);
      }
    },
    [playlist, removingSongId]
  );

  const handleDragReorder = useCallback(
    async (fromIndex: number, toIndex: number) => {
      if (!playlist || !currentUserId || fromIndex === toIndex) return;
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= playlistSongs.length || toIndex >= playlistSongs.length) return;

      const newSongs = [...playlistSongs];
      const [moved] = newSongs.splice(fromIndex, 1);
      newSongs.splice(toIndex, 0, moved);
      setPlaylistSongs(newSongs);

      try {
        const orderedIds = newSongs.map((s) => s.song_id || s.id);
        const res = await reorderPlaylistSongs(playlist.id, currentUserId, orderedIds);
        if (!res.success) {
          toast.error(res.error || "Failed to update track order");
        } else {
          toast.success("Playlist order updated");
        }
      } catch {
        toast.error("Failed to update track order");
      }
    },
    [playlist, currentUserId, playlistSongs]
  );

  const handleExportMetadata = useCallback(
    (format: "json" | "m3u") => {
      if (!playlist) return;
      const safeName = playlist.title.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "playlist";
      if (format === "json") {
        const payload = {
          title: playlist.title,
          description: playlist.description || "",
          visibility: playlist.visibility,
          exportedAt: new Date().toISOString(),
          trackCount: playlistSongs.length,
          tracks: playlistSongs.map((item, idx) => ({
            position: idx + 1,
            id: item.song_id,
            title: item.songs?.title || "Track",
            artist: item.songs?.artist || "Artist",
            album: item.songs?.album || null,
            duration: item.songs?.duration || 0,
            genre: item.songs?.genre || null,
            addedAt: item.added_at,
          })),
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${safeName}-metadata.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Downloaded playlist JSON metadata");
      } else {
        const lines = ["#EXTM3U", `#PLAYLIST:${playlist.title}`];
        for (const item of playlistSongs) {
          const dur = Math.round(item.songs?.duration || 0);
          lines.push(`#EXTINF:${dur},${item.songs?.artist || "Artist"} - ${item.songs?.title || "Track"}`);
          lines.push(`tunex://track/${item.song_id}`);
        }
        const blob = new Blob([lines.join("\n")], { type: "audio/x-mpegurl" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${safeName}.m3u`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Downloaded playlist M3U manifest");
      }
    },
    [playlist, playlistSongs]
  );

  const handleMoveTrack = useCallback(
    async (currentIndex: number, direction: "up" | "down") => {
      if (!playlist || !currentUserId) return;
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= playlistSongs.length) return;

      const newSongs = [...playlistSongs];
      const [moved] = newSongs.splice(currentIndex, 1);
      newSongs.splice(targetIndex, 0, moved);

      setPlaylistSongs(newSongs);

      try {
        const orderedIds = newSongs.map((s) => s.song_id || s.id);
        const res = await reorderPlaylistSongs(playlist.id, currentUserId, orderedIds);
        if (!res.success) {
          toast.error(res.error || "Failed to update track order");
        }
      } catch {
        toast.error("Failed to update track order");
      }
    },
    [playlist, currentUserId, playlistSongs]
  );

  // Playback handlers
  const handlePlaySong = useCallback(
    (song: PlaylistSongItem["songs"]) => {
      if (!song) return;
      const valid = playlistSongs
        .map((s) => s.songs)
        .filter((s): s is NonNullable<typeof s> => Boolean(s));
      const playerSongs = valid.map((s) =>
        mapDbSongToPlayer({
          ...s,
          lyrics_type: s.lyrics_type as "plain" | "lrc" | null | undefined,
        })
      );
      const startIndex = playerSongs.findIndex((s) => String(s.id) === String(song.id));
      requestPlayCollection(playerSongs, startIndex >= 0 ? startIndex : 0);
    },
    [playlistSongs, requestPlayCollection]
  );

  const handlePlayAll = useCallback(async () => {
    const valid = playlistSongs
      .map((s) => s.songs)
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
    if (valid.length === 0) return;

    const playerSongs = valid.map((s) =>
      mapDbSongToPlayer({
        ...s,
        lyrics_type: s.lyrics_type as "plain" | "lrc" | null | undefined,
      })
    );
    requestPlayCollection(playerSongs, 0);
  }, [playlistSongs, requestPlayCollection]);

  const handleShuffle = useCallback(async () => {
    const valid = playlistSongs
      .map((s) => s.songs)
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
    if (valid.length === 0) return;

    const playerSongs = valid
      .map((s) =>
        mapDbSongToPlayer({
          ...s,
          lyrics_type: s.lyrics_type as "plain" | "lrc" | null | undefined,
        })
      )
      .sort(() => Math.random() - 0.5);

    requestPlayCollection(playerSongs, 0);
    toast.success("Shuffling playlist tracks");
  }, [playlistSongs, requestPlayCollection]);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Playlist URL copied to clipboard!");
    }
  };

  const handleDuplicate = async () => {
    if (!playlist || !user) {
      toast.error("Please sign in to duplicate playlists");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("title", `${playlist.title} (Copy)`);
      if (playlist.description) formData.append("description", playlist.description);
      formData.append("visibility", "private");
      if (playlist.cover_url) formData.append("coverUrl", playlist.cover_url);
      const songIds = playlistSongs.map((s) => s.song_id);
      formData.append("songIds", JSON.stringify(songIds));

      const res = await fetch("/api/playlists", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Duplicated "${playlist.title}"`);
        router.push(`/playlists/${json.data.id}`);
      } else {
        throw new Error(json.error || "Failed to duplicate");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error duplicating playlist");
    }
  };

  const handleDeletePlaylist = async () => {
    if (!playlist) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/playlists/${playlist.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to delete playlist");
      }

      toast.success("Playlist deleted");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tunex:playlist-created"));
      }
      router.push("/playlists");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error deleting playlist");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleAddSuggestion = async (song: DbSong) => {
    if (!playlist || addingSuggestionId) return;
    setAddingSuggestionId(song.id);
    try {
      const res = await fetch(`/api/playlists/${playlist.id}/songs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ song_id: song.id }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        const newItem: PlaylistSongItem = {
          id: result.data.playlistSong.id,
          playlist_id: playlist.id,
          song_id: song.id,
          position: result.data.playlistSong.position,
          added_at: result.data.playlistSong.added_at,
          songs: song,
        };
        setPlaylistSongs((prev) => [...prev, newItem]);
        setSuggestedSongs((prev) => prev.filter((s) => s.id !== song.id));
        toast.success(`Added "${song.title}" to playlist`);
      }
    } catch {
      toast.error("Failed to add suggestion");
    } finally {
      setAddingSuggestionId(null);
    }
  };

  // Sorted and filtered songs
  const displayedSongs = useMemo(() => {
    let list = [...playlistSongs];
    if (activeMoodFilter) {
      list = list.filter((s) => s.songs?.mood?.toLowerCase() === activeMoodFilter.toLowerCase());
    }
    if (sortOrder === "recent") {
      list.sort((a, b) => new Date(b.added_at).getTime() - new Date(a.added_at).getTime());
    } else if (sortOrder === "alpha") {
      list.sort((a, b) => (a.songs?.title || "").localeCompare(b.songs?.title || ""));
    }
    return list;
  }, [playlistSongs, sortOrder, activeMoodFilter]);

  const totalDuration = useMemo(() => {
    return playlistSongs.reduce((sum, s) => sum + (s.songs?.duration || 0), 0);
  }, [playlistSongs]);

  const existingSongIdsSet = useMemo(() => {
    return new Set(playlistSongs.map((s) => s.song_id));
  }, [playlistSongs]);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-[#080B16] text-[#F8FAFC] pt-8 px-4 md:px-8 pb-32">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-8 w-40 bg-[#111A32] rounded-xl" />
          <div className="flex flex-col md:flex-row gap-6">
            <div className="size-52 rounded-2xl bg-[#111A32]" />
            <div className="space-y-3 flex-1">
              <div className="h-10 w-72 bg-[#111A32] rounded-xl" />
              <div className="h-4 w-48 bg-[#111A32] rounded-lg" />
              <div className="h-4 w-32 bg-[#111A32] rounded-lg" />
            </div>
          </div>
          <div className="space-y-2 pt-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-[#111A32]/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="w-full min-h-screen bg-[#080B16] flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-4">
          <div className="size-16 rounded-2xl bg-[#111A32] border border-[#263451] grid place-items-center mx-auto text-[#06B6D4]">
            <ListMusic className="size-8" />
          </div>
          <h1 className="text-2xl font-bold font-display text-[#F8FAFC]">
            {error === "Playlist not found" ? "Playlist Not Found" : "Unable to Load Playlist"}
          </h1>
          <p className="text-xs text-[#8291AA]">
            This playlist may be private, deleted, or unavailable.
          </p>
          <Link href="/playlists">
            <Button className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white text-xs font-semibold">
              Browse Playlists
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Dialogs */}
      <AddSongsDialog
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        playlistId={playlist.id}
        existingSongIds={existingSongIdsSet}
        onSongsAdded={(newSongs) => {
          const items: PlaylistSongItem[] = newSongs.map((s, idx) => ({
            id: `new-${s.id}-${idx}`,
            playlist_id: playlist.id,
            song_id: s.id,
            position: playlistSongs.length + idx,
            added_at: new Date().toISOString(),
            songs: s,
          }));
          setPlaylistSongs((prev) => [...prev, ...items]);
        }}
      />

      <EditPlaylistDialog
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        playlist={playlist}
        candidateSongCovers={candidateSongCovers}
        onUpdated={(updated) => {
          setPlaylist((prev) => (prev ? { ...prev, ...updated } : null));
        }}
      />

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#0D1426] border border-[#263451] text-[#F8FAFC] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold">
              Delete Playlist &quot;{playlist.title}&quot;?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-[#8291AA]">
              This action cannot be undone. All track associations with this playlist will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#111A32] border-[#263451] text-xs text-[#B8C4D9] hover:text-[#F8FAFC]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePlaylist}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
            >
              {isDeleting ? "Deleting..." : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Main Playlist View */}
      <div className="w-full min-h-screen bg-[#080B16] text-[#F8FAFC] pb-32">
        {/* Futuristic Atmospheric Header */}
        <div className="relative border-b border-[#263451]/60 bg-gradient-to-b from-[#111A32]/60 via-[#0B1020]/80 to-[#080B16]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-6">
            <Link
              href="/playlists"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8291AA] hover:text-[#06B6D4] transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Playlists</span>
            </Link>

            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
              {/* Cover Artwork */}
              <div
                onClick={() => canEdit && setIsEditModalOpen(true)}
                className={cn(
                  "relative size-44 sm:size-52 shrink-0 rounded-2xl overflow-hidden bg-[#0E1528] border-2 border-[#263451] shadow-[0_0_30px_rgba(6,182,212,0.15)] group",
                  canEdit && "cursor-pointer"
                )}
              >
                {playlist.cover_url ? (
                  <SafeImage
                    src={playlist.cover_url}
                    alt={playlist.title}
                    fill
                    unoptimized
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : candidateSongCovers.length >= 4 ? (
                  /* Dynamic 4-cover collage */
                  <div className="grid grid-cols-2 size-full">
                    {candidateSongCovers.slice(0, 4).map((c, i) => (
                      <div key={i} className="relative size-full">
                        <SafeImage src={c} alt="Collage cover" fill unoptimized className="object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="size-full grid place-items-center bg-gradient-to-br from-cyan-950/40 to-violet-950/40">
                    <Music2 className="size-16 text-[#06B6D4]/40" />
                  </div>
                )}

                {canEdit && (
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-cyan-300">
                    <Edit2 className="size-6 text-[#06B6D4]" />
                    <span className="text-[11px] font-semibold">Change Artwork</span>
                  </div>
                )}
              </div>

              {/* Playlist Details */}
              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-mono px-2 py-0.5 rounded-md",
                      playlist.visibility === "public"
                        ? "bg-[#06B6D4]/15 text-[#06B6D4] border-[#06B6D4]/40"
                        : "bg-violet-600/20 text-violet-300 border-violet-500/40"
                    )}
                  >
                    {playlist.visibility === "public" ? (
                      <span className="flex items-center gap-1">
                        <Globe className="size-3" /> Public Playlist
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Lock className="size-3" /> Private Playlist
                      </span>
                    )}
                  </Badge>

                  {collaborators.length > 0 && (
                    <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Users className="size-3" /> Collaborative ({collaborators.length + 1})
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-[#F8FAFC] truncate">
                  {playlist.title}
                </h1>

                {playlist.description && (
                  <p className="text-xs sm:text-sm text-[#8291AA] line-clamp-2 max-w-2xl">
                    {playlist.description}
                  </p>
                )}

                {/* Owner info, song count, duration */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-[#8291AA] pt-1">
                  <span className="font-medium text-[#F8FAFC]">
                    {ownerProfile?.full_name || "TuneX Creator"}
                  </span>
                  <span>•</span>
                  <span>{playlistSongs.length} {playlistSongs.length === 1 ? "track" : "tracks"}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3 text-[#06B6D4]" />
                    {formatDuration(totalDuration)}
                  </span>
                  {playlist.updated_at && (
                    <>
                      <span>•</span>
                      <span className="text-[11px] font-mono">
                        Updated {new Date(playlist.updated_at).toLocaleDateString()}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button
                onClick={handlePlayAll}
                disabled={playlistSongs.length === 0}
                className="h-10 px-5 rounded-xl bg-[#06B6D4] text-[#080B16] font-bold hover:bg-[#06B6D4]/90 shadow-[0_0_15px_rgba(6,182,212,0.4)] gap-2 transition-all cursor-pointer"
              >
                <Play className="size-4 fill-current ml-0.5" />
                Play All
              </Button>

              <Button
                onClick={handleShuffle}
                disabled={playlistSongs.length === 0}
                variant="outline"
                className="h-10 px-4 rounded-xl border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:border-[#06B6D4]/40 gap-2"
              >
                <Shuffle className="size-4" />
                Shuffle
              </Button>

              {canEdit && (
                <Button
                  onClick={() => setIsAddModalOpen(true)}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 text-white font-semibold hover:opacity-90 gap-1.5 shadow-[0_0_15px_rgba(99,102,241,0.25)]"
                >
                  <Plus className="size-4" />
                  Add Songs
                </Button>
              )}

              <Button
                variant="outline"
                onClick={handleShare}
                className="h-10 px-3.5 rounded-xl border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:border-[#06B6D4]/40 gap-1.5"
              >
                <Share2 className="size-4" />
                Share
              </Button>

              {/* More Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 rounded-xl border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4]"
                    aria-label="More Playlist Options"
                  >
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-[#0D1426] border border-[#263451] text-[#F8FAFC] rounded-2xl w-48 p-1.5">
                  {canEdit && (
                    <DropdownMenuItem
                      onClick={() => setIsEditModalOpen(true)}
                      className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4]"
                    >
                      <Edit2 className="size-3.5 mr-2 text-[#06B6D4]" />
                      Edit Details & Cover
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem
                    onClick={handleDuplicate}
                    className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4]"
                  >
                    <Copy className="size-3.5 mr-2 text-violet-400" />
                    Duplicate Playlist
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => handleExportMetadata("json")}
                    className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4]"
                  >
                    <Download className="size-3.5 mr-2 text-[#06B6D4]" />
                    Export Metadata (.json)
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => handleExportMetadata("m3u")}
                    className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4]"
                  >
                    <Download className="size-3.5 mr-2 text-indigo-400" />
                    Export Tracklist (.m3u)
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="bg-[#263451]/60 my-1" />

                  <DropdownMenuItem
                    onClick={() => setSortOrder(sortOrder === "alpha" ? "custom" : "alpha")}
                    className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9]"
                  >
                    <ArrowUpDown className="size-3.5 mr-2" />
                    {sortOrder === "alpha" ? "Reset Sort (Custom)" : "Sort Alphabetically"}
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => setSortOrder(sortOrder === "recent" ? "custom" : "recent")}
                    className="cursor-pointer text-xs rounded-lg hover:bg-[#111A32] text-[#B8C4D9]"
                  >
                    <Calendar className="size-3.5 mr-2" />
                    {sortOrder === "recent" ? "Reset Sort (Custom)" : "Sort Recently Added"}
                  </DropdownMenuItem>

                  {isOwnerCalculated && (
                    <>
                      <DropdownMenuSeparator className="bg-[#263451]/60 my-1" />
                      <DropdownMenuItem
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="cursor-pointer text-xs rounded-lg hover:bg-red-500/15 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5 mr-2" />
                        Delete Playlist
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Content Area: Tracks Table & Smart Suggestions */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Tracklist Table */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold font-display tracking-tight text-[#F8FAFC] flex items-center gap-2">
                <ListMusic className="size-5 text-[#06B6D4]" />
                Tracklist
              </h2>
              {sortOrder !== "custom" && (
                <span className="text-[11px] font-mono text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-0.5 rounded border border-[#06B6D4]/30">
                  Sorted: {sortOrder === "alpha" ? "A-Z" : "Recently Added"}
                </span>
              )}
            </div>

            {displayedSongs.length === 0 ? (
              <div className="text-center py-16 rounded-3xl bg-[#0D1426]/50 border border-[#263451] p-8 space-y-4">
                <Music2 className="size-12 text-[#8291AA]/40 mx-auto" />
                <h3 className="text-base font-bold text-[#F8FAFC]">This playlist is empty</h3>
                <p className="text-xs text-[#8291AA] max-w-sm mx-auto">
                  Add tracks from the catalogue to start listening and building your custom vibe.
                </p>
                {canEdit && (
                  <Button
                    onClick={() => setIsAddModalOpen(true)}
                    className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white text-xs font-semibold gap-1.5"
                  >
                    <Plus className="size-3.5" />
                    Add First Track
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#263451] bg-[#0D1426]/80 overflow-hidden shadow-xl">
                {/* Table Header */}
                <div className="grid grid-cols-12 px-4 py-2.5 text-[11px] font-mono text-[#8291AA] border-b border-[#263451] bg-[#111A32]/60 select-none">
                  <div className="col-span-1 text-center">#</div>
                  <div className="col-span-6 sm:col-span-5">TITLE</div>
                  <div className="col-span-3 hidden sm:block">ALBUM</div>
                  <div className="col-span-2 hidden md:block">DATE ADDED</div>
                  <div className="col-span-5 sm:col-span-4 md:col-span-1 text-right">TIME</div>
                </div>

                {/* Table Rows */}
                <div className="divide-y divide-[#263451]/40">
                  {displayedSongs.map((item, index) => {
                    const song = item.songs!;
                    const isCurrent = currentSong?.id === song.id;
                    const isCurrentPlaying = isCurrent && isPlaying;
                    const isRemoving = removingSongId === song.id;

                    return (
                      <div
                        key={item.id}
                        draggable={Boolean(canEdit && sortOrder === "custom")}
                        onDragStart={() => setDraggedIndex(index)}
                        onDragOver={(e) => {
                          if (!canEdit || sortOrder !== "custom") return;
                          e.preventDefault();
                          if (dragOverIndex !== index) setDragOverIndex(index);
                        }}
                        onDragLeave={() => {
                          if (dragOverIndex === index) setDragOverIndex(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedIndex !== null && draggedIndex !== index) {
                            void handleDragReorder(draggedIndex, index);
                          }
                          setDraggedIndex(null);
                          setDragOverIndex(null);
                        }}
                        onDragEnd={() => {
                          setDraggedIndex(null);
                          setDragOverIndex(null);
                        }}
                        onClick={() => handlePlaySong(song)}
                        className={cn(
                          "grid grid-cols-12 px-4 py-3 items-center text-xs transition-colors group cursor-pointer",
                          dragOverIndex === index && "border-t-2 border-cyan-400 bg-cyan-500/15",
                          isCurrent
                            ? "bg-[#06B6D4]/10 text-[#06B6D4]"
                            : "hover:bg-[#111A32]/80 text-[#F8FAFC]"
                        )}
                      >
                        {/* Number / Drag Handle / Play Button */}
                        <div className="col-span-1 text-center flex items-center justify-center gap-1">
                          {canEdit && sortOrder === "custom" && (
                            <GripVertical className="size-3.5 text-[#8291AA]/60 cursor-grab hidden sm:inline opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                          {isCurrentPlaying ? (
                            <Pause className="size-4 text-[#06B6D4]" />
                          ) : (
                            <>
                              <span className="group-hover:hidden text-[11px] font-mono text-[#8291AA]">
                                {index + 1}
                              </span>
                              <Play className="size-3.5 fill-current hidden group-hover:block text-[#06B6D4]" />
                            </>
                          )}
                        </div>

                        {/* Title & Artist */}
                        <div className="col-span-6 sm:col-span-5 flex items-center gap-3 min-w-0 pr-2">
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
                                <Music2 className="size-4 text-[#06B6D4]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={cn("font-semibold truncate text-xs", isCurrent ? "text-[#06B6D4]" : "text-[#F8FAFC]")}>
                              {song.title}
                            </p>
                            <p className="text-[11px] text-[#8291AA] truncate">
                              {song.artist}
                            </p>
                          </div>
                        </div>

                        {/* Album */}
                        <div className="col-span-3 hidden sm:block truncate text-[11px] text-[#8291AA]">
                          {song.album || "—"}
                        </div>

                        {/* Date Added */}
                        <div className="col-span-2 hidden md:block text-[11px] font-mono text-[#64748B]">
                          {new Date(item.added_at).toLocaleDateString()}
                        </div>

                        {/* Duration & Row Actions */}
                        <div className="col-span-5 sm:col-span-4 md:col-span-1 flex items-center justify-end gap-1.5">
                          <span className="text-[11px] font-mono text-[#8291AA]">
                            {formatDuration(song.duration)}
                          </span>

                          {canEdit && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 rounded-lg text-[#8291AA] hover:text-[#06B6D4] opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <MoreVertical className="size-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-[#0D1426] border border-[#263451] text-[#F8FAFC] rounded-xl text-xs w-44 p-1">
                                {sortOrder === "custom" && (
                                  <>
                                    <DropdownMenuItem
                                      disabled={index === 0}
                                      onClick={() => handleMoveTrack(index, "up")}
                                      className="cursor-pointer"
                                    >
                                      <ArrowUp className="size-3.5 mr-2 text-[#06B6D4]" />
                                      Move Up
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      disabled={index === displayedSongs.length - 1}
                                      onClick={() => handleMoveTrack(index, "down")}
                                      className="cursor-pointer"
                                    >
                                      <ArrowDown className="size-3.5 mr-2 text-[#06B6D4]" />
                                      Move Down
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator className="bg-[#263451]/60" />
                                  </>
                                )}
                                <DropdownMenuItem
                                  onClick={() => handleRemoveSong(song.id)}
                                  disabled={isRemoving}
                                  className="cursor-pointer text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                >
                                  <Trash2 className="size-3.5 mr-2" />
                                  Remove from Playlist
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Smart Suggestions Section */}
          {canEdit && suggestedSongs.length > 0 && (
            <div className="pt-4 border-t border-[#263451]/60 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold font-display text-[#F8FAFC] flex items-center gap-1.5">
                    <Sparkles className="size-4 text-[#06B6D4]" />
                    Recommended for this Playlist
                  </h3>
                  <p className="text-xs text-[#8291AA]">
                    Based on the artists and genres currently in your playlist
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {suggestedSongs.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-2xl bg-[#0E1528] border border-[#263451] flex items-center gap-3 hover:border-[#06B6D4]/40 transition-colors"
                  >
                    <div className="relative size-11 rounded-lg overflow-hidden bg-[#111A32] shrink-0 border border-[#263451]">
                      {s.cover_url ? (
                        <SafeImage src={s.cover_url} alt={s.title} fill unoptimized className="object-cover" />
                      ) : (
                        <div className="size-full grid place-items-center bg-cyan-950/40">
                          <Music2 className="size-4 text-[#06B6D4]" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate text-[#F8FAFC]">{s.title}</p>
                      <p className="text-[11px] text-[#8291AA] truncate">{s.artist}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddSuggestion(s)}
                      disabled={addingSuggestionId === s.id}
                      className="size-8 p-0 rounded-xl border-[#263451] bg-[#111A32] text-[#06B6D4] hover:bg-[#06B6D4] hover:text-[#080B16] shrink-0 transition-colors"
                      title="Add to Playlist"
                    >
                      {addingSuggestionId === s.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
