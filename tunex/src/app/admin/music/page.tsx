"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { supabase } from "@/lib/supabase/client";
import { getSongs, deleteSong, bulkDeleteSongs, bulkUpdateSongStatus, bulkFeatureSongs, archiveSong, restoreSong, getGenres, getLanguages } from "../actions/songs";
import type { Song } from "../actions/songs";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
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
  Video,
  Mic2,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";

const ITEMS_PER_PAGE = 10;

export default function AdminMusicPage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [previewSong, setPreviewSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
   const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
   const [deleteTarget, setDeleteTarget] = useState<Song | null>(null);
   const [selectedSongs, setSelectedSongs] = useState<Set<string>>(new Set());
   const [bulkActionDialogOpen, setBulkActionDialogOpen] = useState(false);
   const [bulkActionType, setBulkActionType] = useState<"delete" | "feature" | "unfeature" | "archive" | "restore">("delete");
  const [genres, setGenres] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [songsResult, genresData, languagesData] = await Promise.all([
          getSongs({
            search: search || undefined,
            status: filter === "all" ? undefined : filter,
            genre: genreFilter || undefined,
            language: languageFilter || undefined,
          }, { page: currentPage, pageSize: ITEMS_PER_PAGE, sortBy, sortOrder }),
          getGenres(),
          getLanguages(),
        ]);
        setSongs(songsResult.songs || []);
        setGenres(genresData);
        setLanguages(languagesData);
      } catch (err) {
        console.error("Failed to load songs:", err);
        toast({ title: "Error", description: "Failed to load songs", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up real-time subscription
    const channel = supabase
      .channel('songs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'songs' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
   }, [search, filter, genreFilter, languageFilter, sortBy, sortOrder, currentPage, toast]);

  const totalPages = Math.ceil(songs.length / ITEMS_PER_PAGE);
  const paginatedSongs = songs.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const toggleSongSelection = (id: string) => {
    setSelectedSongs(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAllSongs = () => {
    if (selectedSongs.size === paginatedSongs.length) {
      setSelectedSongs(new Set());
    } else {
      setSelectedSongs(new Set(paginatedSongs.map(s => s.id)));
    }
  };

  const handleBulkAction = async () => {
    if (selectedSongs.size === 0) return;
    
    try {
      switch (bulkActionType) {
        case "delete":
          await bulkDeleteSongs(Array.from(selectedSongs));
          toast({ title: "Success", description: `${selectedSongs.size} songs deleted` });
          break;
        case "feature":
          await bulkFeatureSongs(Array.from(selectedSongs), true);
          toast({ title: "Success", description: `${selectedSongs.size} songs featured` });
          break;
        case "unfeature":
          await bulkFeatureSongs(Array.from(selectedSongs), false);
          toast({ title: "Success", description: `${selectedSongs.size} songs unfeatured` });
          break;
        case "archive":
          await bulkUpdateSongStatus(Array.from(selectedSongs), "inactive");
          toast({ title: "Success", description: `${selectedSongs.size} songs archived` });
          break;
        case "restore":
          await bulkUpdateSongStatus(Array.from(selectedSongs), "active");
          toast({ title: "Success", description: `${selectedSongs.size} songs restored` });
          break;
      }
      setSelectedSongs(new Set());
      setBulkActionDialogOpen(false);
    } catch (err) {
      console.error("Bulk action failed:", err);
      toast({ title: "Error", description: "Bulk action failed", variant: "destructive" });
    }
  };

  const openBulkActionDialog = (type: typeof bulkActionType) => {
    setBulkActionType(type);
    setBulkActionDialogOpen(true);
  };

  function openDeleteConfirm(song: Song) {
    setDeleteTarget(song);
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteSong(deleteTarget.id);
    if (result.success) {
      setSongs((prev) => prev.filter((song) => song.id !== deleteTarget.id));
      toast({ title: "Song deleted", description: "The song has been deleted." });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } else {
      toast({ title: "Error", description: "Failed to delete song", variant: "destructive" });
    }
  }

  function togglePreview(song: Song) {
    if (previewSong?.id === song.id) {
      setIsPlaying(!isPlaying);
    } else {
      setPreviewSong(song);
      setIsPlaying(true);
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Active</Badge>;
      case "pending":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Pending</Badge>;
      case "draft":
        return <Badge className="bg-violet-950/40 text-violet-300/70">Draft</Badge>;
      case "rejected":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Rejected</Badge>;
      default:
        return <Badge className="bg-violet-950/40 text-violet-300/70">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-tx-heading">Song Management</h1>
          <p className="text-violet-300/70">Manage all songs in the library</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-1 items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
            <Input
              placeholder="Search songs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border-violet-500/20 bg-violet-950/40 pl-9 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-violet-500"
            />
            {search && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
                onClick={() => setSearch("")}
              >
                <X className="size-3" />
              </Button>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
                {filter === "all" ? "All Songs" : filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20">
              <DropdownMenuItem onClick={() => setFilter("all")} className="text-tx-primary hover:bg-violet-950/30">All Songs</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilter("active")} className="text-tx-primary hover:bg-violet-950/30">Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilter("draft")} className="text-tx-primary hover:bg-violet-950/30">Draft</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilter("inactive")} className="text-tx-primary hover:bg-violet-950/30">Archived</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">
                <Filter className="mr-2 size-4" />
                {genreFilter || "Genre"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20 max-h-60 overflow-y-auto scrollbar-hidden">
              <DropdownMenuItem onClick={() => setGenreFilter("")} className="text-tx-metadata hover:bg-violet-950/30">All Genres</DropdownMenuItem>
              {genres.map((genre) => (
                <DropdownMenuItem key={genre} onClick={() => setGenreFilter(genre)} className="text-tx-metadata hover:bg-violet-950/30">{genre}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">
                <Filter className="mr-2 size-4" />
                {languageFilter || "Language"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20 max-h-60 overflow-y-auto scrollbar-hidden">
              <DropdownMenuItem onClick={() => setLanguageFilter("")} className="text-tx-primary hover:bg-violet-950/30">All Languages</DropdownMenuItem>
              {languages.map((lang) => (
                <DropdownMenuItem key={lang} onClick={() => setLanguageFilter(lang)} className="text-tx-primary hover:bg-violet-950/30">{lang}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-violet-500/20 bg-violet-950/40 text-tx-metadata hover:bg-violet-950/30">
                Sort: {sortBy === "created_at" ? "Newest" : sortBy === "plays" ? "Most Played" : sortBy === "title" ? "Title" : sortBy === "likes" ? "Most Liked" : sortBy}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20">
              <DropdownMenuItem onClick={() => { setSortBy("created_at"); setSortOrder("desc"); }} className="text-tx-metadata hover:bg-violet-950/30">Newest First</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSortBy("created_at"); setSortOrder("asc"); }} className="text-tx-metadata hover:bg-violet-950/30">Oldest First</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSortBy("plays"); setSortOrder("desc"); }} className="text-tx-metadata hover:bg-violet-950/30">Most Played</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSortBy("likes"); setSortOrder("desc"); }} className="text-tx-metadata hover:bg-violet-950/30">Most Liked</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSortBy("title"); setSortOrder("asc"); }} className="text-tx-heading hover:bg-violet-950/30">Title A-Z</DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSortBy("title"); setSortOrder("desc"); }} className="text-tx-heading hover:bg-violet-950/30">Title Z-A</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {selectedSongs.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-violet-300/70">{selectedSongs.size} selected</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
                  Bulk Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#0d1117] border-violet-500/20">
                <DropdownMenuItem onClick={() => openBulkActionDialog("feature")} className="text-tx-primary hover:bg-violet-950/30">
                  <Star className="mr-2 size-4" /> Feature All
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openBulkActionDialog("unfeature")} className="text-tx-primary hover:bg-violet-950/30">
                  <Star className="mr-2 size-4" /> Unfeature All
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openBulkActionDialog("archive")} className="text-tx-primary hover:bg-violet-950/30">
                  <Archive className="mr-2 size-4" /> Archive All
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openBulkActionDialog("restore")} className="text-tx-primary hover:bg-violet-950/30">
                  <RotateCcw className="mr-2 size-4" /> Restore All
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openBulkActionDialog("delete")} className="text-cyan-400 hover:bg-cyan-500/10">
                  <Trash2 className="mr-2 size-4" /> Delete All
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl border border-violet-500/20 bg-violet-950/40"
      >
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full bg-violet-950/30" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-violet-500/20 hover:bg-transparent">
                <TableHead className="text-violet-300/70 w-10">
                  <Checkbox
                    checked={selectedSongs.size === paginatedSongs.length && paginatedSongs.length > 0}
                    onCheckedChange={toggleAllSongs}
                  />
                </TableHead>
                <TableHead className="text-violet-300/70">Thumbnail</TableHead>
                <TableHead className="text-violet-300/70">Song Title</TableHead>
                <TableHead className="text-violet-300/70">Artist</TableHead>
                <TableHead className="text-violet-300/70">Album</TableHead>
                <TableHead className="text-violet-300/70">Genre</TableHead>
                <TableHead className="text-violet-300/70">Duration</TableHead>
                <TableHead className="text-violet-300/70">Video</TableHead>
                <TableHead className="text-violet-300/70">Lyrics</TableHead>
                <TableHead className="text-violet-300/70">Status</TableHead>
                <TableHead className="text-violet-300/70 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSongs.length > 0 ? (
                 paginatedSongs.map((song) => (
                  <TableRow key={song.id} className="border-violet-500/15 hover:bg-violet-950/40">
                    <TableCell>
                      <Checkbox
                        checked={selectedSongs.has(song.id)}
                        onCheckedChange={() => toggleSongSelection(song.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex size-10 items-center justify-center rounded-lg bg-violet-950/30 overflow-hidden relative">
                        {song.featured && (
                          <div className="absolute top-0 right-0 bg-cyan-500 rounded-bl-lg px-1">
                            <Star className="size-2 text-tx-primary fill-violet-100" />
                          </div>
                        )}
                        {song.cover_url ? (
                            <SafeImage fill src={song.cover_url} alt={song.title} className="object-cover" sizes="40px" />
                        ) : (
                          <Music2 className="size-4 text-violet-300/70" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-tx-heading font-medium">{song.title}</TableCell>
                    <TableCell className="text-violet-300/70">{song.artist}</TableCell>
                    <TableCell className="text-violet-300/70">{song.album || "N/A"}</TableCell>
                    <TableCell className="text-violet-300/70">{song.genre || "N/A"}</TableCell>
                    <TableCell className="text-violet-300/70">{formatDuration(song.duration)}</TableCell>
                    <TableCell>
                      {song.has_video ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-400 text-xs font-medium">
                          <Video className="size-3" />
                          Yes
                        </span>
                      ) : (
                        <span className="text-violet-300/50 text-xs">No</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {song.lyrics ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-400 text-xs font-medium">
                          <Mic2 className="size-3" />
                          {song.lyrics_type === "lrc" ? "LRC" : "Plain"}
                        </span>
                      ) : (
                        <span className="text-violet-300/50 text-xs">No</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(song.status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover">
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-[#0d1117] border-violet-500/20">
                          <DropdownMenuItem onClick={() => togglePreview(song)} className="text-tx-primary hover:bg-violet-950/30">
                            {previewSong?.id === song.id && isPlaying ? (
                              <><Pause className="mr-2 size-4" /> Pause</>
                            ) : (
                              <><Play className="mr-2 size-4" /> Play</>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            if (song.featured) {
                              bulkFeatureSongs([song.id], false);
                              setSongs(prev => prev.map(s => s.id === song.id ? { ...s, featured: false } : s));
                            } else {
                              bulkFeatureSongs([song.id], true);
                              setSongs(prev => prev.map(s => s.id === song.id ? { ...s, featured: true } : s));
                            }
                          }} className="text-tx-primary hover:bg-violet-950/30">
                            <Star className="mr-2 size-4" /> {song.featured ? "Unfeature" : "Feature"}
                          </DropdownMenuItem>
                          {song.status === "inactive" ? (
                            <DropdownMenuItem onClick={() => {
                              restoreSong(song.id);
                              setSongs(prev => prev.map(s => s.id === song.id ? { ...s, status: "active" } : s));
                            }} className="text-tx-primary hover:bg-violet-950/30">
                              <RotateCcw className="mr-2 size-4" /> Restore
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => {
                              archiveSong(song.id);
                              setSongs(prev => prev.map(s => s.id === song.id ? { ...s, status: "inactive" } : s));
                            }} className="text-tx-primary hover:bg-violet-950/30">
                              <Archive className="mr-2 size-4" /> Archive
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openDeleteConfirm(song)} className="text-cyan-400 hover:bg-cyan-500/10">
                            <Trash2 className="mr-2 size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-violet-300/70 py-12">
                    <Music2 className="mx-auto mb-3 size-12 text-violet-300/45" />
                    <p>No songs found</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </motion.div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-violet-300/70">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
            {Math.min(currentPage * ITEMS_PER_PAGE, songs.length)} of {songs.length} songs
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm text-tx-primary">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30 disabled:opacity-50"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!previewSong} onOpenChange={() => { setPreviewSong(null); setIsPlaying(false); }}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-sm">
          <DialogHeader>
            <DialogTitle>Preview Song</DialogTitle>
          </DialogHeader>
          {previewSong && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex size-16 items-center justify-center rounded-xl bg-violet-950/30 overflow-hidden">
                  {previewSong.cover_url ? (
                      <SafeImage fill src={previewSong.cover_url} alt={previewSong.title} className="object-cover" sizes="64px" />
                  ) : (
                    <Music2 className="size-8 text-violet-300/70" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">{previewSong.title}</h3>
                  <p className="text-sm text-violet-300/70">{previewSong.artist}</p>
                </div>
              </div>
              {previewSong.audio_url && (
                <audio
                  controls
                  autoPlay={isPlaying}
                  className="w-full"
                  src={previewSong.audio_url}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Song</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkActionDialogOpen} onOpenChange={setBulkActionDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Bulk Action</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to {bulkActionType} {selectedSongs.size} songs? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkAction} className="bg-cyan-600 hover:bg-cyan-700">
              {bulkActionType.charAt(0).toUpperCase() + bulkActionType.slice(1)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

