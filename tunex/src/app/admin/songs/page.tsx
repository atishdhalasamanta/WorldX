"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import {
  getSongs,
  getGenres,
  getAdminMoviesList,
  getAdminArtistsList,
  bulkDeleteSongs,
  bulkUpdateSongStatus,
  bulkFeatureSongs,
  deleteSong,
  restoreSong,
  archiveSong,
} from "@/app/admin/actions/songs";
import type { LyricsType } from "@/lib/playerStore";
import type { Song } from "@/app/admin/actions/songs";
import { formatDuration, cn } from "@/lib/utils";
import { formatDate } from "@/components/support/support-utils";
import { getAllSongCoverCandidates } from "@/lib/songs/cover-utils";
import { useToast } from "@/components/ui/use-toast";
import { AdminSection } from "../components/AdminSection";
import { AdminPageHeader } from "../components/AdminPageHeader";
import {
  Search,
  Play,
  Pause,
  MoreVertical,
  Trash2,
  Music2,
  ChevronLeft,
  ChevronRight,
  X,
  Archive,
  RotateCcw,
  Star,
  Filter,
  Edit3,
  Film,
  Plus,
  Copy,
  AlertTriangle,
  Users,
} from "lucide-react";
import {
  BulkEditModal,
  BulkAssignArtistModal,
  DuplicateDetectionModal,
  MediaDiagnosticsModal,
} from "@/components/admin/songs/AdminSongModals";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

const ITEMS_PER_PAGE = 20;

function SongCoverThumbnail({
  song,
  className = "size-10",
}: {
  song: Song;
  className?: string;
}) {
  const candidates = useMemo(() => getAllSongCoverCandidates(song), [song]);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [prevCandidates, setPrevCandidates] = useState(candidates);

  if (prevCandidates !== candidates) {
    setPrevCandidates(candidates);
    setCandidateIndex(0);
    setIsLoaded(false);
  }

  const currentUrl = candidates[candidateIndex] || null;

  if (!currentUrl || candidateIndex >= candidates.length) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg bg-violet-950/40 text-violet-300/70 border border-violet-500/10",
          className
        )}
      >
        <Music2 className="size-4 text-violet-300/70" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg bg-violet-950/30 flex items-center justify-center border border-violet-500/10",
        className
      )}
    >
      {!isLoaded && (
        <div className="absolute inset-0 animate-pulse bg-violet-900/20 flex items-center justify-center">
          <Music2 className="size-3.5 text-violet-400/30" />
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={currentUrl}
        alt={song.title}
        className={cn(
          "size-full object-cover rounded-lg transition-opacity duration-300",
          isLoaded ? "opacity-100" : "opacity-0"
        )}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          setIsLoaded(false);
          setCandidateIndex((prev) => prev + 1);
        }}
        loading="eager"
      />
    </div>
  );
}

