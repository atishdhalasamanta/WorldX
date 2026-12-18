"use client";

import { useState, useMemo, useRef, useEffect } from "react";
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
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { usePlaylistStore } from "@/lib/stores/playlistStore";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { cn } from "@/lib/utils";

interface SelectedSong {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function CreatePlaylistContent() {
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
  const [selectedSongs, setSelectedSongs] = useState<SelectedSong[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SelectedSong[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Submission & Confirmation state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmDiscardOpen, setIsConfirmDiscardOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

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
    if (trimmed.length < 2) {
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
        console.error("[CreatePlaylistPage] Search failed:", err);
        setSearchError("Failed to fetch matching tracks from the catalogue.");
      })
      .finally(() => {
        if (!isCancelled) setIsSearching(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery]);

  const totalDuration = useMemo(() => {
    return selectedSongs.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  }, [selectedSongs]);

  const handleAddSong = (song: SelectedSong) => {
    if (selectedSongs.some((s) => s.id === song.id)) {
      toast.info(`"${song.title}" is already in your playlist.`);
      return;
    }
    setSelectedSongs((prev) => [...prev, song]);
    toast.success(`Added "${song.title}"`);
  };

  const handleRemoveSong = (songId: string) => {
    setSelectedSongs((prev) => prev.filter((s) => s.id !== songId));
  };

  const hasChanges =
    title.trim().length > 0 ||
    description.trim().length > 0 ||
    coverFile !== null ||
    coverUrl.trim().length > 0 ||
    selectedSongs.length > 0;

  const handleCancelClick = () => {
    if (hasChanges && !isSubmitting) {
      setIsConfirmDiscardOpen(true);
    } else {
      router.back();
    }
  };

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
        formData.append("songIds", JSON.stringify(selectedSongs.map((s) => s.id)));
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

      router.push(`/playlists/${newPlaylist.id}`);
      router.refresh();
    } catch (err) {
      console.error("[CreatePlaylistPage] Creation error:", err);
      toast.error(err instanceof Error ? err.message : "Creation failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeCoverDisplay =
    coverMode === "upload" ? coverPreview : coverUrl.trim() ? coverUrl : null;

  return (
    <div className="w-full min-h-screen bg-gradient-to-b from-[#090b18] via-[#111A32] to-[#090b18] text-slate-100 select-none pb-24">
      {/* Top Banner Navigation */}
      <header className="sticky top-0 z-30 border-b border-cyan-500/15 bg-[#03010b]/90 backdrop-blur-xl px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCancelClick}
            className="rounded-xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200 hover:text-white hover:bg-cyan-500/20 transition h-9 px-3 gap-1.5"
          >
            <ArrowLeft className="size-4" />
            <span className="text-xs font-semibold">Back</span>
          </Button>

          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-display font-bold tracking-tight text-white">
              Create Playlist Studio
            </h1>
            <Badge
              variant="outline"
              className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full hidden sm:inline-flex"
            >
              2.0 Studio
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={handleCancelClick}
            disabled={isSubmitting}
            className="rounded-xl text-xs font-semibold text-cyan-200/70 hover:text-white hover:bg-white/5 h-9 px-3.5"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !title.trim()}
            className="rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-black font-bold text-xs uppercase tracking-wider px-5 h-9 shadow-[0_0_20px_rgba(6,182,212,0.35)] transition cursor-pointer"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving...</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Plus className="size-3.5" />
                <span>Publish Playlist</span>
              </span>
            )}
          </Button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Metadata & Live Preview (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#080218]/60 via-[#04010d]/70 to-[#020006]/80 p-5 sm:p-6 shadow-2xl backdrop-blur-xl space-y-5">
              <div className="flex items-center gap-2 pb-2 border-b border-cyan-500/10">
                <ListMusic className="size-4 text-cyan-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200">
                  Playlist Identity
                </h2>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <Label htmlFor="pl-title" className="text-xs font-semibold text-cyan-200 flex items-center justify-between">
                  <span>Playlist Title <span className="text-rose-400">*</span></span>
                  <span className="text-[10px] font-mono text-cyan-300/40">{title.length}/80</span>
                </Label>
                <Input
                  id="pl-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 80))}
                  placeholder="e.g., Cyberpunk Chillwave 2026"
                  disabled={isSubmitting}
                  className="border-cyan-500/20 bg-black/40 text-sm text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl"
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="pl-description" className="text-xs font-semibold text-cyan-200 flex items-center justify-between">
                  <span>Description (Optional)</span>
                  <span className="text-[10px] font-mono text-cyan-300/40">{description.length}/250</span>
                </Label>
                <Textarea
                  id="pl-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 250))}
                  placeholder="Describe the sonic atmosphere or storyline of your mix..."
                  disabled={isSubmitting}
                  rows={3}
                  className="border-cyan-500/20 bg-black/40 text-xs text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl resize-none"
                />
              </div>

              {/* Visibility */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-cyan-200">
                  Audience Visibility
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
                        <span>Public — Accessible across TuneX discovery</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="private" className="cursor-pointer text-xs">
                      <div className="flex items-center gap-2">
                        <Lock className="size-3.5 text-violet-400" />
                        <span>Private — Only visible to your account</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Cover Artwork Controls */}
              <div className="space-y-2 pt-2 border-t border-cyan-500/10">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-cyan-200">
                    Cover Artwork
                  </Label>
                  <div className="flex items-center gap-1 rounded-lg border border-cyan-500/20 bg-cyan-950/30 p-0.5">
                    <button
                      type="button"
                      onClick={() => setCoverMode("upload")}
                      className={cn(
                        "px-2.5 py-0.5 text-[10px] font-semibold rounded-md transition",
                        coverMode === "upload"
                          ? "bg-cyan-500/30 text-cyan-200"
                          : "text-cyan-200/50 hover:text-cyan-200"
                      )}
                    >
                      File Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverMode("url")}
                      className={cn(
                        "px-2.5 py-0.5 text-[10px] font-semibold rounded-md transition",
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
                      className="w-full flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border border-dashed border-cyan-500/30 bg-black/40 hover:border-cyan-400/60 hover:bg-cyan-500/10 transition cursor-pointer"
                    >
                      <Upload className="size-6 text-cyan-400" />
                      <span className="text-xs font-semibold text-cyan-200">
                        {coverFile ? coverFile.name : "Select cover image file"}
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
            </div>

            {/* Live Card Preview Box */}
            <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/20 via-black/40 to-violet-950/20 p-5 shadow-2xl backdrop-blur-xl space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="size-3" />
                Live Card Preview
              </span>
              <div className="flex gap-4 items-center">
                <div className="relative size-20 sm:size-24 shrink-0 rounded-2xl overflow-hidden border border-cyan-500/30 bg-black shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                  {activeCoverDisplay ? (
                    <SafeImage
                      src={activeCoverDisplay}
                      alt="Cover preview"
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="size-full flex flex-col items-center justify-center text-cyan-400/40 bg-gradient-to-br from-cyan-950/60 to-black">
                      <Music2 className="size-8" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/40 text-[9px] uppercase tracking-wider mb-1.5">
                    {visibility === "public" ? "Public Playlist" : "Private Mix"}
                  </Badge>
                  <p className="truncate text-base font-bold text-white">
                    {title.trim() || "Untitled Playlist"}
                  </p>
                  <p className="truncate text-xs text-cyan-200/60 mt-0.5">
                    {description.trim() || "Created by you on TuneX"}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[11px] font-mono text-cyan-300/80">
                      {selectedSongs.length} {selectedSongs.length === 1 ? "track" : "tracks"}
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300/40">•</span>
                    <span className="text-[11px] font-mono text-cyan-300/80">
                      {formatDuration(totalDuration)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Song Search & Tracklist Selection (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#080218]/60 via-[#04010d]/70 to-[#020006]/80 p-5 sm:p-6 shadow-2xl backdrop-blur-xl space-y-5">
              <div className="flex items-center justify-between pb-2 border-b border-cyan-500/10">
                <div className="flex items-center gap-2">
                  <Search className="size-4 text-cyan-400" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200">
                    Add Tracks From Catalogue
                  </h2>
                </div>
                <span className="text-xs font-mono text-cyan-300/60">
                  {selectedSongs.length} selected
                </span>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400/60" />
                <Input
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search catalogue by title or artist..."
                  disabled={isSubmitting}
                  className="pl-10 pr-10 border-cyan-500/20 bg-black/50 text-sm text-cyan-50 placeholder:text-cyan-200/30 focus-visible:border-cyan-400 focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-xl h-10"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400 animate-spin" />
                )}
                {!isSearching && searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyan-300/50 hover:text-cyan-200"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              {/* Real Search Results Dropdown */}
              {searchQuery.trim().length >= 2 && (
                <div className="rounded-2xl border border-cyan-500/30 bg-black/90 backdrop-blur-xl p-2.5 max-h-56 overflow-y-auto space-y-1.5 shadow-2xl">
                  {searchError ? (
                    <p className="p-3 text-xs text-rose-400">{searchError}</p>
                  ) : isSearching ? (
                    <div className="flex items-center justify-center p-5 gap-2 text-xs text-cyan-200/60">
                      <Loader2 className="size-4 animate-spin text-cyan-400" />
                      <span>Querying verified TuneX catalogue...</span>
                    </div>
                  ) : searchResults.length === 0 ? (
                    <p className="p-4 text-center text-xs text-cyan-200/50">
                      No tracks found matching &ldquo;{searchQuery}&rdquo;.
                    </p>
                  ) : (
                    searchResults.map((song) => {
                      const isAlreadyAdded = selectedSongs.some((s) => s.id === song.id);
                      return (
                        <div
                          key={song.id}
                          className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-cyan-500/15 transition border border-cyan-500/10 bg-black/40"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="relative size-10 shrink-0 rounded-lg overflow-hidden border border-cyan-500/20 bg-black">
                              {song.cover_url ? (
                                <SafeImage
                                  src={song.cover_url}
                                  alt={song.title}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="size-full flex items-center justify-center text-cyan-400/40">
                                  <Music2 className="size-4" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs sm:text-sm font-semibold text-cyan-50">
                                {song.title}
                              </p>
                              <p className="truncate text-[11px] text-cyan-200/50">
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
                              "h-8 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition",
                              isAlreadyAdded
                                ? "bg-cyan-500/20 text-cyan-300 cursor-default"
                                : "bg-cyan-600 hover:bg-cyan-500 text-black shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                            )}
                          >
                            {isAlreadyAdded ? (
                              <span className="flex items-center gap-1">
                                <Check className="size-3.5" />
                                Added
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Plus className="size-3.5" />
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

              {/* Selected Tracklist Section */}
              <div className="border border-cyan-500/15 rounded-2xl bg-black/40 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-500/10 bg-cyan-950/20">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                    Playlist Tracklist ({selectedSongs.length})
                  </span>
                  {selectedSongs.length > 0 && (
                    <span className="text-xs font-mono text-cyan-300/70">
                      Total Duration: {formatDuration(totalDuration)}
                    </span>
                  )}
                </div>

                <div className="p-3 overflow-y-auto max-h-[380px] space-y-2 scrollbar-hidden">
                  {selectedSongs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center text-cyan-200/40">
                      <Music2 className="size-10 text-cyan-500/30 mb-3" />
                      <p className="text-sm font-semibold text-cyan-100/80">
                        No songs added yet
                      </p>
                      <p className="text-xs text-cyan-200/40 max-w-sm mt-1">
                        Search any song or artist in the search bar above to build your tracklist.
                      </p>
                    </div>
                  ) : (
                    selectedSongs.map((song, idx) => (
                      <div
                        key={song.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-cyan-500/10 bg-black/50 hover:border-cyan-500/30 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-6 text-right font-mono text-xs text-cyan-300/50 shrink-0">
                            {idx + 1}
                          </span>
                          <div className="relative size-10 shrink-0 rounded-lg overflow-hidden border border-cyan-500/15 bg-black">
                            {song.cover_url ? (
                              <SafeImage
                                src={song.cover_url}
                                alt={song.title}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="size-full flex items-center justify-center text-cyan-400/40">
                                <Music2 className="size-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs sm:text-sm font-semibold text-cyan-50">
                              {song.title}
                            </p>
                            <p className="truncate text-[11px] text-cyan-200/50">
                              {song.artist}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-cyan-300/60">
                            {formatDuration(song.duration)}
                          </span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => handleRemoveSong(song.id)}
                                disabled={isSubmitting}
                                className="grid size-7 place-items-center rounded-lg text-cyan-200/40 hover:bg-rose-500/20 hover:text-rose-300 transition"
                              >
                                <X className="size-4" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Remove from playlist</TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      </main>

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
              onClick={() => router.back()}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-[0_0_15px_rgba(244,63,94,0.4)]"
            >
              Discard Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function CreatePlaylistPage() {
  return (
    <AuthGuard
      title="Verifying Playlist Studio"
      subtitle="Securing your TuneX playlist creator..."
    >
      <CreatePlaylistContent />
    </AuthGuard>
  );
}
