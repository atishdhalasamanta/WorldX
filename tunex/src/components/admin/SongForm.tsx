"use client";

import { useState, useEffect, useMemo, useRef, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  Music2,
  ImageIcon,
  Video,
  X,
  Loader2,
  ArrowLeft,
  AlertCircle,
  Calendar,
  Eye,
  EyeOff,
  Shield,
  Play,
  FileAudio,
  Settings,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiArtistSelector } from "@/components/admin/MultiArtistSelector";
import { VideoQualityManager } from "@/components/admin/VideoQualityManager";
import { VideoSourceSelector } from "@/components/admin/VideoSourceSelector";
import { YouTubeVideoInput } from "@/components/admin/media/YouTubeVideoInput";
import { uploadToCloudinaryClient } from "@/lib/cloudinary/client-upload";
import { getSongById, type Song } from "@/app/admin/actions/songs";
import { resolveSongCoverUrl } from "@/lib/songs/cover-utils";
import { createManualArtist } from "@/app/admin/actions/artists";
import { getAudioDurationFromFile } from "@/lib/utils";
import { getYouTubeId } from "@/lib/video/youtube";
import { useStudioDraft, ColorLab, LivePreview, PREVIEW_MODES, type AppearanceDraft, appearanceDraftToTuneXTheme } from "@/components/studio";
import { StudioShell, StudioSection, GenreSelector, MoodSelector, LanguageSelector, GENRE_OPTIONS } from "@/components/admin/studio";
import { AudioPreviewWidget } from "@/components/admin/AudioPreviewWidget";

/* ------------------------------------------------------------------ */
/*  Props                                                             */
/* ------------------------------------------------------------------ */

type SongFormProps = {
  mode: "create" | "edit";
  songId?: string;
  initialData?: Partial<Song> & { id?: string; custom_theme?: string | null };
  onSuccess?: (data: { id: string; title: string; artist: string; cover_url?: string | null; duration?: number | null }) => void;
  onCancel?: () => void;
  redirectPath?: string;
};

type StatusOption = { value: Song["status"]; label: string };

