"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Upload,
  Loader2,
  Music2,
  ImageIcon,
  Video,
  Save,
  Sparkles,
  AlertCircle,
  Disc3,
  History,
  FileText,
  X,
  Settings,
  Link2,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";

import { MultiArtistSelector } from "@/components/admin/MultiArtistSelector";
import { LyricsEditor } from "@/components/admin/lyrics";
import {
  getMovieSongById,
  updateMovieSongForm,
  getUniqueMovieNames,
} from "@/app/admin/actions/movies";
import {
  useStudioDraft,
  ColorLab,
  LivePreview,
  PREVIEW_MODES,
  appearanceDraftToTuneXTheme,
} from "@/components/studio";
import { formatDuration } from "@/lib/utils";

import {
  getActivityLogForSong,
  type ActivityLogEntry,
} from "@/app/admin/actions/activity-log";
import {
  MediaCenter,
  AudioIntelligence,
  PublishChecklist,
  ActivityTimeline,
  createEmptyMediaState,
} from "@/components/admin/studio";
import { StudioShell, StudioSection } from "@/components/admin/studio";

const GENRES = [
  "Pop",
  "Rock",
  "Hip Hop",
  "Rap",
  "R&B",
  "Soul",
  "Jazz",
  "Blues",
  "Classical",
  "Country",
  "Folk",
  "Indie",
  "Alternative",
  "Metal",
  "Punk",
  "Reggae",
  "Ska",
  "Gospel",
  "Latin",
  "Electronic",
  "EDM",
  "House",
  "Deep House",
  "Tech House",
  "Progressive House",
  "Techno",
  "Trance",
  "Dubstep",
  "Drum & Bass",
  "Hardstyle",
  "Chillout",
  "Synthwave",
  "Vaporwave",
  "Electropop",
  "Dancehall",
  "Reggaeton",
  "Bachata",
  "Cumbia",
  "Afrobeats",
  "Amapiano",
  "Highlife",
  "Mandopop",
  "Cantopop",
  "Bhangra",
  "Ghazal",
  "Qawwali",
  "Bhajan",
  "Rabindra",
  "Sangeet",
  "Bollywood",
  "Hindi",
  "Punjabi",
  "Bengali",
  "Tamil",
  "Telugu",
  "English",
  "Lo-fi",
  "Devotional",
  "Cinematic",
  "Other",
];

const LANGUAGES = [
  "English",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Chinese",
  "Japanese",
  "Korean",
  "Arabic",
  "Russian",
  "Turkish",
  "Punjabi",
  "Bengali",
  "Other",
];

