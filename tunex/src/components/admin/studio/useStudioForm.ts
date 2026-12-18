"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { createEmptyMediaState, type MediaItemState } from "@/components/admin/studio/MediaCenter";

function getDisplayGenre(genre: string, customGenre: string): string {
  if (genre === "Other" && customGenre.trim()) {
    return customGenre.trim();
  }
  return genre;
}

export type StudioFormMode = "create" | "edit";
export type ContentType = "song" | "movie-song";

export interface StudioFormDraft {
  title: string;
  subtitle: string;
  album: string;
  artistIds: string[];
  artistNames: string[];
  manualArtists: string[];
  manualArtistInput: string;
  genre: string;
  customGenre: string;
  language: string;
  releaseDate: string;
  lyrics: string;
  description: string;
  explicit: boolean;
  featured: boolean;
  trending: boolean;
  newRelease: boolean;
  visibility: "public" | "private" | "unlisted";
  status: string;
  duration: number | null;
  audio: MediaItemState;
  cover: MediaItemState;
  video: MediaItemState;
  audioSource: "upload" | "url";
  coverSource: "upload" | "url";
  videoSource: "upload" | "url";
  customTheme: Record<string, unknown>;
  movieName: string;
  movieId: string;
  featuredArtists: string;
  composer: string;
  lyricist: string;
  lyricsType: "plain" | "lrc";
}

export interface UseStudioFormOptions {
  mode: StudioFormMode;
  contentType: ContentType;
  initialData?: Partial<StudioFormDraft> | null;
  autoSaveInterval?: number;
  onAutoSave?: (draft: StudioFormDraft) => Promise<void>;
}

export interface StudioFormState {
  draft: StudioFormDraft;
  errors: Record<string, string>;
  isSubmitting: boolean;
  isSavingDraft: boolean;
  isAutoSaving: boolean;
  hasUnsavedChanges: boolean;
  lastSaved: Date | null;
  isPlaying: boolean;
  audioDuration: number | null;
  duplicates: Array<{ id: string; title: string; artist: string; similarity: number }>;
  isCheckingDuplicates: boolean;
  validationSummary: string[];
  requiredFieldsStatus: {
    title: boolean;
    artists: boolean;
    genre: boolean;
    language: boolean;
    audio: boolean;
    cover: boolean;
    isComplete: boolean;
    completed: number;
    total: number;
  };
}

const DEFAULT_DRAFT: StudioFormDraft = {
  title: "",
  subtitle: "",
  album: "",
  artistIds: [],
  artistNames: [],
  manualArtists: [],
  manualArtistInput: "",
  genre: "",
  customGenre: "",
  language: "",
  releaseDate: "",
  lyrics: "",
  description: "",
  explicit: false,
  featured: false,
  trending: false,
  newRelease: false,
  visibility: "public",
  status: "draft",
  duration: null,
  audio: createEmptyMediaState(),
  cover: createEmptyMediaState(),
  video: createEmptyMediaState(),
  audioSource: "upload",
  coverSource: "upload",
  videoSource: "upload",
  customTheme: {},
  movieName: "",
  movieId: "",
  featuredArtists: "",
  composer: "",
  lyricist: "",
  lyricsType: "plain",
};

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
  "English", "Spanish", "French", "German", "Italian", "Portuguese",
  "Hindi", "Chinese", "Japanese", "Korean", "Arabic", "Russian",
  "Turkish", "Dutch", "Polish", "Swedish", "Norwegian", "Danish",
  "Finnish", "Greek", "Punjabi", "Bengali", "Other",
];

export function getGenres(): string[] {
  return GENRES;
}

export function getLanguages(): string[] {
  return LANGUAGES;
}