const STATUS_OPTIONS: StatusOption[] = [
  { value: "active", label: "Active" },
  { value: "draft", label: "Draft" },
  { value: "inactive", label: "Inactive" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
];

const _GENRE_OPTIONS = [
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

const LANGUAGE_OPTIONS = [
  "Hindi",
  "English",
  "Punjabi",
  "Bengali",
  "Odia",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Gujarati",
  "Bhojpuri",
  "Urdu",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Korean",
  "Arabic",
  "Other",
];

const MOOD_OPTIONS = [
  "Happy",
  "Chill",
  "Focus",
  "Workout",
  "Romantic",
  "Party",
  "Sad",
  "Travel",
  "Devotional",
  "Other",
];


/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

type MediaSourceInputProps = {
  label: string;
  icon: React.ReactNode;
  file: File | null;
  url: string;
  accept: string;
  onFileChange: (file: File | null) => void;
  onUrlChange: (url: string) => void;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  previewUrl?: string | null;
  onRemoveFile?: () => void;
  onRemoveUrl?: () => void;
};

function MediaSourceInput({
  label,
  icon,
  file,
  url,
  accept,
  onFileChange,
  onUrlChange,
  required = false,
  error,
  disabled = false,
  previewUrl,
  onRemoveFile,
  onRemoveUrl,
}: MediaSourceInputProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [imgStatus, setImgStatus] = useState<{ src: string; status: "loaded" | "error" } | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- Object URL lifecycle must be created and revoked inside an effect */
  useEffect(() => {
    if (file && file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setThumbUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setThumbUrl(null);
      };
    }
    setThumbUrl(null);
  }, [file]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const activePreview = previewUrl || thumbUrl;
  // Keyed by the current source so loading/error state resets automatically when the source changes.
  const imageLoading = Boolean(activePreview) && imgStatus?.src !== activePreview;
  const imageError =
    Boolean(activePreview) && imgStatus?.src === activePreview && imgStatus.status === "error";

  const handleImageLoad = () => {
    if (activePreview) setImgStatus({ src: activePreview, status: "loaded" });
  };

  const handleImageError = () => {
    if (activePreview) setImgStatus({ src: activePreview, status: "error" });
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-[#8B5CF6]">
            Upload File
            {required && <span className="ml-1 text-[#06B6D4]">*</span>}
          </p>
          {(activePreview || url) && (
            <button
              type="button"
              onClick={() => {
                if (onRemoveFile) onRemoveFile();
                if (onRemoveUrl) onRemoveUrl();
              }}
              className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition"
              title="Clear all"
            >
              <X className="size-3.5" />
              Clear
            </button>
          )}
        </div>
        <label className="group relative flex min-h-[4.25rem] cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#6366F1]/25 bg-[#111A32] px-4 py-2 transition-all hover:border-[#06B6D4]/50">
          {activePreview ? (
            <div
              className="size-12 shrink-0 overflow-hidden rounded-lg relative border border-cyan-500/20 bg-[#111A32]/90"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (activePreview && !activePreview.startsWith("blob:")) {
                  window.open(activePreview, "_blank", "noopener,noreferrer");
                }
              }}
              title="Click to preview"
            >
              {file?.type.startsWith("video/") ? (
                <video src={activePreview} className="h-full w-full object-cover" muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePreview}
                  alt={label}
                  className="h-full w-full object-cover cursor-pointer"
                />
              )}
            </div>
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#A0B0D8]">
              {file
                ? file.name
                : activePreview
                  ? `Current ${label.toLowerCase()} loaded`
                  : `Choose ${label.toLowerCase()}`}
            </p>
            <p className="truncate text-xs text-[#8291AA]">
              {file
                ? `${file.size.toLocaleString()} bytes`
                : activePreview
                  ? "Click or drag to replace with a new file"
                  : "or drag and drop"}
            </p>
          </div>
          <input
            type="file"
            accept={accept}
            onChange={(e) => onFileChange(e.target.files?.[0] || null)}
            className="hidden"
            disabled={disabled}
          />
          {(file || activePreview) && onRemoveFile && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemoveFile();
              }}
              className="rounded-lg p-2 text-[#8291AA] transition hover:bg-[#17213B]/50 hover:text-rose-400"
              title="Remove file"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      <div className="flex items-center gap-2 text-center">
        <div className="flex-1 h-px bg-[#6366F1]/25" />
        <span className="text-xs text-[#8291AA]">OR</span>
        <div className="flex-1 h-px bg-[#6366F1]/25" />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
          {label} URL
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              type="url"
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder={`https://example.com/${label.toLowerCase()}`}
              className="h-12 w-full bg-[#111A32] text-[#B8C4D9] border-[#263451]/40 focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 placeholder:text-[#8291AA] pr-10"
              disabled={disabled}
            />
            {url && (
              <button
                type="button"
                onClick={() => {
                  onUrlChange("");
                  if (onRemoveUrl) onRemoveUrl();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8291AA] hover:text-[#A0B0D8] transition p-1"
                title="Clear URL"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          {url && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
              className="border-[#6366F1]/25 text-[#8291AA] hover:text-[#A0B0D8] shrink-0"
              title="Open URL in new tab"
            >
              <ExternalLink className="size-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Live Image Preview & Working Actions */}
      {label === "Cover Image" && (
        activePreview ? (
          <div className="relative rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 p-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div 
                className="relative size-32 rounded-xl overflow-hidden border border-[#6366F1]/30 bg-[#111A32] cursor-pointer group shrink-0"
                onClick={() => {
                  if (activePreview && !activePreview.startsWith("blob:")) {
                    window.open(activePreview, "_blank", "noopener,noreferrer");
                  }
                }}
                title="Click to view full image"
              >
                {imageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#111A32]/60 z-10 pointer-events-none">
                    <Loader2 className="size-8 animate-spin text-[#06B6D4]" />
                  </div>
                )}
                {imageError ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#111A32] text-[#8291AA]">
                    <AlertCircle className="size-8 mb-2 text-amber-400" />
                    <p className="text-xs">Failed to load preview</p>
                  </div>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePreview}
                      alt={`${label} preview`}
                      className="size-full object-cover transition-transform group-hover:scale-105"
                      onLoad={handleImageLoad}
                      onError={handleImageError}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 text-tx-primary">
                      <Eye className="size-6" />
                    </div>
                  </>
                )}
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left min-w-0">
                <p className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                  Cover Preview
                </p>
                <p className="text-xs text-[#A0B0D8] truncate font-mono">
                  {file ? file.name : activePreview}
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  {activePreview && !activePreview.startsWith("blob:") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(activePreview, "_blank", "noopener,noreferrer")}
                      className="border-cyan-500/25 bg-[#111A32] text-xs text-cyan-300 hover:bg-cyan-500/10"
                    >
                      <ExternalLink className="mr-1.5 size-3.5" />
                      View Image
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (onRemoveFile) onRemoveFile();
                      if (onRemoveUrl) onRemoveUrl();
                    }}
                    className="border-rose-500/20 bg-rose-500/10 text-xs text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <X className="mr-1.5 size-3.5" />
                    Remove Cover
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-cyan-500/20 bg-[#111A32]/40 p-4 text-center">
            <ImageIcon className="mx-auto size-7 text-cyan-400/40 mb-1" />
            <p className="text-xs text-slate-400 font-medium">No cover image currently set</p>
            <p className="text-[11px] text-[#8291AA] mt-0.5">Upload a cover file or paste an image URL above</p>
          </div>
        )
      )}

      {error && (
        <Alert variant="destructive" className="border-[#06B6D4]/30 bg-[#06B6D4]/5 py-2">
          <AlertCircle className="size-3.5 shrink-0" />
          <AlertDescription className="text-xs text-[#06B6D4]">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                    */
/* ------------------------------------------------------------------ */

export default function SongForm({
  mode,
  songId: propSongId,
  initialData: propInitialData,
  onSuccess,
  onCancel,
  redirectPath,
}: SongFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const songId = mode === "edit" ? propSongId : undefined;
  const isEdit = mode === "edit";

  /* ---------- load existing song in edit mode ---------- */
  const [loadingSong, setLoadingSong] = useState(isEdit && !propInitialData);
  const [loadError, setLoadError] = useState<string | null>(null);

  /* ---------- form fields ---------- */
  const initial = propInitialData as (Partial<Song> & { id?: string }) | undefined;
  const [title, setTitle] = useState(initial?.title || "");
  const [artistIds, setArtistIds] = useState<string[]>(initial?.artist_ids || []);
  const [artistNames, setArtistNames] = useState<string[]>(() => {
    const artistsData = (initial?.artists || []) as Array<{ id: string; name: string; slug: string; photo_url?: string }>;
    const namesFromArtists = artistsData.map((a) => a.name).filter((n): n is string => Boolean(n));
    return namesFromArtists.length > 0 ? namesFromArtists : initial?.artist ? [initial.artist] : [];
  });
  const [manualArtists, setManualArtists] = useState<string[]>([]);
  const [manualArtistInput, setManualArtistInput] = useState("");
  const [album, setAlbum] = useState(initial?.album || "");
  const initialGenreRaw = initial?.genre || "";
  const isInitialGenrePredefined = (GENRE_OPTIONS as readonly string[]).includes(initialGenreRaw);
  const [genre, setGenre] = useState(
    isInitialGenrePredefined ? initialGenreRaw : initialGenreRaw ? "Other" : ""
  );
  const [customGenre, setCustomGenre] = useState(
    isInitialGenrePredefined ? "" : initialGenreRaw
  );
  const initialLanguageRaw = initial?.language || "";
  const isInitialLanguagePredefined = (LANGUAGE_OPTIONS as readonly string[]).includes(initialLanguageRaw);
  const [language, setLanguage] = useState(
    isInitialLanguagePredefined ? initialLanguageRaw : initialLanguageRaw ? "Other" : ""
  );
  const [customLanguage, setCustomLanguage] = useState(
    isInitialLanguagePredefined ? "" : initialLanguageRaw
  );
  const initialMoodRaw = initial?.mood || "";
  const isInitialMoodPredefined = (MOOD_OPTIONS as readonly string[]).includes(initialMoodRaw);
  const [mood, setMood] = useState(
    isInitialMoodPredefined ? initialMoodRaw : initialMoodRaw ? "Other" : ""
  );
  const [customMood, setCustomMood] = useState(
    isInitialMoodPredefined ? "" : initialMoodRaw
  );
  const [releaseDate, setReleaseDate] = useState(initial?.release_date || "");
  const [lyrics, setLyrics] = useState(initial?.lyrics || "");
  const [status, setStatus] = useState<string>(initial?.status || "active");
  const [duration, setDuration] = useState<number | null>(
    isEdit && propInitialData?.duration != null ? Math.round(Number(propInitialData.duration)) : null
  );
  const [isExplicit, setIsExplicit] = useState(Boolean(propInitialData?.explicit));
  const [visibility, setVisibility] = useState<"public" | "private">(
    (propInitialData?.visibility as "public" | "private") || "public"
  );

  /* ---------- media ---------- */
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoThumbnailFile, setVideoThumbnailFile] = useState<File | null>(null);

  const initialCover =
    (propInitialData ? resolveSongCoverUrl(propInitialData) : null) ||
    propInitialData?.cover_url ||
    propInitialData?.image_url ||
    ((propInitialData as Record<string, unknown>)?.thumbnail_url as string) ||
    propInitialData?.thumbnail ||
    (((propInitialData as Record<string, unknown>)?.movies as Record<string, unknown>)?.poster_url as string) ||
    "";

  const [audioUrl, setAudioUrl] = useState(propInitialData?.audio_url || "");
  const [coverUrl, setCoverUrl] = useState(initialCover);
  const [videoUrl, setVideoUrl] = useState(propInitialData?.video_url || "");
  const [videoSource, setVideoSource] = useState<"youtube" | "upload">("upload");
  const [videoFileSource, setVideoFileSource] = useState<"file" | "url">("file");
  const [youtubeVideoId, setYoutubeVideoId] = useState(() => {
    const initialUrl = propInitialData?.video_url || "";
    return initialUrl && getYouTubeId(initialUrl) ? getYouTubeId(initialUrl)! : "";
  });

  const [coverPreview, setCoverPreview] = useState<string | null>(
    isEdit && initialCover ? initialCover : null
  );
  const initialCoverSyncedRef = useRef(false);
  const [isCoverRemoved, setIsCoverRemoved] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Cover must be re-seeded when the song payload arrives asynchronously */
  useEffect(() => {
    if (initialCoverSyncedRef.current || !propInitialData) return;
    const resolvedCover =
      resolveSongCoverUrl(propInitialData) ||
      propInitialData.cover_url ||
      propInitialData.image_url ||
      ((propInitialData as Record<string, unknown>).thumbnail_url as string) ||
      propInitialData.thumbnail ||
      (((propInitialData as Record<string, unknown>).movies as Record<string, unknown>)?.poster_url as string) ||
      "";
    if (resolvedCover) {
      setCoverUrl(resolvedCover);
      setCoverPreview(resolvedCover);
    }
    initialCoverSyncedRef.current = true;
  }, [propInitialData]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* ---------- upload state ---------- */
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const [detectedDuration, setDetectedDuration] = useState<number | null>(null);

  /* ---------- errors ---------- */
  const [errors, setErrors] = useState<{
    title?: string;
    artist?: string;
    genre?: string;
    language?: string;
    mood?: string;
    audio?: string;
    cover?: string;
  }>({});

  /* ---------- studio preview ---------- */
  const [previewMode, setPreviewMode] = useState<(typeof PREVIEW_MODES)[number]>("Full Experience");
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  const customThemeJson = propInitialData?.custom_theme;
  const initialAppearance = useMemo(() => {
    if (!isEdit || !customThemeJson) return undefined;
    try {
      return JSON.parse(customThemeJson) as AppearanceDraft;
    } catch {
      return undefined;
    }
  }, [isEdit, customThemeJson]);

  const { draft: appearanceDraft, updateToken, updateGradient, updateBlend, updateHarmony, reset: resetAppearance, applyPreset } = useStudioDraft(initialAppearance);

  useEffect(() => {
    return () => {
      if (coverPreview && coverPreview.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreview);
      }
    };
  }, [coverPreview]);

  useEffect(() => {
    if (!fullscreenPreview) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFullscreenPreview(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [fullscreenPreview]);

  /* ---------- load song data in edit mode ---------- */
  useEffect(() => {
    if (!isEdit || !songId || propInitialData) {
      if (isEdit && !songId && !propInitialData) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoadError("Song ID is required for edit mode.");
      }
      return;
    }

    let cancelled = false;
    setLoadingSong(true);
    setLoadError(null);

    getSongById(songId)
      .then((song) => {
        if (cancelled) return;
        if (!song) {
          setLoadError("Song not found.");
          return;
        }
        setTitle(song.title || "");
        setArtistIds(song.artist_ids || (song.artist_id ? [song.artist_id] : []));
        const songArtists = song.artists || [];
        const loadedNames = songArtists.map((a) => a.name).filter((n): n is string => Boolean(n));
        setArtistNames(loadedNames.length > 0 ? loadedNames : song.artist ? [song.artist] : []);
        setAlbum(song.album || "");
        const loadedGenre = song.genre || "";
        const isLoadedGenrePredefined = (GENRE_OPTIONS as readonly string[]).includes(loadedGenre);
        if (isLoadedGenrePredefined) {
          setGenre(loadedGenre);
          setCustomGenre("");
        } else if (loadedGenre) {
          setGenre("Other");
          setCustomGenre(loadedGenre);
        } else {
          setGenre("");
          setCustomGenre("");
        }
        const loadedLanguage = song.language || "";
        const isLoadedLanguagePredefined = (LANGUAGE_OPTIONS as readonly string[]).includes(loadedLanguage);
        if (isLoadedLanguagePredefined) {
          setLanguage(loadedLanguage);
          setCustomLanguage("");
        } else if (loadedLanguage) {
          setLanguage("Other");
          setCustomLanguage(loadedLanguage);
        } else {
          setLanguage("");
          setCustomLanguage("");
        }
        const loadedMood = song.mood || "";
        const isLoadedMoodPredefined = (MOOD_OPTIONS as readonly string[]).includes(loadedMood);
        if (isLoadedMoodPredefined) {
          setMood(loadedMood);
          setCustomMood("");
        } else if (loadedMood) {
          setMood("Other");
          setCustomMood(loadedMood);
        } else {
          setMood("");
          setCustomMood("");
        }
        setReleaseDate(song.release_date || "");
        setLyrics(song.lyrics || "");
        setStatus(song.status || "active");
        setDuration(song.duration != null ? Math.round(Number(song.duration)) : null);
        setIsExplicit(Boolean(song.explicit));
        setVisibility((song.visibility as "public" | "private") || "public");
        setAudioUrl(song.audio_url || "");
        const resolvedCover =
          resolveSongCoverUrl(song) ||
          song.cover_url ||
          song.image_url ||
          ((song as Record<string, unknown>).thumbnail_url as string) ||
          song.thumbnail ||
          (((song as Record<string, unknown>).movies as Record<string, unknown>)?.poster_url as string) ||
          "";
        setCoverUrl(resolvedCover);
        setVideoUrl(song.video_url || "");
        if (resolvedCover) {
          setCoverPreview(resolvedCover);
          setIsCoverRemoved(false);
        }
        initialCoverSyncedRef.current = true;
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Failed to load song:", err);
          setLoadError("Failed to load song data.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSong(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEdit, songId, propInitialData]);

  /* ---------- media handlers ---------- */
  const handleCoverChange = (file: File | null) => {
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
      setCoverUrl("");
      setIsCoverRemoved(false);
      setErrors((prev) => ({ ...prev, cover: undefined }));
    }
  };

const handleCoverUrlChange = (url: string) => {
    setCoverUrl(url);
    if (url.trim()) {
      setCoverPreview(url.trim());
      setCoverFile(null);
      setIsCoverRemoved(false);
      setErrors((prev) => ({ ...prev, cover: undefined }));
    } else {
      setCoverPreview(null);
      setCoverFile(null);
      setIsCoverRemoved(false);  // Added: Reset when URL is cleared to ensure clean state
      setErrors((prev) => ({ ...prev, cover: undefined }));
    }
  };

  const handleAudioFileChange = async (file: File | null) => {
    setAudioFile(file);
    setDetectedDuration(null);
    if (file) {
      setAudioUrl("");
      setErrors((prev) => ({ ...prev, audio: undefined }));
      const dur = await getAudioDurationFromFile(file);
      setDetectedDuration(dur);
      if (isEdit && dur !== null && Number.isFinite(dur)) {
        setDuration(dur);
      }
    }
  };

  const handleAudioUrlChange = (url: string) => {
    setAudioUrl(url);
    setDetectedDuration(null);
    if (url) {
      setAudioFile(null);
      setErrors((prev) => ({ ...prev, audio: undefined }));
    }
  };

  const handleVideoFileChange = (file: File | null) => {
    setVideoFile(file);
    if (file) setVideoUrl("");
  };

  const handleVideoUrlChange = (url: string) => {
    setVideoUrl(url);
    if (url) setVideoFile(null);
  };

  const handleVideoThumbnailChange = (file: File | null) => {
    setVideoThumbnailFile(file);
  };

  /* ---------- remove media ---------- */
  const handleRemoveAudio = () => {
    setAudioFile(null);
    setAudioUrl("");
    setDetectedDuration(null);
  };

  const handleRemoveCover = () => {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(null);
    setCoverPreview(null);
    setCoverUrl("");
    setIsCoverRemoved(true);
  };

  const handleRemoveVideo = () => {
    setVideoFile(null);
    setVideoUrl("");
  };

  /* ---------- validation ---------- */
  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!title.trim()) newErrors.title = "Song title is required";

    if (
      artistIds.length === 0 &&
      manualArtists.length === 0 &&
      !manualArtistInput.trim()
    ) {
      newErrors.artist = "Please select or enter at least one artist";
    }

    const effectiveGenre = genre === "Other" || (!genre && customGenre.trim()) ? customGenre.trim() : genre;
    if (!effectiveGenre) newErrors.genre = "Please select a genre";
    else if (genre === "Other" && !customGenre.trim()) newErrors.genre = "Please enter a custom genre";

    if (mood === "Other" && !customMood.trim()) newErrors.mood = "Please enter a custom mood";

    if (!language) newErrors.language = "Please select a language";
    else if (language === "Other" && !customLanguage.trim()) newErrors.language = "Please enter a custom language";

    if (!audioFile && !audioUrl.trim()) newErrors.audio = "Please provide audio file or URL";
    if (!coverFile && !coverUrl.trim() && !coverPreview) newErrors.cover = "Please provide cover image";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ---------- submit ---------- */

  const handleAddManualArtist = async () => {
    const name = manualArtistInput.trim();
    if (!name) return;

    try {
      const result = await createManualArtist(name);
      setArtistIds((prev) => {
        if (prev.includes(result.id)) return prev;
        return [...prev, result.id];
      });
      setArtistNames((prev) => {
        if (prev.includes(result.name)) return prev;
        return [...prev, result.name];
      });
      setManualArtists((prev) => {
        if (prev.includes(result.name)) return prev;
        return [...prev, result.name];
      });
      setManualArtistInput("");
    } catch (err) {
      console.error("Failed to add manual artist:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to add artist",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsUploading(true);
    setUploadingImage(false);
    setUploadingAudio(false);
    setUploadingVideo(false);
    setImageProgress(0);
    setAudioProgress(0);
    setVideoProgress(0);

    try {
      const resolvedGenre =
        genre === "Other" || (!genre && customGenre.trim())
          ? customGenre.trim()
          : genre;
      const resolvedMood = mood === "Other" ? customMood.trim() : mood;
      const resolvedLanguage = language === "Other" ? customLanguage.trim() : language;
      const pendingManual = manualArtistInput.trim()
        ? Array.from(new Set([...manualArtists, manualArtistInput.trim()]))
        : manualArtists;
      const combinedNames = Array.from(
        new Set([...artistNames, ...pendingManual].filter(Boolean)),
      );
      const resolvedArtist =
        combinedNames.length > 0 ? combinedNames.join(", ") : (propInitialData?.artist || "");
      const resolvedArtistId = artistIds.length > 0 ? artistIds[0] : (propInitialData?.artist_id || "");

      if (isEdit && songId) {
        /* ==================== EDIT MODE ==================== */
        let finalAudioUrl = audioUrl.trim() || null;
        let finalCoverUrl = coverUrl.trim() || null;
        let finalVideoUrl = videoUrl.trim() || null;
        let coverPublicId: string | undefined;
        let audioPublicId: string | undefined;
        let videoPublicId: string | undefined;

        if (coverFile) {
          setUploadingImage(true);
          try {
            const r = await uploadToCloudinaryClient(coverFile, {
              resourceType: "image",
              folder: "tunex/songs/covers",
              onProgress: (p) => setImageProgress(p),
            });
            finalCoverUrl = r.secureUrl;
            coverPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Cover upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingImage(false);
            setImageProgress(0);
          }
        }

        if (audioFile) {
          setUploadingAudio(true);
          try {
            const r = await uploadToCloudinaryClient(audioFile, {
              resourceType: "audio",
              folder: "tunex/songs/audio",
              onProgress: (p) => setAudioProgress(p),
            });
            finalAudioUrl = r.secureUrl;
            audioPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Audio upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingAudio(false);
            setAudioProgress(0);
          }
        }

        if (videoFile) {
          setUploadingVideo(true);
          try {
            const r = await uploadToCloudinaryClient(videoFile, {
              resourceType: "video",
              folder: "tunex/songs/video",
              onProgress: (p) => setVideoProgress(p),
            });
            finalVideoUrl = r.secureUrl;
            videoPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Video upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingVideo(false);
            setVideoProgress(0);
          }
        }

        const fd = new FormData();
        fd.append("songId", songId);
        fd.append("title", title);
        fd.append("artist", resolvedArtist);
        fd.append("artist_id", resolvedArtistId);
        fd.append("artist_ids", JSON.stringify(artistIds));
        if (pendingManual.length > 0) fd.append("manual_artists", JSON.stringify(pendingManual));
        fd.append("album", album);
        fd.append("genre", resolvedGenre);
        fd.append("language", resolvedLanguage);
        fd.append("mood", resolvedMood);
        fd.append("lyrics", lyrics);
        fd.append("lyrics_type", lyrics.includes("[") ? "lrc" : "plain");
        fd.append("status", status);
        if (detectedDuration !== null && Number.isFinite(detectedDuration)) {
          fd.append("duration", String(Math.round(detectedDuration)));
        } else if (duration !== null && Number.isFinite(duration)) {
          fd.append("duration", String(Math.round(duration)));
        }
        fd.append("explicit", String(isExplicit));
        fd.append("visibility", visibility);

        if (finalCoverUrl) {
          fd.append("coverUrl", finalCoverUrl);
        }
        if (coverPublicId) {
          fd.append("cover_public_id", coverPublicId);
        }
        if (finalAudioUrl) {
          fd.append("audioUrl", finalAudioUrl);
        }
        if (audioPublicId) {
          fd.append("audio_public_id", audioPublicId);
        }

        if (isCoverRemoved || (!coverFile && !finalCoverUrl)) {
          fd.append("removeCover", "true");
        }
        if (!audioFile && !finalAudioUrl) {
          fd.append("removeAudio", "true");
        }

        if (videoSource === "youtube" && youtubeVideoId) {
          fd.append("videoUrl", `https://www.youtube.com/watch?v=${youtubeVideoId}`);
          fd.append("video_source_type", "youtube");
          fd.append("youtube_video_id", youtubeVideoId);
        } else if (finalVideoUrl) {
          fd.append("videoUrl", finalVideoUrl);
          fd.append("video_source_type", "upload");
          if (videoPublicId) {
            fd.append("video_public_id", videoPublicId);
          }
        } else if (!videoFile && !finalVideoUrl) {
          fd.append("removeVideo", "true");
        }

        if (videoThumbnailFile) {
          fd.append("videoThumbnailFile", videoThumbnailFile);
        }
        if (appearanceDraft) {
          fd.append("custom_theme", JSON.stringify(appearanceDraftToTuneXTheme(appearanceDraft)));
        }

        const res = await fetch("/api/songs", {
          method: "PUT",
          body: fd,
        });

        const result = await res.json().catch(() => null);
        if (!res.ok || !result?.success) {
          throw new Error(result?.error || `Update failed (${res.status})`);
        }

        const updated = result.data;
        toast({
          title: "Song updated",
          description: `"${title}" has been saved.`,
        });

        onSuccess?.({
          id: updated.id || songId,
          title: updated.title || title,
          artist: updated.artist || resolvedArtist,
          cover_url: updated.cover_url,
          duration: updated.duration,
        });

        if (redirectPath) {
          router.push(redirectPath);
        } else if (onCancel) {
          onCancel();
        }
      } else {
        /* ==================== CREATE MODE ==================== */
        let finalAudioUrl = audioUrl.trim() || null;
        let finalCoverUrl = coverUrl.trim() || null;
        let finalVideoUrl = videoUrl.trim() || null;
        let coverPublicId: string | undefined;
        let audioPublicId: string | undefined;
        let videoPublicId: string | undefined;

        if (coverFile) {
          setUploadingImage(true);
          try {
            const r = await uploadToCloudinaryClient(coverFile, {
              resourceType: "image",
              folder: "tunex/songs/covers",
              onProgress: (p) => setImageProgress(p),
            });
            finalCoverUrl = r.secureUrl;
            coverPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Cover upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingImage(false);
            setImageProgress(0);
          }
        }

        if (audioFile) {
          setUploadingAudio(true);
          try {
            const r = await uploadToCloudinaryClient(audioFile, {
              resourceType: "audio",
              folder: "tunex/songs/audio",
              onProgress: (p) => setAudioProgress(p),
            });
            finalAudioUrl = r.secureUrl;
            audioPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Audio upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingAudio(false);
            setAudioProgress(0);
          }
        }

        if (videoFile) {
          setUploadingVideo(true);
          try {
            const r = await uploadToCloudinaryClient(videoFile, {
              resourceType: "video",
              folder: "tunex/songs/video",
              onProgress: (p) => setVideoProgress(p),
            });
            finalVideoUrl = r.secureUrl;
            videoPublicId = r.publicId;
          } catch (err) {
            throw new Error(
              `Video upload failed: ${err instanceof Error ? err.message : "Unknown error"}`
            );
          } finally {
            setUploadingVideo(false);
            setVideoProgress(0);
          }
        }

        const payload: Record<string, unknown> = {
          title,
          artist: resolvedArtist,
          artist_id: resolvedArtistId,
          artist_ids: artistIds,
          manual_artists: pendingManual,
          album,
          genre: resolvedGenre,
          language: resolvedLanguage,
          mood: resolvedMood,
          lyrics,
          lyrics_type: lyrics.includes("[") ? "lrc" : "plain",
          explicit: isExplicit,
          audio_url: finalAudioUrl,
          cover_url: finalCoverUrl,
          video_url: videoSource === "youtube" && youtubeVideoId ? `https://www.youtube.com/watch?v=${youtubeVideoId}` : finalVideoUrl,
          has_video: Boolean(videoSource === "youtube" ? youtubeVideoId : finalVideoUrl),
          cover_public_id: coverPublicId || null,
          audio_public_id: audioPublicId || null,
          video_public_id: videoPublicId || null,
          video_source_type: videoSource === "youtube" ? "youtube" : "upload",
          youtube_video_id: videoSource === "youtube" ? youtubeVideoId : null,
        };

        if (detectedDuration !== null && Number.isFinite(detectedDuration)) {
          payload.duration = Math.round(detectedDuration);
        }
        payload.custom_theme = appearanceDraftToTuneXTheme(appearanceDraft);

        const res = await fetch("/api/songs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        let result: { success: boolean; error?: string; data?: Record<string, unknown> } | null = null;
        try {
          result = await res.json();
        } catch {
          result = null;
        }

        if (!res.ok || !result?.success) {
          throw new Error(result?.error || `Upload failed (${res.status})`);
        }

        const created = result.data;
        if (!created?.id) throw new Error("Song created but no ID was returned.");

        toast({ title: "Song uploaded successfully!" });

        onSuccess?.({
          id: created.id as string,
          title: created.title as string,
          artist: created.artist as string,
          cover_url: created.cover_url as string | null | undefined,
          duration: created.duration as number | null | undefined,
        });

        if (redirectPath) {
          router.push(redirectPath);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      console.error("[SongForm] Submit error:", err);
      toast({
        title: isEdit ? "Error updating song" : "Upload failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadingImage(false);
      setUploadingAudio(false);
      setUploadingVideo(false);
      setImageProgress(0);
      setAudioProgress(0);
      setVideoProgress(0);
    }
  };

  /* ---------- navigation ---------- */
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else if (isEdit) {
      router.push("/admin/songs");
    } else {
      router.push(redirectPath || "/admin/songs");
    }
  };

  /* ---------- derived values ---------- */
  const activeGenre =
    genre === "Other" || (!genre && customGenre.trim())
      ? customGenre.trim()
      : genre;
  const activeMood = mood === "Other" ? customMood.trim() : mood;
  const activeLanguage = language === "Other" ? customLanguage.trim() : language;
  const activeCoverPreview =
    coverPreview || (coverUrl ? coverUrl : null);

  function resolvedArtistForPreview(): string {
    if (artistNames.length > 0) return artistNames[0];
    if (initial?.artist) return initial.artist;
    return "";
  }
  const activeArtistNames = artistNames.length > 0 ? artistNames : [resolvedArtistForPreview()];

  /* ---------- loading state ---------- */
  if (loadingSong) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "#050510" }}
      >
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-cyan-600/30 blur-xl opacity-50 animate-pulse" />
          <Loader2
            className="w-8 h-8 animate-spin relative"
            style={{ color: "#06B6D4" }}
          />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "#050510" }}
      >
        <div className="max-w-md rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-8 text-center">
          <AlertCircle className="mx-auto mb-4 size-12 text-[#06B6D4]" />
          <h2 className="mb-2 text-xl font-bold text-[#F8FAFC]">Song Not Found</h2>
          <p className="mb-6 text-sm text-[#8291AA]">{loadError}</p>
          <Button
            onClick={() => router.push("/admin/songs")}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium"
          >
            <ArrowLeft className="mr-2 size-4" />
            Back to Songs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <StudioShell
      title={isEdit ? `Edit Song` : `TuneX Music Studio`}
      subtitle={isEdit ? `${title || "Untitled Song"}` : "Upload a new song"}
      mode={mode}
      contentType="song"
      status={isEdit ? status : undefined}
      isSaving={isUploading}
      onSaveDraft={() => handleSubmit({ preventDefault: () => {} } as FormEvent<HTMLFormElement>)}
      onPublish={() => handleSubmit({ preventDefault: () => {} } as FormEvent<HTMLFormElement>)}
      onCancel={handleCancel}
      onPreview={() => setFullscreenPreview(true)}
      sidebar={
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/95 p-4 xl:sticky xl:top-0 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Live Preview</h2>
            <div className="flex items-center gap-2">
              <select
                value={previewMode}
                onChange={(e) => setPreviewMode(e.target.value as typeof previewMode)}
                className="h-8 rounded-lg border border-cyan-500/20 bg-[#111A32]/90 px-2 text-[10px] text-slate-100 outline-none focus:border-cyan-500/60"
              >
                {PREVIEW_MODES.map((mode) => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </select>
            </div>
          </div>
          <LivePreview
            mode={previewMode}
            draft={appearanceDraft}
            title={title || "Song Title"}
            subtitle={activeArtistNames.join(", ")}
            album={album}
            genre={activeGenre}
            mood={activeMood}
            language={activeLanguage}
            coverUrl={activeCoverPreview || undefined}
            isExplicit={isExplicit}
            visibility={visibility}
            duration={isEdit ? duration : detectedDuration}
            _isLoading={loadingSong}
          />
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">

            {/* Basic Information */}
            <StudioSection title="Basic Information" icon={<Settings className="size-5" />}>
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                    Song Title <span className="text-[#06B6D4]">*</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                    }}
                    placeholder="Enter song title"
                    className={`h-12 bg-[#111A32] text-[#B8C4D9] border-[#263451]/40 focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 placeholder:text-[#8291AA] ${
                      errors.title ? "border-[#06B6D4]/50" : ""
                    }`}
                  />
                  {errors.title && (
                    <Alert variant="destructive" className="mt-2 border-[#06B6D4]/30 bg-[#06B6D4]/5 py-2">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <AlertDescription className="text-xs text-[#06B6D4]">
                        {errors.title}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                <div>
                  <MultiArtistSelector
                    value={artistIds}
                    onValueChange={(ids, names) => {
                      setArtistIds(ids);
                      setArtistNames(names);
                    }}
                    required
                    placeholder="Search and select artists..."
                    error={errors.artist}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                    Auto-Detect / Manual Artist Names
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={manualArtistInput}
                      onChange={(e) => setManualArtistInput(e.target.value)}
                      placeholder="Type artist or collaboration (e.g. Arijit Singh, Pritam)"
                      className="bg-[#111A32] border-[#263451]/40 text-[#B8C4D9] placeholder:text-violet-300/50"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddManualArtist();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      onClick={handleAddManualArtist}
                      className="bg-[#263451] hover:bg-[#06B6D4] text-tx-primary"
                    >
                      Add
                    </Button>
                  </div>
                  <p className="mt-1 text-xs text-[#8291AA]">
                    Missing artists are automatically detected, created, and linked on save without blocking upload.
                  </p>
                  {manualArtists.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {manualArtists.map((name) => (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1 rounded-full border border-[#263451]/60 bg-violet-950/40 px-2 py-1 text-xs text-[#B8C4D9]"
                        >
                          {name}
                          <button
                            type="button"
                            onClick={() => setManualArtists((prev) => prev.filter((n) => n !== name))}
                            className="text-slate-400 hover:text-cyan-400"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                      Album Name
                    </label>
                    <Input
                      value={album}
                      onChange={(e) => setAlbum(e.target.value)}
                      placeholder="Enter album name"
                      className="h-12 bg-[#111A32] text-[#B8C4D9] border-[#263451]/40 focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 placeholder:text-[#8291AA]"
                    />
                  </div>

              <GenreSelector
                value={genre}
                customValue={customGenre}
                onValueChange={(value) => {
                  setGenre(value);
                  if (value !== "Other") setCustomGenre("");
                  if (errors.genre) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.genre;
                      return next;
                    });
                  }
                }}
                onCustomValueChange={(val) => {
                  setCustomGenre(val);
                  if (errors.genre) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.genre;
                      return next;
                    });
                  }
                }}
                error={errors.genre}
              />

              <LanguageSelector
                value={language}
                customValue={customLanguage}
                onValueChange={(value) => {
                  setLanguage(value);
                  if (value !== "Other") setCustomLanguage("");
                  if (errors.language) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.language;
                      return next;
                    });
                  }
                }}
                onCustomValueChange={(val) => {
                  setCustomLanguage(val);
                  if (errors.language) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.language;
                      return next;
                    });
                  }
                }}
                error={errors.language}
              />

              <MoodSelector
                value={mood}
                customValue={customMood}
                onValueChange={(value) => {
                  setMood(value);
                  if (value !== "Other") setCustomMood("");
                  if (errors.mood) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.mood;
                      return next;
                    });
                  }
                }}
                onCustomValueChange={(val) => {
                  setCustomMood(val);
                  if (errors.mood) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.mood;
                      return next;
                    });
                  }
                }}
                error={errors.mood}
              />

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                      Release Date
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={releaseDate}
                        onChange={(e) => setReleaseDate(e.target.value)}
                        className="h-12 w-full rounded-xl border-[#263451]/40 bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 [color-scheme:dark]"
                      />
                      <Calendar className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#8291AA] pointer-events-none" />
                    </div>
                   </div>

                  {isEdit && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                        Status
                      </label>
                      <Select value={status} onValueChange={(v) => setStatus(v as Song["status"])}>
                        <SelectTrigger className="h-12 border-[#263451]/40 bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-[#263451]/40 text-[#B8C4D9]">
                          {STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </StudioSection>

            {/* Audio Source */}
            <StudioSection title="Audio Source" icon={<FileAudio className="size-5" />}>
              <MediaSourceInput
                label="Audio"
                icon={<Music2 className="size-5" />}
                file={audioFile}
                url={audioUrl}
                accept="audio/*"
                onFileChange={handleAudioFileChange}
                onUrlChange={handleAudioUrlChange}
                required={!isEdit}
                error={errors.audio}
                disabled={false}
                previewUrl={isEdit ? audioUrl : undefined}
                onRemoveFile={isEdit ? handleRemoveAudio : undefined}
                onRemoveUrl={isEdit ? () => { setAudioUrl(""); setAudioFile(null); } : undefined}
              />
              {(audioFile || audioUrl) && (
                <div className="mt-4">
                  <AudioPreviewWidget
                    source={audioFile || audioUrl}
                    title={title || "Preview Audio"}
                    artist={artistNames.join(", ") || "Artist"}
                    onDurationDetected={(d) => {
                      setDetectedDuration(d);
                      if (isEdit && (!duration || duration <= 0)) setDuration(d);
                    }}
                  />
                </div>
              )}
              {detectedDuration === null && audioFile && (
                <p className="mt-1 text-xs text-[#06B6D4]">
                  Could not detect audio duration from the selected file.
                </p>
              )}
              {isEdit && !audioFile && !audioUrl && (
                <p className="mt-2 text-xs text-[#8291AA]">
                  No audio set. Upload a new file or provide a URL to replace.
                </p>
              )}
            </StudioSection>

            {/* Cover Artwork */}
            <StudioSection title="Cover Artwork" icon={<ImageIcon className="size-5" />}>
              <MediaSourceInput
                label="Cover Image"
                icon={<ImageIcon className="size-5" />}
                file={coverFile}
                url={coverUrl}
                accept="image/*"
                onFileChange={handleCoverChange}
                onUrlChange={handleCoverUrlChange}
                required={!isEdit}
                error={errors.cover}
                disabled={false}
                previewUrl={activeCoverPreview || undefined}
                onRemoveFile={handleRemoveCover}
                onRemoveUrl={handleRemoveCover}
              />
            </StudioSection>

            {/* Music Video */}
            <StudioSection title="Music Video (Optional)" icon={<Video className="size-5" />}>
              <div className="space-y-4">
                <VideoSourceSelector
                  source={videoSource}
                  onSourceChange={(src) => {
                    setVideoSource(src);
                    setVideoFileSource("file");
                    if (src === "youtube") {
                      setVideoFile(null);
                      setVideoUrl("");
                    } else {
                      setYoutubeVideoId("");
                      setVideoUrl("");
                    }
                  }}
                >
                  {videoSource === "youtube" ? (
                    <div className="space-y-3">
                      <YouTubeVideoInput
                        url={videoUrl}
                        onUrlChange={(value) => {
                          setVideoUrl(value);
                        }}
                        onReady={(src, videoId) => {
                          setVideoUrl(src);
                          setYoutubeVideoId(videoId);
                          setVideoFile(null);
                        }}
                        onError={(_message) => {
                          setYoutubeVideoId("");
                        }}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Button type="button" variant={videoFileSource === "file" ? "default" : "outline"} size="sm" onClick={() => setVideoFileSource("file")} className={videoFileSource === "file" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>
                          Upload File
                        </Button>
                        <Button type="button" variant={videoFileSource === "url" ? "default" : "outline"} size="sm" onClick={() => setVideoFileSource("url")} className={videoFileSource === "url" ? "bg-gradient-to-r from-fuchsia-500 to-rose-500" : ""}>
                          Video URL
                        </Button>
                      </div>
                      {videoFileSource === "file" ? (
                        <div className="space-y-2">
                          <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#263451]/40 bg-[#111A32] p-4 hover:border-cyan-500/40">
                            <Video className="size-5 text-[#8B5CF6]" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#B8C4D9]">{videoFile ? videoFile.name : "Choose video file"}</p>
                              <p className="text-[11px] text-[#8291AA]">{videoFile ? `${(videoFile.size / 1024 / 1024).toFixed(1)}MB` : "MP4, WEBM, OGG up to 500MB"}</p>
                            </div>
                            <input type="file" accept="video/*" className="hidden" onChange={(e) => handleVideoFileChange(e.target.files?.[0] || null)} />
                          </label>
                          {videoFile && (
                            <div className="p-3 rounded-xl bg-[#111A32]/90 border border-cyan-500/20">
                              <video controls src={videoUrl || ""} className="w-full rounded-lg" />
                              <p className="text-xs text-slate-400 mt-1 truncate">{videoFile.name}</p>
                              {isEdit && (
                                <Button type="button" variant="ghost" size="sm" onClick={handleRemoveVideo} className="mt-2 text-xs">Remove</Button>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Input value={videoUrl} onChange={(e) => handleVideoUrlChange(e.target.value)} placeholder="https://example.com/video.mp4" className="bg-[#111A32] text-[#B8C4D9] border-[#263451]/40 focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 placeholder:text-[#8291AA]" />
                          {isEdit && videoUrl && (
                            <Button type="button" variant="ghost" size="sm" onClick={handleRemoveVideo} className="text-xs">Remove URL</Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </VideoSourceSelector>
                <div>
                  <p className="mb-2 text-sm font-medium text-[#8B5CF6]">
                    Video Thumbnail (Optional)
                  </p>
                  <label className="group relative flex h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#6366F1]/25 bg-[#111A32] px-4 transition-all hover:border-[#06B6D4]/50">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                      <ImageIcon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#A0B0D8]">
                        {videoThumbnailFile
                          ? videoThumbnailFile.name
                          : "Choose video thumbnail"}
                      </p>
                      <p className="truncate text-xs text-[#8291AA]">
                        {videoThumbnailFile
                          ? `${videoThumbnailFile.size.toLocaleString()} bytes`
                          : "JPG, PNG, WEBP"}
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleVideoThumbnailChange(e.target.files?.[0] || null)
                      }
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </StudioSection>

            {/* Video Quality */}
            {isEdit && songId && (
              <StudioSection title="Video Quality" icon={<Play className="size-5" />}>
                <VideoQualityManager songId={songId} />
              </StudioSection>
            )}

            {/* Additional Information */}
            <StudioSection title="Additional Information" icon={<Settings className="size-5" />}>
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#8B5CF6]">
                    Lyrics (Optional)
                  </label>
                  <Textarea
                    value={lyrics}
                    onChange={(e) => setLyrics(e.target.value)}
                    placeholder="Enter song lyrics..."
                    rows={6}
                    className="bg-[#111A32] text-[#B8C4D9] border-[#263451]/40 focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 placeholder:text-[#8291AA] resize-none no-scrollbar"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#6366F1]/25 bg-[#111A32] p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                          <Shield className="size-5" />
                        </div>
                        <div>
                          <p className="font-medium text-[#B8C0F0]">Explicit Content</p>
                          <p className="mt-0.5 text-xs text-[#8291AA]">Contains mature content</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsExplicit(!isExplicit)}
                        aria-pressed={isExplicit}
                      >
                        <Badge
                          variant={isExplicit ? "destructive" : "outline"}
                          className="text-xs transition-all"
                        >
                          {isExplicit ? "Explicit" : "Clean"}
                        </Badge>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#6366F1]/25 bg-[#111A32] p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex size-9 items-center justify-center rounded-lg bg-[#D9A6F2]/15 text-[#D9A6F2]"
                        >
                          {visibility === "public" ? (
                            <Eye className="size-5" />
                          ) : (
                            <EyeOff className="size-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-[#B8C0F0]">
                            {visibility === "public" ? "Public" : "Private"}
                          </p>
                          <p className="mt-0.5 text-xs text-[#8291AA]">
                            {visibility === "public"
                              ? "Visible to everyone"
                              : "Only you can see"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setVisibility(
                            visibility === "public" ? "private" : "public"
                          )
                        }
                        aria-pressed={visibility === "public"}
                      >
                        <Badge
                          variant={visibility === "public" ? "default" : "secondary"}
                          className="text-xs transition-all"
                        >
                          {visibility === "public" ? "Public" : "Private"}
                        </Badge>
                      </button>
                </div>
              </div>
            </div>
          </div>
        </StudioSection>

        {/* Visual Design */}
        <ColorLab
          draft={appearanceDraft}
          onUpdateToken={updateToken}
          onUpdateGradient={updateGradient}
          onUpdateBlend={updateBlend}
          onUpdateHarmony={updateHarmony}
          onReset={resetAppearance}
          onApplyPreset={applyPreset}
        />

        {/* Tips */}
        <div className="rounded-2xl border border-[#6366F1]/25 bg-[#17213B]/90 p-4">
          <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Tips</h2>
              <div className="space-y-4 text-sm text-[#A0B0D8]">
                <div className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                    <Music2 className="size-4" />
                  </div>
                  <p>
                    Upload high-quality audio files (MP3, WAV, FLAC) for the best listening experience.
                  </p>
                </div>
                <div className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
                    <ImageIcon className="size-4" />
                  </div>
                  <p>
                    Use square cover art (at least 1000x1000px) for optimal display across all devices.
                  </p>
                </div>
              </div>
            </div>

          {/* Bottom Actions */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between xl:col-span-2">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={handleCancel}
              className="border-[#6366F1]/25 bg-[#1e1e3a]/70 text-[#8291AA] hover:border-[#6366F1]/30 hover:bg-[#17213B]/80 hover:text-[#A0B0D8] sm:w-auto"
            >
              <ArrowLeft className="size-4" />
              {isEdit ? "Cancel" : "Cancel"}
            </Button>
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
              {(uploadingImage || uploadingAudio || uploadingVideo || isUploading) && (
                <div className="flex flex-col gap-2 sm:w-64">
                  {uploadingImage && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#8291AA]">
                        <span>Uploading Image...</span>
                        <span>{imageProgress}%</span>
                      </div>
                      <Progress value={imageProgress} className="mt-1 h-1.5 w-full" />
                    </div>
                  )}
                  {uploadingAudio && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#8291AA]">
                        <span>Uploading Audio...</span>
                        <span>{audioProgress}%</span>
                      </div>
                      <Progress value={audioProgress} className="mt-1 h-1.5 w-full" />
                    </div>
                  )}
                  {uploadingVideo && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#8291AA]">
                        <span>Uploading Video...</span>
                        <span>{videoProgress}%</span>
                      </div>
                      <Progress value={videoProgress} className="mt-1 h-1.5 w-full" />
                    </div>
                  )}
                  {!uploadingImage && !uploadingAudio && !uploadingVideo && isUploading && (
                    <div className="flex items-center gap-3">
                      <Progress value={undefined} className="h-1.5 w-full" />
                      <span className="text-xs text-[#8291AA] whitespace-nowrap">
                        {isEdit ? "Saving song..." : "Saving song..."}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <Button
                type="submit"
                disabled={isUploading}
                size="default"
                className="bg-[#d946ef] hover:bg-[#a855f7] text-[#050510] font-semibold transition-all hover:shadow-[0_0_30px_rgba(138,43,226,0.3)] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="size-5 animate-spin" />
                    {isEdit ? "Saving..." : "Uploading..."}
                  </>
                ) : (
                  <>
                    <Upload className="size-5" />
                    {isEdit ? "Save Changes" : "Upload Song"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </StudioShell>
      {fullscreenPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050510]/95 p-4">
          <div className="absolute right-4 top-4">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setFullscreenPreview(false)}
              className="border-[#6366F1]/40 bg-[#17213B]/90 text-[#F8FAFC] hover:bg-[#1e1e3a]"
            >
              <X className="size-4" />
            </Button>
          </div>
          <div className="w-full max-w-5xl">
            <LivePreview
              mode={previewMode}
              draft={appearanceDraft}
              title={title || "Song Title"}
              subtitle={activeArtistNames.join(", ")}
              album={album}
              genre={activeGenre}
              mood={activeMood}
              language={activeLanguage}
              coverUrl={activeCoverPreview || undefined}
              isExplicit={isExplicit}
              visibility={visibility}
              duration={isEdit ? duration : detectedDuration}
              _isLoading={loadingSong}
            />
          </div>
        </div>
      )}
    </>
  );
}