export default function AdminSongsPage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [totalSongs, setTotalSongs] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [artistFilter, setArtistFilter] = useState("");
  const [genreFilter, setGenreFilter] = useState("");
  const [movieFilter, setMovieFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedSongs, setSelectedSongs] = useState<Set<string>>(new Set());
  const [bulkActionDialogOpen, setBulkActionDialogOpen] = useState(false);
  const [bulkActionType, setBulkActionType] = useState<
    "delete" | "feature" | "unfeature" | "archive" | "restore"
  >("delete");
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkAssignArtistOpen, setBulkAssignArtistOpen] = useState(false);
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [diagnosticsModalOpen, setDiagnosticsModalOpen] = useState(false);
  const [genres, setGenres] = useState<string[]>([]);
  const [movies, setMovies] = useState<{ id: string; name: string }[]>([]);
  const [artists, setArtists] = useState<{ id: string; name: string }[]>([]);
  const { toast } = useToast();
  const router = useRouter();
  const setPlayerSongs = usePlayerStore((state) => state.setSongs);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const loadDataRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      try {
        const [songsResult, genresData, moviesData, artistsData] =
          await Promise.all([
            getSongs(
              {
                search: searchQuery || undefined,
                artist: artistFilter || undefined,
                genre: genreFilter || undefined,
                album: movieFilter || undefined,
              },
              {
                page: currentPage,
                pageSize: ITEMS_PER_PAGE,
                sortBy,
                sortOrder,
              },
            ),
            getGenres(),
            getAdminMoviesList(),
            getAdminArtistsList(),
          ]);

        // Artist associations are already fetched server-side in getSongs
        let songsWithArtists = songsResult.songs || [];

        // Client-side search for artist names that may not be in songs.artist
        if (searchQuery && songsWithArtists.length > 0) {
          const searchLower = searchQuery.toLowerCase();
          songsWithArtists = songsWithArtists.filter(
            (song) =>
              song.title?.toLowerCase().includes(searchLower) ||
              song.artist?.toLowerCase().includes(searchLower) ||
              song.album?.toLowerCase().includes(searchLower) ||
              song.genre?.toLowerCase().includes(searchLower) ||
              song.artists?.some((a) =>
                a.name?.toLowerCase().includes(searchLower),
              ) ||
              false,
          );
        }

        if (!cancelled) {
          setSongs(songsWithArtists);
          setTotalSongs(songsResult.total);
          setTotalPages(songsResult.totalPages);
          setGenres(genresData);
          if (Array.isArray(moviesData)) setMovies(moviesData);
          if (Array.isArray(artistsData)) setArtists(artistsData);
        }
      } catch {
        if (!cancelled) {
          toast({
            title: "Error",
            description: "Failed to load songs",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadDataRef.current = loadData;
    loadData();

    const channel = supabase
      .channel("admin-songs-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "songs" },
        () => {
          loadData();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "song_artists" },
        () => {
          loadData();
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [
    searchQuery,
    artistFilter,
    genreFilter,
    movieFilter,
    sortBy,
    sortOrder,
    currentPage,
    toast,
  ]);

  function openDeleteConfirm(song: Song) {
    setDeleteTarget({ id: song.id, title: song.title });
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const result = await deleteSong(deleteTarget.id);
      if (result.success) {
        setSongs((prev) => prev.filter((song) => song.id !== deleteTarget.id));
        setTotalSongs((prev) => prev - 1);
        toast({
          title: "Song deleted",
          description: "The song has been deleted.",
        });
        setDeleteDialogOpen(false);
        setDeleteTarget(null);
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete song",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  function togglePreview(song: Song) {
    if (currentSong?.id === song.id) {
      usePlayerStore.getState().togglePlay();
    } else {
      const playerSongs = songs.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        image: s.cover_url || s.thumbnail || "",
        audio: s.audio_url || "",
        album: s.album,
        genre: s.genre,
        duration: s.duration,
        videoUrl: s.video_url || undefined,
        videoThumbnail: s.video_thumbnail || undefined,
        hasVideo: s.has_video,
        videoDuration: s.video_duration,
        lyrics: s.lyrics,
        lyricsType: s.lyrics_type as LyricsType | undefined,
        hasLyrics: Boolean(s.lyrics),
        plays: s.plays,
        videoUrlStoragePath: s.video_storage_path || undefined,
        audioUrlStoragePath: s.audio_storage_path || undefined,
        coverStoragePath: s.cover_storage_path || undefined,
        cover_url: s.cover_url || undefined,
        audio_url: s.audio_url || undefined,
        audioPublicId: s.audio_public_id || undefined,
        videoPublicId: s.video_public_id || undefined,
        coverPublicId: s.cover_public_id || undefined,
        themeColor: s.theme_color || undefined,
      }));
       setPlayerSongs(playerSongs);
       if (playerSongs[0]) {
         usePlayerStore.getState().playCollection(playerSongs, 0);
       }
    }
  }

  function getStatusBadge(status: string) {
    switch (status?.toLowerCase()) {
      case "active":
        return <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Active</Badge>;
      case "pending":
        return <Badge className="bg-amber-500/15 text-amber-400 border border-amber-500/30">Pending</Badge>;
      case "draft":
        return <Badge className="bg-slate-800 text-slate-300 border border-slate-700">Draft</Badge>;
      case "rejected":
        return <Badge className="bg-rose-500/15 text-rose-400 border border-rose-500/30">Rejected</Badge>;
      case "archived":
        return <Badge className="bg-violet-500/15 text-violet-300 border border-violet-500/30">Archived</Badge>;
      default:
        return (
          <Badge className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            {status || "Unknown"}
          </Badge>
        );
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Songs Studio"
        description={
          isLoading
            ? "Syncing master audio tracks..."
            : `Total Tracks: ${totalSongs.toLocaleString()} • Master recordings and audio catalogue`
        }
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="outline"
              onClick={() => setDuplicateModalOpen(true)}
              className="border-cyan-500/20 bg-[#091126]/70 text-cyan-300 hover:bg-cyan-500/15 rounded-xl text-xs font-semibold h-9"
            >
              <Copy className="mr-1.5 size-3.5" />
              Detect Duplicates
            </Button>

            <Button
              variant="outline"
              onClick={() => setDiagnosticsModalOpen(true)}
              className="border-amber-500/20 bg-[#091126]/70 text-amber-300 hover:bg-amber-500/15 rounded-xl text-xs font-semibold h-9"
            >
              <AlertTriangle className="mr-1.5 size-3.5" />
              Media Diagnostics
            </Button>

            <Button
              onClick={() => router.push("/admin/upload-song")}
              className="h-9 px-4 rounded-xl font-semibold text-xs bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 hover:from-cyan-400 hover:to-blue-500 shadow-md shadow-cyan-900/30"
            >
              <Plus className="mr-1.5 size-4" />
              Upload Song
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
            <Input
              placeholder="Search songs..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="border-violet-500/20 bg-violet-950/40 pl-9 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-violet-500"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
                onClick={() => setSearchQuery("")}
              >
                <X className="size-3" />
              </Button>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30"
              >
                {artistFilter || "Artist"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20 max-h-60 overflow-y-auto scrollbar-hidden">
              <DropdownMenuItem
                onClick={() => setArtistFilter("")}
                className="text-tx-metadata hover:bg-violet-950/30"
              >
                All Artists
              </DropdownMenuItem>
              {artists.map((artist) => (
                <DropdownMenuItem
                  key={artist.id}
                  onClick={() => setArtistFilter(artist.name)}
                  className="text-tx-metadata hover:bg-violet-950/30"
                >
                  {artist.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30"
              >
                <Filter className="mr-2 size-4" />
                {genreFilter || "Genre"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20 max-h-60 overflow-y-auto scrollbar-hidden">
              <DropdownMenuItem
                onClick={() => setGenreFilter("")}
                className="text-tx-metadata hover:bg-violet-950/30"
              >
                All Genres
              </DropdownMenuItem>
              {genres.map((genre) => (
                <DropdownMenuItem
                  key={genre}
                  onClick={() => setGenreFilter(genre)}
                  className="text-tx-metadata hover:bg-violet-950/30"
                >
                  {genre}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
              >
                <Film className="mr-2 size-4" />
                {movieFilter || "Movie Name"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20 max-h-60 overflow-y-auto scrollbar-hidden">
              <DropdownMenuItem
                onClick={() => setMovieFilter("")}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                All
              </DropdownMenuItem>
              {movies.map((movie) => (
                <DropdownMenuItem
                  key={movie.id}
                  onClick={() => setMovieFilter(movie.name)}
                  className="text-tx-primary hover:bg-violet-950/30"
                >
                  {movie.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
              >
                Sort:{" "}
                {sortBy === "created_at"
                  ? "Newest"
                  : sortBy === "plays"
                    ? "Most Played"
                    : sortBy === "title"
                      ? "Title"
                      : sortBy === "likes"
                        ? "Most Liked"
                        : sortBy}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20">
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("created_at");
                  setSortOrder("desc");
                }}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                Newest First
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("created_at");
                  setSortOrder("asc");
                }}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                Oldest First
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("plays");
                  setSortOrder("desc");
                }}
                className="text-tx-metadata hover:bg-violet-950/30"
              >
                Most Played
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("likes");
                  setSortOrder("desc");
                }}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                Most Liked
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("title");
                  setSortOrder("asc");
                }}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                Title A-Z
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSortBy("title");
                  setSortOrder("desc");
                }}
                className="text-tx-primary hover:bg-violet-950/30"
              >
                Title Z-A
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {selectedSongs.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-violet-300/70">
              {selectedSongs.size} selected
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
                >
                  Bulk Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20">
                <DropdownMenuItem
                  onClick={() => setBulkEditOpen(true)}
                  className="text-tx-primary hover:bg-violet-950/30 font-medium"
                >
                  <Edit3 className="mr-2 size-4 text-cyan-400" /> Bulk Edit Details
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setBulkAssignArtistOpen(true)}
                  className="text-tx-metadata hover:bg-violet-950/30 font-medium"
                >
                  <Users className="mr-2 size-4 text-cyan-400" /> Assign Artist
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setBulkActionType("feature");
                    setBulkActionDialogOpen(true);
                  }}
                  className="text-tx-primary hover:bg-violet-950/30"
                >
                  <Star className="mr-2 size-4" /> Feature All
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setBulkActionType("unfeature");
                    setBulkActionDialogOpen(true);
                  }}
                  className="text-tx-primary hover:bg-violet-950/30"
                >
                  <Star className="mr-2 size-4" /> Unfeature All
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setBulkActionType("archive");
                    setBulkActionDialogOpen(true);
                  }}
                  className="text-tx-primary hover:bg-violet-950/30"
                >
                  <Archive className="mr-2 size-4" /> Archive All
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setBulkActionType("restore");
                    setBulkActionDialogOpen(true);
                  }}
                  className="text-tx-primary hover:bg-violet-950/30"
                >
                  <RotateCcw className="mr-2 size-4" /> Restore All
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setBulkActionType("delete");
                    setBulkActionDialogOpen(true);
                  }}
                  className="text-cyan-400 hover:bg-cyan-500/10"
                >
                  <Trash2 className="mr-2 size-4" /> Delete All
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