export function useStudioForm({
  mode,
  autoSaveInterval = 30000,
  onAutoSave,
}: Omit<UseStudioFormOptions, "contentType" | "initialData">) {
  void mode;
  const [draft, setDraft] = useState<StudioFormDraft>({ ...DEFAULT_DRAFT });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [duplicates, setDuplicates] = useState<StudioFormState["duplicates"]>([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const updateField = useCallback((field: string, value: unknown) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      setHasUnsavedChanges(true);
      return next;
    });
    if (errors[field as string]) {
      setErrors((prev) => {
        const e = { ...prev };
        delete e[field as string];
        return e;
      });
    }
  }, [errors]);

  const updateMediaState = useCallback((field: "audio" | "cover" | "video", state: Partial<MediaItemState>) => {
    setDraft((prev) => ({
      ...prev,
      [field]: { ...prev[field], ...state },
    }));
    setHasUnsavedChanges(true);
  }, []);

  const updateMediaSource = useCallback((field: "audio" | "cover" | "video", source: "upload" | "url") => {
    setDraft((prev) => ({
      ...prev,
      [`${field}Source`]: source,
    }));
    setHasUnsavedChanges(true);
  }, []);

  const addManualArtist = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setDraft((prev) => {
      if (prev.manualArtists.includes(trimmed)) return prev;
      setHasUnsavedChanges(true);
      return {
        ...prev,
        manualArtists: [...prev.manualArtists, trimmed],
        manualArtistInput: "",
      };
    });
  }, []);

  const removeManualArtist = useCallback((name: string) => {
    setDraft((prev) => ({
      ...prev,
      manualArtists: prev.manualArtists.filter((n) => n !== name),
    }));
    setHasUnsavedChanges(true);
  }, []);

  const resolveArtists = useCallback((): string => {
    return draft.artistNames.length > 0 ? draft.artistNames.join(", ") : "";
  }, [draft.artistNames]);

  const getResolvedGenre = useCallback((): string => {
    return getDisplayGenre(draft.genre, draft.customGenre);
  }, [draft.genre, draft.customGenre]);

  const validateForm = useCallback((forPublish: boolean = false): boolean => {
    const newErrors: Record<string, string> = {};

    if (!draft.title.trim()) newErrors.title = "Song title is required";

    if (draft.artistIds.length === 0 && draft.manualArtists.length === 0) {
      newErrors.artist = "At least one artist is required";
    }

    if (!draft.genre) {
      newErrors.genre = "Genre is required";
    } else if (draft.genre === "Other" && !draft.customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }

    if (!draft.language) newErrors.language = "Language is required";

    const hasAudio = draft.audioSource === "upload"
      ? draft.audio.file !== null
      : draft.audio.urlStatus === "ready" && draft.audio.url.trim().length > 0;

    const hasCover = draft.coverSource === "upload"
      ? draft.cover.file !== null
      : draft.cover.urlStatus === "ready" && draft.cover.url.trim().length > 0;

    if (forPublish && !hasAudio) newErrors.audio = "Audio is required for publishing";
    if (forPublish && !hasCover) newErrors.cover = "Cover image is required for publishing";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [draft]);

  const validationSummary = useCallback((): string[] => {
    const summary: string[] = [];
    if (!draft.title.trim()) summary.push("Song title is required");
    if (draft.artistIds.length === 0 && draft.manualArtists.length === 0) summary.push("At least one artist is required");
    if (!draft.genre) {
      summary.push("Genre is required");
    } else if (draft.genre === "Other" && !draft.customGenre.trim()) {
      summary.push("Please enter a custom genre when Genre = Other");
    }
    if (!draft.language) summary.push("Language is required");

    const hasAudio = draft.audioSource === "upload"
      ? draft.audio.file !== null
      : draft.audio.urlStatus === "ready" && draft.audio.url.trim().length > 0;
    const hasCover = draft.coverSource === "upload"
      ? draft.cover.file !== null
      : draft.cover.urlStatus === "ready" && draft.cover.url.trim().length > 0;

    if (!hasAudio) summary.push("Audio file or URL is required for publishing");
    if (!hasCover) summary.push("Cover image or URL is required for publishing");
    return summary;
  }, [draft]);

  const requiredFieldsStatus = useCallback(() => {
    const hasAudio = draft.audioSource === "upload"
      ? draft.audio.file !== null
      : draft.audio.urlStatus === "ready" && draft.audio.url.trim().length > 0;
    const hasCover = draft.coverSource === "upload"
      ? draft.cover.file !== null
      : draft.cover.urlStatus === "ready" && draft.cover.url.trim().length > 0;

    const required = {
      title: draft.title.trim().length > 0,
      artists: draft.artistIds.length > 0 || draft.manualArtists.length > 0,
      genre: draft.genre.length > 0 && (draft.genre !== "Other" || draft.customGenre.trim().length > 0),
      language: draft.language.length > 0,
      audio: hasAudio,
      cover: hasCover,
    };
    const completed = Object.values(required).filter(Boolean).length;
    const total = Object.keys(required).length;
    return { required, completed, total, isComplete: completed === total };
  }, [draft]);

  const validationSummaryValue = validationSummary();
  const requiredStatus = requiredFieldsStatus();

  const handleChange = useCallback((changes: Partial<StudioFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...changes }));
    setHasUnsavedChanges(true);
  }, []);

  const resetDraft = useCallback(() => {
    setDraft({ ...DEFAULT_DRAFT });
    setErrors({});
    setHasUnsavedChanges(false);
    setLastSaved(null);
    setAudioDuration(null);
    setDuplicates([]);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    if (hasUnsavedChanges && onAutoSave) {
      autoSaveTimerRef.current = setTimeout(async () => {
        if (!hasUnsavedChanges || isAutoSaving) return;

        const required = { title: draft.title.trim().length > 0, artists: draft.artistIds.length > 0 || draft.manualArtists.length > 0 };
        if (!(required.title || required.artists)) return;

        setIsAutoSaving(true);
        try {
          await onAutoSave(draft);
          setLastSaved(new Date());
          setHasUnsavedChanges(false);
        } catch {
          // Silently fail auto-save
        } finally {
          setIsAutoSaving(false);
        }
      }, autoSaveInterval);
    }

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [hasUnsavedChanges, draft.title, draft.genre, draft.language, draft.visibility, draft.featured, draft.trending, draft.newRelease, draft.explicit, draft.releaseDate, draft.description, draft.audio, draft.cover, draft.video, draft.artistIds, draft.manualArtists, draft.customGenre, draft.audioSource, draft.coverSource, draft.videoSource, autoSaveInterval, onAutoSave, isAutoSaving, draft, draft.movieName, draft.movieId, draft.featuredArtists, draft.composer, draft.lyricist]);

  return {
    draft,
    errors,
    isSubmitting,
    isSavingDraft,
    isAutoSaving,
    hasUnsavedChanges,
    lastSaved,
    isPlaying,
    audioDuration,
    duplicates,
    isCheckingDuplicates,
    validationSummary: validationSummaryValue,
    requiredFieldsStatus: requiredStatus,

    updateField,
    updateMediaState,
    updateMediaSource,
    addManualArtist,
    removeManualArtist,
    resolveArtists,
    getResolvedGenre,
    validateForm,
    handleChange,
    resetDraft,
    setDraft,
    setErrors,
    setIsSubmitting,
    setIsSavingDraft,
    setIsAutoSaving,
    setHasUnsavedChanges,
    setIsPlaying,
    setAudioDuration,
    setDuplicates,
    setIsCheckingDuplicates,
    setLastSaved,
    setCustomGenre: (val: string) => updateField("customGenre", val),
  };
}
