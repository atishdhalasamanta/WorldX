"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import SafeImage from "@/components/ui/SafeImage";
import { createMovie, batchLinkSongsToMovie } from "@/app/admin/actions/movies";
import { useStudioDraft, ColorLab, LivePreview, PREVIEW_MODES } from "@/components/studio";
import type { AppearanceDraft } from "@/components/studio";
import { StudioShell as AdminStudioShell } from "@/components/admin/studio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  X,
  Loader2,
  Film,
  Music2,
  Disc,
  Search,
  Zap,
  Eye,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Radio,
  ImageIcon,
  GripVertical,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Monitor,
  Smartphone,
} from "lucide-react";

type TabKey = "movie" | "songs" | "tracklist" | "design" | "preview" | "publish";

const TABS: { key: TabKey; label: string; icon: typeof Film }[] = [
  { key: "movie", label: "Movie", icon: Film },
  { key: "songs", label: "Song Library", icon: Music2 },
  { key: "tracklist", label: "Tracklist", icon: Disc },
  { key: "design", label: "Design", icon: Wand2 },
  { key: "preview", label: "Preview", icon: Eye },
  { key: "publish", label: "Publish", icon: Radio },
];

const GENRES = [
  "Action","Adventure","Animation","Comedy","Crime","Documentary","Drama","Family","Fantasy","Horror",
  "Music","Mystery","Romance","Sci-Fi","Thriller","War","Western","Biography","History","Sport",
  "Musical","Other",
];

const LANGUAGES = [
  "English","Spanish","French","German","Italian","Portuguese","Hindi","Chinese","Japanese",
  "Korean","Arabic","Turkish","Punjabi","Bengali","Tamil","Telugu","Malayalam","Kannada","Other",
];

const SORT_OPTIONS = [
  { value: "created_at", label: "Recently Added" },
  { value: "title", label: "Title" },
  { value: "artist", label: "Artist" },
];

type SongLibraryItem = {
  id: string;
  title: string;
  artist: string;
  artists: string[];
  album: string | null;
  genre: string | null;
  language: string | null;
  duration: number | null;
  cover_url: string | null;
  thumbnail: string | null;
  audio_url: string | null;
  video_url: string | null;
  has_video: boolean;
  published: boolean;
  status: string;
};

type TracklistItem = {
  songId: string;
  song: SongLibraryItem;
  position: number;
  featured: boolean;
};

function getSongArtworkUrl(song: SongLibraryItem): string | null {
  return song.cover_url || song.thumbnail || null;
}

function SongCoverImage({ song, className = "size-12", showFallbackIcon = true }: {
  song: SongLibraryItem;
  className?: string;
  showFallbackIcon?: boolean;
}) {
  const artworkUrl = getSongArtworkUrl(song);
  const [imgError, setImgError] = useState(false);

  if (!artworkUrl || imgError) {
    if (showFallbackIcon) {
      return (
        <div className={`relative ${className} overflow-hidden rounded-lg border border-[#6366F1]/30 flex items-center justify-center`} style={{ backgroundColor: "#111A32" }}>
          <Music2 className="size-4 text-[#8B5CF6]" />
        </div>
      );
    }
    return null;
  }

  return (
    <div className={`relative ${className} overflow-hidden rounded-lg border border-[#6366F1]/30`}>
      <SafeImage
        src={artworkUrl}
        alt={`${song.title} cover`}
        fill
        className="object-cover"
        sizes={className}
        onError={() => setImgError(true)}
      />
    </div>
  );
}

