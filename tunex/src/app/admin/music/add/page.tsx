"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import SafeImage from "@/components/ui/SafeImage";
import {
  createSongWithFormData,
  type CreateSongJsonPayload,
} from "../../actions";
import { uploadToCloudinaryClient } from "@/lib/cloudinary/client-upload";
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
import { MultiArtistSelector } from "@/components/admin/MultiArtistSelector";
import { VideoQualityManager } from "@/components/admin/VideoQualityManager";
import { PublishChecklist } from "@/components/admin/studio";
import {
  useStudioDraft,
  ColorLab,
  LivePreview,
  PREVIEW_MODES,
  appearanceDraftToTuneXTheme,
} from "@/components/studio";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  Upload,
  X,
  Loader2,
  Music2,
  ImageIcon,
  Video,
  Settings,
  Eye,
  Save,
  Sparkles,
  Clock,
  AlertCircle,
  Disc3,
  ChevronDown,
  RefreshCw,
  Edit3,
} from "lucide-react";
import type { SongVideoSource } from "@/lib/playerStore";
import { motion, AnimatePresence } from "framer-motion";
import {
  AudioUrlInput,
  AudioUrlPreview,
  ImageUrlInput,
  MediaSourceSelector,
  MediaValidationStatus,
  isValidAudioUrl,
} from "@/components/admin/media";
import { VideoSourceSelector } from "@/components/admin/VideoSourceSelector";
import { YouTubeVideoInput } from "@/components/admin/media/YouTubeVideoInput";
import { getYouTubeThumbnailUrl } from "@/lib/video/youtube";
import { LyricsEditor } from "@/components/admin/lyrics";
import { formatDuration } from "@/lib/admin/studio/formatDuration";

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
  "Other",
];

const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Hindi",
  "Chinese",
  "Japanese",
  "Korean",
  "Arabic",
  "Turkish",
  "Punjabi",
  "Bengali",
  "Other",
];

type UploadField = "audio" | "cover" | "video";

interface MediaState {
  file: File | null;
  previewUrl: string | null;
  progress: number;
  error: string | null;
  url: string;
  urlStatus: "idle" | "checking" | "ready" | "error";
  urlMessage: string;
  urlDuration: number | null;
  youtubeVideoId?: string;
}

interface DuplicateMatch {
  id: string;
  title: string;
  artist: string;
  similarity: number;
}

