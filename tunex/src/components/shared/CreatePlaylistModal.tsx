"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  ListMusic,
  Plus,
  X,
  Upload,
  Search,
  Music2,
  Lock,
  Globe,
  Loader2,
  Check,
  Sparkles,
  AlertCircle,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { usePlaylistStore } from "@/lib/stores/playlistStore";

export interface SelectedSong {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
}

interface CreatePlaylistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSongs?: SelectedSong[];
  onSuccess?: (playlist: { id: string; title: string }) => void;
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function CreatePlaylistModal({
  open,
  onOpenChange,
  initialSongs = [],
  onSuccess,
}: CreatePlaylistModalProps) {
  const router = useRouter();
  const { user, isSignedIn } = useUser();
  const addPlaylistToStore = usePlaylistStore((s) => s.addPlaylist);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [coverMode, setCoverMode] = useState<"upload" | "url">("upload");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState("");

  // Song Selection
  const [selectedSongs, setSelectedSongs] = useState<SelectedSong[]>(initialSongs);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SelectedSong[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Submission & Confirmation state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmDiscardOpen, setIsConfirmDiscardOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle Cover File selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, WebP)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Cover image size must be under 5MB");
      return;
    }

    setCoverFile(file);
    const objectUrl = URL.createObjectURL(file);
    setCoverPreview(objectUrl);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      setIsSearching(true);
      setSearchError(null);
    } else {
      setIsSearching(false);
      setSearchResults([]);
      setSearchError(null);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
    setSearchResults([]);
    setSearchError(null);
  };

  // Search catalogue songs
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed || trimmed.length < 2) {
      return;
    }

    let isCancelled = false;

    fetch(`/api/search?type=song&q=${encodeURIComponent(trimmed)}&limit=12`)
      .then((res) => {
        if (!res.ok) throw new Error("Search request failed");
        return res.json();
      })
      .then((data) => {
        if (isCancelled) return;
        const songsList = (data?.results?.songs || data?.data?.songs || []) as Array<{
          id: string;
          title: string;
          artist: string;
          cover_url?: string;
          duration?: number;
        }>;

        setSearchResults(
          songsList.map((s) => ({
            id: String(s.id),
            title: s.title,
            artist: s.artist,
            cover_url: s.cover_url || null,
            duration: s.duration || null,
          }))
        );
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error("[CreatePlaylistModal] Search failed:", err);
        setSearchError("Failed to fetch matching tracks from the catalogue.");
      })
      .finally(() => {
        if (!isCancelled) setIsSearching(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery]);

  // Selected songs statistics
  const totalDuration = useMemo(() => {
    return selectedSongs.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  }, [selectedSongs]);

  // Add song with duplicate prevention
  const handleAddSong = (song: SelectedSong) => {
    if (selectedSongs.some((s) => s.id === song.id)) {
      toast.info(`"${song.title}" is already in your playlist queue.`);
      return;
    }
    setSelectedSongs((prev) => [...prev, song]);
    toast.success(`Added "${song.title}"`);
  };

  // Remove song
  const handleRemoveSong = (songId: string) => {
    setSelectedSongs((prev) => prev.filter((s) => s.id !== songId));
  };

  // Clear or cancel with safety check
  const hasChanges =
    title.trim().length > 0 ||
    description.trim().length > 0 ||
    coverFile !== null ||
    coverUrl.trim().length > 0 ||
    selectedSongs.length > 0;

  const handleCloseAttempt = () => {
    if (hasChanges && !isSubmitting) {
      setIsConfirmDiscardOpen(true);
    } else {
      resetAndClose();
    }
  };

  const resetAndClose = () => {
    setTitle("");
    setDescription("");
    setVisibility("public");
    setCoverMode("upload");
    setCoverFile(null);
    setCoverPreview(null);
    setCoverUrl("");
    setSelectedSongs([]);
    setSearchQuery("");
    setSearchResults([]);
    setIsConfirmDiscardOpen(false);
    onOpenChange(false);
  };

  // Submit Playlist creation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isSignedIn) {
      toast.error("Please sign in to create a playlist", {
        description: "You need an active TuneX session to manage personal playlists.",
      });
      return;
    }

    if (!title.trim()) {
      toast.error("Playlist title is required");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      if (description.trim()) {
        formData.append("description", description.trim());
      }
      formData.append("visibility", visibility);

      if (coverMode === "upload" && coverFile) {
        formData.append("coverFile", coverFile);
      } else if (coverMode === "url" && coverUrl.trim()) {
        formData.append("coverUrl", coverUrl.trim());
      }

      if (selectedSongs.length > 0) {
        formData.append(
          "songIds",
          JSON.stringify(selectedSongs.map((s) => s.id))
        );
      }

      const res = await fetch("/api/playlists", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create playlist");
      }

      const newPlaylist = data.data;

      // Optimistically update playlist store
      if (newPlaylist && user) {
        addPlaylistToStore({
          id: newPlaylist.id,
          user_id: user.id,
          title: newPlaylist.title,
          description: newPlaylist.description,
          cover_url: newPlaylist.cover_url,
          visibility: newPlaylist.visibility || "public",
          song_count: selectedSongs.length,
          created_at: newPlaylist.created_at || new Date().toISOString(),
          updated_at: newPlaylist.updated_at || new Date().toISOString(),
        } as unknown as Parameters<typeof addPlaylistToStore>[0]);
      }

      toast.success("Playlist created successfully!", {
        description: `"${newPlaylist.title}" with ${selectedSongs.length} tracks has been saved.`,
      });

      onSuccess?.({ id: newPlaylist.id, title: newPlaylist.title });
      resetAndClose();
      router.push(`/playlists/${newPlaylist.id}`);
      router.refresh();
    } catch (err) {
      console.error("[CreatePlaylistModal] Creation error:", err);
      toast.error(err instanceof Error ? err.message : "Creation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeCoverDisplay =
    coverMode === "upload" ? coverPreview : coverUrl.trim() ? coverUrl : null;

  return (
    <>
      <Dialog open={open} onOpenChange={(val) => (!val ? handleCloseAttempt() : onOpenChange(true))}>
        <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 border border-cyan-500/25 bg-[#03010b]/98 text-slate-100 shadow-[0_25px_90px_rgba(0,0,0,0.9),0_0_50px_rgba(6,182,212,0.15)] backdrop-blur-2xl overflow-hidden rounded-3xl select-none">
          {/* Header */}
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-cyan-500/15 bg-gradient-to-r from-cyan-950/30 via-transparent to-violet-950/20">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="grid size-10 place-items-center rounded-2xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                  <ListMusic className="size-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg sm:text-xl font-display font-bold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent">
                    Create New Playlist
                  </DialogTitle>
                  <DialogDescription className="text-xs text-cyan-200/60">
                    Assemble tracks from the TuneX catalogue into your custom audio frequency.
                  </DialogDescription>
                </div>
              </div>

              <Badge
                variant="outline"
                className="hidden sm:inline-flex items-center gap-1 border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full"
              >
                <Sparkles className="size-3" />
                <span>Verified Studio</span>
              </Badge>
            </div>
          </DialogHeader>

          {/* Form & Main Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Playlist Details & Cover Preview (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Title */}
                <div className="space-y-1.5">
                  <Label htmlFor="playlist-title" className="text-xs font-semibold text-cyan-200 flex items-center justify-between">
                    <span>Playlist Title <span className="text-rose-400">*</span></span>
                    <span className="text-[10px] font-mono text-cyan-300/40">{title.length}/80</span>
                  </Label>
                  <Input
                    id="playlist-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 80))}
                    placeholder="e.g., Midnight Neon Odyssey"
                    maxLength={80}
                    disabled={isSubmitting}
                    className="border-cyan-500/20 bg-black/40 text-sm text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl"
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <Label htmlFor="playlist-description" className="text-xs font-semibold text-cyan-200 flex items-center justify-between">
                    <span>Description (Optional)</span>
                    <span className="text-[10px] font-mono text-cyan-300/40">{description.length}/250</span>
                  </Label>
                  <Textarea
                    id="playlist-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value.slice(0, 250))}
                    placeholder="Describe the vibe, mood, or sonic atmosphere of this playlist..."
                    maxLength={250}
                    disabled={isSubmitting}
                    rows={2}
                    className="border-cyan-500/20 bg-black/40 text-xs text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl resize-none"
                  />
                </div>

                {/* Visibility */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-cyan-200">
                    Playlist Visibility
                  </Label>
                  <Select
                    value={visibility}
                    onValueChange={(val: "public" | "private") => setVisibility(val)}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="border-cyan-500/20 bg-black/40 text-xs text-cyan-100 rounded-xl">
                      <SelectValue placeholder="Select visibility" />
                    </SelectTrigger>
                    <SelectContent className="border-cyan-500/25 bg-[#050212] text-slate-100">
                      <SelectItem value="public" className="cursor-pointer text-xs">
                        <div className="flex items-center gap-2">
                          <Globe className="size-3.5 text-cyan-400" />
                          <span>Public — Visible to everyone on TuneX</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="private" className="cursor-pointer text-xs">
                        <div className="flex items-center gap-2">
                          <Lock className="size-3.5 text-violet-400" />
                          <span>Private — Visible only to you</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Artwork Mode Switcher */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-cyan-200">
                      Cover Artwork
                    </Label>
                    <div className="flex items-center gap-1 rounded-lg border border-cyan-500/20 bg-cyan-950/30 p-0.5">
                      <button
                        type="button"
                        onClick={() => setCoverMode("upload")}
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-semibold rounded-md transition",
                          coverMode === "upload"
                            ? "bg-cyan-500/30 text-cyan-200"
                            : "text-cyan-200/50 hover:text-cyan-200"
                        )}
                      >
                        Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoverMode("url")}
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-semibold rounded-md transition",
                          coverMode === "url"
                            ? "bg-cyan-500/30 text-cyan-200"
                            : "text-cyan-200/50 hover:text-cyan-200"
                        )}
                      >
                        Image URL
                      </button>
                    </div>
                  </div>

                  {coverMode === "upload" ? (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSubmitting}
                        className="w-full flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border border-dashed border-cyan-500/30 bg-black/30 hover:border-cyan-400/60 hover:bg-cyan-500/10 transition cursor-pointer"
                      >
                        <Upload className="size-5 text-cyan-400" />
                        <span className="text-xs font-semibold text-cyan-200">
                          {coverFile ? coverFile.name : "Click to upload image file"}
                        </span>
                        <span className="text-[10px] text-cyan-200/40">
                          PNG, JPG, or WebP up to 5MB
                        </span>
                      </button>
                    </div>
                  ) : (
                    <Input
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      disabled={isSubmitting}
                      className="border-cyan-500/20 bg-black/40 text-xs text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 rounded-xl"
                    />
                  )}
                </div>

                {/* Live Playlist Preview Card */}
                <div className="pt-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/60 mb-2">
                    Live Playlist Card Preview
                  </p>
                  <div className="flex gap-3.5 items-center p-3 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/20 via-black/40 to-violet-950/20 backdrop-blur-lg shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
                    <div className="relative size-16 shrink-0 rounded-xl overflow-hidden border border-cyan-500/30 bg-black">
                      {activeCoverDisplay ? (
                        <SafeImage
                          src={activeCoverDisplay}
                          alt="Cover preview"
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="size-full flex flex-col items-center justify-center text-cyan-400/40 bg-gradient-to-br from-cyan-950/60 to-black">
                          <Music2 className="size-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">
                        {title.trim() || "Untitled Playlist"}
                      </p>
                      <p className="truncate text-xs text-cyan-200/60 mt-0.5">
                        {description.trim() || "Custom audio mix • TuneX"}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] font-mono text-cyan-300/70">
                          {selectedSongs.length} {selectedSongs.length === 1 ? "track" : "tracks"}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-300/40">•</span>
                        <span className="text-[10px] font-mono text-cyan-300/70">
                          {formatDuration(totalDuration)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Song Search & Selected Queue (7 cols) */}
              <div className="lg:col-span-7 flex flex-col space-y-4">
                {/* Search Bar for Songs */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-cyan-200 flex items-center justify-between">
                    <span>Search TuneX Catalogue</span>
                    <span className="text-[10px] text-cyan-300/50">Add tracks directly</span>
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-cyan-400/60" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Type a song title or artist name..."
                      disabled={isSubmitting}
                      className="pl-9 pr-9 border-cyan-500/20 bg-black/40 text-xs text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 rounded-xl"
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-cyan-400 animate-spin" />
                    )}
                    {!isSearching && searchQuery && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-cyan-300/50 hover:text-cyan-200"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Search Results Dropdown/Box (if active search) */}
                {searchQuery.trim().length >= 2 && (
                  <div className="rounded-2xl border border-cyan-500/25 bg-black/80 backdrop-blur-xl p-2 max-h-44 overflow-y-auto space-y-1 shadow-xl">
                    {searchError ? (
                      <p className="p-2 text-xs text-rose-400">{searchError}</p>
                    ) : isSearching ? (
                      <div className="flex items-center justify-center p-4 gap-2 text-xs text-cyan-200/60">
                        <Loader2 className="size-4 animate-spin text-cyan-400" />
                        <span>Searching database catalogue...</span>
                      </div>
                    ) : searchResults.length === 0 ? (
                      <p className="p-3 text-center text-xs text-cyan-200/50">
                        No songs matched &ldquo;{searchQuery}&rdquo;.
                      </p>
                    ) : (
                      searchResults.map((song) => {
                        const isAlreadyAdded = selectedSongs.some((s) => s.id === song.id);
                        return (
                          <div
                            key={song.id}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-xl hover:bg-cyan-500/10 transition"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <div className="relative size-8 shrink-0 rounded-lg overflow-hidden border border-cyan-500/20 bg-black">
                                {song.cover_url ? (
                                  <SafeImage
                                    src={song.cover_url}
                                    alt={song.title}
                                    fill
                                    sizes="32px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="size-full flex items-center justify-center text-cyan-400/40">
                                    <Music2 className="size-3.5" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-cyan-50">
                                  {song.title}
                                </p>
                                <p className="truncate text-[10px] text-cyan-200/50">
                                  {song.artist}
                                </p>
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              disabled={isAlreadyAdded || isSubmitting}
                              onClick={() => handleAddSong(song)}
                              className={cn(
                                "h-7 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition",
                                isAlreadyAdded
                                  ? "bg-cyan-500/20 text-cyan-300 cursor-default"
                                  : "bg-cyan-600 hover:bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                              )}
                            >
                              {isAlreadyAdded ? (
                                <span className="flex items-center gap-1">
                                  <Check className="size-3" />
                                  Added
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <Plus className="size-3" />
                                  Add
                                </span>
                              )}
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Selected Song List */}
                <div className="flex-1 flex flex-col border border-cyan-500/15 rounded-2xl bg-black/30 overflow-hidden min-h-[200px]">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-cyan-500/10 bg-cyan-950/20">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-200/80">
                      Selected Tracklist ({selectedSongs.length})
                    </span>
                    {selectedSongs.length > 0 && (
                      <span className="text-[11px] font-mono text-cyan-300/60">
                        {formatDuration(totalDuration)}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 p-2 overflow-y-auto max-h-[220px] space-y-1 scrollbar-hidden">
                    {selectedSongs.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-8 text-center text-cyan-200/40">
                        <Music2 className="size-8 text-cyan-500/30 mb-2" />
                        <p className="text-xs font-semibold text-cyan-100/70">
                          No songs added yet
                        </p>
                        <p className="text-[11px] text-cyan-200/40 max-w-[220px] mt-0.5">
                          Use the catalogue search above to add tracks to your playlist.
                        </p>
                      </div>
                    ) : (
                      selectedSongs.map((song, idx) => (
                        <div
                          key={song.id}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-cyan-500/10 bg-black/40 hover:border-cyan-500/25 transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span className="w-5 text-right font-mono text-[11px] text-cyan-300/50 shrink-0">
                              {idx + 1}
                            </span>
                            <div className="relative size-8 shrink-0 rounded-lg overflow-hidden border border-cyan-500/15 bg-black">
                              {song.cover_url ? (
                                <SafeImage
                                  src={song.cover_url}
                                  alt={song.title}
                                  fill
                                  sizes="32px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="size-full flex items-center justify-center text-cyan-400/40">
                                  <Music2 className="size-3.5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-cyan-50">
                                {song.title}
                              </p>
                              <p className="truncate text-[10px] text-cyan-200/50">
                                {song.artist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-[11px] text-cyan-300/50">
                              {formatDuration(song.duration)}
                            </span>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSong(song.id)}
                                  disabled={isSubmitting}
                                  className="grid size-6 place-items-center rounded-lg text-cyan-200/40 hover:bg-rose-500/20 hover:text-rose-300 transition"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>Remove track</TooltipContent>
                            </Tooltip>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons inside Form */}
            <DialogFooter className="pt-4 border-t border-cyan-500/15 gap-2 sm:gap-3 flex items-center justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseAttempt}
                disabled={isSubmitting}
                className="rounded-xl border-cyan-500/20 bg-white/5 hover:bg-white/10 text-cyan-100 text-xs font-semibold px-4 h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !title.trim()}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-black font-bold text-xs uppercase tracking-wider px-6 h-9 shadow-[0_0_20px_rgba(6,182,212,0.35)] transition cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Saving Playlist...</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Plus className="size-3.5" />
                    <span>Create Playlist</span>
                  </span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Discard Confirmation Dialog */}
      <AlertDialog open={isConfirmDiscardOpen} onOpenChange={setIsConfirmDiscardOpen}>
        <AlertDialogContent className="border border-violet-500/30 bg-[#070316]/98 text-slate-100 rounded-2xl shadow-2xl backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-400">
              <AlertCircle className="size-4.5" />
              <span>Discard Unsaved Playlist?</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-200/70 text-xs">
              You have entered playlist details or selected songs. Discarding will lose all unsaved progress.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel className="rounded-xl border-violet-500/20 bg-white/5 hover:bg-white/10 text-violet-200 text-xs">
              Keep Editing
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={resetAndClose}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-[0_0_15px_rgba(244,63,94,0.4)]"
            >
              Discard Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default CreatePlaylistModal;