export default function AdminMovieStudioPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("movie");
  const [previewMode] = useState<(typeof PREVIEW_MODES)[number]>("Full Experience");
  const [isMobilePreview, setIsMobilePreview] = useState(false);

  const initialAppearance = useMemo<AppearanceDraft | undefined>(() => undefined, []);
  const { draft: appearanceDraft, updateToken, updateGradient, updateBlend, updateHarmony, reset, applyPreset } = useStudioDraft(initialAppearance);

  // Movie Details
  const [movieName, setMovieName] = useState("");
  const [movieOriginalName, setMovieOriginalName] = useState("");
  const [movieYear, setMovieYear] = useState("");
  const [movieLanguage, setMovieLanguage] = useState("");
  const [movieGenres, setMovieGenres] = useState<string[]>([]);
  const [customGenre, setCustomGenre] = useState("");
  const [movieDescription, setMovieDescription] = useState("");
  const [movieDirector, setMovieDirector] = useState("");
  const [movieCast, setMovieCast] = useState("");
  const [movieFeatured, setMovieFeatured] = useState(false);
  const [moviePublished, setMoviePublished] = useState(true);

  // Movie Artwork
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState("");
  const [usePosterUrl, setUsePosterUrl] = useState(false);
  const [backdropFile, setBackdropFile] = useState<File | null>(null);
  const [backdropPreview, setBackdropPreview] = useState<string | null>(null);
  const [backdropUrl, setBackdropUrl] = useState("");
  const [useBackdropUrl, setUseBackdropUrl] = useState(false);

  // Song Library
  const [songSearch, setSongSearch] = useState("");
  const [songGenreFilter, setSongGenreFilter] = useState("");
  const [songLanguageFilter, setSongLanguageFilter] = useState("");
  const [songSortBy, setSongSortBy] = useState("created_at");
  const [songs, setSongs] = useState<SongLibraryItem[]>([]);
  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());
  const [isLoadingSongs, setIsLoadingSongs] = useState(false);
  const [songsError, setSongsError] = useState<string | null>(null);

  // Tracklist
  const [tracklist, setTracklist] = useState<TracklistItem[]>([]);

  // Validation & Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const posterInputRef = useRef<HTMLInputElement>(null);
  const backdropInputRef = useRef<HTMLInputElement>(null);

  const clearError = useCallback((field: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  // Load songs from library
  useEffect(() => {
    const loadSongs = async () => {
      setIsLoadingSongs(true);
      setSongsError(null);
      try {
        const params = new URLSearchParams();
        if (songSearch.trim()) params.set("q", songSearch.trim());
        if (songGenreFilter) params.set("genre", songGenreFilter);
        if (songLanguageFilter) params.set("language", songLanguageFilter);
        params.set("limit", "50");
        params.set("sortBy", songSortBy);
        params.set("sortOrder", "desc");

        const res = await fetch(`/api/admin/songs/search?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load songs");
        const data = await res.json();
        if (data.success) {
          setSongs(data.data || []);
        } else {
          throw new Error(data.error || "Failed to load songs");
        }
      } catch (err) {
        setSongsError(err instanceof Error ? err.message : "Failed to load songs");
        setSongs([]);
      } finally {
        setIsLoadingSongs(false);
      }
    };

    const timer = setTimeout(() => {
      void loadSongs();
    }, 300);
    return () => clearTimeout(timer);
  }, [songSearch, songGenreFilter, songLanguageFilter, songSortBy]);

  // Toggle song selection
  const toggleSongSelection = useCallback((songId: string) => {
    setSelectedSongIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  }, []);

  // Add selected songs to tracklist
  const addSelectedSongsToTracklist = useCallback(() => {
    if (selectedSongIds.size === 0) return;

    const songsToAdd = songs.filter((s) => selectedSongIds.has(s.id));
    const nextPosition = tracklist.length;

    const newItems: TracklistItem[] = songsToAdd.map((song, index) => ({
      songId: song.id,
      song,
      position: nextPosition + index,
      featured: false,
    }));

    setTracklist((prev) => [...prev, ...newItems]);
    setSelectedSongIds(new Set());
    setActiveTab("tracklist");
  }, [selectedSongIds, songs, tracklist.length]);

  // Remove song from tracklist
  const removeFromTracklist = useCallback((songId: string) => {
    setTracklist((prev) => prev.filter((item) => item.songId !== songId));
  }, []);

  // Move track up
  const moveTrackUp = useCallback((index: number) => {
    if (index === 0) return;
    setTracklist((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next.map((item, i) => ({ ...item, position: i }));
    });
  }, []);

  // Move track down
  const moveTrackDown = useCallback((index: number) => {
    if (index === tracklist.length - 1) return;
    setTracklist((prev) => {
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next.map((item, i) => ({ ...item, position: i }));
    });
  }, [tracklist.length]);

  // Toggle track featured
  const toggleTrackFeatured = useCallback((songId: string) => {
    setTracklist((prev) =>
      prev.map((item) => (item.songId === songId ? { ...item, featured: !item.featured } : item))
    );
  }, []);

  // Clear tracklist
  const clearTracklist = useCallback(() => {
    if (tracklist.length === 0) return;
    if (!confirm("Are you sure you want to clear all songs from the tracklist?")) return;
    setTracklist([]);
  }, [tracklist.length]);

  // Handle poster file
  const handlePosterFile = useCallback((file: File | null) => {
    if (file) {
      setPosterFile(file);
      setPosterPreview(URL.createObjectURL(file));
      setUsePosterUrl(false);
      setPosterUrl("");
      clearError("poster");
    } else {
      setPosterFile(null);
      setPosterPreview(null);
    }
  }, [clearError]);

  // Handle backdrop file
  const handleBackdropFile = useCallback((file: File | null) => {
    if (file) {
      setBackdropFile(file);
      setBackdropPreview(URL.createObjectURL(file));
      setUseBackdropUrl(false);
      setBackdropUrl("");
      clearError("backdrop");
    } else {
      setBackdropFile(null);
      setBackdropPreview(null);
    }
  }, [clearError]);

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (posterPreview && posterPreview.startsWith("blob:")) {
        URL.revokeObjectURL(posterPreview);
      }
      if (backdropPreview && backdropPreview.startsWith("blob:")) {
        URL.revokeObjectURL(backdropPreview);
      }
    };
  }, [posterPreview, backdropPreview]);

  // Validate form
  const validateForm = useCallback((): boolean => {
    const next: Record<string, string> = {};
    if (!movieName.trim()) next.movieName = "Movie title is required.";
    if (movieGenres.length === 0 && !customGenre.trim()) next.genre = "At least one genre is required.";
    if (tracklist.length === 0) next.tracklist = "Add at least one song to the tracklist.";
    setErrors((prev) => ({ ...prev, ...next }));
    setSubmitError(null);
    return Object.keys(next).length === 0;
  }, [movieName, movieGenres, customGenre, tracklist.length]);

  // Publish movie
  const handlePublish = useCallback(async () => {
    if (isSubmitting) return;
    if (!validateForm()) {
      setActiveTab("publish");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      console.log("[movie-studio] Starting publish process");
      console.log("[movie-studio] Tracklist:", tracklist.map(t => ({ songId: t.songId, title: t.song.title, position: t.position })));

      // Step 1: Create or update movie
      const movieFormData = new FormData();
      movieFormData.append("name", movieName.trim());
      movieFormData.append("releaseYear", movieYear || "");
      movieFormData.append("language", movieLanguage || "");
      movieFormData.append("genre", movieGenres.join(", ") || customGenre.trim());
      movieFormData.append("description", movieDescription.trim());
      movieFormData.append("director", movieDirector.trim());
      movieFormData.append("cast", movieCast.trim());
      movieFormData.append("published", String(moviePublished));

      if (posterFile) movieFormData.append("posterFile", posterFile);
      if (usePosterUrl && posterUrl.trim()) movieFormData.append("posterUrl", posterUrl.trim());
      if (backdropFile) movieFormData.append("backdropFile", backdropFile);
      if (useBackdropUrl && backdropUrl.trim()) movieFormData.append("backdropUrl", backdropUrl.trim());

      console.log("[movie-studio] Creating movie:", movieName);
      const movieResult = await createMovie(movieFormData);

      if (!movieResult.success || !movieResult.data) {
        console.error("[movie-studio] Movie creation failed:", movieResult);
        throw new Error(movieResult.error || "Failed to create movie");
      }

      const movieId = movieResult.data.id;
      console.log("[movie-studio] Movie created successfully:", movieId);

      // Step 2: Link songs to movie using batch operation
      console.log("[movie-studio] Batch linking", tracklist.length, "songs to movie");
      const songLinks = tracklist.map(track => ({
        songId: track.songId,
        position: track.position,
        featured: track.featured,
      }));

      const linkResult = await batchLinkSongsToMovie(movieId, songLinks);

      if (!linkResult.success) {
        console.error("[movie-studio] Batch link failed:", linkResult);
        const errorDetails = linkResult.details
          ? linkResult.details.map((d: { title: string; error?: string }) => `"${d.title}": ${d.error ?? "Unknown error"}`).join("; ")
          : linkResult.error;
        throw new Error(
          `Failed to link songs to movie. ${errorDetails}`
        );
      }

      console.log("[movie-studio] All songs linked successfully");

      // Step 3: Success
      toast({
        title: "Movie published successfully",
        description: `"${movieName}" is now live with ${tracklist.length} songs.`,
      });

      router.push("/admin/movies");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to publish movie";
      console.error("[movie-studio] Publish error:", err);
      setSubmitError(message);
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    validateForm,
    movieName,
    movieYear,
    movieLanguage,
    movieGenres,
    customGenre,
    movieDescription,
    movieDirector,
    movieCast,
    moviePublished,
    posterFile,
    usePosterUrl,
    posterUrl,
    backdropFile,
    useBackdropUrl,
    backdropUrl,
    tracklist,
    router,
    toast,
  ]);

  const tabClasses = useCallback((key: TabKey) => {
    const active = activeTab === key;
    return [
      "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all",
      active
        ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
        : "border-[#263451]/40 bg-[#111A32] text-[#8291AA] hover:border-[#6366F1]/40 hover:text-[#8B5CF6]",
    ].join(" ");
  }, [activeTab]);

  const previewProps = useMemo(() => ({
    title: movieName || "Untitled Movie",
    subtitle: movieYear || "",
    album: movieGenres.join(", ") || customGenre || "Genre",
    genre: movieGenres.join(", ") || customGenre || undefined,
    coverUrl: posterPreview || posterUrl || undefined,
    isExplicit: false,
    visibility: moviePublished ? "public" as const : "private" as const,
    duration: undefined,
    _movieName: movieName || undefined,
    _year: movieYear || undefined,
  }), [movieName, movieYear, movieGenres, customGenre, posterPreview, posterUrl, moviePublished]);

  return (
    <AdminStudioShell
      title="Movie Management Studio"
      subtitle="Create movies, select songs from the library, and publish with custom design"
      mode="create"
      contentType="song"
      isSaving={isSubmitting}
      onSaveDraft={() => {}}
      onPublish={handlePublish}
      onCancel={() => router.push("/admin/movies")}
      sidebar={
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Live Preview</h2>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={isMobilePreview ? "default" : "outline"}
              onClick={() => setIsMobilePreview(false)}
              className="h-8 border-[#6366F1]/25 text-[#8B5CF6]"
            >
              <Monitor className="size-3 mr-1" />
              Desktop
            </Button>
            <Button
              size="sm"
              variant={isMobilePreview ? "default" : "outline"}
              onClick={() => setIsMobilePreview(true)}
              className="h-8 border-[#6366F1]/25 text-[#8B5CF6]"
            >
              <Smartphone className="size-3 mr-1" />
              Mobile
            </Button>
          </div>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void handlePublish(); }}>
        {/* Validation Summary */}
        {Object.keys(errors).length > 0 && (
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="size-5 text-cyan-400" />
                <h3 className="text-sm font-semibold text-cyan-200">Validation Summary</h3>
              </div>
            </div>
            <div className="space-y-1.5">
              {Object.entries(errors).filter(([_, msg]) => msg).map(([field, msg]) => (
                <div key={field} className="flex items-center gap-2 text-xs text-cyan-300/90">
                  <AlertCircle className="size-3.5 shrink-0" />
                  {msg}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((tab) => (
            <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={tabClasses(tab.key)}>
              <tab.icon className="size-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "movie" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                <Film className="size-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Movie Details</h2>
                <p className="text-[11px] text-[#8291AA]">Enter movie information and upload artwork.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label className="text-[#8B5CF6]">Movie Title <span className="text-cyan-400">*</span></Label>
                <Input
                  value={movieName}
                  onChange={(e) => { setMovieName(e.target.value); clearError("movieName"); }}
                  placeholder="Enter movie title"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
                {errors.movieName && <p className="text-xs text-cyan-400">{errors.movieName}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Original Title</Label>
                <Input
                  value={movieOriginalName}
                  onChange={(e) => setMovieOriginalName(e.target.value)}
                  placeholder="Original language title"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Release Year</Label>
                <Input
                  value={movieYear}
                  onChange={(e) => setMovieYear(e.target.value)}
                  placeholder="2025"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Language</Label>
                <Select value={movieLanguage} onValueChange={setMovieLanguage}>
                  <SelectTrigger className="bg-[#111A32] text-[#B8C4D9]"><SelectValue placeholder="Select language" /></SelectTrigger>
                  <SelectContent className="bg-[#111A32] text-[#B8C4D9]">
                    {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Director</Label>
                <Input
                  value={movieDirector}
                  onChange={(e) => setMovieDirector(e.target.value)}
                  placeholder="Director name"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Cast</Label>
                <Input
                  value={movieCast}
                  onChange={(e) => setMovieCast(e.target.value)}
                  placeholder="Main cast members"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label className="text-[#8B5CF6]">Genres <span className="text-cyan-400">*</span></Label>
                <div className="flex flex-wrap gap-2">
                  {GENRES.map((g) => (
                    <Badge
                      key={g}
                      variant={movieGenres.includes(g) ? "default" : "outline"}
                      className={`cursor-pointer transition-all ${
                        movieGenres.includes(g)
                          ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary border-cyan-500/40"
                          : "border-[#6366F1]/25 text-[#8B5CF6] hover:border-cyan-500/40"
                      }`}
                      onClick={() => {
                        setMovieGenres((prev) =>
                          prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
                        );
                        clearError("genre");
                      }}
                    >
                      {g}
                    </Badge>
                  ))}
                </div>
                {movieGenres.includes("Other") && (
                  <Input
                    value={customGenre}
                    onChange={(e) => { setCustomGenre(e.target.value); clearError("genre"); }}
                    placeholder="Enter custom genre..."
                    className="mt-2 bg-[#111A32] text-[#B8C4D9]"
                  />
                )}
                {errors.genre && <p className="text-xs text-cyan-400">{errors.genre}</p>}
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label className="text-[#8B5CF6]">Description</Label>
                <Textarea
                  value={movieDescription}
                  onChange={(e) => setMovieDescription(e.target.value)}
                  rows={3}
                  placeholder="Movie synopsis and description"
                  className="bg-[#111A32] text-[#B8C4D9]"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Movie Poster</Label>
                {!usePosterUrl ? (
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#263451]/40 bg-[#111A32] p-4 hover:border-cyan-500/40">
                      <Upload className="size-5 text-[#8B5CF6]" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#B8C4D9]">{posterFile ? posterFile.name : "Choose poster image"}</p>
                        <p className="text-[11px] text-[#8291AA]">{posterFile ? `${(posterFile.size / 1024 / 1024).toFixed(1)}MB` : "PNG, JPG, WEBP"}</p>
                      </div>
                      <input
                        ref={posterInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePosterFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    {posterPreview && (
                      <div className="relative aspect-[2/3] w-full max-w-xs overflow-hidden rounded-xl border border-[#6366F1]/25">
                        <SafeImage src={posterPreview} alt="Poster preview" fill className="object-cover" />
                      </div>
                    )}
                    <Button type="button" variant="outline" onClick={() => setUsePosterUrl(true)} className="w-full border-[#6366F1]/25 text-[#8B5CF6]">
                      Use poster URL
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      value={posterUrl}
                      onChange={(e) => setPosterUrl(e.target.value)}
                      placeholder="https://example.com/poster.jpg"
                      className="bg-[#111A32] text-[#B8C4D9]"
                    />
                    <Button type="button" variant="outline" onClick={() => { setUsePosterUrl(false); setPosterUrl(""); }} className="w-full border-[#6366F1]/25 text-[#8B5CF6]">
                      Upload poster instead
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Backdrop / Banner</Label>
                {!useBackdropUrl ? (
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#263451]/40 bg-[#111A32] p-4 hover:border-cyan-500/40">
                      <ImageIcon className="size-5 text-[#8B5CF6]" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#B8C4D9]">{backdropFile ? backdropFile.name : "Choose backdrop image"}</p>
                        <p className="text-[11px] text-[#8291AA]">Optional cinematic backdrop</p>
                      </div>
                      <input
                        ref={backdropInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleBackdropFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    {backdropPreview && (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#6366F1]/25">
                        <SafeImage src={backdropPreview} alt="Backdrop preview" fill className="object-cover" />
                      </div>
                    )}
                    <Button type="button" variant="outline" onClick={() => setUseBackdropUrl(true)} className="w-full border-[#6366F1]/25 text-[#8B5CF6]">
                      Use backdrop URL
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      value={backdropUrl}
                      onChange={(e) => setBackdropUrl(e.target.value)}
                      placeholder="https://example.com/backdrop.jpg"
                      className="bg-[#111A32] text-[#B8C4D9]"
                    />
                    <Button type="button" variant="outline" onClick={() => { setUseBackdropUrl(false); setBackdropUrl(""); }} className="w-full border-[#6366F1]/25 text-[#8B5CF6]">
                      Upload backdrop instead
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "songs" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                <Music2 className="size-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Existing Song Library</h2>
                <p className="text-[11px] text-[#8291AA]">Search and select songs from the TuneX library.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2 sm:col-span-2">
                <Label className="text-[#8B5CF6]">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B5CF6]" />
                  <Input
                    value={songSearch}
                    onChange={(e) => setSongSearch(e.target.value)}
                    placeholder="Search by title or artist..."
                    className="h-11 pl-9 bg-[#111A32] text-[#B8C4D9]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Genre</Label>
                <Select value={songGenreFilter} onValueChange={setSongGenreFilter}>
                  <SelectTrigger className="bg-[#111A32] text-[#B8C4D9]"><SelectValue placeholder="All genres" /></SelectTrigger>
                  <SelectContent className="bg-[#111A32] text-[#B8C4D9]">
                    <SelectItem value="">All genres</SelectItem>
                    {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Language</Label>
                <Select value={songLanguageFilter} onValueChange={setSongLanguageFilter}>
                  <SelectTrigger className="bg-[#111A32] text-[#B8C4D9]"><SelectValue placeholder="All languages" /></SelectTrigger>
                  <SelectContent className="bg-[#111A32] text-[#B8C4D9]">
                    <SelectItem value="">All languages</SelectItem>
                    {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[#8B5CF6]">Sort By</Label>
                <Select value={songSortBy} onValueChange={setSongSortBy}>
                  <SelectTrigger className="bg-[#111A32] text-[#B8C4D9]"><SelectValue placeholder="Sort" /></SelectTrigger>
                  <SelectContent className="bg-[#111A32] text-[#B8C4D9]">
                    {SORT_OPTIONS.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedSongIds.size > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
                <span className="text-sm text-cyan-200">{selectedSongIds.size} song(s) selected</span>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setSelectedSongIds(new Set())} className="border-[#6366F1]/25 text-[#8B5CF6]">
                    Clear Selection
                  </Button>
                  <Button type="button" onClick={addSelectedSongsToTracklist} className="bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary">
                    <Plus className="size-4 mr-2" />
                    Add to Tracklist
                  </Button>
                </div>
              </div>
            )}

            {isLoadingSongs ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="size-8 animate-spin text-[#8B5CF6]" />
              </div>
            ) : songsError ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-center text-red-300">
                {songsError}
              </div>
            ) : songs.length === 0 ? (
              <div className="rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-8 text-center">
                <Music2 className="mx-auto size-12 text-[#8291AA]" />
                <p className="mt-2 text-sm text-[#8291AA]">No songs found. Try adjusting your search or filters.</p>
                <Button type="button" variant="outline" onClick={() => router.push("/admin/music/add")} className="mt-4 border-[#6366F1]/25 text-[#8B5CF6]">
                  Upload New Song
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {songs.map((song) => {
                  const isSelected = selectedSongIds.has(song.id);
                  const isAlreadyInTracklist = tracklist.some((t) => t.songId === song.id);
                  return (
                    <div
                      key={song.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${
                        isSelected
                          ? "border-cyan-500/40 bg-cyan-500/10"
                          : isAlreadyInTracklist
                          ? "border-emerald-500/30 bg-emerald-500/5 opacity-60"
                          : "border-[#6366F1]/20 bg-[#111A32] hover:border-[#6366F1]/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSongSelection(song.id)}
                        disabled={isAlreadyInTracklist}
                        className="h-4 w-4 rounded border-[#6366F1]/30 bg-[#111A32] text-cyan-500 focus:ring-cyan-500"
                      />
                      <SongCoverImage song={song} className="size-12" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#B8C4D9]">{song.title}</p>
                        <p className="truncate text-xs text-[#8291AA]">{song.artists.join(", ") || song.artist}</p>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {song.genre && <Badge variant="outline" className="text-[10px] border-[#6366F1]/20 text-[#8B5CF6]">{song.genre}</Badge>}
                          {song.language && <Badge variant="outline" className="text-[10px] border-[#6366F1]/20 text-[#8B5CF6]">{song.language}</Badge>}
                          {song.has_video && <Badge variant="outline" className="text-[10px] border-[#6366F1]/20 text-[#8B5CF6]">Video</Badge>}
                          {song.duration && <span className="text-[10px] text-[#8291AA]">{Math.floor(song.duration / 60)}:{String(song.duration % 60).padStart(2, "0")}</span>}
                        </div>
                      </div>
                      {isAlreadyInTracklist && (
                        <CheckCircle2 className="size-5 text-emerald-400" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "tracklist" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                  <Disc className="size-4 text-cyan-300" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#F8FAFC]">Movie Tracklist</h2>
                  <p className="text-[11px] text-[#8291AA]">{tracklist.length} song(s) selected</p>
                </div>
              </div>
              {tracklist.length > 0 && (
                <Button type="button" variant="outline" onClick={clearTracklist} className="border-red-500/30 text-red-300 hover:bg-red-500/5">
                  <Trash2 className="size-4 mr-2" />
                  Clear All
                </Button>
              )}
            </div>

            {tracklist.length === 0 ? (
              <div className="rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-8 text-center">
                <Disc className="mx-auto size-12 text-[#8291AA]" />
                <p className="mt-2 text-sm text-[#8291AA]">No songs in tracklist yet.</p>
                <Button type="button" onClick={() => setActiveTab("songs")} className="mt-4 bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary">
                  <Plus className="size-4 mr-2" />
                  Add Songs
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {tracklist.map((track, index) => (
                  <div
                    key={track.songId}
                    className="flex items-center gap-3 rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-3"
                  >
                     <GripVertical className="size-4 text-[#8291AA]" />
                     <span className="w-6 text-center text-sm font-semibold text-[#8B5CF6]">{index + 1}</span>
                     <SongCoverImage song={track.song} className="size-10" />
                     <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#B8C4D9]">{track.song.title}</p>
                      <p className="truncate text-xs text-[#8291AA]">{track.song.artists.join(", ") || track.song.artist}</p>
                    </div>
                    {track.song.duration && (
                      <span className="text-xs text-[#8291AA]">
                        {Math.floor(track.song.duration / 60)}:{String(track.song.duration % 60).padStart(2, "0")}
                      </span>
                    )}
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => moveTrackUp(index)}
                        disabled={index === 0}
                        className="h-8 w-8 text-[#8B5CF6] hover:text-cyan-300"
                      >
                        <ChevronUp className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => moveTrackDown(index)}
                        disabled={index === tracklist.length - 1}
                        className="h-8 w-8 text-[#8B5CF6] hover:text-cyan-300"
                      >
                        <ChevronDown className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => toggleTrackFeatured(track.songId)}
                        className={`h-8 w-8 ${track.featured ? "text-cyan-400" : "text-[#8291AA]"}`}
                      >
                        <Zap className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeFromTracklist(track.songId)}
                        className="h-8 w-8 text-red-400 hover:text-red-300"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {errors.tracklist && <p className="text-xs text-cyan-400">{errors.tracklist}</p>}
          </section>
        )}

        {activeTab === "design" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                <Wand2 className="size-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Color & Visual Studio</h2>
                <p className="text-[11px] text-[#8291AA]">Gradients, harmony, and live theme control.</p>
              </div>
            </div>
            <ColorLab
              draft={appearanceDraft}
              onUpdateToken={updateToken}
              onUpdateGradient={updateGradient}
              onUpdateBlend={updateBlend}
              onUpdateHarmony={updateHarmony}
              onReset={reset}
              onApplyPreset={applyPreset}
            />
          </section>
        )}

        {activeTab === "preview" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                <Eye className="size-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Live Preview</h2>
                <p className="text-[11px] text-[#8291AA]">See how the movie appears across TuneX surfaces.</p>
              </div>
            </div>
            <LivePreview
              mode={previewMode}
              draft={appearanceDraft}
              title={previewProps.title}
              subtitle={previewProps.subtitle}
              album={previewProps.album}
              genre={previewProps.genre}
              coverUrl={previewProps.coverUrl}
              isExplicit={previewProps.isExplicit}
              visibility={previewProps.visibility}
              duration={previewProps.duration}
              _movieName={previewProps._movieName}
              _year={previewProps._year}
            />
          </section>
        )}

        {activeTab === "publish" && (
          <section className="rounded-2xl border-2 border-[#6366F1]/25 bg-[#17213B]/90 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#6366F1]/30 bg-[#111A32]">
                <Radio className="size-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Publishing</h2>
                <p className="text-[11px] text-[#8291AA]">Review and publish the movie.</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-3">
                <div>
                  <Label className="text-[#8B5CF6]">Published</Label>
                  <p className="text-[10px] text-[#8291AA]">Make movie visible to users</p>
                </div>
                <Switch checked={moviePublished} onCheckedChange={setMoviePublished} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-3">
                <div>
                  <Label className="text-[#8B5CF6]">Featured Movie</Label>
                  <p className="text-[10px] text-[#8291AA]">Highlight in listings</p>
                </div>
                <Switch checked={movieFeatured} onCheckedChange={setMovieFeatured} />
              </div>
            </div>

            <div className="rounded-xl border border-[#6366F1]/20 bg-[#111A32] p-4 space-y-2">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Summary</h3>
              <div className="grid gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#8291AA]">Movie Title:</span>
                  <span className="text-[#B8C4D9]">{movieName || "Not set"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8291AA]">Songs:</span>
                  <span className="text-[#B8C4D9]">{tracklist.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8291AA]">Genre:</span>
                  <span className="text-[#B8C4D9]">{movieGenres.join(", ") || customGenre || "Not set"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8291AA]">Status:</span>
                  <span className={moviePublished ? "text-emerald-400" : "text-[#8291AA]"}>
                    {moviePublished ? "Published" : "Draft"}
                  </span>
                </div>
              </div>
            </div>

            {submitError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
                <AlertCircle className="size-5 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Publishing Failed</p>
                  <p className="mt-1 text-red-200/80">{submitError}</p>
                  <p className="mt-2 text-xs text-red-300/60">Your selections have been preserved. Fix the issues and try again.</p>
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 text-[#050510] font-semibold hover:shadow-[0_0_30px_rgba(138,43,226,0.3)]"
            >
              {isSubmitting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Zap className="mr-2 size-4" />}
              Publish Movie
            </Button>
          </section>
        )}
      </form>
    </AdminStudioShell>
  );
}