export default function AdminAddSongPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customGenre, setCustomGenre] = useState("");
  const [previewMode, setPreviewMode] =
    useState<(typeof PREVIEW_MODES)[number]>("Card");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showValidationSummary, setShowValidationSummary] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const [audio, setAudio] = useState<MediaState>({
    file: null,
    previewUrl: null,
    progress: 0,
    error: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
    urlDuration: null,
  });
  const [cover, setCover] = useState<MediaState>({
    file: null,
    previewUrl: null,
    progress: 0,
    error: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
    urlDuration: null,
  });
  const [video, setVideo] = useState<MediaState>({
    file: null,
    previewUrl: null,
    progress: 0,
    error: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
    urlDuration: null,
    youtubeVideoId: undefined,
  });
  const [_videoQualities, _setVideoQualities] = useState<SongVideoSource[]>([]);

  const audioRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const audioElementRef = useRef<HTMLAudioElement>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [audioSource, setAudioSource] = useState<"upload" | "url">("upload");
  const [coverSource, setCoverSource] = useState<"upload" | "url">("upload");
  const [videoSource, setVideoSource] = useState<"youtube" | "upload">(
    "upload",
  );

  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    album: "",
    genre: "",
    language: "",
    releaseDate: "",
    description: "",
    explicit: false,
    visibility: "public",
    lyrics: "",
    externalUrl: "",
    promotionalArtworkUrl: "",
    status: "draft",
    audioUrl: "",
    coverUrl: "",
  });
  const [artistIds, setArtistIds] = useState<string[]>([]);
  const [artistNames, setArtistNames] = useState<string[]>([]);
  const [manualArtists, setManualArtists] = useState<string[]>([]);
  const [manualArtistInput, setManualArtistInput] = useState("");

  const initialAppearance = useMemo(() => undefined, []);

  const {
    draft: appearanceDraft,
    updateToken,
    updateGradient,
    updateBlend,
    updateHarmony,
    reset: resetAppearance,
    applyPreset,
  } = useStudioDraft(initialAppearance);

  const updateField = (field: string, value: string | boolean) => {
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

  // Auto-save draft function
  const autoSaveDraft = useCallback(async () => {
    if (isAutoSaving) return;
    setIsAutoSaving(true);
    setAutoSaveStatus("saving");
    try {
      const payload: CreateSongJsonPayload = {
        title: formData.title.trim() || "Untitled Draft",
        artist: artistNames.length > 0 ? artistNames.join(", ") : "",
        artist_id: artistIds.length > 0 ? artistIds[0] : undefined,
        artist_ids: artistIds,
        manual_artists: manualArtists,
        subtitle: formData.subtitle.trim() || undefined,
        album: formData.album.trim() || undefined,
        genre:
          formData.genre === "Other"
            ? customGenre.trim() || "Other"
            : formData.genre,
        language: formData.language,
        duration: audioDuration || undefined,
        lyrics: formData.lyrics.trim() || undefined,
        description: formData.description.trim() || undefined,
        releaseDate: formData.releaseDate || undefined,
        status: "draft",
        visibility: formData.visibility as "public" | "private" | "unlisted",
        explicit: formData.explicit,
        audio_url:
          audioSource === "url" && formData.audioUrl.trim()
            ? formData.audioUrl.trim()
            : undefined,
        cover_url:
          coverSource === "url" && formData.coverUrl.trim()
            ? formData.coverUrl.trim()
            : undefined,
        video_url:
          videoSource === "youtube" && video.youtubeVideoId
            ? `https://www.youtube.com/watch?v=${video.youtubeVideoId}`
            : videoSource === "upload" && video.url.trim()
              ? video.url.trim()
              : undefined,
        video_source_type:
          videoSource === "youtube"
            ? "youtube"
            : videoSource === "upload"
              ? "upload"
              : undefined,
        youtube_video_id:
          videoSource === "youtube" ? video.youtubeVideoId : undefined,
        external_url: formData.externalUrl.trim() || undefined,
        promotional_artwork_url:
          formData.promotionalArtworkUrl.trim() || undefined,
        custom_theme: appearanceDraft
          ? appearanceDraftToTuneXTheme(appearanceDraft)
          : undefined,
      };

      const result = await createSongWithFormData(payload, draftId);
      if (result.success && result.data?.id) {
        setDraftId(result.data.id);
        setLastSaved(new Date());
        setHasUnsavedChanges(false);
        setAutoSaveStatus("saved");
      } else {
        setAutoSaveStatus("error");
      }
    } catch {
      setAutoSaveStatus("error");
    } finally {
      setIsAutoSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    formData,
    artistIds,
    artistNames,
    manualArtists,
    customGenre,
    audioDuration,
    audioSource,
    coverSource,
    videoSource,
    isAutoSaving,
    appearanceDraft,
    draftId,
  ]);

  // Auto-save draft with debounce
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
        await autoSaveDraft();
      }
    }, 30000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [
    hasUnsavedChanges,
    formData.title,
    formData.genre,
    formData.language,
    formData.visibility,
    formData.explicit,
    formData.releaseDate,
    formData.description,
    formData.audioUrl,
    formData.coverUrl,
    formData.lyrics,
    formData.externalUrl,
    formData.promotionalArtworkUrl,
    artistIds,
    manualArtists,
    audioDuration,
    audio.file,
    audio.url,
    cover.file,
    cover.url,
    video.file,
    video.url,
    audioSource,
    coverSource,
    videoSource,
    customGenre,
    autoSaveDraft,
  ]);

  // Beforeunload warning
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

  // Audio metadata detection
  useEffect(() => {
    if (audio.previewUrl && audioElementRef.current) {
      const audioEl = audioElementRef.current;
      audioEl.src = audio.previewUrl;

      const handleLoadedMetadata = () => {
        const dur = audioEl.duration;
        if (Number.isFinite(dur) && dur > 0) {
          setAudioDuration(Math.round(dur));
        }
      };

      const handleError = () => {
        console.error("Audio loading error");
        setAudioDuration(null);
      };

      audioEl.addEventListener("loadedmetadata", handleLoadedMetadata);
      audioEl.addEventListener("error", handleError);

      return () => {
        audioEl.removeEventListener("loadedmetadata", handleLoadedMetadata);
        audioEl.removeEventListener("error", handleError);
      };
    }
  }, [audio.previewUrl]);

  // Duplicate detection
  useEffect(() => {
    if (!formData.title.trim() || artistNames.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDuplicates([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingDuplicates(true);
      try {
        const params = new URLSearchParams({
          title: formData.title.trim(),
          artist: artistNames[0],
        });
        const res = await fetch(
          `/api/admin/songs/duplicate-check?${params.toString()}`,
        );
        if (res.ok) {
          const data = await res.json();
          setDuplicates(data.matches || []);
        }
      } catch {
        // Silently fail duplicate check
      } finally {
        setIsCheckingDuplicates(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.title, artistNames]);

  const validationSummary = useMemo(() => {
    const summary: string[] = [];
    if (!formData.title.trim()) summary.push("Song title is required");
    if (artistIds.length === 0 && manualArtists.length === 0)
      summary.push("At least one artist is required");
    if (!formData.genre) {
      summary.push("Genre is required");
    } else if (formData.genre === "Other" && !customGenre.trim()) {
      summary.push("Please enter a custom genre when Genre = Other");
    }
    if (!formData.language) summary.push("Language is required");
    const hasAudio =
      audioSource === "upload"
        ? audio.file !== null
        : (audio.urlStatus === "ready" || audio.urlStatus === "idle") &&
          formData.audioUrl.trim().length > 0;
    const hasCover =
      coverSource === "upload"
        ? cover.file !== null
        : (cover.urlStatus === "ready" || cover.urlStatus === "idle") &&
          formData.coverUrl.trim().length > 0;
    if (!hasAudio) summary.push("Audio file or URL is required for publishing");
    if (!hasCover)
      summary.push("Cover image or URL is required for publishing");
    return summary;
  }, [
    formData,
    artistIds,
    manualArtists,
    customGenre,
    audioSource,
    audio,
    coverSource,
    cover,
  ]);

  const getRequiredFieldsStatus = () => {
    const required = {
      title: formData.title.trim().length > 0,
      artists: artistIds.length > 0 || manualArtists.length > 0,
      genre:
        formData.genre.length > 0 &&
        (formData.genre !== "Other" || customGenre.trim().length > 0),
      language: formData.language.length > 0,
      audio:
        audioSource === "upload"
          ? audio.file !== null
          : (audio.urlStatus === "ready" || audio.urlStatus === "idle") &&
            formData.audioUrl.trim().length > 0,
      cover:
        coverSource === "upload"
          ? cover.file !== null
          : (cover.urlStatus === "ready" || cover.urlStatus === "idle") &&
            formData.coverUrl.trim().length > 0,
    };
    const completed = Object.values(required).filter(Boolean).length;
    const total = Object.keys(required).length;
    return { required, completed, total, isComplete: completed === total };
  };

  const { required, completed, total, isComplete } = getRequiredFieldsStatus();
  void completed;
  void total;

  const validateAudioFile = (file: File): string | null => {
    const allowed = [
      "audio/mpeg",
      "audio/wav",
      "audio/flac",
      "audio/ogg",
      "audio/aac",
      "audio/mp4",
      "audio/x-m4a",
      "audio/mp3",
    ];
    if (!allowed.includes(file.type)) {
      return `Invalid audio format: ${file.type}. Allowed: MP3, WAV, FLAC, OGG, AAC, M4A`;
    }
    if (file.size > 50 * 1024 * 1024) {
      return `Audio file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 50MB`;
    }
    return null;
  };

  const validateImageFile = (file: File): string | null => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return `Invalid image format: ${file.type}. Allowed: JPG, PNG, WEBP, GIF`;
    }
    if (file.size > 10 * 1024 * 1024) {
      return `Image file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 10MB`;
    }
    return null;
  };

  const validateVideoFile = (file: File): string | null => {
    const allowed = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];
    if (!allowed.includes(file.type)) {
      return `Invalid video format: ${file.type}. Allowed: MP4, WEBM, OGG, MOV`;
    }
    if (file.size > 500 * 1024 * 1024) {
      return `Video file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 500MB`;
    }
    return null;
  };

  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current && blobUrlRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const handleFileSelect = (field: UploadField, file: File | null) => {
    if (!file) return;
    let validation: string | null = null;
    if (field === "audio") validation = validateAudioFile(file);
    else if (field === "cover") validation = validateImageFile(file);
    else if (field === "video") validation = validateVideoFile(file);

    if (validation) {
      setErrors((prev) => ({ ...prev, [field]: validation }));
      return;
    }

    const state = field === "audio" ? audio : field === "cover" ? cover : video;
    if (state.previewUrl && state.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(state.previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    if (field === "audio") {
      blobUrlRef.current = previewUrl;
      setAudio({
        file,
        previewUrl,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    } else if (field === "cover") {
      blobUrlRef.current = previewUrl;
      setCover({
        file,
        previewUrl,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    } else {
      blobUrlRef.current = previewUrl;
      setVideo({
        file,
        previewUrl,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const removeFile = (field: UploadField) => {
    const state = field === "audio" ? audio : field === "cover" ? cover : video;
    if (state.previewUrl && state.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(state.previewUrl);
      if (blobUrlRef.current === state.previewUrl) {
        blobUrlRef.current = null;
      }
    }
    if (field === "audio")
      setAudio({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    else if (field === "cover")
      setCover({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    else
      setVideo({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    setHasUnsavedChanges(true);
  };

  const validateForm = (forPublish: boolean = false): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = "Song title is required";
    if (
      artistIds.length === 0 &&
      artistNames.length === 0 &&
      manualArtists.length === 0
    ) {
      newErrors.artist = "At least one artist is required";
    }
    if (!formData.genre) {
      newErrors.genre = "Genre is required";
    } else if (formData.genre === "Other" && !customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }
    if (!formData.language) newErrors.language = "Language is required";

    const hasAudio =
      audioSource === "upload"
        ? audio.file !== null
        : (audio.urlStatus === "ready" || audio.urlStatus === "idle") &&
          formData.audioUrl.trim().length > 0;
    const hasCover =
      coverSource === "upload"
        ? cover.file !== null
        : (cover.urlStatus === "ready" || cover.urlStatus === "idle") &&
          formData.coverUrl.trim().length > 0;

    if (forPublish && !hasAudio)
      newErrors.audio = "Audio is required for publishing";
    if (forPublish && !hasCover)
      newErrors.cover = "Cover image is required for publishing";

    if (audioSource === "url" && formData.audioUrl.trim()) {
      if (!isValidAudioUrl(formData.audioUrl)) {
        newErrors.audio = "Please enter a valid HTTP/HTTPS audio URL.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent, isDraft: boolean = false) => {
    e.preventDefault();
    if (!validateForm(!isDraft)) {
      setShowValidationSummary(true);
      return;
    }

    const submittingState = isDraft ? setIsSavingDraft : setIsSubmitting;
    submittingState(true);
    try {
      let audioPublicId: string | null = null;
      let coverPublicId: string | null = null;
      let videoPublicId: string | null = null;
      let audioUrl: string | null = null;
      let coverUrl: string | null = null;
      let videoUrl: string | null = null;

      if (audio.file) {
        setAudio((prev) => ({ ...prev, progress: 0, error: null }));
        try {
          const r = await uploadToCloudinaryClient(audio.file, {
            resourceType: "audio",
            folder: "tunex/songs/audio",
            onProgress: (p) => setAudio((prev) => ({ ...prev, progress: p })),
          });
          audioPublicId = r.publicId;
          audioUrl = r.secureUrl;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Audio upload failed";
          setAudio((prev) => ({ ...prev, error: message }));
          throw new Error(message);
        }
      } else if (audioSource === "url" && formData.audioUrl.trim()) {
        audioUrl = formData.audioUrl.trim();
      }

      if (cover.file) {
        setCover((prev) => ({ ...prev, progress: 0, error: null }));
        try {
          const r = await uploadToCloudinaryClient(cover.file, {
            resourceType: "image",
            folder: "tunex/songs/covers",
            onProgress: (p) => setCover((prev) => ({ ...prev, progress: p })),
          });
          coverPublicId = r.publicId;
          coverUrl = r.secureUrl;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Cover upload failed";
          setCover((prev) => ({ ...prev, error: message }));
          throw new Error(message);
        }
      } else if (coverSource === "url" && formData.coverUrl.trim()) {
        coverUrl = formData.coverUrl.trim();
      }

      if (video.file) {
        setVideo((prev) => ({ ...prev, progress: 0, error: null }));
        try {
          const r = await uploadToCloudinaryClient(video.file, {
            resourceType: "video",
            folder: "tunex/songs/video",
            onProgress: (p) => setVideo((prev) => ({ ...prev, progress: p })),
          });
          videoPublicId = r.publicId;
          videoUrl = r.secureUrl;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Video upload failed";
          setVideo((prev) => ({ ...prev, error: message }));
          throw new Error(message);
        }
      } else if (videoSource === "youtube" && video.youtubeVideoId) {
        videoUrl = `https://www.youtube.com/watch?v=${video.youtubeVideoId}`;
      } else if (videoSource === "upload" && video.url.trim()) {
        videoUrl = video.url.trim();
      }

      const payload: CreateSongJsonPayload = {
        title: formData.title.trim(),
        artist: artistNames.length > 0 ? artistNames.join(", ") : "",
        artist_id: artistIds.length > 0 ? artistIds[0] : undefined,
        artist_ids: artistIds,
        manual_artists: manualArtists,
        subtitle: formData.subtitle.trim() || undefined,
        album: formData.album.trim() || undefined,
        genre: formData.genre === "Other" ? customGenre.trim() : formData.genre,
        language: formData.language,
        mood: undefined,
        lyrics: formData.lyrics.trim() || undefined,
        lyrics_type: formData.lyrics.includes("[") ? "lrc" : "plain",
        description: formData.description.trim() || undefined,
        releaseDate: formData.releaseDate || undefined,
        status: isDraft ? "draft" : "active",
        visibility: formData.visibility as "public" | "private" | "unlisted",
        explicit: formData.explicit,
        duration: audioDuration || undefined,
        audio_url: audioUrl,
        cover_url: coverUrl,
        audio_public_id: audioPublicId,
        cover_public_id: coverPublicId,
        video_url: videoUrl,
        video_public_id: videoPublicId,
        video_source_type: videoSource === "youtube" ? "youtube" : "upload",
        youtube_video_id:
          videoSource === "youtube" ? video.youtubeVideoId : null,
        external_url: formData.externalUrl.trim() || undefined,
        promotional_artwork_url:
          formData.promotionalArtworkUrl.trim() || undefined,
        custom_theme: appearanceDraft
          ? appearanceDraftToTuneXTheme(appearanceDraft)
          : undefined,
      };

      const targetDraftId = isDraft ? draftId : null;
      const result = await createSongWithFormData(payload, targetDraftId);
      if (!result.success) {
        throw new Error(result.error || "Failed to create song");
      }
      setHasUnsavedChanges(false);
      toast({
        title: isDraft ? "Draft Saved!" : "Song Published!",
        description: isDraft
          ? "The song draft has been saved successfully."
          : "The song has been successfully published to the library.",
      });

      router.push("/admin/music");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: isDraft ? "Save Failed" : "Upload Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      submittingState(false);
    }
  };

  const handleReset = () => {
    if (
      !hasUnsavedChanges ||
      confirm(
        "Are you sure you want to reset the form? All unsaved changes will be lost.",
      )
    ) {
      setFormData({
        title: "",
        subtitle: "",
        album: "",
        genre: "",
        language: "",
        releaseDate: "",
        description: "",
        explicit: false,
        visibility: "public",
        lyrics: "",
        externalUrl: "",
        promotionalArtworkUrl: "",
        status: "draft",
        audioUrl: "",
        coverUrl: "",
      });
      setArtistIds([]);
      setArtistNames([]);
      setManualArtists([]);
      setCustomGenre("");
      setAudio({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
      setCover({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
      setVideo({
        file: null,
        previewUrl: null,
        progress: 0,
        error: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
      _setVideoQualities([]);
      setAudioDuration(null);
      setErrors({});
      setAudioSource("upload");
      setCoverSource("upload");
      setVideoSource("upload");
      setDuplicates([]);
      setHasUnsavedChanges(false);
      setLastSaved(null);
      setDraftId(null);
      setAutoSaveStatus("idle");
      resetAppearance();
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      if (
        confirm(
          "You have unsaved changes. Are you sure you want to cancel? All changes will be lost.",
        )
      ) {
        router.push("/admin/music");
      }
    } else {
      router.push("/admin/music");
    }
  };

  const displayGenre = useMemo(() => {
    if (formData.genre === "Other") {
      return customGenre.trim() || "Other";
    }
    return formData.genre;
  }, [formData.genre, customGenre]);

  const renderUploadField = (
    field: UploadField,
    label: string,
    icon: React.ReactNode,
    accept: string,
    state: MediaState,
    ref: React.RefObject<HTMLInputElement | null>,
  ) => {
    const fileTypeLabel =
      field === "audio" ? "Audio" : field === "cover" ? "Image" : "Video";
    const maxSize =
      field === "audio" ? "50MB" : field === "cover" ? "10MB" : "500MB";

    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
            {icon}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-tx-primary">
              {label} {field !== "video" && "*"}
            </h2>
            <p className="text-xs text-tx-muted">
              {field === "audio"
                ? "MP3, WAV, FLAC, OGG, AAC, M4A"
                : field === "cover"
                  ? "JPG, PNG, WEBP, GIF"
                  : "MP4, WEBM, OGG, MOV"}{" "}
              (Max {maxSize})
            </p>
          </div>
        </div>

        <div
          onClick={() => !state.file && ref.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed bg-white/5 p-6 transition-all ${
            state.file
              ? "border-white/20"
              : "border-white/10 hover:border-white/20"
          }`}
        >
          <input
            ref={ref}
            type="file"
            accept={accept}
            onChange={(e) =>
              handleFileSelect(field, e.target.files?.[0] || null)
            }
            className="hidden"
          />

          {state.file ? (
            <div className="flex items-center gap-4">
              {field === "cover" && state.previewUrl ? (
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                  <SafeImage
                    src={state.previewUrl}
                    alt="Preview"
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                </div>
              ) : field === "video" && state.previewUrl ? (
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                  <video
                    src={state.previewUrl}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-tx-primary">
                  {state.file.name}
                </p>
                <p className="text-xs text-tx-muted">
                  {(state.file.size / 1024 / 1024).toFixed(2)} MB
                </p>
                {state.progress > 0 && state.progress < 100 && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-all duration-200"
                      style={{ width: `${state.progress}%` }}
                    />
                  </div>
                )}
                {state.progress >= 100 && (
                  <p className="text-xs text-emerald-400">Upload complete</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(field);
                }}
                className="text-tx-muted hover:text-tx-hover"
              >
                <X className="size-4" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-4">
              <Upload className="size-8 text-tx-muted" />
              <p className="text-sm text-tx-primary">
                Click to upload {fileTypeLabel.toLowerCase()} file
              </p>
            </div>
          )}
        </div>
        {state.error && (
          <p className="mt-2 text-xs text-cyan-400">{state.error}</p>
        )}
        {errors[field] && (
          <p className="mt-2 text-xs text-cyan-400">{errors[field]}</p>
        )}
      </div>
    );
  };

  const renderMediaValidation = (
    status: MediaState["urlStatus"],
    message: string,
  ) => {
    if (status === "idle") return null;
    return <MediaValidationStatus state={status} message={message} />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#111A32] via-[#0d0d2b] to-[#111A32]">
      {/* Studio Header */}
      <div className="sticky top-0 z-50 border-b border-white/10 bg-[#111A32]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancel}
                className="text-tx-muted hover:text-tx-hover hover:bg-white/10"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <Disc3 className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                    TuneX Music Studio
                  </h1>
                  <p className="text-xs text-tx-muted">Add New Music</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {lastSaved && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-tx-muted">
                  <Clock className="size-3" />
                  Saved {lastSaved.toLocaleTimeString()}
                </span>
              )}
              {isAutoSaving && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-amber-400">
                  <Loader2 className="size-3 animate-spin" />
                  Auto-saving...
                </span>
              )}
              {!isAutoSaving && autoSaveStatus === "saved" && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400">
                  Saved
                </span>
              )}
              {!isAutoSaving && autoSaveStatus === "error" && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-red-400">
                  Save failed
                </span>
              )}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <Clock className="size-3.5 text-tx-muted" />
                <span className="text-xs text-tx-muted">
                  {formData.status === "draft" ? "Draft" : "Ready to Publish"}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
                className="border-white/10 bg-white/5 text-tx-primary hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 size-3.5" />
                Cancel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleSubmit(e, true)}
                disabled={isSavingDraft}
                className="border-white/10 bg-white/5 text-tx-primary hover:bg-white/10"
              >
                {isSavingDraft ? (
                  <>
                    <Loader2 className="mr-2 size-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 size-3.5" /> Save Draft
                  </>
                )}
              </Button>
              <Button
                size="sm"
                onClick={(e) => handleSubmit(e, false)}
                disabled={isSubmitting || !isComplete}
                className="bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-600 hover:to-violet-700 text-tx-primary shadow-lg shadow-cyan-500/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-3.5 animate-spin" />{" "}
                    Publishing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 size-3.5" /> Publish Song
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => handleSubmit(e, false)}
        className="mx-auto max-w-7xl px-4 py-6"
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_400px] xl:grid-cols-2 xl:gap-8">
          {/* Left Column - Form */}
          <div className="space-y-6">
            {/* Validation Summary */}
            {showValidationSummary && validationSummary.length > 0 && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 backdrop-blur-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600">
                      <AlertCircle className="size-5 text-tx-secondary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-amber-100">
                        Validation Summary
                      </h2>
                      <p className="text-xs text-amber-300/70">
                        Please fix the following issues
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowValidationSummary(false)}
                    className="text-amber-300/70 hover:text-amber-100"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {validationSummary.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm text-amber-300/90"
                    >
                      <AlertCircle className="size-4 shrink-0" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Duplicate Detection Warning */}
            {duplicates.length > 0 && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 backdrop-blur-sm">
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

            {/* Song Information Section */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <Music2 className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-primary">
                    Song Information
                  </h2>
                  <p className="text-xs text-tx-muted">
                    Basic details about the song
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-tx-primary">
                    Song Title *
                  </Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="Enter song title"
                    className={`bg-white/5 border text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50 focus:ring-cyan-500/10 ${
                      errors.title ? "border-cyan-500/50" : "border-white/10"
                    }`}
                  />
                  {errors.title && (
                    <p className="text-xs text-cyan-400 flex items-center gap-1">
                      <AlertCircle className="size-3" />
                      {errors.title}
                    </p>
                  )}
                  {isCheckingDuplicates && (
                    <p className="text-xs text-amber-400 flex items-center gap-1">
                      <Loader2 className="size-3 animate-spin" />
                      Checking for duplicates...
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subtitle" className="text-tx-primary">
                    Subtitle
                  </Label>
                  <Input
                    id="subtitle"
                    value={formData.subtitle}
                    onChange={(e) => updateField("subtitle", e.target.value)}
                    placeholder="Optional subtitle or version"
                    className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50 focus:ring-cyan-500/10"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-tx-primary">Artists *</Label>
                  <MultiArtistSelector
                    value={artistIds}
                    onValueChange={(ids, names) => {
                      setArtistIds(ids);
                      setArtistNames(names);
                      setHasUnsavedChanges(true);
                    }}
                    required
                    placeholder="Search and select artists..."
                    error={errors.artist}
                  />
                  {errors.artist && (
                    <p className="text-xs text-cyan-400 flex items-center gap-1">
                      <AlertCircle className="size-3" />
                      {errors.artist}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-artist" className="text-tx-primary">
                    Add Artist Manually
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="manual-artist"
                      value={manualArtistInput}
                      onChange={(e) => setManualArtistInput(e.target.value)}
                      placeholder="Type artist name if not in list"
                      className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50"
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
                      className="bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-600 hover:to-violet-700 text-tx-primary"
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
                    <Label htmlFor="album" className="text-tx-primary">
                      Album
                    </Label>
                    <Input
                      id="album"
                      value={formData.album}
                      onChange={(e) => updateField("album", e.target.value)}
                      placeholder="Album name"
                      className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50"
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
                        if (value !== "Other") {
                          setCustomGenre("");
                        }
                      }}
                    >
                      <SelectTrigger
                        className={`bg-white/5 border text-tx-primary focus:border-cyan-500/50 ${
                          errors.genre
                            ? "border-cyan-500/50"
                            : "border-white/10"
                        }`}
                      >
                        <SelectValue placeholder="Select genre" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-white/10 text-tx-primary max-h-60">
                        {GENRES.map((g) => (
                          <SelectItem
                            key={g}
                            value={g}
                            className="text-tx-primary"
                          >
                            {g}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {formData.genre === "Other" && (
                      <div className="mt-2">
                        <Input
                          id="custom-genre"
                          type="text"
                          value={customGenre}
                          onChange={(e) => {
                            setCustomGenre(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="Type your genre..."
                          className={`bg-white/5 border text-tx-primary placeholder:text-tx-muted ${
                            errors.genre
                              ? "border-cyan-500/50"
                              : "border-white/10"
                          }`}
                        />
                      </div>
                    )}
                    {errors.genre && (
                      <p className="text-xs text-cyan-400 flex items-center gap-1">
                        <AlertCircle className="size-3" />
                        {errors.genre}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language" className="text-tx-primary">
                      Language *
                    </Label>
                    <Select
                      value={formData.language}
                      onValueChange={(value) => updateField("language", value)}
                    >
                      <SelectTrigger
                        className={`bg-white/5 border text-tx-primary focus:border-cyan-500/50 ${
                          errors.language
                            ? "border-cyan-500/50"
                            : "border-white/10"
                        }`}
                      >
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#111A32] border-white/10 text-tx-primary">
                        {LANGUAGES.map((l) => (
                          <SelectItem
                            key={l}
                            value={l}
                            className="text-tx-primary"
                          >
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.language && (
                      <p className="text-xs text-cyan-400 flex items-center gap-1">
                        <AlertCircle className="size-3" />
                        {errors.language}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="releaseDate" className="text-tx-primary">
                    Release Date
                  </Label>
                  <Input
                    id="releaseDate"
                    type="date"
                    value={formData.releaseDate}
                    onChange={(e) => updateField("releaseDate", e.target.value)}
                    className="bg-white/5 border-white/10 text-tx-primary focus:border-cyan-500/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-tx-primary">
                    Song Description
                  </Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Enter song description or notes..."
                    rows={3}
                    className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50 resize-none"
                  />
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
                      className="text-tx-primary cursor-pointer"
                    >
                      Explicit Content
                    </Label>
                  </div>
                </div>
              </div>
            </div>

            {/* Audio Studio Section */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <Music2 className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">
                    Audio Studio
                  </h2>
                  <p className="text-xs text-violet-300/70">
                    Upload or link your audio file
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <MediaSourceSelector
                  label="Audio Source"
                  source={audioSource}
                  onSourceChange={setAudioSource}
                  required
                >
                  {audioSource === "upload" ? (
                    <div className="space-y-3">
                      {renderUploadField(
                        "audio",
                        "Audio File",
                        <Music2 className="size-5 text-tx-primary" />,
                        "audio/mpeg,audio/wav,audio/flac,audio/ogg,audio/aac,audio/mp4,audio/x-m4a,audio/mp3",
                        audio,
                        audioRef,
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <AudioUrlInput
                        url={audio.url}
                        onUrlChange={(value) => {
                          setAudio((prev) => ({ ...prev, url: value }));
                          setFormData((prev) => ({ ...prev, audioUrl: value }));
                          setHasUnsavedChanges(true);
                        }}
                        onReady={(result) => {
                          setAudio((prev) => ({
                            ...prev,
                            urlStatus: "ready",
                            urlMessage: result.valid
                              ? result.duration
                                ? `Audio ready — ${formatDuration(result.duration)}`
                                : "Audio URL connected (playback metadata unavailable)"
                              : "Audio URL not valid",
                            urlDuration: result.duration,
                          }));
                          setAudioDuration(result.duration);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.audio;
                            return next;
                          });
                          setHasUnsavedChanges(true);
                        }}
                        onError={(message) => {
                          setAudio((prev) => ({
                            ...prev,
                            urlStatus: "error",
                            urlMessage: message,
                            urlDuration: null,
                            previewUrl: null,
                          }));
                          setAudioDuration(null);
                        }}
                      />
                      {audio.urlStatus === "ready" && audio.url && (
                        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <Clock className="size-4 text-cyan-400" />
                              <span className="text-sm text-tx-primary">
                                Duration: {formatDuration(audio.urlDuration)}
                              </span>
                            </div>
                          </div>
                          <AudioUrlPreview
                            src={audio.url}
                            duration={audio.urlDuration}
                            initialDuration={audio.urlDuration}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </MediaSourceSelector>
              </div>
            </div>

            {/* Artwork & Video Section */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <ImageIcon className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">
                    Artwork & Video
                  </h2>
                  <p className="text-xs text-violet-300/70">
                    Cover image and optional music video
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <MediaSourceSelector
                  label="Cover Image"
                  source={coverSource}
                  onSourceChange={setCoverSource}
                  required
                >
                  {coverSource === "upload" ? (
                    <div className="space-y-3">
                      {renderUploadField(
                        "cover",
                        "Cover Image",
                        <ImageIcon className="size-5 text-tx-primary" />,
                        "image/jpeg,image/png,image/webp,image/gif",
                        cover,
                        coverRef,
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <ImageUrlInput
                        url={cover.url}
                        onUrlChange={(value) => {
                          setCover((prev) => ({ ...prev, url: value }));
                          setFormData((prev) => ({ ...prev, coverUrl: value }));
                          setHasUnsavedChanges(true);
                        }}
                        onReady={(src) => {
                          setCover((prev) => ({
                            ...prev,
                            urlStatus: "ready",
                            urlMessage: "Image ready",
                            previewUrl: src,
                          }));
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.cover;
                            return next;
                          });
                          setHasUnsavedChanges(true);
                        }}
                        onError={(message) => {
                          setCover((prev) => ({
                            ...prev,
                            urlStatus: "error",
                            urlMessage: message,
                            previewUrl:
                              prev.previewUrl &&
                              prev.previewUrl.startsWith("blob:")
                                ? prev.previewUrl
                                : null,
                          }));
                        }}
                      />
                      {cover.urlStatus !== "idle" &&
                        renderMediaValidation(
                          cover.urlStatus,
                          cover.urlMessage,
                        )}
                      {cover.previewUrl && cover.urlStatus === "ready" && (
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-white/5">
                          <SafeImage
                            src={cover.previewUrl}
                            alt="Cover preview"
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 50vw"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </MediaSourceSelector>

                <VideoSourceSelector
                  source={videoSource}
                  onSourceChange={setVideoSource}
                >
                  {videoSource === "youtube" ? (
                    <div className="space-y-3">
                      <YouTubeVideoInput
                        url={video.url}
                        onUrlChange={(value) => {
                          setVideo((prev) => ({ ...prev, url: value }));
                          setHasUnsavedChanges(true);
                        }}
                        onReady={(src, videoId) => {
                          setVideo((prev) => ({
                            ...prev,
                            urlStatus: "ready",
                            urlMessage: "YouTube video ready",
                            previewUrl: getYouTubeThumbnailUrl(src),
                            youtubeVideoId: videoId,
                          }));
                          setHasUnsavedChanges(true);
                        }}
                        onError={(message) => {
                          setVideo((prev) => ({
                            ...prev,
                            urlStatus: "error",
                            urlMessage: message,
                            previewUrl: null,
                            youtubeVideoId: undefined,
                          }));
                        }}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {renderUploadField(
                        "video",
                        "Video File (Optional)",
                        <Video className="size-5 text-tx-primary" />,
                        "video/mp4,video/webm,video/ogg,video/quicktime",
                        video,
                        videoRef,
                      )}
                    </div>
                  )}
                </VideoSourceSelector>
              </div>
            </div>

            {/* Lyrics & Additional Media */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <Edit3 className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">
                    Lyrics & Additional Media
                  </h2>
                  <p className="text-xs text-violet-300/70">
                    Write lyrics and optional external links
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <LyricsEditor
                  value={formData.lyrics}
                  onChange={(value) => updateField("lyrics", value)}
                  placeholder="Write or paste lyrics here..."
                  maxLength={10000}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="externalUrl" className="text-tx-primary">
                      External Reference URL
                    </Label>
                    <Input
                      id="externalUrl"
                      value={formData.externalUrl}
                      onChange={(e) =>
                        updateField("externalUrl", e.target.value)
                      }
                      placeholder="https://example.com/song"
                      className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="promotionalArtworkUrl"
                      className="text-tx-primary"
                    >
                      Promotional Artwork URL
                    </Label>
                    <Input
                      id="promotionalArtworkUrl"
                      value={formData.promotionalArtworkUrl}
                      onChange={(e) =>
                        updateField("promotionalArtworkUrl", e.target.value)
                      }
                      placeholder="https://example.com/artwork"
                      className="bg-white/5 border-white/10 text-tx-primary placeholder:text-tx-muted focus:border-cyan-500/50"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Settings */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="mb-6 flex items-center gap-3 w-full text-left"
              >
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                  <Settings className="size-5 text-tx-secondary" />
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-tx-primary">
                    Advanced Settings
                  </h2>
                  <p className="text-xs text-tx-muted">
                    Visibility and publishing options
                  </p>
                </div>
                <ChevronDown
                  className={`size-4 text-tx-muted transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="visibility" className="text-tx-primary">
                        Visibility
                      </Label>
                      <Select
                        value={formData.visibility}
                        onValueChange={(value) =>
                          updateField("visibility", value)
                        }
                      >
                        <SelectTrigger className="bg-white/5 border-white/10 text-tx-primary">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-white/10">
                          <SelectItem value="public" className="text-tx-primary">
                            Public
                          </SelectItem>
                          <SelectItem
                            value="unlisted"
                            className="text-tx-primary"
                          >
                            Unlisted
                          </SelectItem>
                          <SelectItem value="private" className="text-tx-primary">
                            Private
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Video Quality Management */}
            <VideoQualityManager
              songId={undefined}
              onQualitiesChange={_setVideoQualities}
            />
          </div>

          {/* Right Column - Live Preview & Tools */}
          <div className="space-y-6">
            {/* Publishing Checklist */}
            <PublishChecklist
              items={[
                {
                  id: "title",
                  label: "Song Title",
                  completed: required.title,
                  required: true,
                },
                {
                  id: "artists",
                  label: "Artists",
                  completed: required.artists,
                  required: true,
                },
                {
                  id: "genre",
                  label: "Genre",
                  completed: required.genre,
                  required: true,
                },
                {
                  id: "language",
                  label: "Language",
                  completed: required.language,
                  required: true,
                },
                {
                  id: "audio",
                  label: "Audio",
                  completed: required.audio,
                  required: true,
                },
                {
                  id: "cover",
                  label: "Cover Image",
                  completed: required.cover,
                  required: true,
                },
              ]}
            />

            {/* Live Preview Studio */}
            <div className="w-full max-w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                    <Eye className="size-5 text-tx-secondary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-tx-primary">
                      Live Preview Studio
                    </h2>
                    <p className="text-xs text-tx-muted">
                      Real-time song preview
                    </p>
                  </div>
                </div>
                <div className="w-full overflow-x-auto sm:w-auto scrollbar-thin scrollbar-track-white/10 scrollbar-thumb-white/20 hover:scrollbar-thumb-white/30">
                  <div className="inline-flex gap-1.5 p-1.5 bg-white/5 rounded-xl border border-white/10">
                    {PREVIEW_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPreviewMode(mode)}
                        className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                          previewMode === mode
                            ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-primary shadow-lg shadow-cyan-500/20"
                            : "text-tx-muted hover:text-tx-hover hover:bg-white/10"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-white/5">
                <LivePreview
                  mode={previewMode}
                  draft={appearanceDraft}
                  title={formData.title || "Song Title"}
                  subtitle={
                    [...new Set([...artistNames, ...manualArtists])].join(
                      ", ",
                    ) || "Artist Name"
                  }
                  album={formData.album || undefined}
                  genre={displayGenre || undefined}
                  coverUrl={
                    coverSource === "url"
                      ? cover.url
                      : cover.previewUrl || undefined
                  }
                  isExplicit={formData.explicit}
                  visibility={
                    formData.visibility as "public" | "private" | "unlisted"
                  }
                  duration={
                    audioDuration !== null
                      ? audioDuration
                      : audio.urlDuration !== null
                        ? audio.urlDuration
                        : undefined
                  }
                />
              </div>
            </div>

            {/* Advanced Color Studio */}
            <ColorLab
              draft={appearanceDraft}
              onUpdateToken={updateToken}
              onUpdateGradient={updateGradient}
              onUpdateBlend={updateBlend}
              onUpdateHarmony={updateHarmony}
              onReset={resetAppearance}
              onApplyPreset={applyPreset}
            />

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="w-full border-white/10 bg-white/5 text-tx-primary hover:bg-white/10"
              >
                <RefreshCw className="mr-2 size-4" />
                Reset Form
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
