"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Upload, X, Loader2, Music2, ImageIcon, Video, Save, Sparkles, ArrowLeft, AlertCircle, Settings, Mic2, Disc3, RefreshCw, Search, CheckCircle2, Radio, Film } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";

import { MultiArtistSelector } from "@/components/admin/MultiArtistSelector";
import { LyricsEditor } from "@/components/admin/lyrics";
import { createMovieSong, getUniqueMovieNames, linkExistingSongToMovie, searchMovies, type Movie } from "@/app/admin/actions/movies";
import { useStudioDraft, ColorLab, LivePreview, PREVIEW_MODES, appearanceDraftToTuneXTheme } from "@/components/studio";
import { formatDuration } from "@/lib/utils";

import { MediaCenter, AudioIntelligence, PublishChecklist, createEmptyMediaState } from "@/components/admin/studio";
import { ExistingSongSelector, type ExistingSong } from "@/components/admin/MovieSong/ExistingSongSelector";

const GENRES = [
  "Pop", "Rock", "Hip Hop", "Rap", "R&B", "Soul", "Jazz", "Blues",
  "Classical", "Country", "Folk", "Indie", "Alternative", "Metal", "Punk",
  "Reggae", "Ska", "Gospel", "Latin", "Electronic", "EDM", "House",
  "Deep House", "Tech House", "Progressive House", "Techno", "Trance",
  "Dubstep", "Drum & Bass", "Hardstyle", "Chillout", "Synthwave",
  "Vaporwave", "Electropop", "Dancehall", "Reggaeton", "Bachata", "Cumbia",
  "Afrobeats", "Amapiano", "Highlife", "Mandopop", "Cantopop", "Bhangra",
  "Ghazal", "Qawwali", "Bhajan", "Rabindra", "Sangeet", "Bollywood",
  "Hindi", "Punjabi", "Bengali", "Tamil", "Telugu", "English",
  "Lo-fi", "Devotional", "Cinematic", "Other",
];

const LANGUAGES = [
  "English", "Hindi", "Spanish", "French", "German", "Italian", "Portuguese",
  "Chinese", "Japanese", "Korean", "Arabic", "Russian", "Turkish",
  "Punjabi", "Bengali", "Other",
];

