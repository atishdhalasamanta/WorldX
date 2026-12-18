"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import {
  getPlaylists,
  deletePlaylist,
  togglePlaylistFeatured,
  togglePlaylistPublished,
  togglePlaylistActive,
  getAdminPlaylistSongs,
  bulkDeletePlaylists,
  bulkFeaturePlaylists,
  bulkPublishPlaylists,
  bulkActivePlaylists,
} from "../actions/playlists";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

import {
  ListMusic,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Music2,
  Eye,
  Edit3,
  Globe,
  Lock,
  Star,
  Check,
  Copy,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { CreatePlaylistDialog, type StudioInitial } from "./components/CreatePlaylistDialog";
import { EditPlaylistDialog } from "./components/EditPlaylistDialog";
import { PLAYLIST_TYPES, type StudioCreatedPlaylist } from "@/lib/playlists/studio";

const ITEMS_PER_PAGE = 9;

interface PlaylistItem {
  id: string;
  name?: string | null;
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  visibility?: string | null;
  is_featured?: boolean;
  published?: boolean;
  is_active?: boolean;
  cover_url?: string | null;
  song_count?: number;
  created_at?: string;
  custom_theme?: Record<string, unknown> | null;
}

export default function AdminPlaylistsPage() {
  useAdminAuth();
  const router = useRouter();
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PlaylistItem | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioInitial, setStudioInitial] = useState<StudioInitial | undefined>(undefined);
  const [studioLoading, setStudioLoading] = useState(false);
  const [editStudioOpen, setEditStudioOpen] = useState(false);
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [selectedPlaylists, setSelectedPlaylists] = useState<Set<string>>(new Set());
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState<"delete" | "feature" | "unfeature" | "publish" | "unpublish" | "activate" | "deactivate">("delete");
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const playlistsData = await getPlaylists();
        if (!cancelled) setPlaylists(playlistsData);
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load playlists:", err);
          toast.error("Failed to load playlists");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    const playlistsChannel = supabase
      .channel("admin-playlists-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "playlists" }, async () => {
        if (cancelled) return;
        try {
          const playlistsData = await getPlaylists();
          if (!cancelled) setPlaylists(playlistsData);
        } catch (err) {
          if (!cancelled) {
            console.error("Failed to load playlists:", err);
            toast.error("Failed to load playlists");
          }
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "playlist_songs" }, async () => {
        if (cancelled) return;
        try {
          const playlistsData = await getPlaylists();
          if (!cancelled) setPlaylists(playlistsData);
        } catch (err) {
          if (!cancelled) {
            console.error("Failed to refresh playlist song counts:", err);
          }
        }
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(playlistsChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, toast]);

  const filteredPlaylists = playlists;

  const totalPages = Math.ceil(filteredPlaylists.length / ITEMS_PER_PAGE);
  const paginatedPlaylists = filteredPlaylists.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  function getVisibilityIcon(visibility: string | null | undefined) {
    return visibility === "public" ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />;
  }

  function openCreateStudio() {
    setStudioInitial(undefined);
    setStudioOpen(true);
  }

  async function handleCreated(created: StudioCreatedPlaylist, meta: { draft: boolean }) {
    setPlaylists((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    setCurrentPage(1);
    setHighlightId(created.id);
    window.setTimeout(() => setHighlightId((id) => (id === created.id ? null : id)), 5000);
    toast.success(meta.draft ? "Draft saved" : "Playlist created successfully", {
      description: created.title,
      action: {
        label: "Open Playlist",
        onClick: () => router.push(`/admin/playlists/${created.id}`),
      },
    });
    try {
      const fresh = await getPlaylists();
      setPlaylists(fresh);
    } catch (err) {
      console.error("Failed to refresh playlists after create:", err);
    }
  }

  function openDeleteConfirm(playlist: PlaylistItem) {
    setDeleteTarget(playlist);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deletePlaylist(deleteTarget.id);
      setPlaylists((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success("Playlist permanently deleted");
      setDeleteOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete playlist:", error);
      toast.error("Failed to delete playlist");
    }
  }

  async function handleToggleFeatured(playlist: PlaylistItem) {
    try {
      await togglePlaylistFeatured(playlist.id, !playlist.is_featured);
      setPlaylists((prev) => prev.map((p) => (p.id === playlist.id ? { ...p, is_featured: !p.is_featured } : p)));
      toast.success(`Playlist ${playlist.is_featured ? "unfeatured" : "featured"}`);
    } catch (err) {
      console.error("Failed to toggle featured:", err);
      toast.error("Failed to toggle featured");
    }
  }

  async function handleTogglePublished(playlist: PlaylistItem) {
    try {
      const result = await togglePlaylistPublished(playlist.id, !playlist.published);
      if (result.success) {
        setPlaylists((prev) => prev.map((p) => (p.id === playlist.id ? { ...p, published: !p.published } : p)));
        toast.success(`Playlist ${playlist.published ? "unpublished" : "published"}`);
      } else {
        toast.error(result.error || "Failed to update playlist status");
      }
    } catch (err) {
      console.error("Failed to toggle published:", err);
      toast.error("Failed to toggle published");
    }
  }

  async function handleToggleActive(playlist: PlaylistItem) {
    try {
      const result = await togglePlaylistActive(playlist.id, !playlist.is_active);
      if (result.success) {
        setPlaylists((prev) => prev.map((p) => (p.id === playlist.id ? { ...p, is_active: !p.is_active } : p)));
        toast.success(`Playlist ${playlist.is_active ? "deactivated" : "activated"}`);
      } else {
        toast.error(result.error || "Failed to update playlist status");
      }
    } catch (err) {
      console.error("Failed to toggle active:", err);
      toast.error("Failed to toggle active");
    }
  }

  async function handleDuplicate(playlist: PlaylistItem) {
    setStudioLoading(true);
    try {
      const rows = await getAdminPlaylistSongs(playlist.id);
      const meta = ((playlist as { metadata?: Record<string, unknown> | null }).metadata ?? {}) as Record<string, unknown>;
      const str = (v: unknown) => (typeof v === "string" ? v : "");
      const rawType = str(meta.playlist_type);
      const playlistType = PLAYLIST_TYPES.find((t) => t.value === rawType)?.value ?? "official";
      const baseName = (playlist.title || playlist.name || "Untitled").slice(0, 70);
      setStudioInitial({
        title: `${baseName} — Copy`,
        description: playlist.description ?? "",
        playlistType,
        language: str(meta.language),
        genre: str(meta.genre),
        mood: str(meta.mood),
        visibility: playlist.visibility === "private" ? "private" : "public",
        isFeatured: false,
        coverUrl: playlist.cover_url ?? null,
        theme: playlist.custom_theme ?? null,
        songs: rows.map((row: import("../actions/playlists").PlaylistSong) => ({
          id: row.song_id,
          title: row.songs?.title ?? "Untitled",
          artist: row.songs?.artist ?? "Unknown",
          album: row.songs?.album ?? null,
          cover_url: row.songs?.cover_url ?? row.songs?.image_url ?? null,
          duration: row.songs?.duration ?? null,
        })),
        duplicateOf: baseName,
      });
      setStudioOpen(true);
    } catch (err) {
      console.error("Failed to prepare playlist duplicate:", err);
      toast.error("Couldn't load that playlist to duplicate");
    } finally {
      setStudioLoading(false);
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedPlaylists(new Set(paginatedPlaylists.map((p) => p.id)));
    } else {
      setSelectedPlaylists(new Set());
    }
  };

  const handleSelectPlaylist = (id: string, checked: boolean) => {
    setSelectedPlaylists((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  async function handleExecuteBulkAction() {
    if (selectedPlaylists.size === 0) return;
    setIsBulkProcessing(true);
    const ids = Array.from(selectedPlaylists);
    try {
      if (bulkAction === "delete") {
        await bulkDeletePlaylists(ids);
        setPlaylists((prev) => prev.filter((p) => !selectedPlaylists.has(p.id)));
        toast.success(`Deleted ${ids.length} playlist(s)`);
      } else if (bulkAction === "feature" || bulkAction === "unfeature") {
        const feat = bulkAction === "feature";
        await bulkFeaturePlaylists(ids, feat);
        setPlaylists((prev) =>
          prev.map((p) => (selectedPlaylists.has(p.id) ? { ...p, is_featured: feat } : p))
        );
        toast.success(`${feat ? "Featured" : "Unfeatured"} ${ids.length} playlist(s)`);
      } else if (bulkAction === "publish" || bulkAction === "unpublish") {
        const pub = bulkAction === "publish";
        await bulkPublishPlaylists(ids, pub);
        setPlaylists((prev) =>
          prev.map((p) => (selectedPlaylists.has(p.id) ? { ...p, published: pub } : p))
        );
        toast.success(`${pub ? "Published" : "Unpublished"} ${ids.length} playlist(s)`);
      } else if (bulkAction === "activate" || bulkAction === "deactivate") {
        const act = bulkAction === "activate";
        await bulkActivePlaylists(ids, act);
        setPlaylists((prev) =>
          prev.map((p) => (selectedPlaylists.has(p.id) ? { ...p, is_active: act } : p))
        );
        toast.success(`${act ? "Activated" : "Deactivated"} ${ids.length} playlist(s)`);
      }
      setSelectedPlaylists(new Set());
      setBulkDialogOpen(false);
    } catch (err: unknown) {
      console.error("Bulk action failed:", err);
      toast.error(err instanceof Error ? err.message : "Failed to execute bulk action");
    } finally {
      setIsBulkProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Playlists"
        description="Manage official playlists"
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Playlists" },
        ]}
        actions={
          <Button
            onClick={openCreateStudio}
            disabled={studioLoading}
            aria-haspopup="dialog"
            className="group bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium shadow-lg shadow-cyan-950/50 w-full sm:w-auto transition-all active:scale-[0.98]"
          >
            {studioLoading ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Plus className="mr-2 size-4 transition-transform duration-200 group-hover:rotate-90" />
            )}
            {studioLoading ? "Opening studio..." : "Create Official Playlist"}
          </Button>
        }
      />

      <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-cyan-500/20 bg-[#061026]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={
              selectedPlaylists.size === paginatedPlaylists.length &&
              paginatedPlaylists.length > 0
            }
            onCheckedChange={(checked) => handleSelectAll(!!checked)}
            aria-label="Select all playlists on this page"
          />
          <span className="text-xs font-semibold text-slate-300">
            {selectedPlaylists.size > 0
              ? `${selectedPlaylists.size} playlist${selectedPlaylists.size > 1 ? "s" : ""} selected`
              : `Select all (${paginatedPlaylists.length} on page)`}
          </span>
          {selectedPlaylists.size > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedPlaylists(new Set())}
              className="h-7 text-xs text-slate-400 hover:text-slate-200"
            >
              Clear
            </Button>
          )}
        </div>

        {selectedPlaylists.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkAction("feature");
                setBulkDialogOpen(true);
              }}
              className="h-8 border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs rounded-lg"
            >
              <Star className="mr-1.5 size-3.5" /> Feature
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkAction("unfeature");
                setBulkDialogOpen(true);
              }}
              className="h-8 border-slate-700 bg-slate-800/40 text-slate-300 hover:bg-slate-700/40 text-xs rounded-lg"
            >
              Unfeature
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkAction("publish");
                setBulkDialogOpen(true);
              }}
              className="h-8 border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs rounded-lg"
            >
              <Globe className="mr-1.5 size-3.5" /> Publish
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setBulkAction("delete");
                setBulkDialogOpen(true);
              }}
              className="h-8 bg-rose-600 hover:bg-rose-700 text-xs rounded-lg shadow-md shadow-rose-900/20"
            >
              <Trash2 className="mr-1.5 size-3.5" /> Delete
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full bg-cyan-500/10 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {paginatedPlaylists.map((playlist, index) => (
                <motion.div
                  key={playlist.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <Card className={cn("group relative overflow-hidden border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md transition-all duration-300 hover:border-cyan-500/40 hover:shadow-xl hover:shadow-cyan-950/40 h-full flex flex-col rounded-2xl", highlightId === playlist.id && "ring-2 ring-cyan-400 border-cyan-400")}>
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <CardHeader className="relative pb-3">
                      <div className="flex items-start gap-3.5">
                        <div className="pt-2">
                          <Checkbox
                            checked={selectedPlaylists.has(playlist.id)}
                            onCheckedChange={(checked) => handleSelectPlaylist(playlist.id, !!checked)}
                            aria-label={`Select ${playlist.title || playlist.name}`}
                          />
                        </div>
                        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25">
                          <ListMusic className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base font-semibold text-slate-100 truncate group-hover:text-cyan-300 transition-colors">
                            {playlist.title || playlist.name}
                          </CardTitle>
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                            {playlist.description || "Official playlist"}
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="relative flex-1 flex flex-col justify-between pt-0 space-y-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {playlist.is_featured && (
                          <Badge variant="outline" className="bg-amber-500/10 text-amber-300 border-amber-500/30 text-xs">
                            <Star className="mr-1 size-3 fill-amber-400 text-amber-400" />
                            Featured
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            playlist.published
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              : "bg-slate-800/40 text-slate-400 border-slate-700/40"
                          )}
                        >
                          <span className="capitalize">{playlist.published ? "Published" : "Draft"}</span>
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            playlist.is_active
                              ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
                              : "bg-slate-800/40 text-slate-400 border-slate-700/40"
                          )}
                        >
                          <span className="capitalize">{playlist.is_active ? "Active" : "Inactive"}</span>
                        </Badge>
                        <Badge
                          variant="outline"
                          className="bg-blue-500/10 text-blue-300 border-blue-500/30 text-xs flex items-center gap-1"
                        >
                          {getVisibilityIcon(playlist.visibility)}
                          <span className="capitalize">{playlist.visibility || "public"}</span>
                        </Badge>
                        <Badge variant="outline" className="bg-[#090b18] text-slate-300 border-cyan-500/20 text-xs flex items-center gap-1">
                          <Music2 className="size-3 text-cyan-400" />
                          <span>{playlist.song_count || 0} tracks</span>
                        </Badge>
                        <span className="text-[11px] text-slate-500 font-mono ml-auto">
                          {playlist.created_at ? new Date(playlist.created_at).toLocaleDateString() : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-cyan-500/15">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/admin/playlists/${playlist.id}`)}
                          className="flex-1 min-w-[100px] border-cyan-500/20 bg-[#090b18] text-slate-200 hover:bg-cyan-950/30 hover:text-cyan-300 text-xs h-8"
                        >
                          <Eye className="mr-1.5 size-3.5 text-cyan-400" />
                          Tracks
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleTogglePublished(playlist)}
                          className={cn(
                            "h-8 w-8 border-cyan-500/20 bg-[#090b18]",
                            playlist.published ? "text-emerald-400 hover:bg-emerald-500/10" : "text-slate-400 hover:text-cyan-300 hover:bg-cyan-950/30"
                          )}
                          title={playlist.published ? "Unpublish playlist" : "Publish playlist"}
                        >
                          <Globe className="size-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleToggleActive(playlist)}
                          className={cn(
                            "h-8 w-8 border-cyan-500/20 bg-[#090b18]",
                            playlist.is_active ? "text-cyan-400 hover:bg-cyan-500/10" : "text-slate-400 hover:text-cyan-300 hover:bg-cyan-950/30"
                          )}
                          title={playlist.is_active ? "Deactivate playlist" : "Activate playlist"}
                        >
                          <Check className="size-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleToggleFeatured(playlist)}
                          className={cn(
                            "h-8 w-8 border-cyan-500/20 bg-[#090b18]",
                            playlist.is_featured ? "text-amber-400 hover:bg-amber-500/10" : "text-slate-400 hover:text-amber-300 hover:bg-amber-950/30"
                          )}
                          title={playlist.is_featured ? "Unfeature" : "Feature on home"}
                        >
                          <Star className="size-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDuplicate(playlist)}
                          className="h-8 w-8 border-cyan-500/20 bg-[#090b18] text-slate-400 hover:text-cyan-300 hover:bg-cyan-950/30"
                          title="Duplicate playlist"
                        >
                          <Copy className="size-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => { setEditingPlaylistId(playlist.id); setEditStudioOpen(true); }}
                          className="h-8 w-8 border-cyan-500/20 bg-[#090b18] text-slate-400 hover:text-cyan-300 hover:bg-cyan-950/30"
                          title="Edit playlist studio"
                        >
                          <Edit3 className="size-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => openDeleteConfirm(playlist)}
                          className="h-8 w-8 border-cyan-500/20 bg-[#090b18] text-slate-400 hover:text-rose-400 hover:bg-rose-950/20"
                          title="Delete playlist"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredPlaylists.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-slate-400">
              <ListMusic className="size-12 mb-3 text-cyan-400/40" />
              <p className="text-base font-semibold text-slate-200">No playlists found</p>
              <p className="text-xs text-slate-400 mt-1">Create an official playlist to curate music for TuneX listeners.</p>
            </motion.div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 px-1">
              <p className="text-xs text-slate-400">
                Showing <span className="text-slate-200 font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to{" "}
                <span className="text-slate-200 font-medium">{Math.min(currentPage * ITEMS_PER_PAGE, filteredPlaylists.length)}</span> of{" "}
                <span className="text-slate-200 font-medium">{filteredPlaylists.length}</span> playlists
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="border-cyan-500/20 bg-[#111A32] text-slate-300 hover:bg-cyan-950/30 hover:text-cyan-300 disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="text-xs font-medium text-slate-300 px-1">{currentPage} / {totalPages}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="border-cyan-500/20 bg-[#111A32] text-slate-300 hover:bg-cyan-950/30 hover:text-cyan-300 disabled:opacity-40"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Official Playlist Studio */}
      <CreatePlaylistDialog
        open={studioOpen}
        onOpenChange={setStudioOpen}
        initial={studioInitial}
        onCreated={handleCreated}
      />

      {/* Premium Edit Playlist Studio */}
      <EditPlaylistDialog
        open={editStudioOpen}
        onOpenChange={(open) => {
          setEditStudioOpen(open);
          if (!open) setEditingPlaylistId(null);
        }}
        playlistId={editingPlaylistId ?? undefined}
        onSaved={(updated) => {
          setPlaylists((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-rose-400">Permanently Delete Playlist</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              This will permanently remove &quot;{deleteTarget?.title || deleteTarget?.name}&quot; along with its track associations and cover metadata. This operation is irreversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-500 text-white font-medium">Delete Forever</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Action Confirmation Dialog */}
      <AlertDialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold capitalize">
              {bulkAction === "delete"
                ? "Delete Playlists"
                : bulkAction === "feature"
                ? "Feature Playlists"
                : bulkAction === "unfeature"
                ? "Unfeature Playlists"
                : bulkAction === "publish"
                ? "Publish Playlists"
                : "Unpublish Playlists"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              {bulkAction === "delete"
                ? `Are you sure you want to permanently delete ${selectedPlaylists.size} playlist(s)? This action cannot be undone.`
                : bulkAction === "feature"
                ? `Feature ${selectedPlaylists.size} playlist(s) on the homepage?`
                : bulkAction === "unfeature"
                ? `Remove ${selectedPlaylists.size} playlist(s) from featured?`
                : bulkAction === "publish"
                ? `Publish ${selectedPlaylists.size} playlist(s) for public discovery?`
                : `Set ${selectedPlaylists.size} playlist(s) to draft/unpublished?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isBulkProcessing}
              className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleExecuteBulkAction}
              disabled={isBulkProcessing}
              className={
                bulkAction === "delete"
                  ? "bg-rose-600 hover:bg-rose-500 text-white font-medium"
                  : "bg-cyan-600 hover:bg-cyan-500 text-white font-medium"
              }
            >
              {isBulkProcessing ? (
                <div className="flex items-center gap-1.5">
                  <Loader2 className="size-4 animate-spin" />
                  <span>Processing...</span>
                </div>
              ) : (
                "Confirm"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
