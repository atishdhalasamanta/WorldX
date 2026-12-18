"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAllAlbums, getAllSongs, deleteAlbum } from "../actions";
import { addSongToAlbum, removeSongFromAlbum, updateAlbum } from "../actions/admin-pages";
import { AlbumCard } from "@/components/shared/AlbumCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminEmptyState } from "../components/AdminEmptyState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
  MoreVertical,
  Trash2,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Music,
  Eye,
  Disc3,
} from "lucide-react";
import { ArtistSelector } from "@/components/admin/ArtistSelector";
import { MediaImage } from "@/components/media/MediaImage";

const ITEMS_PER_PAGE = 10;

interface Album {
  id: string;
  name?: string | null;
  artist_name?: string | null;
  artist_id?: string | null;
  release_date?: string | null;
  description?: string | null;
  cover_url?: string | null;
  songs?: AlbumSong[];
}

interface AlbumSong {
  id: string;
  song_id: string;
  title?: string | null;
  artist?: string | null;
  songs?: {
    id?: string;
    title?: string | null;
    artist?: string | null;
  };
}

interface SongItem {
  id: string;
  title?: string | null;
  artist?: string | null;
}

export default function AdminAlbumsPage() {
  const router = useRouter();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [songs, setSongs] = useState<SongItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [createAlbumOpen, setCreateAlbumOpen] = useState(false);
  const [editAlbumOpen, setEditAlbumOpen] = useState(false);
  const [albumSongsOpen, setAlbumSongsOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Album | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [albumSongsLoading, setAlbumSongsLoading] = useState(false);
  const [previewAlbum, setPreviewAlbum] = useState<Album | null>(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    artistName: "",
    artistId: "",
    releaseDate: "",
    description: "",
  });
  const [editForm, setEditForm] = useState({
    name: "",
    artistName: "",
    artistId: "",
    releaseDate: "",
    description: "",
  });
  const [selectedSongToAdd, setSelectedSongToAdd] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([getAllAlbums(), getAllSongs()])
      .then(([albumsResult, songsResult]) => {
        if (albumsResult.success) setAlbums(albumsResult.data || []);
        if (songsResult.success) setSongs(songsResult.data || []);
      })
      .catch((err) => {
        console.error("Failed to load albums or songs:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const filteredAlbums = albums.filter((album) =>
    album.name?.toLowerCase().includes(search.toLowerCase()) ||
    album.artist_name?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filteredAlbums.length / ITEMS_PER_PAGE);
  const paginatedAlbums = filteredAlbums.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [search]);

  function openCreateAlbum() {
    setCreateForm({
      name: "",
      artistName: "",
      artistId: "",
      releaseDate: "",
      description: "",
    });
    setCreateAlbumOpen(true);
  }

  function openEditAlbum(album: Album) {
    setSelectedAlbum(album);
    setEditForm({
      name: album.name || "",
      artistName: album.artist_name || "",
      artistId: album.artist_id || "",
      releaseDate: album.release_date || "",
      description: album.description || "",
    });
    setEditAlbumOpen(true);
  }

  async function handleCreateAlbum() {
    const result = await updateAlbum("new", {
      name: createForm.name,
      artist_name: createForm.artistName,
      artist_id: createForm.artistId || undefined,
      release_date: createForm.releaseDate || undefined,
      description: createForm.description || undefined,
    });
    if (result.success) {
      setAlbums((prev) => [result.data, ...prev]);
      toast({ title: "Album created", description: "The album has been created." });
      setCreateAlbumOpen(false);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleEditAlbum() {
    if (!selectedAlbum) return;
    const result = await updateAlbum(selectedAlbum.id, editForm);
    if (result.success) {
      setAlbums((prev) => prev.map((a) => (a.id === selectedAlbum.id ? { ...a, ...editForm } : a)));
      toast({ title: "Album updated", description: "The album has been updated." });
      setEditAlbumOpen(false);
      setSelectedAlbum(null);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function openAlbumSongs(album: Album) {
    setSelectedAlbum(album);
    setAlbumSongsOpen(true);
    const result = await getAllSongs();
    if (result.success) {
      setSongs(result.data || []);
    }
    setAlbumSongsLoading(false);
  }

  async function handleAddSongToAlbum() {
    if (!selectedAlbum || !selectedSongToAdd) return;
    const result = await addSongToAlbum(selectedAlbum.id, selectedSongToAdd);
    if (result.success) {
      toast({ title: "Song added", description: "Song has been added to the album." });
      setSelectedSongToAdd("");
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function handleRemoveSongFromAlbum(songId: string) {
    if (!selectedAlbum) return;
    const result = await removeSongFromAlbum(selectedAlbum.id, songId);
    if (result.success) {
      setAlbums((prev) =>
        prev.map((a) =>
          a.id === selectedAlbum.id
            ? { ...a, songs: a.songs?.filter((s: { id: string }) => s.id !== songId) }
            : a
        )
      );
      toast({ title: "Song removed", description: "Song has been removed from the album." });
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  function openDeleteConfirm(album: Album) {
    setDeleteTarget(album);
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteAlbum(deleteTarget.id);
    if (result.success) {
      setAlbums((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      toast({ title: "Album deleted", description: "The album has been deleted." });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Albums Studio"
        description={
          loading
            ? "Syncing official album catalogue..."
            : `Total Albums: ${albums.length.toLocaleString()} • Official releases and track mappings`
        }
        actions={
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={openCreateAlbum}
              className="border-cyan-500/20 bg-[#091126]/60 text-cyan-300 hover:bg-cyan-500/15 rounded-xl text-xs font-semibold h-9"
            >
              <Plus className="mr-1.5 size-3.5" /> Quick Create
            </Button>
            <Button
              onClick={() => router.push("/admin/albums/add")}
              className="h-9 px-4 rounded-xl font-semibold text-xs bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 hover:from-cyan-400 hover:to-blue-500 shadow-md shadow-cyan-900/30"
            >
              <Plus className="mr-1.5 size-4" /> Full Studio Add
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            placeholder="Search albums by title or artist..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-cyan-500/20 bg-[#091126]/60 pl-9 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500 rounded-xl"
          />
          {search && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-slate-400 hover:text-cyan-300"
              onClick={() => setSearch("")}
            >
              <X className="size-3" />
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-500/15 bg-[#111A32]/90 backdrop-blur-xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full bg-violet-950/30" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-cyan-500/15 bg-[#091126]/60 hover:bg-transparent">
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold">Cover</TableHead>
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold">Name</TableHead>
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold">Artist</TableHead>
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold">Release Date</TableHead>
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold">Songs</TableHead>
                <TableHead className="text-cyan-300/80 font-display text-xs uppercase tracking-wider font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedAlbums.length > 0 ? (
                paginatedAlbums.map((album: Album) => (
                  <TableRow key={album.id} className="border-cyan-500/15 hover:bg-cyan-500/[0.04] transition-colors">
                    <TableCell>
                      <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-xs font-bold text-cyan-300 overflow-hidden shadow-sm">
                         {album.cover_url ? (
                           <MediaImage src={album.cover_url} alt={album.name || ""} aspectRatio="square" fallbackType="album" className="border-0 size-full object-cover" />
                        ) : (
                          album.name?.charAt(0).toUpperCase()
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-100 font-medium">{album.name}</TableCell>
                    <TableCell className="text-slate-300">{album.artist_name || "Unknown Artist"}</TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">
                      {album.release_date ? new Date(album.release_date).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="text-slate-300 font-mono text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300">
                        {album.songs?.length || 0} tracks
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-lg">
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-[#111A32] border-cyan-500/25 text-slate-200 shadow-2xl">
                          <DropdownMenuItem onClick={() => router.push(`/admin/albums/${album.id}/edit`)} className="hover:bg-cyan-500/15 hover:text-cyan-200 cursor-pointer">
                            <Edit3 className="mr-2 size-4 text-cyan-400" /> Full Studio Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditAlbum(album)} className="hover:bg-cyan-500/15 hover:text-cyan-200 cursor-pointer">
                            <Edit3 className="mr-2 size-4 text-cyan-400" /> Quick Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openAlbumSongs(album)} className="hover:bg-cyan-500/15 hover:text-cyan-200 cursor-pointer">
                            <Music className="mr-2 size-4 text-cyan-400" /> Manage Songs
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setPreviewAlbum(album)} className="hover:bg-cyan-500/15 hover:text-cyan-200 cursor-pointer">
                            <Eye className="mr-2 size-4 text-cyan-400" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDeleteConfirm(album)} className="text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer">
                            <Trash2 className="mr-2 size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-12">
                    <AdminEmptyState
                      icon={<Disc3 className="size-6 text-cyan-400" />}
                      title="No albums found"
                      description="No official albums match your current query. Create your first album release above."
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-violet-300/70">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredAlbums.length)} of {filteredAlbums.length} albums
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

      <Dialog open={createAlbumOpen} onOpenChange={setCreateAlbumOpen}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-slate-100 font-display">Create Album Release</DialogTitle>
            <DialogDescription className="text-slate-400">Add a new official album to the catalogue</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Album Title *</label>
              <Input
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500 rounded-xl"
                placeholder="Enter album name"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Primary Artist *</label>
              <ArtistSelector
                value={createForm.artistId}
                onValueChange={(id, name) => setCreateForm({ ...createForm, artistId: id || "", artistName: name })}
                required
                placeholder="Select primary creator"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Release Date</label>
              <Input
                type="date"
                value={createForm.releaseDate}
                onChange={(e) => setCreateForm({ ...createForm, releaseDate: e.target.value })}
                className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 focus-visible:ring-cyan-500 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Description / Liner Notes</label>
              <Textarea
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 focus-visible:ring-cyan-500 rounded-xl min-h-[80px]"
                placeholder="Enter album description"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateAlbumOpen(false)} className="border-cyan-500/20 text-slate-300 hover:bg-slate-800 rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleCreateAlbum} className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-xl">
                Create Album
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editAlbumOpen} onOpenChange={setEditAlbumOpen}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-slate-100 font-display">Edit Album Details</DialogTitle>
            <DialogDescription className="text-slate-400">Update metadata and artist credits</DialogDescription>
          </DialogHeader>
          {selectedAlbum && (
            <div className="space-y-4 pt-2">
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Album Title</label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 focus-visible:ring-cyan-500 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Artist *</label>
                <ArtistSelector
                  value={editForm.artistId}
                  onValueChange={(id, name) => setEditForm({ ...editForm, artistId: id || "", artistName: name })}
                  required
                  placeholder="Select artist"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Release Date</label>
                <Input
                  type="date"
                  value={editForm.releaseDate}
                  onChange={(e) => setEditForm({ ...editForm, releaseDate: e.target.value })}
                  className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 focus-visible:ring-cyan-500 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider block mb-1 font-semibold">Description</label>
                <Textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="border-cyan-500/20 bg-[#091126]/60 text-slate-100 focus-visible:ring-cyan-500 rounded-xl min-h-[80px]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditAlbumOpen(false)} className="border-cyan-500/20 text-slate-300 hover:bg-slate-800 rounded-xl">
                  Cancel
                </Button>
                <Button onClick={handleEditAlbum} className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-xl">
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={albumSongsOpen} onOpenChange={setAlbumSongsOpen}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-slate-100 font-display">Manage Album Tracklist</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedAlbum?.name ? `Tracks linked to "${selectedAlbum.name}"` : "Album tracklist"}
            </DialogDescription>
          </DialogHeader>
          {albumSongsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full bg-cyan-500/10 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2">
                <select
                  value={selectedSongToAdd}
                  onChange={(e) => setSelectedSongToAdd(e.target.value)}
                  className="flex-1 rounded-xl border border-cyan-500/20 bg-[#091126] p-2 text-xs text-slate-100 focus-visible:ring-cyan-500 outline-none"
                >
                  <option value="">Select a track to link to this album...</option>
                    {songs
                      .filter((s) => !(selectedAlbum?.songs || []).some((as: { song_id: string }) => as.song_id === s.id))
                      .map((song: SongItem) => (
                      <option key={song.id} value={song.id}>
                        {song.title} — {song.artist}
                      </option>
                    ))}
                </select>
                <Button
                  onClick={handleAddSongToAlbum}
                  disabled={!selectedSongToAdd}
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-semibold h-9 px-3"
                >
                  <Plus className="size-4 mr-1" /> Add Track
                </Button>
              </div>
              {selectedAlbum?.songs && selectedAlbum.songs.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedAlbum.songs.map((song: AlbumSong, index: number) => (
                    <div key={song.id} className="flex items-center justify-between rounded-xl border border-cyan-500/15 bg-[#091126]/60 p-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-cyan-400/70 w-5">{index + 1}</span>
                        <div>
                          <p className="text-xs font-semibold text-slate-100">{song.title || song.songs?.title}</p>
                          <p className="text-[11px] text-slate-400">{song.artist || song.songs?.artist}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveSongFromAlbum(song.id || song.song_id)}
                        className="h-8 w-8 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-slate-400 text-xs py-8">No tracks linked to this album yet.</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-100 font-display">Delete Album Release</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? Tracks will remain in the master catalogue but the album collection will be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel className="border-cyan-500/20 bg-slate-900/60 text-slate-300 hover:bg-slate-800 rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl">Delete Album</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!previewAlbum} onOpenChange={() => setPreviewAlbum(null)}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-slate-100 font-display">Preview Album Release</DialogTitle>
          </DialogHeader>
          {previewAlbum && (
            <div className="flex justify-center py-2">
              <AlbumCard
                album={{
                  id: previewAlbum.id,
                  title: previewAlbum.name || "",
                  artist: previewAlbum.artist_name || "",
                  artist_id: previewAlbum.artist_id || undefined,
                  cover_url: previewAlbum.cover_url || undefined,
                  song_count: previewAlbum.songs?.length || 0,
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
