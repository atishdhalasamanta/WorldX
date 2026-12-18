"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";
import { MediaImage } from "@/components/media/MediaImage";
import {
  getPlaylistById,
  getAdminPlaylistSongs,
  updatePlaylistWithFormData,
  addSongToAdminPlaylist,
  removeSongFromAdminPlaylist,
  reorderAdminPlaylistSongs,
} from "@/app/admin/actions/playlists";
import { getSongs as getSongsList } from "@/app/admin/actions/songs";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";
import {
  EditPageHeader,
} from "@/components/admin/edit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Upload,
  Trash2,
  ImageIcon,
  Plus,
  Search,
  Music2,
  AlertCircle,
  Check,
  Globe,
  Lock,
  ChevronUp,
  ChevronDown,
  X,
  Eye,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";
import type { Playlist, PlaylistSong, AvailableSong } from "@/app/admin/actions/playlists";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

interface EditErrors {
  title?: string;
  cover?: string;
  general?: string;
}

export default function AdminPlaylistEditPage() {
  useAdminAuth();
  const router = useRouter();
  const params = useParams();
  const playlistId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<EditErrors>({});
  const [dragOver, setDragOver] = useState(false);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    description: "",
    visibility: "public" as "public" | "private",
    published: false,
    is_active: true,
    is_official: false,
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState("");

  const [songs, setSongs] = useState<PlaylistSong[]>([]);
  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AvailableSong[]>([]);
  const [searching, setSearching] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [tempSelectedIds, setTempSelectedIds] = useState<Set<string>>(new Set());

  const fetchPlaylist = useCallback(async () => {
    try {
      const data = await getPlaylistById(playlistId);
      setPlaylist(data);
      setForm({
        title: data.title || "",
        slug: data.slug || "",
        description: data.description || "",
        visibility: data.visibility || "public",
        published: data.published || false,
        is_active: data.is_active !== false,
        is_official: data.is_official || false,
      });
      setCoverPreview(data.cover_url || null);
      setCoverUrl(data.cover_url || "");
    } catch {
      toast.error("Failed to load playlist");
      router.push("/admin/playlists");
    } finally {
      setLoading(false);
    }
  }, [playlistId, router]);

  const fetchSongs = useCallback(async () => {
    try {
      const data = await getAdminPlaylistSongs(playlistId);
      setSongs(data);
      setSelectedSongIds(new Set(data.map(s => s.song_id)));
    } catch {
      toast.error("Failed to load playlist songs");
    }
  }, [playlistId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPlaylist();
    fetchSongs();
  }, [fetchPlaylist, fetchSongs]);

  useEffect(() => {
    if (!addDialogOpen) return;
    let cancelled = false;
    const timeout = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      try {
        const result = await getSongsList({ search: searchQuery.trim() }, { page: 1, pageSize: 20 });
        if (!cancelled) {
          const available = (result.songs || []).filter(
            s => !selectedSongIds.has(s.id)
          );
          setSearchResults(available);
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [searchQuery, addDialogOpen, selectedSongIds]);

  const validateImage = (file: File | null): string | null => {
    if (!file) return null;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return `Invalid format: ${file.type}. Use JPG, PNG, WebP or GIF.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `Image too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max 10MB.`;
    }
    return null;
  };

  const handleCoverSelect = useCallback((file: File | null) => {
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      setErrors(prev => ({ ...prev, cover: error }));
      return;
    }
    if (coverPreview && coverPreview !== playlist?.cover_url) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setErrors(prev => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
  }, [coverPreview, playlist?.cover_url]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleCoverSelect(file);
    e.target.value = "";
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleCoverSelect(file);
    }
  }, [handleCoverSelect]);

  const removeCover = useCallback(() => {
    if (coverPreview && coverPreview !== playlist?.cover_url && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(null);
    setCoverPreview(null);
    setCoverUrl("");
    setErrors(prev => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [coverPreview, playlist?.cover_url]);

  const updateField = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field as keyof EditErrors];
      return next;
    });
  };

  const validate = (): boolean => {
    const newErrors: EditErrors = {};
    if (!form.title.trim()) {
      newErrors.title = "Playlist title is required";
    } else if (form.title.trim().length < 2) {
      newErrors.title = "Title must be at least 2 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!playlist || !validate()) return;
    setSaving(true);
    setErrors({});
    try {
      const formData = new FormData();
      formData.append("title", form.title.trim());
      formData.append("slug", form.slug.trim());
      formData.append("description", form.description.trim());
      formData.append("visibility", form.visibility);
      formData.append("published", String(form.published));
      formData.append("is_active", String(form.is_active));
      formData.append("is_official", String(form.is_official));
      if (coverFile) {
        formData.append("coverFile", coverFile);
      } else if (coverUrl.trim()) {
        formData.append("coverUrl", coverUrl.trim());
      } else {
        formData.append("removeCover", "true");
      }

      const result = await updatePlaylistWithFormData(playlist.id, formData);
      if (!result.success) {
        throw new Error(result.error || "Failed to update playlist");
      }

      await fetchSongs();
      toast.success("Playlist updated successfully");
      router.push("/admin/playlists");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update playlist";
      setErrors({ general: message });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSongs = async (songIds: string[]) => {
    if (songIds.length === 0) return;
    try {
      await Promise.all(songIds.map(id => addSongToAdminPlaylist(playlistId, id)));
      await fetchSongs();
      setAddDialogOpen(false);
      setSearchQuery("");
      setSearchResults([]);
      setTempSelectedIds(new Set());
      toast.success(`Added ${songIds.length} song${songIds.length !== 1 ? "s" : ""}`);
    } catch {
      toast.error("Failed to add some songs");
    }
  };

  const handleRemoveSong = async (songId: string) => {
    const item = songs.find(s => s.song_id === songId);
    if (!item) return;
    try {
      await removeSongFromAdminPlaylist(playlistId, item.id);
      await fetchSongs();
      toast.success("Song removed");
    } catch {
      toast.error("Failed to remove song");
    }
  };

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    const newSongs = [...songs];
    const [moved] = newSongs.splice(fromIndex, 1);
    newSongs.splice(toIndex, 0, moved);
    const items = newSongs.map((s, i) => ({ id: s.id, position: i }));
    try {
      await reorderAdminPlaylistSongs(items);
      setSongs(newSongs);
      toast.success("Songs reordered");
    } catch {
      toast.error("Failed to reorder songs");
    }
  };

  const songCount = songs.length;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-full bg-violet-950/30 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[500px] w-full bg-violet-950/30 rounded-xl" />
          <Skeleton className="h-[500px] w-full bg-violet-950/30 rounded-xl" />
        </div>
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

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <EditPageHeader
        breadcrumbs={[
          { label: "Playlists", href: "/admin/playlists" },
          { label: form.title || "Edit Playlist" },
        ]}
        title={form.title || "Edit Playlist"}
        subtitle={`TuneX Curated Collection • ${songs.length} Track${songs.length !== 1 ? "s" : ""}`}
        entityId={playlistId}
        entityType="Playlist"
        status={form.published ? "published" : "draft"}
        statusVariant={form.published ? "published" : "draft"}
        lastUpdated={playlist?.updated_at}
        isSaving={saving}
        onSave={handleSave}
        onCancel={() => router.push("/admin/playlists")}
        viewUrl={`/playlists/${form.slug || playlist.slug || playlist.id}`}
      />

      {errors.general && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          <AlertCircle className="size-4 shrink-0" />
          {errors.general}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start min-h-0">
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-violet-500/10">
              <h2 className="text-base font-semibold text-tx-heading">Playlist Identity</h2>
              <p className="text-xs text-violet-300/50 mt-0.5">Cover image, name and description</p>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block mb-1.5">
                  Cover Image
                </label>
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onClick={() => !coverPreview && fileInputRef.current?.click()}
                  className={cn(
                    "relative group cursor-pointer rounded-xl border-2 border-dashed transition-all duration-300 overflow-hidden",
                    dragOver ? "border-cyan-500/60 scale-[1.01]" : "border-violet-500/20 hover:border-violet-500/40",
                    errors.cover ? "border-red-500/50" : "",
                    coverPreview ? "border-transparent" : ""
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_IMAGE_TYPES.join(",")}
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  {coverPreview ? (
                    <div className="relative aspect-video sm:aspect-[21/9]">
                      <MediaImage
                        src={coverPreview}
                        alt="Cover preview"
                        aspectRatio="video"
                        fallbackType="playlist"
                        className="border-0"
                        unoptimized={coverPreview?.startsWith("blob:")}
                      />
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2"
                        style={{ background: "rgba(5,3,5,0.6)" }}>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                        >
                          <Upload className="size-3.5 mr-1.5" />
                          Change
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); removeCover(); }}
                        >
                          <Trash2 className="size-3.5 mr-1.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center">
                      <div className="grid size-14 place-items-center rounded-2xl mb-3 bg-gradient-to-br from-violet-600/20 to-cyan-600/20 border border-violet-500/15">
                        <ImageIcon className="size-7 text-violet-400" />
                      </div>
                      <p className="text-sm font-medium text-violet-200 mb-1">Drop cover image here</p>
                      <p className="text-xs text-violet-400/60 mb-3">or click to browse</p>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-violet-500/10 text-violet-300 border border-violet-500/15">
                        <Plus className="size-3" />
                        Add Cover
                      </span>
                      <p className="text-[10px] text-violet-400/50 mt-2">JPG, PNG, WebP, GIF — Max 10MB</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <div className="flex-1 h-px bg-violet-500/15" />
                  <span className="text-[11px] text-violet-400/50 uppercase tracking-wider">OR IMAGE URL</span>
                  <div className="flex-1 h-px bg-violet-500/15" />
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="url"
                      value={coverUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCoverUrl(val);
                        if (val.trim()) {
                          if (coverPreview && coverPreview.startsWith("blob:")) {
                            URL.revokeObjectURL(coverPreview);
                          }
                          setCoverFile(null);
                          setCoverPreview(val.trim());
                        } else if (!coverFile) {
                          setCoverPreview(null);
                        }
                      }}
                      placeholder="https://example.com/cover.jpg"
                      className="h-10 bg-violet-950/30 border-violet-500/20 text-tx-primary placeholder:text-violet-400/40 pr-9"
                    />
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={removeCover}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-violet-400 hover:text-violet-200"
                        title="Clear URL"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </div>
                  {coverUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => window.open(coverUrl, "_blank", "noopener,noreferrer")}
                      className="border-violet-500/20 bg-violet-950/40 text-violet-200 hover:bg-violet-900/40"
                      title="Preview URL"
                    >
                      <Eye className="size-4" />
                    </Button>
                  )}
                </div>

                {errors.cover && (
                  <p className="flex items-center gap-1.5 text-xs text-red-400">
                    <AlertCircle className="size-3.5" />
                    {errors.cover}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="title" className="text-xs text-violet-300/50 uppercase tracking-wider block">
                  Playlist Title <span className="text-cyan-400">*</span>
                </label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="My Awesome Playlist"
                  className={cn(
                    "bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500",
                    errors.title ? "border-red-500/50" : ""
                  )}
                />
                {errors.title && (
                  <p className="flex items-center gap-1.5 text-xs text-red-400">
                    <AlertCircle className="size-3.5" />
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="slug" className="text-xs text-violet-300/50 uppercase tracking-wider block">
                  Slug
                </label>
                <Input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => updateField("slug", e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500"
                />
                <p className="text-xs text-violet-300/50">URL-friendly identifier. Leave blank to keep existing.</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="description" className="text-xs text-violet-300/50 uppercase tracking-wider block">
                  Description
                </label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Describe this playlist..."
                  rows={3}
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500 resize-none"
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-violet-500/10">
              <h2 className="text-base font-semibold text-tx-heading">Playlist Settings</h2>
              <p className="text-xs text-violet-300/50 mt-0.5">Visibility and status controls</p>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs text-violet-300/50 uppercase tracking-wider block">Visibility</label>
                <Select value={form.visibility} onValueChange={(v) => updateField("visibility", v as "public" | "private")}>
                  <SelectTrigger className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus:ring-violet-500">
                    <SelectValue placeholder="Select visibility" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0d1117] border-violet-500/20 text-tx-primary">
                    <SelectItem value="public" className="focus:bg-violet-950/30 focus:text-tx-hover">
                      <span className="flex items-center gap-2"><Globe className="size-3.5 text-cyan-400" /> Public</span>
                    </SelectItem>
                    <SelectItem value="private" className="focus:bg-violet-950/30 focus:text-tx-hover">
                      <span className="flex items-center gap-2"><Lock className="size-3.5 text-violet-400" /> Private</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                  <Checkbox
                    id="published"
                    checked={form.published}
                    onCheckedChange={(checked) => updateField("published", checked as boolean)}
                  />
                  <div>
                    <Label htmlFor="published" className="text-sm text-tx-primary cursor-pointer">Published</Label>
                    <p className="text-xs text-violet-300/50">Visible to public</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                  <Checkbox
                    id="is_active"
                    checked={form.is_active}
                    onCheckedChange={(checked) => updateField("is_active", checked as boolean)}
                  />
                  <div>
                    <Label htmlFor="is_active" className="text-sm text-tx-primary cursor-pointer">Active</Label>
                    <p className="text-xs text-violet-300/50">Enable playlist</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                  <Checkbox
                    id="is_official"
                    checked={form.is_official}
                    onCheckedChange={(checked) => updateField("is_official", checked as boolean)}
                  />
                  <div>
                    <Label htmlFor="is_official" className="text-sm text-tx-primary cursor-pointer">Official</Label>
                    <p className="text-xs text-violet-300/50">Mark as official</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                  <div className="flex flex-col">
                    <span className="text-xs text-violet-300/50">Status</span>
                    <span className="text-sm text-tx-primary flex items-center gap-1.5">
                      {playlist.published ? (
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-[10px]">Published</Badge>
                      ) : (
                        <Badge className="bg-cyan-500/20 text-cyan-400 border-0 text-[10px]">Draft</Badge>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-violet-500/10 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-tx-heading">Playlist Songs</h2>
                <p className="text-xs text-violet-300/50 mt-0.5">{songCount} song{songCount !== 1 ? "s" : ""} in playlist</p>
              </div>
              <Button
                onClick={() => setAddDialogOpen(true)}
                className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
              >
                <Plus className="mr-2 size-4" />
                Add Songs
              </Button>
            </div>
            <div className="p-4">
              {songs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-violet-300/50">
                  <Music2 className="size-10 mb-3 text-violet-300/40" />
                  <p className="text-sm font-medium text-violet-300/70">No songs in this playlist</p>
                  <p className="text-xs text-violet-300/45 mt-1">Click &quot;Add Songs&quot; to get started</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {songs.map((item, index) => {
                    const song = item.songs;
                    const cover = song?.image_url || song?.cover_url;
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: index * 0.02 }}
                        className="group flex items-center gap-3 rounded-xl border border-violet-500/10 bg-violet-950/20 p-2.5 hover:bg-violet-950/40 hover:border-violet-500/20 transition-all"
                      >
                        <div className="flex items-center gap-1 text-violet-300/30">
                          <span className="text-xs tabular-nums w-4 text-center">{index + 1}</span>
                        </div>
                        <div className="relative size-10 rounded-lg overflow-hidden bg-violet-950/60 border border-violet-500/10 shrink-0">
                          {cover ? (
                            <SafeImage src={cover} alt={song?.title || ""} fill className="object-cover" sizes="40px" />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Music2 className="size-4 text-violet-300/40" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-tx-heading truncate font-medium">{song?.title || "Unknown Song"}</p>
                          <p className="text-xs text-violet-300/60 truncate">{song?.artist || "Unknown Artist"}</p>
                        </div>
                        {song?.album && (
                          <span className="text-xs text-violet-300/40 truncate hidden md:block max-w-[150px]">
                            {song.album}
                          </span>
                        )}
                        <span className="text-xs text-violet-300/40 tabular-nums shrink-0 hidden sm:block">
                          {formatDuration(song?.duration)}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={index === 0}
                            onClick={() => handleReorder(index, index - 1)}
                            className="h-7 w-7 text-violet-300/40 hover:text-tx-hover disabled:opacity-30"
                          >
                            <ChevronUp className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={index === songs.length - 1}
                            onClick={() => handleReorder(index, index + 1)}
                            className="h-7 w-7 text-violet-300/40 hover:text-tx-hover disabled:opacity-30"
                          >
                            <ChevronDown className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveSong(item.song_id)}
                            className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-violet-500/10">
              <h2 className="text-base font-semibold text-tx-heading">Live Preview</h2>
              <p className="text-xs text-violet-300/50 mt-0.5">How your playlist appears</p>
            </div>
            <div className="p-4 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-hidden">
              <div className="rounded-xl border border-violet-500/10 bg-violet-950/20 overflow-hidden">
                <div className="relative aspect-square overflow-hidden">
                  {coverUrl ? (
                    <SafeImage src={coverUrl} alt={form.title || "Playlist"} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-violet-900/40 to-cyan-900/20 flex items-center justify-center">
                      <Music2 className="size-16 text-violet-300/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-lg font-bold text-tx-heading truncate">{form.title || "Untitled Playlist"}</h3>
                    <p className="text-xs text-violet-200/70 mt-1 line-clamp-2">{form.description || "No description"}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <Badge className="bg-white/10 text-tx-primary border-0 text-[10px]">
                        {songCount} {songCount === 1 ? "song" : "songs"}
                      </Badge>
                      <Badge className={cn(
                        "border-0 text-[10px]",
                        form.visibility === "public" ? "bg-cyan-500/20 text-cyan-300" : "bg-violet-500/20 text-violet-300"
                      )}>
                        {form.visibility === "public" ? (
                          <><Globe className="size-2.5 mr-1" /> Public</>
                        ) : (
                          <><Lock className="size-2.5 mr-1" /> Private</>
                        )}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="p-3 space-y-2">
                  {songs.slice(0, 4).map((item, _i) => (
                    <div key={item.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-violet-500/5">
                      <div className="relative size-8 rounded-md overflow-hidden bg-violet-950/40 border border-violet-500/10 shrink-0">
                        <MediaImage
                          src={item.songs?.image_url || item.songs?.cover_url}
                          alt=""
                          aspectRatio="square"
                          fallbackType="song"
                          className="border-0"
                          sizes="32px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-tx-heading truncate">{item.songs?.title || "Unknown"}</p>
                        <p className="text-[10px] text-violet-300/50 truncate">{item.songs?.artist || "Unknown"}</p>
                      </div>
                      <span className="text-[10px] text-violet-300/40 tabular-nums">
                        {formatDuration(item.songs?.duration)}
                      </span>
                    </div>
                  ))}
                  {songs.length > 4 && (
                    <p className="text-[10px] text-violet-300/40 text-center pt-1">
                      +{songs.length - 4} more songs
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg max-h-[85vh] overflow-y-auto flex flex-col scrollbar-hidden">
          <DialogHeader>
            <DialogTitle>Add Songs</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Search and add songs to &quot;{playlist.title}&quot;
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 overflow-y-auto flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs by title or artist..."
                className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
                autoFocus
              />
            </div>
            {searching && (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <Skeleton className="size-10 rounded-lg bg-violet-950/50 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-3/4 bg-violet-950/50 rounded" />
                      <Skeleton className="h-3 w-1/2 bg-violet-950/30 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!searching && searchResults.length === 0 && searchQuery && (
              <div className="text-center py-8 text-violet-300/50">
                <Music2 className="size-8 mx-auto mb-2 text-violet-300/40" />
                <p className="text-sm">No songs found</p>
              </div>
            )}
            {!searching && searchResults.length > 0 && (
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {searchResults.map((song) => (
                  <div
                    key={song.id}
                    className={cn(
                      "flex items-center gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer",
                      tempSelectedIds.has(song.id)
                        ? "border-cyan-500/30 bg-cyan-500/10"
                        : "border-violet-500/10 bg-violet-950/20 hover:bg-violet-500/5"
                    )}
                    onClick={() => {
                      setTempSelectedIds(prev => {
                        const next = new Set(prev);
                        if (next.has(song.id)) next.delete(song.id);
                        else next.add(song.id);
                        return next;
                      });
                    }}
                  >
                    <div className="relative size-10 rounded-lg overflow-hidden bg-violet-950/60 border border-violet-500/10 shrink-0">
                      {song.cover_url ? (
                        <SafeImage src={song.cover_url} alt={song.title} fill className="object-cover" sizes="40px" />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Music2 className="size-4 text-violet-300/40" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-tx-heading truncate font-medium">{song.title}</p>
                      <p className="text-xs text-violet-300/60 truncate">{song.artist}</p>
                    </div>
                    <span className="text-xs text-violet-300/40 tabular-nums shrink-0 hidden sm:block">
                      {formatDuration(song.duration)}
                    </span>
                    {tempSelectedIds.has(song.id) ? (
                      <Badge className="bg-cyan-500/15 text-cyan-400 border-0 gap-1 shrink-0">
                        <Check className="size-3" />
                        <span className="text-xs">Added</span>
                      </Badge>
                    ) : (
                      <Button size="sm" className="h-8 bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 border-0">
                        <Plus className="size-3.5 mr-1" />
                        Add
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-violet-500/10">
            <Button variant="outline" onClick={() => { setAddDialogOpen(false); setTempSelectedIds(new Set()); }} className="border-violet-500/20 text-tx-primary">
              Cancel
            </Button>
            <Button
              onClick={() => handleAddSongs(Array.from(tempSelectedIds))}
              disabled={tempSelectedIds.size === 0}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
            >
              <Check className="mr-2 size-4" />
              Add Selected ({tempSelectedIds.size})
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