export default function EditMovieSongPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const movieId = params.movieId as string;
  const songId = params.songId as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customGenre, setCustomGenre] = useState("");
  const [previewMode, setPreviewMode] =
    useState<(typeof PREVIEW_MODES)[number]>("Card");

  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [duplicates, setDuplicates] = useState<
    Array<{ id: string; title: string; artist: string; similarity: number }>
  >([]);
  const [_isCheckingDuplicates, _setIsCheckingDuplicates] = useState(false);
  const [showMovieSuggestions, setShowMovieSuggestions] = useState(false);
  const [movieSuggestions, setMovieSuggestions] = useState<string[]>([]);
  const [_isLoadingSuggestions, _setIsLoadingSuggestions] = useState(false);
  const [activityData, setActivityData] = useState<ActivityLogEntry[]>([]);

  const [movieNameInput, setMovieNameInput] = useState("");
  const [showCustomGenre, setShowCustomGenre] = useState(false);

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
    status: "active" as
      "active" | "inactive" | "draft" | "pending" | "approved" | "rejected",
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
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [removeCoverExisting, setRemoveCoverExisting] = useState(false);
  const [removeAudioExisting, setRemoveAudioExisting] = useState(false);
  const [removeVideoExisting, setRemoveVideoExisting] = useState(false);

  const [audioSource, setAudioSource] = useState<"upload" | "url">("upload");
  const [coverSource, setCoverSource] = useState<"upload" | "url">("upload");
  const [videoSource, setVideoSource] = useState<"upload" | "url">("upload");

  const audioPreviewRef = useRef<HTMLAudioElement>(null);

  const {
    draft: appearanceDraft,
    updateToken,
    updateGradient,
    updateBlend,
    updateHarmony,
    reset: resetAppearance,
    applyPreset,
  } = useStudioDraft(undefined);

  useEffect(() => {
    if (!songId) return;

    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      try {
        const songResult = await getMovieSongById(songId);
        if (songResult.success && songResult.data && !cancelled) {
          const song = songResult.data;
          setFormData({
            title: song.title || "",
            artist: song.artist || "",
            artist_id: song.artist_id || "",
            album: song.album || "",
            genre: song.genre || "Other",
            language: song.language || "English",
            mood: song.mood || "",
            lyrics: song.lyrics || "",
            lyrics_type: song.lyrics_type || "plain",
            description: song.description || "",
            featured_artists: song.featured_artists || "",
            composer: "",
            lyricist: "",
            releaseDate: song.release_date || "",
            trackNumber: song.display_order || 0,
            duration: song.duration || 0,
            explicit: Boolean(song.explicit),
            featured: song.featured || false,
            published: song.published ?? true,
            status: song.status || "active",
            visibility:
              (song.visibility as "public" | "private" | "unlisted") ||
              "public",
            audioUrl: song.audio_url || "",
            coverUrl: song.cover_url || song.thumbnail || "",
            videoUrl: song.video_url || "",
            externalUrl: "",
            promotionalArtworkUrl: "",
          });
          setMovieNameInput(song.movie_name || "");
          
          // Load artist relationships
          if (song.artist_ids && song.artist_ids.length > 0) {
            setArtistIds(song.artist_ids);
          }
          if (song.artists && song.artists.length > 0) {
            const loadedNames = song.artists.map((a) => a.name).filter((n): n is string => Boolean(n));
            setArtistNames(loadedNames.length > 0 ? loadedNames : [song.artist || ""]);
          } else if (song.artist) {
            setArtistNames([song.artist]);
          }
          
          // Set cover preview
          if (song.cover_url || song.thumbnail) {
            setCoverPreviewUrl(song.cover_url || song.thumbnail || null);
          }
          
          // Set audio preview
          if (song.audio_url) {
            setAudioPreviewUrl(song.audio_url);
          }
          
          // Set video preview
          if (song.video_url) {
            setVideoPreviewUrl(song.video_url);
          }
          
          if (song.genre === "Other") {
            setShowCustomGenre(true);
          }
        }

        const activityResult = await getActivityLogForSong(songId);
        if (!cancelled) {
          setActivityData(activityResult);
        }
      } catch {
        if (!cancelled) {
          toast({
            title: "Error",
            description: "Failed to load track data",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [songId, toast]);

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

  // Movie name suggestions
  useEffect(() => {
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
        setMovieSuggestions(suggestions.slice(0, 10));
        setShowMovieSuggestions(true);
      } catch {
        setMovieSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [movieNameInput]);

  // Duplicate detection
  useEffect(() => {
    if (!formData.title.trim() || artistNames.length === 0) {
      queueMicrotask(() => setDuplicates([]));
      return;
    }

    const timer = setTimeout(async () => {
      _setIsCheckingDuplicates(true);
      try {
        const params_ = new URLSearchParams({
          title: formData.title.trim(),
          artist: artistNames[0],
        });
        const res = await fetch(
          `/api/admin/songs/duplicate-check?${params_.toString()}`,
        );
        if (res.ok) {
          const data = await res.json();
          setDuplicates(data.matches || []);
        }
      } catch {
        // Silently fail
      } finally {
        _setIsCheckingDuplicates(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.title, artistNames]);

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

  const handleFileSelect = (
    field: "audio" | "cover" | "video",
    file: File | null,
  ) => {
    if (!file) return;

    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });

    if (field === "audio") {
      if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      setAudioFile(file);
      setAudioDuration(null);
      setRemoveAudioExisting(true);
      const previewUrl = URL.createObjectURL(file);
      setAudioPreviewUrl(previewUrl);
      updateField("audioUrl", "");
    } else if (field === "cover") {
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverFile(file);
      setRemoveCoverExisting(true);
      const previewUrl = URL.createObjectURL(file);
      setCoverPreviewUrl(previewUrl);
      updateField("coverUrl", "");
    } else if (field === "video") {
      if (videoPreviewUrl && videoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      setVideoFile(file);
      setRemoveVideoExisting(true);
      const previewUrl = URL.createObjectURL(file);
      setVideoPreviewUrl(previewUrl);
      updateField("videoUrl", "");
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
      setRemoveAudioExisting(true);
    } else if (field === "cover") {
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverFile(null);
      setCoverPreviewUrl(null);
      setRemoveCoverExisting(true);
    } else if (field === "video") {
      if (videoPreviewUrl && videoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      setVideoFile(null);
      setVideoPreviewUrl(null);
      setRemoveVideoExisting(true);
    }
  };

  const validateForm = (forPublish: boolean = false): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = "Song title is required";
    if (
      artistIds.length === 0 &&
      manualArtists.length === 0 &&
      !formData.artist.trim()
    ) {
      newErrors.artist = "At least one artist is required";
    }
    if (!formData.genre) {
      newErrors.genre = "Genre is required";
    } else if (formData.genre === "Other" && !customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }
    if (!formData.language) newErrors.language = "Language is required";
    if (!movieNameInput.trim()) newErrors.movie_name = "Movie name is required";

    const hasAudio =
      audioSource === "upload"
        ? audioFile !== null
        : formData.audioUrl.trim().length > 0;
    const hasCover =
      coverSource === "upload"
        ? coverFile !== null
        : formData.coverUrl.trim().length > 0;
    if (forPublish && !hasAudio)
      newErrors.audio = "Audio is required for publishing";
    if (forPublish && !hasCover)
      newErrors.cover = "Cover image is required for publishing";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const displayGenre = useMemo(() => {
    if (formData.genre === "Other" && customGenre.trim())
      return customGenre.trim();
    return formData.genre;
  }, [formData.genre, customGenre]);

  const handleSubmit = async (e: React.FormEvent, isDraft: boolean = false) => {
    e.preventDefault();
    if (!validateForm(!isDraft)) return;

    if (isDraft) {
      setIsSubmitting(true);
    } else {
      setIsSubmitting(true);
    }

    try {
      const fd = new FormData();
      fd.append("title", formData.title.trim());
      fd.append(
        "artist",
        artistNames.length > 0 ? artistNames.join(", ") : formData.artist,
      );
      if (artistIds.length > 0)
        fd.append("artist_ids", JSON.stringify(artistIds));
      if (manualArtists.length > 0)
        fd.append("manual_artists", JSON.stringify(manualArtists));
      if (artistIds.length > 0) fd.append("artist_id", artistIds[0]);
      if (formData.album.trim()) fd.append("album", formData.album.trim());
      fd.append("movie_name", movieNameInput.trim());
      fd.append(
        "genre",
        formData.genre === "Other" ? customGenre.trim() : formData.genre,
      );
      fd.append("language", formData.language || "Unknown");
      fd.append("mood", formData.mood || "");
      if (formData.description.trim())
        fd.append("description", formData.description.trim());
      fd.append("featured_artists", formData.featured_artists || "");
      fd.append("composer", formData.composer || "");
      fd.append("lyricist", formData.lyricist || "");
      if (formData.releaseDate) fd.append("releaseDate", formData.releaseDate);
      fd.append("trackNumber", String(formData.trackNumber || 0));
      fd.append("duration", String(audioDuration || formData.duration || 0));
      fd.append("explicit", String(formData.explicit));
      fd.append("featured", String(formData.featured));
      fd.append("published", isDraft ? "false" : String(formData.published));
      fd.append("status", isDraft ? "draft" : formData.status);
      fd.append("visibility", formData.visibility);
      if (formData.lyrics.trim()) fd.append("lyrics", formData.lyrics.trim());
      fd.append("lyrics_type", formData.lyrics_type);

      if (removeAudioExisting) fd.append("removeAudio", "true");
      if (removeCoverExisting) fd.append("removeCover", "true");
      if (removeVideoExisting) fd.append("removeVideo", "true");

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
        fd.append(
          "custom_theme",
          JSON.stringify(appearanceDraftToTuneXTheme(appearanceDraft)),
        );
      }

      const result = await updateMovieSongForm(songId, fd);

      if (!result.success) {
        throw new Error(result.error || "Failed to update movie song");
      }

      setHasUnsavedChanges(false);
      toast({
        title: isDraft ? "Draft Saved!" : "Song Updated!",
        description: isDraft
          ? "The movie song draft has been saved."
          : `"${formData.title}" has been updated.`,
      });

      if (!isDraft) {
        setTimeout(() => router.push(`/admin/movie-songs/${movieId}`), 1500);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: isDraft ? "Save Failed" : "Update Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (
      hasUnsavedChanges &&
      !confirm("You have unsaved changes. Are you sure you want to cancel?")
    )
      return;
    router.push(`/admin/movie-songs/${movieId}`);
  };

  const checklistItems = [
    {
      id: "title",
      label: "Song Title",
      completed: formData.title.trim().length > 0,
      required: true,
    },
    {
      id: "artists",
      label: "Artist",
      completed: artistIds.length > 0 || manualArtists.length > 0,
      required: true,
    },
    {
      id: "movie_name",
      label: "Movie Name",
      completed: movieNameInput.trim().length > 0,
      required: true,
    },
    {
      id: "genre",
      label: "Genre",
      completed:
        formData.genre.length > 0 &&
        (formData.genre !== "Other" || customGenre.trim().length > 0),
      required: true,
    },
    {
      id: "language",
      label: "Language",
      completed: formData.language.length > 0,
      required: true,
    },
    {
      id: "audio",
      label: "Audio",
      completed:
        audioSource === "upload"
          ? audioFile !== null
          : formData.audioUrl.trim().length > 0,
      required: true,
    },
    {
      id: "cover",
      label: "Cover Image",
      completed:
        coverSource === "upload"
          ? coverFile !== null
          : formData.coverUrl.trim().length > 0,
      required: true,
    },
  ];

  const isFormComplete = checklistItems
    .filter((i) => i.required)
    .every((i) => i.completed);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#111A32] via-[#0d0d2b] to-[#111A32]">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-fuchsia-500/30 blur-xl opacity-50 animate-pulse" />
          <Loader2 className="size-8 animate-spin text-fuchsia-400" />
        </div>
      </div>
    );
  }

  return (
    <>
    {/* Linked Song reference — the movie song points at this original song */}
    <div className="sticky top-0 z-40 border-b border-violet-500/20 bg-[#111A32]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/10">
            <Link2 className="size-4 text-fuchsia-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-400/80">Linked Song</p>
            <p className="truncate text-sm font-medium text-tx-primary">
              {formData.title || "Untitled"}
              <span className="ml-2 text-xs font-normal text-violet-300/60">
                — media, artists and lyrics are shared with the original song
              </span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/songs/${songId}/edit`)}
            className="border-violet-500/30 bg-violet-950/40 text-violet-200"
          >
            <ExternalLink className="mr-2 size-3.5" />
            View / Edit Original Song
          </Button>
        </div>
      </div>
    </div>
    <StudioShell
      title="TuneX Movie Song Studio"
      subtitle="Edit track for movie soundtrack"
      mode="edit"
      onCancel={handleCancel}
      isSaving={isSubmitting}
      hasUnsavedChanges={hasUnsavedChanges}
      sidebar={
        <>
          <StudioSection
            title="Publishing Checklist"
            icon={<Sparkles className="size-5 text-cyan-400" />}
          >
            <PublishChecklist items={checklistItems} />
          </StudioSection>

          <StudioSection
            title="Live Preview"
            description="Preview how this track will appear"
            icon={<Music2 className="size-5 text-fuchsia-400" />}
          >
            <div className="mb-3 flex gap-1.5 overflow-x-auto p-1.5 bg-violet-950/10 rounded-xl border border-violet-500/20">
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
            <div className="overflow-hidden rounded-xl border border-violet-500/10 bg-violet-950/20">
              <LivePreview
                mode={previewMode}
                draft={appearanceDraft}
                title={formData.title || "Song Title"}
                subtitle={
                  artistNames.length > 0
                    ? artistNames.join(", ")
                    : formData.artist || "Artist Name"
                }
                album={formData.album || undefined}
                genre={displayGenre || undefined}
                coverUrl={
                  coverSource === "url"
                    ? formData.coverUrl
                    : coverPreviewUrl || undefined
                }
                isExplicit={formData.explicit}
                visibility={formData.visibility}
                duration={audioDuration || undefined}
              />
            </div>
          </StudioSection>

          <StudioSection
            title="Activity Log"
            icon={<History className="size-5 text-violet-400" />}
          >
            <ActivityTimeline activities={activityData} loading={isLoading} />
          </StudioSection>
        </>
      }
    >
      <audio ref={audioPreviewRef} className="hidden" preload="metadata" />

      <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6">
        {errors.submit && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="size-5 text-cyan-400" />
              <p className="text-sm text-cyan-300">{errors.submit}</p>
            </div>
          </div>
        )}

        {duplicates.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="size-5 text-amber-400" />
              <div>
                <p className="text-sm font-medium text-amber-200">
                  Possible duplicate detected
                </p>
                <p className="text-xs text-amber-300/70">
                  Similar to:{" "}
                  {duplicates
                    .map((d) => `${d.title} by ${d.artist}`)
                    .join(", ")}
                </p>
              </div>
            </div>
          </div>
        )}

        <StudioSection
          title="Track Identity"
          description="Basic track details and movie association"
          icon={<Disc3 className="size-5 text-tx-primary" />}
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="movie-name" className="text-violet-200/90">
                Movie Name *
              </Label>
              <div className="relative">
                <Input
                  id="movie-name"
                  value={movieNameInput}
                  onChange={(e) => {
                    setMovieNameInput(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  placeholder="Search or type movie name..."
                  className={`bg-violet-950/40 border text-tx-primary placeholder:text-violet-300/50 ${
                    errors.movie_name
                      ? "border-cyan-500/50"
                      : "border-violet-500/20"
                  } focus:border-cyan-500/50`}
                />
                {errors.movie_name && (
                  <p className="text-xs text-cyan-400 mt-1">
                    {errors.movie_name}
                  </p>
                )}
                {showMovieSuggestions && movieSuggestions.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-violet-500/20 bg-[#111A32]">
                    {movieSuggestions.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setMovieNameInput(name);
                          setShowMovieSuggestions(false);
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
              <Label htmlFor="title" className="text-violet-200/90">
                Song Title *
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Enter song title"
                className={`bg-violet-950/40 border text-tx-primary placeholder:text-violet-300/50 ${
                  errors.title ? "border-cyan-500/50" : "border-violet-500/20"
                } focus:border-cyan-500/50`}
              />
              {errors.title && (
                <p className="text-xs text-cyan-400">{errors.title}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-violet-200/90">Artists *</Label>
              <MultiArtistSelector
                value={artistIds}
                onValueChange={(ids, names) => {
                  setArtistIds(ids);
                  setArtistNames(names);
                  updateField("artist", names.join(", "));
                }}
                required
                placeholder="Search and select artists..."
                error={errors.artist}
              />
              {errors.artist && (
                <p className="text-xs text-cyan-400">{errors.artist}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="manual-artist" className="text-violet-200/90">
                Add Artist Manually
              </Label>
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
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300"
                    >
                      {name}
                      <button
                        type="button"
                        onClick={() =>
                          setManualArtists((prev) =>
                            prev.filter((n) => n !== name),
                          )
                        }
                        className="text-cyan-300/70 hover:text-cyan-100"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="album" className="text-violet-200/90">
                  Album
                </Label>
                <Input
                  id="album"
                  value={formData.album}
                  onChange={(e) => updateField("album", e.target.value)}
                  placeholder="Album name"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trackNumber" className="text-violet-200/90">
                  Track Number
                </Label>
                <Input
                  id="trackNumber"
                  type="number"
                  value={formData.trackNumber || ""}
                  onChange={(e) =>
                    updateField("trackNumber", parseInt(e.target.value) || 0)
                  }
                  placeholder="Track #"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="genre" className="text-cyan-400">
                  Genre *
                </Label>
                <Select
                  value={formData.genre}
                  onValueChange={(value) => {
                    updateField("genre", value);
                    if (value === "Other") setShowCustomGenre(true);
                    else {
                      setShowCustomGenre(false);
                      setCustomGenre("");
                    }
                  }}
                >
                  <SelectTrigger
                    className={`bg-violet-950/40 border text-tx-metadata ${errors.genre ? "border-cyan-500/50" : "border-violet-500/20"}`}
                  >
                    <SelectValue placeholder="Select genre" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-metadata max-h-60">
                    {GENRES.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {showCustomGenre && (
                  <div className="mt-2">
                    <Input
                      type="text"
                      value={customGenre}
                      onChange={(e) => {
                        setCustomGenre(e.target.value);
                        setHasUnsavedChanges(true);
                      }}
                      placeholder="Type your genre..."
                      className="bg-violet-950/40 border text-tx-metadata"
                    />
                  </div>
                )}
                {errors.genre && (
                  <p className="text-xs text-cyan-400">{errors.genre}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="language" className="text-violet-200/90">
                  Language *
                </Label>
                <Select
                  value={formData.language}
                  onValueChange={(value) => updateField("language", value)}
                >
                  <SelectTrigger
                    className={`bg-violet-950/40 border text-tx-primary ${errors.language ? "border-cyan-500/50" : "border-violet-500/20"}`}
                  >
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.language && (
                  <p className="text-xs text-cyan-400">{errors.language}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="releaseDate" className="text-violet-200/90">
                Release Date
              </Label>
              <Input
                id="releaseDate"
                type="date"
                value={formData.releaseDate}
                onChange={(e) => updateField("releaseDate", e.target.value)}
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-violet-200/90">
                Description
              </Label>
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
              <Label htmlFor="mood" className="text-violet-200/90">
                Mood (Optional)
              </Label>
              <Input
                id="mood"
                value={formData.mood}
                onChange={(e) => updateField("mood", e.target.value)}
                placeholder="e.g., Romantic, Upbeat, Melancholy"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-violet-200/90">Track Credits</Label>
              <div className="space-y-3">
                <div>
                  <Label
                    htmlFor="featured_artists"
                    className="text-xs text-violet-300/70"
                  >
                    Featured Artists
                  </Label>
                  <Input
                    id="featured_artists"
                    value={formData.featured_artists}
                    onChange={(e) =>
                      updateField("featured_artists", e.target.value)
                    }
                    placeholder="e.g., Arijit Singh, Shreya Ghoshal"
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label
                      htmlFor="composer"
                      className="text-xs text-violet-300/70"
                    >
                      Composer
                    </Label>
                    <Input
                      id="composer"
                      value={formData.composer}
                      onChange={(e) => updateField("composer", e.target.value)}
                      placeholder="e.g., A.R. Rahman"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="lyricist"
                      className="text-xs text-violet-300/70"
                    >
                      Lyricist
                    </Label>
                    <Input
                      id="lyricist"
                      value={formData.lyricist}
                      onChange={(e) => updateField("lyricist", e.target.value)}
                      placeholder="e.g., Gulzar, Javed Akhtar"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <div className="flex items-center gap-2">
                <Switch
                  id="explicit"
                  checked={formData.explicit}
                  onCheckedChange={(checked) =>
                    updateField("explicit", checked)
                  }
                />
                <Label
                  htmlFor="explicit"
                  className="text-violet-200/90 cursor-pointer"
                >
                  Explicit Content
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="featured"
                  checked={formData.featured}
                  onCheckedChange={(checked) =>
                    updateField("featured", checked)
                  }
                />
                <Label
                  htmlFor="featured"
                  className="text-violet-200/90 cursor-pointer"
                >
                  Featured
                </Label>
              </div>
            </div>
          </div>
        </StudioSection>

        <StudioSection
          title="Audio Studio"
          description="Upload or link your audio file"
          icon={<Music2 className="size-5 text-tx-primary" />}
        >
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={audioSource === "upload" ? "default" : "outline"}
                size="sm"
                onClick={() => setAudioSource("upload")}
                className={
                  audioSource === "upload"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                Upload
              </Button>
              <Button
                type="button"
                variant={audioSource === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setAudioSource("url")}
                className={
                  audioSource === "url"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                URL
              </Button>
            </div>

            {audioSource === "upload" ? (
              <div
                className="border-2 border-dashed border-violet-500/20 rounded-xl p-6 text-center cursor-pointer hover:border-fuchsia-500/50 transition-all"
                onClick={() =>
                  document.getElementById("audio-upload-edit")?.click()
                }
              >
                <input
                  id="audio-upload-edit"
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileSelect("audio", e.target.files?.[0] || null)
                  }
                />
                <Upload className="size-8 text-violet-300/70 mx-auto mb-3" />
                <p className="text-sm text-violet-200/90">
                  Click to upload audio
                </p>
                <p className="text-xs text-violet-300/70 mt-1">
                  MP3, WAV, FLAC, OGG, AAC, M4A (Max 50MB)
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <Input
                  value={formData.audioUrl}
                  onChange={(e) => {
                    updateField("audioUrl", e.target.value);
                    setRemoveAudioExisting(false);
                  }}
                  placeholder="https://example.com/song.mp3"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                />
              </div>
            )}

            {audioFile && audioSource === "upload" && (
              <div className="p-3 rounded-xl bg-violet-950/40 border border-violet-500/20">
                <p className="truncate text-sm text-tx-primary">
                  {audioFile.name}
                </p>
                <p className="text-xs text-violet-300/70">
                  {(audioFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
                {audioPreviewUrl && (
                  <audio
                    controls
                    src={audioPreviewUrl}
                    className="w-full mt-2"
                    style={{ filter: "invert(1) hue-rotate(180deg)" }}
                  />
                )}
                {audioDuration && (
                  <p className="text-xs text-cyan-400 mt-1">
                    Duration: {formatDuration(audioDuration)}
                  </p>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile("audio")}
                  className="mt-2 text-xs"
                >
                  Remove
                </Button>
              </div>
            )}
            {audioSource === "url" && formData.audioUrl && !audioFile && (
              <AudioIntelligence
                src={formData.audioUrl}
                onDurationDetected={setAudioDuration}
              />
            )}
          </div>
        </StudioSection>

        <StudioSection
          title="Artwork & Video"
          description="Cover image and optional music video"
          icon={<ImageIcon className="size-5 text-tx-primary" />}
        >
          <div className="space-y-4">
            <div className="flex gap-2">
              <span className="text-xs text-violet-300/70 self-center">
                Cover:
              </span>
              <Button
                type="button"
                variant={coverSource === "upload" ? "default" : "outline"}
                size="sm"
                onClick={() => setCoverSource("upload")}
                className={
                  coverSource === "upload"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                Upload
              </Button>
              <Button
                type="button"
                variant={coverSource === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setCoverSource("url")}
                className={
                  coverSource === "url"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                URL
              </Button>
            </div>

            {coverSource === "upload" ? (
              <div className="border border-violet-500/20 rounded-xl">
                <MediaCenter
                  label="Cover Image *"
                  variant="image"
                  value={createEmptyMediaState()}
                  onChange={(state) => {
                    if (state.file) handleFileSelect("cover", state.file);
                    else if (state.url && state.urlStatus === "ready") {
                      setCoverSource("url");
                      updateField("coverUrl", state.url);
                    }
                  }}
                  onReady={(src) => {
                    setCoverSource("url");
                    updateField("coverUrl", src);
                  }}
                  required={true}
                  maxSizeMB={10}
                />
              </div>
            ) : (
              <Input
                value={formData.coverUrl}
                onChange={(e) => updateField("coverUrl", e.target.value)}
                placeholder="https://example.com/cover.jpg"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            )}

            <div className="flex gap-2 mt-4">
              <span className="text-xs text-violet-300/70 self-center">
                Video:
              </span>
              <Button
                type="button"
                variant={videoSource === "upload" ? "default" : "outline"}
                size="sm"
                onClick={() => setVideoSource("upload")}
                className={
                  videoSource === "upload"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                Upload
              </Button>
              <Button
                type="button"
                variant={videoSource === "url" ? "default" : "outline"}
                size="sm"
                onClick={() => setVideoSource("url")}
                className={
                  videoSource === "url"
                    ? "bg-gradient-to-r from-fuchsia-500 to-rose-500"
                    : ""
                }
              >
                URL
              </Button>
            </div>

            {videoSource === "upload" ? (
              <div
                className="border-2 border-dashed border-violet-500/20 rounded-xl p-6 text-center cursor-pointer hover:border-fuchsia-500/50 transition-all"
                onClick={() =>
                  document.getElementById("video-upload-edit")?.click()
                }
              >
                <input
                  id="video-upload-edit"
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileSelect("video", e.target.files?.[0] || null)
                  }
                />
                <Video className="size-8 text-violet-300/70 mx-auto mb-3" />
                <p className="text-sm text-violet-200/90">
                  Click to upload video
                </p>
                <p className="text-xs text-violet-300/70 mt-1">
                  MP4, WEBM, OGG, MOV (Max 500MB)
                </p>
              </div>
            ) : (
              <Input
                value={formData.videoUrl}
                onChange={(e) => updateField("videoUrl", e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            )}

            {videoFile && videoSource === "upload" && (
              <div className="p-3 rounded-xl bg-violet-950/40 border border-violet-500/20">
                <video
                  controls
                  src={videoPreviewUrl || undefined}
                  className="w-full rounded-lg"
                />
                <p className="text-xs text-violet-300/70 mt-1 truncate">
                  {videoFile.name}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile("video")}
                  className="mt-2 text-xs"
                >
                  Remove
                </Button>
              </div>
            )}
          </div>
        </StudioSection>

        <StudioSection
          title="Lyrics"
          description="Add lyrics with optional timestamps"
          icon={<FileText className="size-5 text-tx-primary" />}
        >
          <LyricsEditor
            value={formData.lyrics}
            onChange={(value) => updateField("lyrics", value)}
            placeholder="Write or paste lyrics here..."
            maxLength={10000}
          />
        </StudioSection>

        <StudioSection
          title="Advanced Settings"
          description="Visibility and publishing options"
          icon={<Settings className="size-5 text-tx-primary" />}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="visibility" className="text-violet-200/90">
                Visibility
              </Label>
              <Select
                value={formData.visibility}
                onValueChange={(value) =>
                  updateField(
                    "visibility",
                    value as "public" | "private" | "unlisted",
                  )
                }
              >
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111A32] border-violet-500/20">
                  <SelectItem value="public" className="text-tx-primary">
                    Public
                  </SelectItem>
                  <SelectItem value="unlisted" className="text-tx-primary">
                    Unlisted
                  </SelectItem>
                  <SelectItem value="private" className="text-tx-primary">
                    Private
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </StudioSection>

        <StudioSection
          title="Visual Theme Studio"
          description="Customize the visual appearance"
          icon={<Settings className="size-5 text-tx-primary" />}
        >
          <ColorLab
            draft={appearanceDraft}
            onUpdateToken={updateToken}
            onUpdateGradient={updateGradient}
            onUpdateBlend={updateBlend}
            onUpdateHarmony={updateHarmony}
            onReset={resetAppearance}
            onApplyPreset={applyPreset}
          />
        </StudioSection>

        <div className="flex items-center justify-end gap-3 pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => handleSubmit(e, true)}
            disabled={isSubmitting}
            className="border-violet-500/20 bg-violet-950/40 text-violet-200/90"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 size-3.5 animate-spin" />
            ) : (
              <Save className="mr-2 size-3.5" />
            )}
            Save Draft
          </Button>
          <Button
            size="sm"
            onClick={(e) => handleSubmit(e, false)}
            disabled={isSubmitting || !isFormComplete}
            className="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white shadow-lg shadow-cyan-500/25 px-5 font-semibold text-xs"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 size-3.5 animate-spin" />
            ) : (
              <Sparkles className="mr-2 size-3.5" />
            )}
            Save Changes
          </Button>
        </div>
      </form>
    </StudioShell>
    </>
  );
}