<AdminSection className="!p-0" contentClassName="!p-0 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-12 w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : (
          <ResponsiveTable<Song>
            items={songs}
            keyExtractor={(song) => song.id}
            columns={[
              { key: "select", header: "", render: (song) => (
                <Checkbox
                  checked={selectedSongs.has(song.id)}
                  onCheckedChange={(checked) => {
                    setSelectedSongs((prev) => {
                      const next = new Set(prev);
                      if (checked) next.add(song.id);
                      else next.delete(song.id);
                      return next;
                    });
                  }}
                  className="w-4 h-4"
                  aria-label={`Select ${song.title}`}
                />
              ), className: "w-10" },
              { key: "cover", header: "Cover", render: (song) => (
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-violet-950/30 overflow-hidden relative shadow-sm">
                  {song.featured && (
                    <div className="absolute top-0 right-0 z-10 bg-cyan-500 rounded-bl-lg px-1">
                      <Star className="size-2 text-tx-primary fill-violet-100" />
                    </div>
                  )}
                  <SongCoverThumbnail song={song} className="size-10" />
                </div>
              ), className: "w-14" },
              { key: "title", header: "Song Title", render: (song) => (
                <span className="text-tx-heading font-medium max-w-[200px] truncate block" title={song.title}>
                  {song.title}
                </span>
              ) },
              { key: "artist", header: "Artist", render: (song) => (
                <span className="text-violet-300/70 max-w-[160px] truncate block" title={
                  song.artists && song.artists.length > 0
                    ? song.artists.map((a) => a.name).filter(Boolean).join(", ") || song.artist || ""
                    : song.artist || ""
                }>
                  {song.artists && song.artists.length > 0
                    ? song.artists.map((a) => a.name).filter(Boolean).join(", ") || song.artist
                    : song.artist}
                </span>
              ) },
              { key: "genre", header: "Genre", render: (song) => (
                <span className="text-violet-300/70">{song.genre || "N/A"}</span>
              ), hideOnMobile: true },
              { key: "movie", header: "Movie/Album", render: (song) => (
                <span className="text-violet-300/70 max-w-[150px] truncate block" title={song.movie_name || song.album || ""}>
                  {song.movie_name || song.album || "N/A"}
                </span>
              ), hideOnMobile: true },
              { key: "duration", header: "Duration", render: (song) => (
                <span className="text-violet-300/70">{formatDuration(song.duration)}</span>
              ), hideOnMobile: true },
              { key: "created", header: "Created", render: (song) => (
                <span className="text-violet-300/70">{formatDate(song.created_at)}</span>
              ), hideOnMobile: true },
              { key: "status", header: "Status", render: (song) => getStatusBadge(song.status) },
              { key: "actions", header: "Actions", render: (song) => (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-violet-300/70 hover:text-tx-hover"
                      aria-label={`Actions for ${song.title}`}
                    >
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="bg-[#0d1117] border-violet-500/20"
                  >
                    <DropdownMenuItem
                      onClick={() => togglePreview(song)}
                      className="text-tx-primary hover:bg-violet-950/30"
                    >
                      {currentSong?.id === song.id && isPlaying ? (
                        <>
                          <Pause className="mr-2 size-4" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 size-4" /> Play
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push(`/admin/songs/${song.id}/edit`)}
                      className="text-tx-primary hover:bg-violet-950/30"
                    >
                      <Edit3 className="mr-2 size-4" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        if (song.featured) {
                          bulkFeatureSongs([song.id], false);
                          setSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, featured: false } : s,
                            ),
                          );
                        } else {
                          bulkFeatureSongs([song.id], true);
                          setSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, featured: true } : s,
                            ),
                          );
                        }
                      }}
                      className="text-tx-primary hover:bg-violet-950/30"
                    >
                      <Star className="mr-2 size-4" />{" "}
                      {song.featured ? "Unfeature" : "Feature"}
                    </DropdownMenuItem>
                    {song.status === "inactive" ? (
                      <DropdownMenuItem
                        onClick={() => {
                          restoreSong(song.id);
                          setSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, status: "active" } : s,
                            ),
                          );
                        }}
                        className="text-tx-primary hover:bg-violet-950/30"
                      >
                        <RotateCcw className="mr-2 size-4" /> Restore
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() => {
                          archiveSong(song.id);
                          setSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, status: "inactive" } : s,
                            ),
                          );
                        }}
                        className="text-tx-primary hover:bg-violet-950/30"
                      >
                        <Archive className="mr-2 size-4" /> Archive
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => openDeleteConfirm(song)}
                      className="text-cyan-400 hover:bg-cyan-500/10"
                    >
                      <Trash2 className="mr-2 size-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ), className: "text-right" },
            ]}
            renderCard={(song) => (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="relative size-16 shrink-0 rounded-lg overflow-hidden bg-violet-950/30 shadow-md">
                    <SongCoverThumbnail song={song} className="size-16" />
                    {song.featured && (
                      <div className="absolute top-0 right-0 z-10 bg-cyan-500 rounded-bl-lg px-1">
                        <Star className="size-2 text-tx-primary fill-violet-100" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-tx-heading truncate">{song.title}</h4>
                    <p className="text-xs text-violet-300/70 truncate">
                      {song.artists && song.artists.length > 0
                        ? song.artists.map((a) => a.name).filter(Boolean).join(", ") || song.artist
                        : song.artist}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-1 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300">{song.genre || "N/A"}</span>
                      <span className="px-2 py-0.5 rounded bg-violet-500/10 text-violet-300">{song.movie_name || song.album || "N/A"}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-white/70">{formatDuration(song.duration)}</span>
                      {getStatusBadge(song.status)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-violet-300/70 hover:text-tx-hover"
                        aria-label={`Actions for ${song.title}`}
                      >
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="bg-[#0d1117] border-violet-500/20"
                    >
                      <DropdownMenuItem
                        onClick={() => togglePreview(song)}
                        className="text-tx-primary hover:bg-violet-950/30"
                      >
                        {currentSong?.id === song.id && isPlaying ? (
                          <>
                            <Pause className="mr-2 size-4" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="mr-2 size-4" /> Play
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push(`/admin/songs/${song.id}/edit`)}
                        className="text-tx-primary hover:bg-violet-950/30"
                      >
                        <Edit3 className="mr-2 size-4" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (song.featured) {
                            bulkFeatureSongs([song.id], false);
                            setSongs((prev) =>
                              prev.map((s) =>
                                s.id === song.id ? { ...s, featured: false } : s,
                              ),
                            );
                          } else {
                            bulkFeatureSongs([song.id], true);
                            setSongs((prev) =>
                              prev.map((s) =>
                                s.id === song.id ? { ...s, featured: true } : s,
                              ),
                            );
                          }
                        }}
                        className="text-tx-primary hover:bg-violet-950/30"
                      >
                        <Star className="mr-2 size-4" />{" "}
                        {song.featured ? "Unfeature" : "Feature"}
                      </DropdownMenuItem>
                      {song.status === "inactive" ? (
                        <DropdownMenuItem
                          onClick={() => {
                            restoreSong(song.id);
                            setSongs((prev) =>
                              prev.map((s) =>
                                s.id === song.id ? { ...s, status: "active" } : s,
                              ),
                            );
                          }}
                          className="text-tx-primary hover:bg-violet-950/30"
                        >
                          <RotateCcw className="mr-2 size-4" /> Restore
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onClick={() => {
                            archiveSong(song.id);
                            setSongs((prev) =>
                              prev.map((s) =>
                                s.id === song.id ? { ...s, status: "inactive" } : s,
                              ),
                            );
                          }}
                          className="text-tx-primary hover:bg-violet-950/30"
                        >
                          <Archive className="mr-2 size-4" /> Archive
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => openDeleteConfirm(song)}
                        className="text-cyan-400 hover:bg-cyan-500/10"
                      >
                        <Trash2 className="mr-2 size-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            )}
            emptyMessage="No songs found"
            emptyIcon={<Music2 className="size-6" />}
          />
        )}
        </AdminSection>

        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-2">
            <p className="text-xs text-slate-400">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
              {Math.min(currentPage * ITEMS_PER_PAGE, totalSongs).toLocaleString()} of{" "}
              {totalSongs.toLocaleString()} tracks
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="border-cyan-500/20 bg-[#091126]/60 text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 disabled:opacity-40 rounded-xl h-8 px-3"
              >
                <ChevronLeft className="size-3.5 mr-1" /> Prev
              </Button>
              <span className="text-xs font-mono text-cyan-300 px-2 py-1 rounded bg-cyan-950/40 border border-cyan-500/20">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="border-cyan-500/20 bg-[#091126]/60 text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 disabled:opacity-40 rounded-xl h-8 px-3"
              >
                Next <ChevronRight className="size-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-slate-100 font-display">Delete Song Track</AlertDialogTitle>
              <AlertDialogDescription className="text-slate-400">
                Are you sure you want to delete &quot;{deleteTarget?.title}
                &quot;? This action will permanently remove the track and cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-cyan-500/20 bg-slate-900/60 text-slate-300 hover:bg-slate-800">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={isDeleting}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog
          open={bulkActionDialogOpen}
          onOpenChange={setBulkActionDialogOpen}
        >
          <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
            <AlertDialogHeader>
              <AlertDialogTitle>Bulk Action</AlertDialogTitle>
              <AlertDialogDescription className="text-violet-300/70">
                Are you sure you want to {bulkActionType} {selectedSongs.size}{" "}
                songs? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  try {
                    switch (bulkActionType) {
                      case "delete":
                        await bulkDeleteSongs(Array.from(selectedSongs));
                        break;
                      case "feature":
                        await bulkFeatureSongs(Array.from(selectedSongs), true);
                        break;
                      case "unfeature":
                        await bulkFeatureSongs(
                          Array.from(selectedSongs),
                          false,
                        );
                        break;
                      case "archive":
                        await bulkUpdateSongStatus(
                          Array.from(selectedSongs),
                          "inactive",
                        );
                        break;
                      case "restore":
                        await bulkUpdateSongStatus(
                          Array.from(selectedSongs),
                          "active",
                        );
                        break;
                    }
                    setSelectedSongs(new Set());
                    setBulkActionDialogOpen(false);
                    toast({
                      title: "Success",
                      description: `Bulk ${bulkActionType} completed`,
                    });
                  } catch {
                    toast({
                      title: "Error",
                      description: "Bulk action failed",
                      variant: "destructive",
                    });
                  }
                }}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                {bulkActionType.charAt(0).toUpperCase() +
                  bulkActionType.slice(1)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {/* Bulk Edit Modal */}
        <BulkEditModal
          isOpen={bulkEditOpen}
          onClose={() => setBulkEditOpen(false)}
          selectedIds={Array.from(selectedSongs)}
          genres={genres}
          onSuccess={() => {
            setSelectedSongs(new Set());
            if (loadDataRef.current) loadDataRef.current();
          }}
        />

        {/* Bulk Assign Artist Modal */}
        <BulkAssignArtistModal
          isOpen={bulkAssignArtistOpen}
          onClose={() => setBulkAssignArtistOpen(false)}
          selectedIds={Array.from(selectedSongs)}
          artists={artists}
          onSuccess={() => {
            setSelectedSongs(new Set());
            if (loadDataRef.current) loadDataRef.current();
          }}
        />

        {/* Duplicate Detection Modal */}
        <DuplicateDetectionModal
          isOpen={duplicateModalOpen}
          onClose={() => setDuplicateModalOpen(false)}
          onRefresh={() => {
            if (loadDataRef.current) loadDataRef.current();
          }}
        />

        {/* Media Diagnostics Modal */}
        <MediaDiagnosticsModal
          isOpen={diagnosticsModalOpen}
          onClose={() => setDiagnosticsModalOpen(false)}
          onRefresh={() => {
            if (loadDataRef.current) loadDataRef.current();
          }}
        />
    </div>
  );
}