export default function UploadMovieSongPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customGenre, setCustomGenre] = useState("");
  const [previewMode, setPreviewMode] = useState<(typeof PREVIEW_MODES)[number]>("Card");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [_duplicates, _setDuplicates] = useState<Array<{ id: string; title: string; artist: string; similarity: number }>>([]);
  const [_isCheckingDuplicates, _setIsCheckingDuplicates] = useState(false);
  const [showMovieSuggestions, setShowMovieSuggestions] = useState(false);
  const [movieSuggestions, setMovieSuggestions] = useState<string[]>([]);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [movieNameInput, setMovieNameInput] = useState("");
  const [movieNameInputFocused, setMovieNameInputFocused] = useState(false);

  /* ---- Mode: reuse an existing song (default) vs create a brand-new one ---- */
  type AddMode = "existing" | "new";
  const [mode, setMode] = useState<AddMode>("existing");

  // Existing-song flow state
  const [selectedSong, setSelectedSong] = useState<ExistingSong | null>(null);
  const [showSongSelector, setShowSongSelector] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [movieSearch, setMovieSearch] = useState("");
  const [movieResults, setMovieResults] = useState<Movie[]>([]);
  const [isSearchingMovies, setIsSearchingMovies] = useState(false);
  const [showMovieDropdown, setShowMovieDropdown] = useState(false);
  const [displayOrder, setDisplayOrder] = useState<number | "">("");
  const [featured, setFeatured] = useState(false);
  const [publishStatus, setPublishStatus] = useState<"published" | "draft">("published");
  const [isLinking, setIsLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [songAlreadyInMovie, setSongAlreadyInMovie] = useState(false);
  const movieSearchRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    title: "",
    artist: "",
    artist_id: "",
    album: "",
    genre: "",
    language: "English",
    mood: "",
    lyrics: "",
    lyrics_type: "plain" as "plain" | "lrc",
    description: "",
    featured_artists: "",
    composer: "",
    lyricist: "",
    releaseDate: "",
    trackNumber: 0,
    duration: 0,
    explicit: false,
    featured: false,
    published: true,
    status: "active" as "active" | "inactive" | "draft" | "pending" | "approved" | "rejected",
    visibility: "public" as "public" | "private" | "unlisted",
    audioUrl: "",
    coverUrl: "",
    videoUrl: "",
    externalUrl: "",
    promotionalArtworkUrl: "",
  });
  const [artistIds, setArtistIds] = useState<string[]>([]);
  const [artistNames, setArtistNames] = useState<string[]>([]);
  const [manualArtists, setManualArtists] = useState<string[]>([]);
  const [manualArtistInput, setManualArtistInput] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);

  const [audioSource, setAudioSource] = useState<"upload" | "url">("upload");
  const [coverSource, setCoverSource] = useState<"upload" | "url">("upload");
  const [videoSource, setVideoSource] = useState<"upload" | "url">("upload");

  const audioPreviewRef = useRef<HTMLAudioElement>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);

  const {
    draft: appearanceDraft,
    updateToken,
    updateGradient,
    updateBlend,
    updateHarmony,
    reset: resetAppearance,
    applyPreset,
  } = useStudioDraft(undefined);

  const updateField = (field: string, value: string | boolean | number) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      setHasUnsavedChanges(true);
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFileSelect = (field: "audio" | "cover" | "video", file: File | null) => {
    if (!file) return;

    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });

    if (field === "audio") {
      setAudioFile(file);
      setFormData((prev) => ({ ...prev, audioUrl: "" }));
      setAudioDuration(null);
      const previewUrl = URL.createObjectURL(file);
      setAudioPreviewUrl(previewUrl);
    } else if (field === "cover") {
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverFile(file);
      setFormData((prev) => ({ ...prev, coverUrl: "" }));
      const previewUrl = URL.createObjectURL(file);
      setCoverPreviewUrl(previewUrl);
    } else if (field === "video") {
      if (videoPreviewUrl && videoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      setVideoFile(file);
      setFormData((prev) => ({ ...prev, videoUrl: "" }));
      const previewUrl = URL.createObjectURL(file);
      setVideoPreviewUrl(previewUrl);
    }
    setHasUnsavedChanges(true);
  };

  const removeFile = (field: "audio" | "cover" | "video") => {
    if (field === "audio") {
      if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      setAudioFile(null);
      setAudioPreviewUrl(null);
      setAudioDuration(null);
      setAudioSource("upload");
    } else if (field === "cover") {
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverFile(null);
      setCoverPreviewUrl(null);
      setCoverSource("upload");
    } else if (field === "video") {
      if (videoPreviewUrl && videoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      setVideoFile(null);
      setVideoPreviewUrl(null);
      setVideoSource("upload");
    }
  };

  // Audio metadata detection
  useEffect(() => {
    if (audioPreviewUrl && audioPreviewRef.current) {
      const audio = audioPreviewRef.current;
      audio.src = audioPreviewUrl;

      const handleLoadedMetadata = () => {
        const dur = audio.duration;
        if (Number.isFinite(dur) && dur > 0) {
          setAudioDuration(Math.round(dur));
        }
      };
      const handleError = () => setAudioDuration(null);

      audio.addEventListener("loadedmetadata", handleLoadedMetadata);
      audio.addEventListener("error", handleError);

      audio.play().catch(() => {});
      return () => {
        audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
        audio.removeEventListener("error", handleError);
        audio.pause();
      };
    }
  }, [audioPreviewUrl]);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      if (videoPreviewUrl && videoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [audioPreviewUrl, coverPreviewUrl, videoPreviewUrl]);

  // Movie name suggestions
  useEffect(() => {
    let cancelled = false;

    if (movieNameInput.length < 1) {
      queueMicrotask(() => {
        setMovieSuggestions([]);
        setShowMovieSuggestions(false);
      });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const suggestions = await getUniqueMovieNames(movieNameInput);
        if (cancelled) return;
        setMovieSuggestions(suggestions.slice(0, 10));
        setShowMovieSuggestions(true);
      } catch {
        if (cancelled) return;
        setMovieSuggestions([]);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      cancelled = true;
    };
  }, [movieNameInput]);

  /* ---- Existing-song flow: movie search ---- */
  useEffect(() => {
    let cancelled = false;

    if (movieSearch.trim().length < 1) {
      queueMicrotask(() => {
        setMovieResults([]);
        setShowMovieDropdown(false);
      });
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingMovies(true);
      try {
        const result = await searchMovies(movieSearch.trim());
        if (cancelled) return;
        setMovieResults(result.success && result.data ? result.data : []);
        setShowMovieDropdown(true);
      } catch {
        if (cancelled) return;
        setMovieResults([]);
      } finally {
        if (!cancelled) setIsSearchingMovies(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [movieSearch]);

  // Close movie dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (movieSearchRef.current && !movieSearchRef.current.contains(event.target as Node)) {
        setShowMovieDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---- Existing-song flow: duplicate check against movie_songs ---- */
  useEffect(() => {
    if (!selectedSong || !selectedMovie) {
      queueMicrotask(() => setSongAlreadyInMovie(false));
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/movie-songs/check?movieId=${encodeURIComponent(selectedMovie.id)}&songId=${encodeURIComponent(selectedSong.id)}`
        );
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setSongAlreadyInMovie(Boolean(data.exists));
        }
      } catch {
        if (!cancelled) setSongAlreadyInMovie(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedSong, selectedMovie]);

  const handleSelectMovie = (movie: Movie) => {
    setSelectedMovie(movie);
    setMovieSearch(movie.name);
    setShowMovieDropdown(false);
    setMovieResults([]);
    setLinkError(null);
  };

  const clearSelectedMovie = () => {
    setSelectedMovie(null);
    setMovieSearch("");
    setMovieResults([]);
    setShowMovieDropdown(false);
  };

  const handleSelectExistingSong = (song: ExistingSong) => {
    setSelectedSong(song);
    setShowSongSelector(false);
    setLinkError(null);
  };

  const handleLinkExistingSong = async () => {
    if (!selectedSong || !selectedMovie) return;
    if (songAlreadyInMovie) return;

    setIsLinking(true);
    setLinkError(null);
    try {
      const result = await linkExistingSongToMovie(selectedMovie.id, selectedSong.id, {
        displayOrder: displayOrder === "" ? undefined : Number(displayOrder),
        featured,
        status: publishStatus,
      });

      if (!result.success) {
        setLinkError(result.error || "Unable to add this song to the movie. Please try again.");
        return;
      }

      toast({
        title: "Song Added!",
        description: `"${selectedSong.title}" has been linked to "${selectedMovie.name}".`,
      });
      router.push("/admin/movie-songs");
    } catch (err) {
      console.error("Failed to link song to movie:", err);
      setLinkError("Unable to add this song to the movie. Please try again.");
    } finally {
      setIsLinking(false);
    }
  };

  // Duplicate detection
  useEffect(() => {
    if (!formData.title.trim() || artistNames.length === 0) {
      queueMicrotask(() => _setDuplicates([]));
      return;
    }

    const timer = setTimeout(async () => {
      _setIsCheckingDuplicates(true);
      try {
        const params = new URLSearchParams({
          title: formData.title.trim(),
          artist: artistNames[0],
        });
        const res = await fetch(`/api/admin/songs/duplicate-check?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          _setDuplicates(data.matches || []);
        }
      } catch {
        // Silently fail
      } finally {
        _setIsCheckingDuplicates(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.title, artistNames]);

  // Auto-save draft
  const autoSaveDraft = useCallback(async () => {
    if (!formData.title.trim() && artistIds.length === 0 && manualArtists.length === 0) return;

    try {
      const fd = new FormData();
      fd.append("title", formData.title.trim() || "Untitled Draft");
      fd.append("artist", artistNames.length > 0 ? artistNames.join(", ") : formData.artist);
      if (artistIds.length > 0) fd.append("artist_ids", JSON.stringify(artistIds));
      if (manualArtists.length > 0) fd.append("manual_artists", JSON.stringify(manualArtists));
      if (artistIds.length > 0 || manualArtists.length > 0) {
        fd.append("artist_id", artistIds[0] || "");
      }
      fd.append("album", formData.album || "");
      fd.append("movie_name", movieNameInput.trim());
      fd.append("genre", formData.genre === "Other" ? customGenre.trim() || "Other" : formData.genre);
      fd.append("language", formData.language || "Unknown");
      fd.append("mood", formData.mood || "");
      if (formData.description.trim()) fd.append("description", formData.description.trim());
      fd.append("featured_artists", formData.featured_artists || "");
      fd.append("composer", formData.composer || "");
      fd.append("lyricist", formData.lyricist || "");
      fd.append("releaseDate", formData.releaseDate || "");
      fd.append("trackNumber", String(formData.trackNumber));
      fd.append("duration", String(audioDuration || formData.duration || 0));
      fd.append("lyrics", formData.lyrics || "");
      fd.append("lyrics_type", formData.lyrics_type);
      fd.append("explicit", String(formData.explicit));
      fd.append("featured", String(formData.featured));
      fd.append("published", "false");
      fd.append("status", "draft");
      fd.append("visibility", formData.visibility);
      if (appearanceDraft) {
        fd.append("custom_theme", JSON.stringify(appearanceDraftToTuneXTheme(appearanceDraft)));
      }

      if (audioFile) fd.append("audioFile", audioFile);
      else if (audioSource === "url" && formData.audioUrl.trim()) {
        fd.append("audioUrl", formData.audioUrl.trim());
      }
      if (coverFile) fd.append("coverFile", coverFile);
      else if (coverSource === "url" && formData.coverUrl.trim()) {
        fd.append("coverUrl", formData.coverUrl.trim());
      }
      if (videoFile) fd.append("videoFile", videoFile);
      else if (videoSource === "url" && formData.videoUrl.trim()) {
        fd.append("videoUrl", formData.videoUrl.trim());
      }

      await createMovieSong(fd);
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
    } catch {
      // Silently fail auto-save
    }
  }, [formData, artistIds, manualArtists, movieNameInput, audioFile, coverFile, videoFile, audioSource, coverSource, videoSource, customGenre, appearanceDraft, artistNames, audioDuration]);

  // Auto-save with debounce
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      const required = {
        title: formData.title.trim().length > 0,
        artists: artistIds.length > 0 || manualArtists.length > 0,
      };

      if (required.title || required.artists) {
        setIsAutoSaving(true);
        try {
          await autoSaveDraft();
        } finally {
          setIsAutoSaving(false);
        }
      }
    }, 30000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [hasUnsavedChanges, formData.title, formData.genre, formData.language, formData.visibility, formData.featured, formData.explicit, formData.status, formData.description, artistIds, manualArtists, movieNameInput, audioFile, coverFile, videoFile, audioSource, coverSource, videoSource, customGenre, appearanceDraft, autoSaveDraft]);

  // Before unload warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const validateForm = (forPublish: boolean = false): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = "Song title is required";
    if (artistIds.length === 0 && manualArtists.length === 0 && !formData.artist.trim()) {
      newErrors.artist = "At least one artist is required";
    }
    if (!formData.genre) {
      newErrors.genre = "Genre is required";
    } else if (formData.genre === "Other" && !customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }
    if (!formData.language) newErrors.language = "Language is required";

    if (!movieNameInput.trim()) newErrors.movie_name = "Movie name is required";

    const hasAudio = audioSource === "upload" ? audioFile !== null : formData.audioUrl.trim().length > 0;
    const hasCover = coverSource === "upload" ? coverFile !== null : formData.coverUrl.trim().length > 0;
    if (forPublish && !hasAudio) newErrors.audio = "Audio is required for publishing";
    if (forPublish && !hasCover) newErrors.cover = "Cover image is required for publishing";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const displayGenre = useMemo(() => {
    if (formData.genre === "Other" && customGenre.trim()) return customGenre.trim();
    return formData.genre;
  }, [formData.genre, customGenre]);

  const handleSubmit = async (e: React.FormEvent, isDraft: boolean = false) => {
    e.preventDefault();
    if (!validateForm(!isDraft)) {
      return;
    }

    if (isDraft) {
      setIsSavingDraft(true);
    } else {
      setIsLoading(true);
    }

    try {
      const fd = new FormData();
      fd.append("title", formData.title.trim());
      fd.append("artist", artistNames.length > 0 ? artistNames.join(", ") : formData.artist);
      if (artistIds.length > 0) fd.append("artist_ids", JSON.stringify(artistIds));
      if (manualArtists.length > 0) fd.append("manual_artists", JSON.stringify(manualArtists));
      if (artistIds.length > 0) fd.append("artist_id", artistIds[0]);
      if (formData.album.trim()) fd.append("album", formData.album.trim());
      fd.append("movie_name", movieNameInput.trim());
      fd.append("genre", formData.genre === "Other" ? customGenre.trim() : formData.genre);
      fd.append("language", formData.language || "Unknown");
      fd.append("mood", formData.mood || "");
      if (formData.description.trim()) fd.append("description", formData.description.trim());
      fd.append("featured_artists", formData.featured_artists || "");
      fd.append("composer", formData.composer || "");
      fd.append("lyricist", formData.lyricist || "");
      if (formData.releaseDate) fd.append("releaseDate", formData.releaseDate);
      fd.append("trackNumber", String(formData.trackNumber || 0));
      fd.append("duration", String(audioDuration || formData.duration || 0));
      fd.append("explicit", String(formData.explicit));
      fd.append("featured", String(formData.featured));
      fd.append("published", isDraft ? "false" : "true");
      fd.append("status", isDraft ? "draft" : "active");
      fd.append("visibility", formData.visibility);
      if (formData.lyrics.trim()) fd.append("lyrics", formData.lyrics.trim());
      fd.append("lyrics_type", formData.lyrics_type);

      if (audioFile) fd.append("audioFile", audioFile);
      else if (audioSource === "url" && formData.audioUrl.trim()) {
        fd.append("audioUrl", formData.audioUrl.trim());
      }
      if (coverFile) fd.append("coverFile", coverFile);
      else if (coverSource === "url" && formData.coverUrl.trim()) {
        fd.append("coverUrl", formData.coverUrl.trim());
      }
      if (videoFile) fd.append("videoFile", videoFile);
      else if (videoSource === "url" && formData.videoUrl.trim()) {
        fd.append("videoUrl", formData.videoUrl.trim());
      }
      if (appearanceDraft) {
        fd.append("custom_theme", JSON.stringify(appearanceDraftToTuneXTheme(appearanceDraft)));
      }

      const result = await createMovieSong(fd);

      if (!result.success) {
        throw new Error(result.error || "Failed to create movie song");
      }

      setHasUnsavedChanges(false);
      toast({
        title: isDraft ? "Draft Saved!" : "Song Added!",
        description: isDraft
          ? "The movie song draft has been saved."
          : `"${formData.title}" has been added to the movie soundtrack.`,
      });

      router.push("/admin/movie-songs");
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: isDraft ? "Save Failed" : "Upload Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setIsSavingDraft(false);
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges && !confirm("You have unsaved changes. Are you sure you want to cancel?")) return;
    router.push("/admin/movie-songs");
  };

  const checklistItems = [
    { id: "title", label: "Song Title", completed: formData.title.trim().length > 0, required: true },
    { id: "artists", label: "Artist", completed: artistIds.length > 0 || manualArtists.length > 0, required: true },
    { id: "movie_name", label: "Movie Name", completed: movieNameInput.trim().length > 0, required: true },
    { id: "genre", label: "Genre", completed: formData.genre.length > 0 && (formData.genre !== "Other" || customGenre.trim().length > 0), required: true },
    { id: "language", label: "Language", completed: formData.language.length > 0, required: true },
    { id: "audio", label: "Audio", completed: audioSource === "upload" ? audioFile !== null : formData.audioUrl.trim().length > 0, required: true },
    { id: "cover", label: "Cover Image", completed: coverSource === "upload" ? coverFile !== null : formData.coverUrl.trim().length > 0, required: true },
  ];

  const isFormComplete = checklistItems.filter((i) => i.required).every((i) => i.completed);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#111A32] via-[#0d0d2b] to-[#111A32]">
      <audio ref={audioPreviewRef} className="hidden" preload="metadata" />

      <div className="sticky top-0 z-50 border-b border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={handleCancel} className="text-violet-300/70 hover:text-tx-hover">
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500">
                  <Disc3 className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-fuchsia-400 to-rose-400 bg-clip-text text-transparent">
                    TuneX Movie Song Studio
                  </h1>
                  <p className="text-xs text-violet-300/70">Add a new movie song soundtrack</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {lastSaved && !isAutoSaving && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-violet-300/70">
                   <RefreshCw className="size-3" />
                  Saved {lastSaved.toLocaleTimeString()}
                </span>
              )}
              {isAutoSaving && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-amber-400">
                  <Loader2 className="size-3 animate-spin" />
                  Auto-saving...
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={handleCancel} className="border-violet-500/20 bg-violet-950/40 text-violet-200/90">
                <ArrowLeft className="mr-2 size-3.5" />
                Cancel
              </Button>
              <Button variant="ghost" size="sm" onClick={(e) => handleSubmit(e, true)} disabled={isSavingDraft} className="border-violet-500/20 bg-violet-950/40 text-violet-200/90">
                {isSavingDraft ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : <Save className="mr-2 size-3.5" />}
                Save Draft
              </Button>
              <Button size="sm" onClick={(e) => handleSubmit(e, false)} disabled={isLoading || !isFormComplete} className="bg-gradient-to-r from-fuchsia-500 to-rose-500 hover:from-fuchsia-600 hover:to-rose-600 text-tx-primary">
                {isLoading ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : <Sparkles className="mr-2 size-3.5" />}
                Add Song
              </Button>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => handleSubmit(e, false)} className="mx-auto max-w-7xl px-4 py-6">
        {/* Mode switcher */}
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tx-heading">How would you like to add this song?</h2>
            <p className="text-xs text-violet-300/70">
              Reuse a song you already uploaded — no duplicate audio, cover, or video.
            </p>
          </div>
          <div className="flex gap-2 rounded-xl border border-violet-500/20 bg-violet-950/40 p-1">
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                mode === "existing"
                  ? "bg-gradient-to-r from-fuchsia-500 to-rose-500 text-tx-primary shadow-lg shadow-fuchsia-500/20"
                  : "text-violet-300/70 hover:text-tx-hover"
              }`}
            >
              <Radio className="size-4" />
              Select Existing Song
            </button>
            <button
              type="button"
              onClick={() => setMode("new")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                mode === "new"
                  ? "bg-gradient-to-r from-fuchsia-500 to-rose-500 text-tx-primary shadow-lg shadow-fuchsia-500/20"
                  : "text-violet-300/70 hover:text-tx-hover"
              }`}
            >
              <Upload className="size-4" />
              Create New Song
            </button>
          </div>
        </div>

        {/* ================= EXISTING SONG FLOW ================= */}
        {mode === "existing" && (
          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {showSongSelector ? (
                <motion.div
                  key="selector"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl border border-violet-500/20 bg-[#111A32]/60 p-4"
                >
                  <ExistingSongSelector
                    onSelect={handleSelectExistingSong}
                    onClose={() => setShowSongSelector(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="existing-form"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.25 }}
                  className="grid gap-6 lg:grid-cols-3"
                >
                  <div className="space-y-6 lg:col-span-2">
                    {/* Step 1: Source song */}
                    <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                      <div className="mb-6 flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500">
                          <Radio className="size-5 text-tx-heading" />
                        </div>
                        <div>
                          <h2 className="text-lg font-semibold text-tx-heading">Source Song</h2>
                          <p className="text-xs text-violet-300/70">The original song that will be reused — nothing is re-uploaded</p>
                        </div>
                      </div>

                      {selectedSong ? (
                        <div className="space-y-4">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-violet-500/20 bg-violet-950/30">
                              {selectedSong.cover_public_id ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={`https://res.cloudinary.com/dpjy8bqvs/image/upload/${selectedSong.cover_public_id}`}
                                  alt={selectedSong.title}
                                  className="size-full object-cover"
                                />
                              ) : selectedSong.cover_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={selectedSong.cover_url} alt={selectedSong.title} className="size-full object-cover" />
                              ) : (
                                <div className="grid size-full place-items-center">
                                  <Music2 className="size-8 text-violet-500/50" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                                <CheckCircle2 className="size-3" />
                                Existing song selected
                              </div>
                              <h3 className="truncate text-xl font-bold text-tx-heading">{selectedSong.title}</h3>
                              <p className="truncate text-sm text-violet-300/70">
                                {selectedSong.artists.length > 0 ? selectedSong.artists.join(" • ") : selectedSong.artist}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <AvailabilityPill ok={selectedSong.has_audio} label="Audio" />
                                <AvailabilityPill ok={selectedSong.has_cover} label="Cover" />
                                <AvailabilityPill ok={selectedSong.has_video} label="Video" />
                                <AvailabilityPill ok={selectedSong.has_lyrics} label="Lyrics" />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <MetaTile label="Duration" value={formatDuration(selectedSong.duration)} />
                            <MetaTile label="Genre" value={selectedSong.genre} />
                            <MetaTile label="Language" value={selectedSong.language} />
                            <MetaTile label="Album" value={selectedSong.album || "—"} />
                          </div>

                          <div className="flex flex-wrap gap-3 pt-2">
                            <Button type="button" variant="outline" onClick={() => setShowSongSelector(true)} className="border-violet-500/30 bg-violet-950/40 text-violet-200">
                              <Search className="mr-2 size-4" />
                              Change Song
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => {
                                setSelectedSong(null);
                                setSongAlreadyInMovie(false);
                              }}
                              className="text-violet-300/70 hover:text-tx-hover"
                            >
                              <X className="mr-2 size-4" />
                              Clear
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowSongSelector(true)}
                          className="group w-full rounded-xl border-2 border-dashed border-violet-500/25 p-8 text-center transition-all hover:border-fuchsia-500/50"
                        >
                          <div className="relative mx-auto mb-4 inline-block">
                            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-fuchsia-500 to-rose-500 opacity-30 blur-lg transition-opacity group-hover:opacity-60" />
                            <div className="relative grid size-14 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 to-rose-500">
                              <Search className="size-6 text-tx-primary" />
                            </div>
                          </div>
                          <p className="mb-1 text-base font-semibold text-tx-metadata">Search for an existing song</p>
                          <p className="text-xs text-violet-300/60">
                            Find by title, artist, album, genre or language — the song&apos;s audio, cover and video are reused as-is.
                          </p>
                        </button>
                      )}
                    </div>

                    {/* Step 2: Movie information */}
                    <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                      <div className="mb-6 flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500">
                          <Film className="size-5 text-tx-heading" />
                        </div>
                        <div>
                          <h2 className="text-lg font-semibold text-tx-heading">Movie Information</h2>
                          <p className="text-xs text-violet-300/70">Where this song belongs and how it is presented</p>
                        </div>
                      </div>

                      <div className="space-y-5">
                        <div className="space-y-2">
                          <Label htmlFor="existing-movie" className="text-violet-200/90">Movie *</Label>
                          <div ref={movieSearchRef} className="relative">
                            <Input
                              id="existing-movie"
                              value={movieSearch}
                              onChange={(e) => {
                                setMovieSearch(e.target.value);
                                setLinkError(null);
                              }}
                              onFocus={() => {
                                if (movieSearch.trim().length >= 1 && movieResults.length > 0) setShowMovieDropdown(true);
                              }}
                              placeholder="Search for a movie..."
                              autoComplete="off"
                              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-500/50"
                            />
                            {isSearchingMovies && (
                              <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-cyan-400" />
                            )}
                            {selectedMovie && !isSearchingMovies && (
                              <button
                                type="button"
                                onClick={clearSelectedMovie}
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-violet-300/50 transition-colors hover:text-tx-hover"
                                aria-label="Clear selected movie"
                              >
                                <X className="size-3.5" />
                              </button>
                            )}

                            <AnimatePresence>
                              {showMovieDropdown && movieResults.length > 0 && (
                                <motion.div
                                  initial={{ opacity: 0, y: -8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -8 }}
                                  transition={{ duration: 0.18 }}
                                  className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-violet-500/20 bg-[#111A32] shadow-2xl"
                                >
                                  {movieResults.map((movie) => (
                                    <button
                                      key={movie.id}
                                      type="button"
                                      onClick={() => handleSelectMovie(movie)}
                                      className="flex w-full items-center gap-3 border-b border-violet-500/10 px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-violet-950/60"
                                    >
                                      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-violet-500/20 bg-violet-950/40">
                                        {movie.poster_url ? (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img src={movie.poster_url} alt={movie.name} className="size-full object-cover" />
                                        ) : (
                                          <div className="grid size-full place-items-center">
                                            <Film className="size-4 text-violet-500/50" />
                                          </div>
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-tx-metadata">{movie.name}</p>
                                        <p className="truncate text-xs text-violet-300/60">
                                          {[movie.release_year, movie.language, movie.genre].filter(Boolean).join(" • ")}
                                        </p>
                                      </div>
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {showMovieDropdown && movieResults.length === 0 && !isSearchingMovies && movieSearch.trim().length >= 1 && (
                              <div className="absolute z-20 mt-2 w-full rounded-xl border border-violet-500/20 bg-[#111A32] p-4 text-center">
                                <Film className="mx-auto mb-2 size-6 text-violet-500/50" />
                                <p className="text-sm text-violet-300/70">No movies found for &quot;{movieSearch}&quot;</p>
                                <p className="mt-1 text-xs text-violet-300/50">Create the movie first from the Movies section.</p>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-3">
                          <div className="space-y-2">
                            <Label htmlFor="display-order" className="text-violet-200/90">Movie Order</Label>
                            <Input
                              id="display-order"
                              type="number"
                              min={0}
                              value={displayOrder}
                              onChange={(e) => setDisplayOrder(e.target.value === "" ? "" : parseInt(e.target.value, 10) || 0)}
                              placeholder="Auto"
                              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                            />
                            <p className="text-[11px] text-violet-300/50">Leave empty to append at the end</p>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="link-status" className="text-violet-200/90">Status</Label>
                            <Select value={publishStatus} onValueChange={(v) => setPublishStatus(v as "published" | "draft")}>
                              <SelectTrigger id="link-status" className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                                <SelectItem value="published">Published</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-violet-200/90">Featured</Label>
                            <div className="flex h-10 items-center gap-3 rounded-lg border border-violet-500/20 bg-violet-950/40 px-3">
                              <Switch id="link-featured" checked={featured} onCheckedChange={setFeatured} />
                              <Label htmlFor="link-featured" className="cursor-pointer text-sm text-violet-200/90">
                                Highlight in movie
                              </Label>
                            </div>
                          </div>
                        </div>

                        {linkError && (
                          <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
                            <AlertCircle className="size-5 shrink-0 text-rose-400" />
                            <p className="text-sm text-rose-300">{linkError}</p>
                          </div>
                        )}

                        {songAlreadyInMovie && (
                          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                            <AlertCircle className="size-5 shrink-0 text-amber-400" />
                            <p className="text-sm text-amber-300">This song is already added to this movie.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Preview + Save sidebar */}
                  <div className="space-y-6">
                    <div className="sticky top-24 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                      <h2 className="mb-4 text-lg font-semibold text-tx-heading">Movie Song Preview</h2>

                      {selectedSong && selectedMovie ? (
                        <div className="space-y-4">
                          <div className="relative mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-xl border border-violet-500/20 bg-violet-950/30">
                            {selectedSong.cover_public_id ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={`https://res.cloudinary.com/dpjy8bqvs/image/upload/${selectedSong.cover_public_id}`}
                                alt={selectedSong.title}
                                className="size-full object-cover"
                              />
                            ) : selectedSong.cover_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={selectedSong.cover_url} alt={selectedSong.title} className="size-full object-cover" />
                            ) : (
                              <div className="grid size-full place-items-center">
                                <Music2 className="size-10 text-violet-500/50" />
                              </div>
                            )}
                          </div>

                          <div className="text-center">
                            <h3 className="truncate text-lg font-bold text-tx-heading">{selectedSong.title}</h3>
                            <p className="truncate text-sm text-violet-300/70">
                              {selectedSong.artists.length > 0 ? selectedSong.artists.join(" • ") : selectedSong.artist}
                            </p>
                          </div>

                          <dl className="space-y-2 rounded-xl border border-violet-500/15 bg-violet-950/30 p-4 text-sm">
                            <PreviewRow label="Movie" value={selectedMovie.name} />
                            <PreviewRow label="Duration" value={formatDuration(selectedSong.duration)} />
                            <PreviewRow label="Genre" value={selectedSong.genre} />
                            <PreviewRow label="Language" value={selectedSong.language} />
                            <PreviewRow label="Order" value={displayOrder === "" ? "Auto" : String(displayOrder)} />
                            <PreviewRow label="Status" value={publishStatus === "published" ? "Published" : "Draft"} />
                            <PreviewRow label="Featured" value={featured ? "Yes" : "No"} />
                          </dl>

                          <div className="flex flex-wrap gap-1.5">
                            <AvailabilityPill ok label="Existing Song" />
                            <AvailabilityPill ok={selectedSong.has_audio} label="Audio Connected" />
                            <AvailabilityPill ok={selectedSong.has_cover} label="Cover Connected" />
                          </div>

                          <Button
                            type="button"
                            onClick={handleLinkExistingSong}
                            disabled={isLinking || songAlreadyInMovie}
                            className="w-full bg-gradient-to-r from-fuchsia-500 to-rose-500 hover:from-fuchsia-600 hover:to-rose-600 text-tx-primary"
                          >
                            {isLinking ? (
                              <>
                                <Loader2 className="mr-2 size-4 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="mr-2 size-4" />
                                Save Movie Song
                              </>
                            )}
                          </Button>
                        </div>
                      ) : (
                        <div className="py-8 text-center">
                          <Music2 className="mx-auto mb-3 size-10 text-violet-500/40" />
                          <p className="text-sm text-violet-300/60">
                            {!selectedSong
                              ? "Select a song to preview the movie song."
                              : "Select a movie to continue."}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-violet-500/20 bg-violet-950/20 p-6">
                      <h3 className="mb-2 text-sm font-semibold text-tx-heading">Can&apos;t find your song?</h3>
                      <p className="mb-4 text-xs text-violet-300/60">
                        If the song doesn&apos;t exist in TuneX yet, create it once — then reuse it everywhere.
                      </p>
                      <Button type="button" variant="outline" onClick={() => setMode("new")} className="w-full border-violet-500/30 bg-violet-950/40 text-violet-200">
                        <Upload className="mr-2 size-4" />
                        Create New Song
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* ================= CREATE NEW SONG FLOW (existing form) ================= */}
        {mode === "new" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {errors.submit && (
              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="size-5 text-cyan-400" />
                  <p className="text-sm text-cyan-300">{errors.submit}</p>
                </div>
              </div>
            )}

            {/* Track Identity */}
            <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-500">
                  <Disc3 className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">Track Identity</h2>
                  <p className="text-xs text-violet-300/70">Basic track details and movie association</p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="movie-name" className="text-violet-200/90">Movie Name *</Label>
                    <div className="relative">
                    <Input
                      id="movie-name"
                      value={movieNameInput}
                      onChange={(e) => {
                        setMovieNameInput(e.target.value);
                        setHasUnsavedChanges(true);
                      }}
                      onFocus={() => {
                        setMovieNameInputFocused(true);
                        if (movieSuggestions.length > 0) setShowMovieSuggestions(true);
                      }}
                      placeholder="Search or type movie name..."
                      className={`bg-violet-950/40 border text-tx-primary placeholder:text-violet-300/50 ${
                        errors.movie_name ? "border-cyan-500/50" : "border-violet-500/20"
                      } focus:border-cyan-500/50`}
                    />
                    {errors.movie_name && <p className="text-xs text-cyan-400 mt-1">{errors.movie_name}</p>}
                    {showMovieSuggestions && movieNameInputFocused && movieSuggestions.length > 0 && (
                      <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-violet-500/20 bg-[#111A32]">
                        {movieSuggestions.map((name) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setMovieNameInput(name);
                              setShowMovieSuggestions(false);
                              setMovieNameInputFocused(false);
                              setHasUnsavedChanges(true);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-violet-200 hover:bg-violet-950/40"
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title" className="text-violet-200/90">Song Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="Enter song title"
                    className={`bg-violet-950/40 border text-tx-primary placeholder:text-violet-300/50 ${
                      errors.title ? "border-cyan-500/50" : "border-violet-500/20"
                    } focus:border-cyan-500/50`}
                  />
                  {errors.title && <p className="text-xs text-cyan-400">{errors.title}</p>}
                </div>

                <div className="space-y-2">
                  <Label className="text-violet-200/90">Artists *</Label>
                  <MultiArtistSelector
                    value={artistIds}
                    onValueChange={(ids, names) => {
                      setArtistIds(ids);
                      setArtistNames(names);
                      setFormData((prev) => ({ ...prev, artist: names.join(", ") }));
                      setHasUnsavedChanges(true);
                    }}
                    required
                    placeholder="Search and select artists..."
                    error={errors.artist}
                  />
                  {errors.artist && <p className="text-xs text-cyan-400">{errors.artist}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-artist" className="text-violet-200/90">Add Artist Manually</Label>
                  <div className="flex gap-2">
                    <Input
                      id="manual-artist"
                      value={manualArtistInput}
                      onChange={(e) => setManualArtistInput(e.target.value)}
                      placeholder="Type artist name..."
                      className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const name = manualArtistInput.trim();
                          if (name && !manualArtists.includes(name)) {
                            setManualArtists((prev) => [...prev, name]);
                            setManualArtistInput("");
                            setHasUnsavedChanges(true);
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      onClick={() => {
                        const name = manualArtistInput.trim();
                        if (name && !manualArtists.includes(name)) {
                          setManualArtists((prev) => [...prev, name]);
                          setManualArtistInput("");
                          setHasUnsavedChanges(true);
                        }
                      }}
                      className="bg-gradient-to-r from-fuchsia-500 to-rose-500 hover:from-fuchsia-600 hover:to-rose-600 text-tx-primary"
                    >
                      Add
                    </Button>
                  </div>
                  {manualArtists.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {manualArtists.map((name) => (
                        <span key={name} className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300">
                          {name}
                          <button type="button" onClick={() => setManualArtists((prev) => prev.filter((n) => n !== name))} className="text-cyan-300/70 hover:text-cyan-100">
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="album" className="text-violet-200/90">Album</Label>
                    <Input
                      id="album"
                      value={formData.album}
                      onChange={(e) => updateField("album", e.target.value)}
                      placeholder="Album name"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="trackNumber" className="text-violet-200/90">Track Number</Label>
                    <Input
                      id="trackNumber"
                      type="number"
                      value={formData.trackNumber || ""}
                      onChange={(e) => updateField("trackNumber", parseInt(e.target.value) || 0)}
                      placeholder="Track #"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="genre" className="text-cyan-400">Genre *</Label>
                    <Select
                      value={formData.genre}
                      onValueChange={(value) => {
                        updateField("genre", value);
                        if (value !== "Other") setCustomGenre("");
                      }}
                    >
                      <SelectTrigger className={`bg-violet-950/40 border text-tx-metadata ${errors.genre ? "border-cyan-500/50" : "border-violet-500/20"}`}>
                        <SelectValue placeholder="Select genre" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata max-h-60">
                        {GENRES.map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {formData.genre === "Other" && (
                      <div className="mt-2">
                        <Input
                          type="text"
                          value={customGenre}
                          onChange={(e) => { setCustomGenre(e.target.value); setHasUnsavedChanges(true); }}
                          placeholder="Type your genre..."
                          className={`bg-violet-950/40 border text-tx-metadata ${errors.genre ? "border-cyan-500/50" : "border-violet-500/20"}`}
                        />
                      </div>
                    )}
                    {errors.genre && <p className="text-xs text-cyan-400">{errors.genre}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language" className="text-violet-200/90">Language *</Label>
                    <Select value={formData.language} onValueChange={(value) => updateField("language", value)}>
                      <SelectTrigger className={`bg-violet-950/40 border text-tx-metadata ${errors.language ? "border-cyan-500/50" : "border-violet-500/20"}`}>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l} value={l}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.language && <p className="text-xs text-cyan-400">{errors.language}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="releaseDate" className="text-violet-200/90">Release Date</Label>
                  <Input
                    id="releaseDate"
                    type="date"
                    value={formData.releaseDate}
                    onChange={(e) => updateField("releaseDate", e.target.value)}
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-violet-200/90">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Enter description or notes..."
                    rows={3}
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mood" className="text-violet-200/90">Mood (Optional)</Label>
                  <Input
                    id="mood"
                    value={formData.mood}
                    onChange={(e) => updateField("mood", e.target.value)}
                    placeholder="e.g., Romantic, Upbeat, Melancholy"
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="flex items-center gap-2">
                    <Switch id="explicit" checked={formData.explicit} onCheckedChange={(checked) => updateField("explicit", checked)} />
                    <Label htmlFor="explicit" className="text-violet-200/90 cursor-pointer">Explicit Content</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch id="featured" checked={formData.featured} onCheckedChange={(checked) => updateField("featured", checked)} />
                    <Label htmlFor="featured" className="text-violet-200/90 cursor-pointer">Featured</Label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-violet-200/90">Track Credits</Label>
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="featured_artists" className="text-xs text-violet-300/70">Featured Artists</Label>
                      <Input id="featured_artists" value={formData.featured_artists} onChange={(e) => updateField("featured_artists", e.target.value)} placeholder="e.g., Arijit Singh, Shreya Ghoshal" className="bg-violet-950/40 border-violet-500/20 text-tx-primary" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="composer" className="text-xs text-violet-300/70">Composer</Label>
                        <Input id="composer" value={formData.composer} onChange={(e) => updateField("composer", e.target.value)} placeholder="e.g., A.R. Rahman" className="bg-violet-950/40 border-violet-500/20 text-tx-primary" />
                      </div>
                      <div>
                        <Label htmlFor="lyricist" className="text-xs text-violet-300/70">Lyricist</Label>
                        <Input id="lyricist" value={formData.lyricist} onChange={(e) => updateField("lyricist", e.target.value)} placeholder="e.g., Gulzar, Javed Akhtar" className="bg-violet-950/40 border-violet-500/20 text-tx-primary" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audio Studio */}
                <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                      <Music2 className="size-5 text-tx-secondary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-tx-heading">Audio Studio</h2>
                      <p className="text-xs text-violet-300/70">Upload or link your audio file</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Button type="button" variant={audioSource === "upload" ? "default" : "outline"} size="sm" onClick={() => { setAudioSource("upload"); setHasUnsavedChanges(true); }} className={audioSource === "upload" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>
                        Upload
                      </Button>
                      <Button type="button" variant={audioSource === "url" ? "default" : "outline"} size="sm" onClick={() => { setAudioSource("url"); setHasUnsavedChanges(true); }} className={audioSource === "url" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>
                        URL
                      </Button>
                    </div>

                    {audioSource === "upload" ? (
                      <div className="border-2 border-dashed border-violet-500/20 rounded-xl p-6 text-center cursor-pointer hover:border-fuchsia-500/50 transition-all" onClick={() => document.getElementById("audio-upload")?.click()}>
                        <input id="audio-upload" type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileSelect("audio", e.target.files?.[0] || null)} />
                        <Upload className="size-8 text-violet-300/70 mx-auto mb-3" />
                        <p className="text-sm text-violet-200/90">Click to upload audio</p>
                        <p className="text-xs text-violet-300/70 mt-1">MP3, WAV, FLAC, OGG, AAC, M4A (Max 50MB)</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <Input
                          value={formData.audioUrl}
                          onChange={(e) => updateField("audioUrl", e.target.value)}
                          placeholder="https://example.com/song.mp3"
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        />
                      </div>
                    )}

                    {audioFile && audioSource === "upload" && (
                      <div className="p-3 rounded-xl bg-violet-950/40 border border-violet-500/20">
                        <p className="truncate text-sm text-tx-metadata">{audioFile.name}</p>
                        <p className="text-xs text-violet-300/70">{(audioFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        <audio controls src={audioPreviewUrl || ""} className="w-full mt-2" style={{ filter: "invert(1) hue-rotate(180deg)" }} />
                        {audioDuration && <p className="text-xs text-cyan-400 mt-1">Duration: {formatDuration(audioDuration)}</p>}
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeFile("audio")} className="mt-2 text-xs">Remove</Button>
                      </div>
                    )}
                    {audioSource === "url" && formData.audioUrl && (
                      <AudioIntelligence src={formData.audioUrl} onDurationDetected={setAudioDuration} />
                    )}
                  </div>
                </div>

                {/* Cover & Video */}
                <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                      <ImageIcon className="size-5 text-tx-secondary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-tx-heading">Artwork & Video</h2>
                      <p className="text-xs text-violet-300/70">Cover image and optional music video</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <span className="text-xs text-violet-300/70 self-center">Cover:</span>
                      <Button type="button" variant={coverSource === "upload" ? "default" : "outline"} size="sm" onClick={() => setCoverSource("upload")} className={coverSource === "upload" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>Upload</Button>
                      <Button type="button" variant={coverSource === "url" ? "default" : "outline"} size="sm" onClick={() => setCoverSource("url")} className={coverSource === "url" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>URL</Button>
                    </div>

                    {coverSource === "upload" ? (
                      <MediaCenter
                        label="Cover Image *"
                        variant="image"
                        value={coverFile ? { file: coverFile, previewUrl: coverPreviewUrl || "", url: "", urlStatus: "idle", urlMessage: "", urlDuration: null, validationError: null } : createEmptyMediaState()}
                        onChange={(state) => {
                          if (state.file) {
                            handleFileSelect("cover", state.file);
                          } else if (state.url && state.urlStatus === "ready") {
                            setCoverSource("url");
                            updateField("coverUrl", state.url);
                          }
                        }}
                        onReady={(src) => { setCoverSource("url"); updateField("coverUrl", src); }}
                        required={true}
                      />
                    ) : (
                      <Input
                        value={formData.coverUrl}
                        onChange={(e) => updateField("coverUrl", e.target.value)}
                        placeholder="https://example.com/cover.jpg"
                        className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                      />
                    )}

                    <div className="flex gap-2 mt-4">
                      <span className="text-xs text-violet-300/70 self-center">Video:</span>
                      <Button type="button" variant={videoSource === "upload" ? "default" : "outline"} size="sm" onClick={() => setVideoSource("upload")} className={videoSource === "upload" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>Upload</Button>
                      <Button type="button" variant={videoSource === "url" ? "default" : "outline"} size="sm" onClick={() => setVideoSource("url")} className={videoSource === "url" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>URL</Button>
                    </div>

                    {videoSource === "upload" ? (
                      <div className="border-2 border-dashed border-violet-500/20 rounded-xl p-6 text-center cursor-pointer hover:border-fuchsia-500/50 transition-all" onClick={() => document.getElementById("video-upload")?.click()}>
                        <input id="video-upload" type="file" accept="video/*" className="hidden" onChange={(e) => handleFileSelect("video", e.target.files?.[0] || null)} />
                        <Video className="size-8 text-violet-300/70 mx-auto mb-3" />
                        <p className="text-sm text-violet-200/90">Click to upload video</p>
                        <p className="text-xs text-violet-300/70 mt-1">MP4, WEBM, OGG, MOV (Max 500MB)</p>
                      </div>
                    ) : (
                      <Input value={formData.videoUrl} onChange={(e) => updateField("videoUrl", e.target.value)} placeholder="https://example.com/video.mp4" className="bg-violet-950/40 border-violet-500/20 text-tx-primary" />
                    )}

                    {videoFile && videoSource === "upload" && (
                      <div className="p-3 rounded-xl bg-violet-950/40 border border-violet-500/20">
                        <video controls src={videoPreviewUrl || ""} className="w-full rounded-lg" />
                        <p className="text-xs text-violet-300/70 mt-1 truncate">{videoFile.name}</p>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeFile("video")} className="mt-2 text-xs">Remove</Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Lyrics */}
                <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                      <Mic2 className="size-5 text-tx-primary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-tx-heading">Lyrics</h2>
                      <p className="text-xs text-violet-300/70">Add lyrics with optional timestamps</p>
                    </div>
                  </div>
                  <LyricsEditor
                    value={formData.lyrics}
                    onChange={(value) => updateField("lyrics", value)}
                    placeholder="Write or paste lyrics here..."
                    maxLength={10000}
                  />
                </div>

                {/* Advanced Settings */}
                <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
                  <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} className="mb-4 flex w-full items-center gap-3 text-left">
                    <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                      <Settings className="size-5 text-tx-secondary" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-lg font-semibold text-tx-heading">Advanced Settings</h2>
                      <p className="text-xs text-violet-300/70">Visibility and publishing options</p>
                    </div>
                    <RefreshCw className={`size-4 text-violet-300/70 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
                  </button>

                  <AnimatePresence>
                    {showAdvanced && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="visibility" className="text-violet-200/90">Visibility</Label>
                          <Select value={formData.visibility} onValueChange={(value) => updateField("visibility", value as "public" | "private" | "unlisted")}>
                            <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-[#111A32] border-violet-500/20">
                              <SelectItem value="public" className="text-tx-primary">Public</SelectItem>
                              <SelectItem value="unlisted" className="text-tx-primary">Unlisted</SelectItem>
                              <SelectItem value="private" className="text-tx-primary">Private</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Appearance Studio */}
            <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                   <Settings className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">Visual Theme Studio</h2>
                  <p className="text-xs text-violet-300/70">Customize the visual appearance of this track</p>
                </div>
              </div>

              <ColorLab
                draft={appearanceDraft}
                onUpdateToken={updateToken}
                onUpdateGradient={updateGradient}
                onUpdateBlend={updateBlend}
                onUpdateHarmony={updateHarmony}
                onReset={resetAppearance}
                onApplyPreset={applyPreset}
              />
            </div>
          </div>

          {/* Right Column - Live Preview & Tools */}
          <div className="space-y-6">
            <PublishChecklist items={checklistItems} title="Publishing Checklist" />

            <div className="w-full max-w-full overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-tx-heading">Live Preview</h2>
                <div className="w-full overflow-x-auto sm:w-auto scrollbar-thin scrollbar-track-violet-950/30 scrollbar-thumb-fuchsia-500/20 hover:scrollbar-thumb-fuchsia-500/30">
                  <div className="inline-flex gap-1.5 p-1.5 bg-violet-950/10 rounded-xl border border-violet-500/20">
                    {PREVIEW_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPreviewMode(mode)}
                        className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                          previewMode === mode
                            ? "bg-gradient-to-r from-fuchsia-500 to-rose-500 text-tx-metadata shadow-lg shadow-fuchsia-500/20"
                            : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-500/10"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full overflow-hidden rounded-xl border border-violet-500/10 bg-violet-950/20">
                <LivePreview
                  mode={previewMode}
                  draft={appearanceDraft}
                  title={formData.title || "Song Title"}
                   subtitle={[...new Set([...artistNames, ...(formData.artist ? [formData.artist] : []), ...manualArtists])].join(", ") || "Artist Name"}
                  album={formData.album || undefined}
                  genre={displayGenre || undefined}
                  coverUrl={coverSource === "url" ? formData.coverUrl : coverPreviewUrl || undefined}
                  isExplicit={formData.explicit}
                  visibility={formData.visibility}
                  duration={audioDuration || undefined}
                />
              </div>
            </div>
          </div>
        </div>
        )}
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small presentational helpers for the existing-song flow                    */
/* -------------------------------------------------------------------------- */

function AvailabilityPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
        ok
          ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          : "border border-violet-500/20 bg-violet-500/10 text-violet-300/50"
      }`}
    >
      {ok ? <CheckCircle2 className="size-2.5" /> : <X className="size-2.5" />}
      {label}
    </span>
  );
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-violet-500/15 bg-violet-950/30 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-violet-300/50">{label}</p>
      <p className="truncate text-sm font-medium text-tx-primary">{value}</p>
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-xs text-violet-300/60">{label}</dt>
      <dd className="truncate text-sm font-medium text-tx-primary">{value}</dd>
    </div>
  );
}
