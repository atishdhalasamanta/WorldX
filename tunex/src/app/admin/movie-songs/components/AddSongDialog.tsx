"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ImageIcon,
  X,
  Loader2,
  AlertCircle,
  Music2,
  Save,
  Disc,
  Video,
  Sparkles,
  Zap,
  Play,
  Clock,
  Globe,
  CalendarDays,
  Tag,
  Languages,
  Film,
  Eye,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { createMovieSong } from "@/app/admin/actions/movies";
import { CUSTOM_THEME } from "@/app/admin/ui/theme";
import { ArtistSelector } from "@/components/admin/ArtistSelector";
import {
  AudioUrlInput,
  AudioUrlPreview,
  ImageUrlInput,
  MediaSourceSelector,
  VideoUrlInput,
} from "@/components/admin/media";
import { LyricsEditor } from "@/components/admin/lyrics";

interface FormErrors {
  title?: string;
  artist?: string;
  audio?: string;
  cover?: string;
  submit?: string;
}

interface AddSongDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movieId: string;
  movieName: string;
  onSuccess?: () => void;
}

const defaultFormData = {
  title: "",
  artist: "",
  artist_id: "",
  album: "",
  album_id: "",
  genre: "Other",
  language: "Unknown",
  mood: "",
  lyrics: "",
  lyrics_type: "plain" as "plain" | "lrc",
  description: "",
  featured_artists: "",
  composer: "",
  lyricist: "",
  releaseDate: "",
  trackNumber: "",
  duration: "",
  explicit: false,
  featured: false,
  published: true,
  status: "active" as const,
};

interface MediaState {
  file: File | null;
  preview: string | null;
  url: string;
  urlStatus: "idle" | "checking" | "ready" | "error";
  urlMessage: string;
}

export function AddSongDialog({
  open,
  onOpenChange,
  movieId,
  movieName,
  onSuccess,
}: AddSongDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [uploadProgress, setUploadProgress] = useState<
    "idle" | "uploading" | "success" | "error"
  >("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [formData, setFormData] = useState(defaultFormData);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<"upload" | "url">("upload");
  const [coverSource, setCoverSource] = useState<"upload" | "url">("upload");
  const [videoSource, setVideoSource] = useState<"upload" | "url">("upload");
  const [audio, setAudio] = useState<MediaState>({
    file: null,
    preview: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
  });
  const [cover, setCover] = useState<MediaState>({
    file: null,
    preview: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
  });
  const [video, setVideo] = useState<MediaState>({
    file: null,
    preview: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
  });

  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const updateForm = useCallback((patch: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData(defaultFormData);
    setAudioFile(null);
    setCoverFile(null);
    setVideoFile(null);
    setAudioPreview(null);
    setCoverPreview(null);
    setVideoPreview(null);
    setAudioSource("upload");
    setCoverSource("upload");
    setVideoSource("upload");
    setAudio({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setCover({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setVideo({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setErrors({});
    setUploadProgress("idle");
    setUploadError(null);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => resetForm());
    }
  }, [open, resetForm]);

  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Song title is required";
    }

    if (!formData.artist.trim()) {
      newErrors.artist = "Artist / Singer is required";
    }

    const hasAudio =
      (audio.file && audio.file.size > 0) ||
      (audioSource === "url" &&
        (audio.urlStatus === "ready" || audio.urlStatus === "idle") &&
        audio.url.trim().length > 0);
    if (!hasAudio) {
      newErrors.audio = "Audio file or audio URL is required";
    }

    const hasCover =
      (cover.file && cover.file.size > 0) ||
      (coverSource === "url" &&
        (cover.urlStatus === "ready" || cover.urlStatus === "idle") &&
        cover.url.trim().length > 0);
    if (!hasCover) {
      newErrors.cover = "Cover image or cover URL is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, audio, cover, audioSource, coverSource]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setUploadProgress("uploading");
    setUploadError(null);

    try {
      const fd = new FormData();
      fd.append("title", formData.title);
      fd.append("artist", formData.artist);
      fd.append("artist_id", formData.artist_id);
      fd.append("album", formData.album);
      fd.append("album_id", formData.album_id);
      fd.append("movie_id", movieId);
      fd.append("movie_name", movieName);
      fd.append("genre", formData.genre);
      fd.append("language", formData.language);
      fd.append("mood", formData.mood);
      fd.append("lyrics", formData.lyrics);
      fd.append("lyrics_type", formData.lyrics_type);
      fd.append("description", formData.description);
      fd.append("featured_artists", formData.featured_artists);
      fd.append("composer", formData.composer);
      fd.append("lyricist", formData.lyricist);
      fd.append("releaseDate", formData.releaseDate);
      fd.append("trackNumber", formData.trackNumber);
      fd.append("duration", formData.duration);
      fd.append("explicit", formData.explicit.toString());
      fd.append("featured", formData.featured.toString());
      fd.append("published", formData.published.toString());
      fd.append("status", formData.status);

      if (audioFile) fd.append("audioFile", audioFile);
      if (audioSource === "url" && audio.url.trim())
        fd.append("audioUrl", audio.url.trim());
      if (coverFile) fd.append("coverFile", coverFile);
      if (coverSource === "url" && cover.url.trim())
        fd.append("coverUrl", cover.url.trim());
      if (videoFile) fd.append("videoFile", videoFile);
      if (videoSource === "url" && video.url.trim())
        fd.append("videoUrl", video.url.trim());

      const result = await createMovieSong(fd);

      if (result.success) {
        setUploadProgress("success");
        toast({
          title: "Success",
          description: `Song "${formData.title}" added to movie`,
        });
        resetForm();
        onOpenChange(false);
        onSuccess?.();
      } else {
        setUploadProgress("error");
        setUploadError(result.error || "Failed to add song");
        toast({
          title: "Error",
          description: result.error || "Failed to add song",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Failed to add song:", error);
      setUploadProgress("error");
      setUploadError("Failed to add song");
      toast({
        title: "Error",
        description: "Failed to add song",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setUploadProgress("idle"), 2000);
    }
  };

  const handleAudioSelect = (file: File) => {
    setAudioFile(file);
    setAudioPreview(URL.createObjectURL(file));
    setAudio({
      file,
      preview: audioPreview,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setAudioSource("upload");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.audio;
      return next;
    });
  };

  const handleCoverSelect = (file: File) => {
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setCover({
      file,
      preview: coverPreview,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setCoverSource("upload");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
  };

  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    setVideo({
      file,
      preview: videoPreview,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setVideoSource("upload");
  };

  const removeAudio = () => {
    if (audioPreview && audioPreview.startsWith("blob:"))
      URL.revokeObjectURL(audioPreview);
    setAudioFile(null);
    setAudioPreview(null);
    setAudio({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setAudioSource("upload");
  };

  const removeCover = () => {
    if (coverPreview && coverPreview.startsWith("blob:"))
      URL.revokeObjectURL(coverPreview);
    setCoverFile(null);
    setCoverPreview(null);
    setCover({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setCoverSource("upload");
  };

  const removeVideo = () => {
    if (videoPreview && videoPreview.startsWith("blob:"))
      URL.revokeObjectURL(videoPreview);
    setVideoFile(null);
    setVideoPreview(null);
    setVideo({
      file: null,
      preview: null,
      url: "",
      urlStatus: "idle",
      urlMessage: "",
    });
    setVideoSource("upload");
  };

  const uploadCardGradient = (color: "pink" | "violet" | "cyan") => {
    switch (color) {
      case "pink":
        return "from-indigo-500/10 via-violet-500/5 to-purple-500/10";
      case "violet":
        return "from-violet-500/10 via-purple-500/5 to-blue-500/10";
      case "cyan":
        return "from-cyan-500/10 via-blue-500/5 to-violet-500/10";
      default:
        return "from-indigo-500/10 via-purple-500/5 to-cyan-500/10";
    }
  };

  const formatDuration = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const renderUploadZone = (
    Icon: LucideIcon,
    title: string,
    description: string,
    accept: string,
    preview: string | null,
    previewType: "audio" | "image" | "video",
    onSelect: (file: File) => void,
    onRemove: () => void,
    urlMode: boolean,
    urlValue: string,
    onUrlChange: (val: string) => void,
    onToggleUrl: () => void,
    error?: string,
    gradient: "pink" | "violet" | "cyan" = "pink",
  ) => {
    const activePreview =
      previewType === "audio"
        ? audioPreview
        : previewType === "image"
          ? coverPreview
          : videoPreview;
    const activeSource =
      previewType === "audio"
        ? audioSource
        : previewType === "image"
          ? coverSource
          : videoSource;
    const setActiveSource =
      previewType === "audio"
        ? setAudioSource
        : previewType === "image"
          ? setCoverSource
          : setVideoSource;

    return (
      <div className="space-y-3">
        <MediaSourceSelector
          label={title.replace(" *", "")}
          source={activeSource}
          onSourceChange={setActiveSource}
        >
          {activeSource === "upload" ? (
            <>
              {activePreview ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative w-full rounded-xl overflow-hidden border-2"
                  style={{
                    borderColor: CUSTOM_THEME.borderColor,
                    backgroundColor: CUSTOM_THEME.surfaceColor,
                  }}
                >
                  {previewType === "audio" && (
                    <div className="p-4">
                      <audio
                        controls
                        src={activePreview}
                        className="w-full"
                        style={{ filter: "invert(1) hue-rotate(180deg)" }}
                      />
                    </div>
                  )}
                  {previewType === "image" && (
                    <div className="relative aspect-square w-full max-w-[200px] mx-auto">
                      <SafeImage
                        src={activePreview}
                        alt="Preview"
                        fill
                        className="object-cover"
                        sizes="(max-width: 200px) 100vw, 200px"
                      />
                    </div>
                  )}
                  {previewType === "video" && (
                    <div className="p-3">
                      <video
                        controls
                        src={activePreview}
                        className="w-full max-h-48 rounded-lg"
                      />
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={onRemove}
                    className="absolute top-2 right-2 z-10"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </motion.div>
              ) : (
                <div
                  onClick={() => {
                    const refs = {
                      audio: audioInputRef,
                      image: coverInputRef,
                      video: videoInputRef,
                    } as const;
                    const key =
                      previewType === "audio"
                        ? "audio"
                        : previewType === "image"
                          ? "image"
                          : "video";
                    (refs[key].current as HTMLInputElement | null)?.click();
                  }}
                  className="border-2 border-dashed rounded-xl p-5 text-center cursor-pointer hover:border-opacity-70 transition-all group relative overflow-hidden"
                  style={{ borderColor: CUSTOM_THEME.borderColor }}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient(gradient)} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                  />
                  <div className="relative">
                    <div className="relative inline-block mb-3">
                      <div
                        className={`absolute inset-0 bg-gradient-to-r ${uploadCardGradient(gradient)} rounded-full blur-lg opacity-40 group-hover:opacity-70 transition-opacity`}
                      />
                      <Icon
                        className={`w-10 h-10 relative`}
                        style={{ color: CUSTOM_THEME.accentColor }}
                      />
                    </div>
                    <p
                      className="text-sm font-medium mb-1"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      {title}
                    </p>
                    <p
                      className="text-xs"
                      style={{ color: CUSTOM_THEME.mutedText }}
                    >
                      {description}
                    </p>
                  </div>
                  <input
                    ref={
                      previewType === "audio"
                        ? audioInputRef
                        : previewType === "image"
                          ? coverInputRef
                          : videoInputRef
                    }
                    type="file"
                    accept={accept}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onSelect(file);
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {previewType === "audio" && (
                <div className="space-y-2">
                  <AudioUrlInput
                    url={audio.url}
                    onUrlChange={(val) => {
                      onUrlChange(val);
                      setAudio((prev) => ({ ...prev, url: val }));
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
                      }));
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.audio;
                        return next;
                      });
                    }}
                    onError={(message) => {
                      setAudio((prev) => ({
                        ...prev,
                        urlStatus: "error",
                        urlMessage: message,
                      }));
                    }}
                  />
                  {audio.urlStatus === "ready" && audio.url && (
                    <AudioUrlPreview
                      src={audio.url}
                      duration={null}
                      initialDuration={null}
                    />
                  )}
                </div>
              )}
              {previewType === "image" && (
                <ImageUrlInput
                  url={cover.url}
                  onUrlChange={(val) => {
                    onUrlChange(val);
                    setCover((prev) => ({ ...prev, url: val }));
                  }}
                  onReady={(src) => {
                    setCover((prev) => ({
                      ...prev,
                      urlStatus: "ready",
                      urlMessage: "Image ready",
                      preview: src,
                    }));
                    setCoverPreview(src);
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.cover;
                      return next;
                    });
                  }}
                  onError={(message) => {
                    setCover((prev) => ({
                      ...prev,
                      urlStatus: "error",
                      urlMessage: message,
                    }));
                  }}
                />
              )}
              {previewType === "video" && (
                <VideoUrlInput
                  url={video.url}
                  onUrlChange={(val) => {
                    onUrlChange(val);
                    setVideo((prev) => ({ ...prev, url: val }));
                  }}
                  onReady={(src) => {
                    setVideo((prev) => ({
                      ...prev,
                      urlStatus: "ready",
                      urlMessage: "Video ready",
                      preview: src,
                    }));
                    setVideoPreview(src);
                  }}
                  onError={(message) => {
                    setVideo((prev) => ({
                      ...prev,
                      urlStatus: "error",
                      urlMessage: message,
                    }));
                  }}
                />
              )}
            </div>
          )}
        </MediaSourceSelector>
        {error && (
          <p className="text-cyan-500 text-xs mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[100dvw] md:w-[95vw] max-w-4xl max-h-[100dvh] md:max-h-[92vh] p-0 overflow-hidden rounded-none md:rounded-2xl border-0 md:border-2 flex flex-col"
        style={{
          background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
          borderColor: open ? CUSTOM_THEME.borderColor : "transparent",
        }}
        onPointerDownOutside={(e) => {
          if (isSubmitting) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (isSubmitting) e.preventDefault();
        }}
      >
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -right-32 size-[400px] rounded-full bg-indigo-500/5 blur-[100px]" />
          <div className="absolute top-1/2 -left-32 size-[350px] rounded-full bg-violet-500/5 blur-[100px]" />
        </div>

        {/* Sticky Header */}
        <div
          className="sticky top-0 z-30 backdrop-blur-xl px-4 md:px-8 pt-4 md:pt-6 pb-4 border-b shrink-0"
          style={{ borderColor: CUSTOM_THEME.borderColor }}
        >
          <DialogHeader className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-xl blur-lg opacity-50 animate-pulse" />
                  <div
                    className="relative w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center border-2"
                    style={{
                      background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                      borderColor: CUSTOM_THEME.borderColor,
                    }}
                  >
                    <Film
                      className="w-5 h-5 md:w-6 md:h-6"
                      style={{ color: CUSTOM_THEME.accentColor }}
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-xl md:text-2xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent truncate">
                    Add Song to {movieName}
                  </DialogTitle>
                  <DialogDescription
                    className="text-xs md:text-sm mt-0.5"
                    style={{ color: CUSTOM_THEME.mutedText }}
                  >
                    Upload a song with artwork and optional video for this movie
                  </DialogDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (!isSubmitting) onOpenChange(false);
                }}
                disabled={isSubmitting}
                className="shrink-0 h-8 w-8 md:h-10 md:w-10 rounded-xl border-2 hover:bg-cyan-500/5"
                style={{
                  borderColor: CUSTOM_THEME.borderColor,
                  color: CUSTOM_THEME.secondaryText,
                }}
              >
                <X className="w-4 h-4 md:w-5 md:h-5" />
              </Button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                <div
                  className="w-6 h-6 md:w-8 md:h-8 rounded-lg flex items-center justify-center text-xs font-bold border-2"
                  style={{
                    backgroundColor: `${CUSTOM_THEME.accentColor}20`,
                    borderColor: CUSTOM_THEME.accentColor,
                    color: CUSTOM_THEME.accentColor,
                  }}
                >
                  <Film className="w-3 h-3 md:w-4 md:h-4" />
                </div>
                <span
                  className="text-[10px] md:text-xs font-medium"
                  style={{ color: CUSTOM_THEME.primaryText }}
                >
                  {movieName}
                </span>
              </div>
              <div
                className="w-4 md:w-8 h-px"
                style={{ backgroundColor: CUSTOM_THEME.accentColor }}
              />
              <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                <div
                  className="w-6 h-6 md:w-8 md:h-8 rounded-lg flex items-center justify-center border-2"
                  style={{
                    backgroundColor: `${CUSTOM_THEME.accentColor}20`,
                    borderColor: CUSTOM_THEME.accentColor,
                    color: CUSTOM_THEME.accentColor,
                  }}
                >
                  <Music2 className="w-3 h-3 md:w-4 md:h-4" />
                </div>
                <span
                  className="text-[10px] md:text-xs font-medium"
                  style={{ color: CUSTOM_THEME.primaryText }}
                >
                  New Song
                </span>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Scrollable Content */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 md:px-8 py-4 md:py-6 scroll-smooth"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: `${CUSTOM_THEME.accentColor}40 ${CUSTOM_THEME.cardBackground}`,
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6 pb-2">
            {/* Basic Information */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border-2 relative overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border-2"
                    style={{
                      borderColor: CUSTOM_THEME.borderColor,
                      backgroundColor: CUSTOM_THEME.surfaceColor,
                    }}
                  >
                    <Sparkles
                      className="w-4 h-4"
                      style={{ color: CUSTOM_THEME.accentColor }}
                    />
                  </div>
                  <h2
                    className="text-base md:text-lg font-bold"
                    style={{ color: CUSTOM_THEME.primaryText }}
                  >
                    Basic Information
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                  <div className="md:col-span-2">
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Song Title *
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.title}
                        onChange={(e) => {
                          updateForm({ title: e.target.value });
                          if (errors.title)
                            setErrors((prev) => ({
                              ...prev,
                              title: undefined,
                            }));
                        }}
                        placeholder="Enter song title"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: errors.title
                            ? "#0ea5e9"
                            : CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Music2
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                    {errors.title && (
                      <p className="text-cyan-500 text-xs mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.title}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Artist / Singer *
                    </Label>
                    <ArtistSelector
                      value={formData.artist_id}
                      onValueChange={(id, name) =>
                        updateForm({ artist_id: id || "", artist: name })
                      }
                      required
                      placeholder="Select artist"
                      error={errors.artist}
                    />
                    {errors.artist && (
                      <p className="text-cyan-500 text-xs mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.artist}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Album
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.album}
                        onChange={(e) => updateForm({ album: e.target.value })}
                        placeholder="Album name"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Music2
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Genre
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.genre}
                        onChange={(e) => updateForm({ genre: e.target.value })}
                        placeholder="Pop, Rock, etc."
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Tag
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Language
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.language}
                        onChange={(e) =>
                          updateForm({ language: e.target.value })
                        }
                        placeholder="Hindi, English, etc."
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Globe
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Duration (seconds)
                    </Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={formData.duration}
                        onChange={(e) =>
                          updateForm({ duration: e.target.value })
                        }
                        placeholder="240"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Clock
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label
                      className="mb-2 block text-sm font-medium"
                      style={{ color: CUSTOM_THEME.secondaryText }}
                    >
                      Release Date
                    </Label>
                    <div className="relative">
                      <Input
                        type="date"
                        value={formData.releaseDate}
                        onChange={(e) =>
                          updateForm({ releaseDate: e.target.value })
                        }
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <CalendarDays
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <LyricsEditor
                      value={formData.lyrics}
                      onChange={(value) => updateForm({ lyrics: value })}
                      placeholder="Write or paste lyrics here..."
                      maxLength={10000}
                    />
                  </div>
                </div>
              </div>
            </motion.section>

            {/* Audio & Cover in 2 columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
              {/* Audio */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="rounded-2xl border-2 relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                  borderColor: errors.audio
                    ? "#0ea5e9"
                    : `${CUSTOM_THEME.accentColor}30`,
                }}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("pink")} pointer-events-none`}
                />
                <div className="p-4 md:p-5 relative">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center border-2"
                      style={{
                        borderColor: `${CUSTOM_THEME.accentColor}40`,
                        backgroundColor: `${CUSTOM_THEME.accentColor}15`,
                      }}
                    >
                      <Disc
                        className="w-3.5 h-3.5"
                        style={{ color: CUSTOM_THEME.accentColor }}
                      />
                    </div>
                    <h3
                      className="text-sm font-bold"
                      style={{ color: CUSTOM_THEME.primaryText }}
                    >
                      Audio *
                    </h3>
                  </div>
                  {renderUploadZone(
                    Disc,
                    "Audio *",
                    "MP3, WAV, FLAC, OGG, AAC up to 50MB",
                    "audio/*",
                    audioPreview,
                    "audio",
                    handleAudioSelect,
                    removeAudio,
                    audioSource === "url",
                    audio.url,
                    (val) => setAudio((prev) => ({ ...prev, url: val })),
                    () =>
                      setAudioSource((prev) =>
                        prev === "url" ? "upload" : "url",
                      ),
                    errors.audio,
                    "pink",
                  )}
                </div>
              </motion.section>

              {/* Cover */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="rounded-2xl border-2 relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                  borderColor: errors.cover ? "#0ea5e9" : "#8B5CF640",
                }}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("violet")} pointer-events-none`}
                />
                <div className="p-4 md:p-5 relative">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center border-2"
                      style={{
                        borderColor: "#8B5CF640",
                        backgroundColor: "#8B5CF615",
                      }}
                    >
                      <ImageIcon
                        className="w-3.5 h-3.5"
                        style={{ color: "#8B5CF6" }}
                      />
                    </div>
                    <h3
                      className="text-sm font-bold"
                      style={{ color: CUSTOM_THEME.primaryText }}
                    >
                      Cover *
                    </h3>
                  </div>
                  {renderUploadZone(
                    ImageIcon,
                    "Cover *",
                    "PNG, JPG, WEBP up to 10MB",
                    "image/*",
                    coverPreview,
                    "image",
                    handleCoverSelect,
                    removeCover,
                    coverSource === "url",
                    cover.url,
                    (val) => setCover((prev) => ({ ...prev, url: val })),
                    () =>
                      setCoverSource((prev) =>
                        prev === "url" ? "upload" : "url",
                      ),
                    errors.cover,
                    "violet",
                  )}
                </div>
              </motion.section>
            </div>

            {/* Video - Full width */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="rounded-2xl border-2 relative overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: "#06B6D440",
              }}
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("cyan")} pointer-events-none`}
              />
              <div className="p-4 md:p-5 relative">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center border-2"
                    style={{
                      borderColor: "#06B6D440",
                      backgroundColor: "#06B6D615",
                    }}
                  >
                    <Video
                      className="w-3.5 h-3.5"
                      style={{ color: "#06B6D4" }}
                    />
                  </div>
                  <h3
                    className="text-sm font-bold"
                    style={{ color: CUSTOM_THEME.primaryText }}
                  >
                    Music Video
                  </h3>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full ml-auto"
                    style={{
                      backgroundColor: `${CUSTOM_THEME.accentColor}15`,
                      color: CUSTOM_THEME.mutedText,
                      border: `1px solid ${CUSTOM_THEME.borderColor}40`,
                    }}
                  >
                    Optional
                  </span>
                </div>
                {renderUploadZone(
                  Video,
                  "Music Video",
                  "MP4, WEBM, OGG up to 500MB",
                  "video/*",
                  videoPreview,
                  "video",
                  handleVideoSelect,
                  removeVideo,
                  videoSource === "url",
                  video.url,
                  (val) => setVideo((prev) => ({ ...prev, url: val })),
                  () =>
                    setVideoSource((prev) =>
                      prev === "url" ? "upload" : "url",
                    ),
                  undefined,
                  "cyan",
                )}
              </div>
            </motion.section>

            {/* Metadata */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.25 }}
              className="rounded-2xl border-2 relative overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border-2"
                    style={{
                      borderColor: CUSTOM_THEME.borderColor,
                      backgroundColor: CUSTOM_THEME.surfaceColor,
                    }}
                  >
                    <Zap
                      className="w-4 h-4"
                      style={{ color: CUSTOM_THEME.accentColor }}
                    />
                  </div>
                  <h2
                    className="text-base md:text-lg font-bold"
                    style={{ color: CUSTOM_THEME.primaryText }}
                  >
                    Metadata
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      key: "published",
                      label: "Published",
                      desc: "Make song publicly visible",
                      checked: formData.published,
                    },
                    {
                      key: "featured",
                      label: "Featured",
                      desc: "Mark as featured song",
                      checked: formData.featured,
                    },
                    {
                      key: "explicit",
                      label: "Explicit",
                      desc: "Mark as explicit content",
                      checked: formData.explicit,
                    },
                  ].map((toggle) => (
                    <div
                      key={toggle.key}
                      className="flex items-center justify-between p-3 rounded-xl border-2"
                      style={{
                        borderColor: CUSTOM_THEME.borderColor,
                        backgroundColor: `${CUSTOM_THEME.surfaceColor}80`,
                      }}
                    >
                      <div className="min-w-0">
                        <Label
                          className="text-sm font-medium cursor-pointer"
                          style={{ color: CUSTOM_THEME.secondaryText }}
                        >
                          {toggle.label}
                        </Label>
                        <p
                          className="text-[10px] md:text-xs truncate"
                          style={{ color: CUSTOM_THEME.mutedText }}
                        >
                          {toggle.desc}
                        </p>
                      </div>
                      <Switch
                        checked={toggle.checked as boolean}
                        onCheckedChange={(checked) =>
                          updateForm({ [toggle.key]: checked })
                        }
                        className="shrink-0"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.section>

            {/* Preview */}
            {(formData.title || coverPreview) && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="rounded-2xl border-2 relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                  borderColor: `${CUSTOM_THEME.accentColor}30`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none" />
                <div className="p-4 md:p-6 relative">
                  <div className="flex items-center gap-2 mb-4">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center border-2"
                      style={{
                        borderColor: CUSTOM_THEME.borderColor,
                        backgroundColor: CUSTOM_THEME.surfaceColor,
                      }}
                    >
                      <Eye
                        className="w-4 h-4"
                        style={{ color: CUSTOM_THEME.accentColor }}
                      />
                    </div>
                    <h2
                      className="text-base md:text-lg font-bold"
                      style={{ color: CUSTOM_THEME.primaryText }}
                    >
                      Live Preview
                    </h2>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 md:gap-6">
                    <div
                      className="relative w-32 h-32 md:w-40 md:h-40 rounded-xl overflow-hidden border-2 shrink-0 shadow-2xl"
                      style={{ borderColor: CUSTOM_THEME.borderColor }}
                    >
                      {(() => {
                        const coverSrc =
                          coverSource === "url" ? cover.url : coverPreview;
                        return coverSrc ? (
                          <SafeImage
                            src={coverSrc}
                            alt="Cover preview"
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 128px, 160px"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{
                              backgroundColor: CUSTOM_THEME.surfaceColor,
                            }}
                          >
                            <Music2
                              className="w-10 h-10 md:w-12 md:h-12"
                              style={{ color: CUSTOM_THEME.iconColor }}
                            />
                          </div>
                        );
                      })()}
                      {(audioSource === "url" ? audio.url : audioPreview) && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <div
                            className="w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center"
                            style={{
                              backgroundColor: `${CUSTOM_THEME.accentColor}CC`,
                            }}
                          >
                            <Play
                              className="w-5 h-5 md:w-6 md:h-6"
                              style={{ color: CUSTOM_THEME.buttonText }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <h3
                        className="text-lg md:text-xl font-bold truncate"
                        style={{ color: CUSTOM_THEME.primaryText }}
                      >
                        {formData.title || "Untitled Song"}
                      </h3>
                      <p
                        className="text-sm mt-1 truncate"
                        style={{ color: CUSTOM_THEME.secondaryText }}
                      >
                        {formData.artist || "Unknown Artist"}
                      </p>
                      <p
                        className="text-xs mt-1 truncate"
                        style={{ color: CUSTOM_THEME.mutedText }}
                      >
                        <Film className="w-3 h-3 inline mr-1" />
                        {movieName}
                      </p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                        {formData.genre && (
                          <span
                            className="text-[10px] md:text-xs px-2 py-1 rounded-lg border"
                            style={{
                              borderColor: CUSTOM_THEME.borderColor,
                              color: CUSTOM_THEME.secondaryText,
                              backgroundColor: CUSTOM_THEME.surfaceColor,
                            }}
                          >
                            <Tag className="w-3 h-3 inline mr-1" />
                            {formData.genre}
                          </span>
                        )}
                        {formData.language && (
                          <span
                            className="text-[10px] md:text-xs px-2 py-1 rounded-lg border"
                            style={{
                              borderColor: CUSTOM_THEME.borderColor,
                              color: CUSTOM_THEME.secondaryText,
                              backgroundColor: CUSTOM_THEME.surfaceColor,
                            }}
                          >
                            <Languages className="w-3 h-3 inline mr-1" />
                            {formData.language}
                          </span>
                        )}
                        {formData.duration && (
                          <span
                            className="text-[10px] md:text-xs px-2 py-1 rounded-lg border"
                            style={{
                              borderColor: CUSTOM_THEME.borderColor,
                              color: CUSTOM_THEME.secondaryText,
                              backgroundColor: CUSTOM_THEME.surfaceColor,
                            }}
                          >
                            <Clock className="w-3 h-3 inline mr-1" />
                            {Math.floor(parseInt(formData.duration) / 60)}:
                            {(parseInt(formData.duration) % 60)
                              .toString()
                              .padStart(2, "0")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}

            {uploadError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl border-2 border-cyan-500/30 bg-cyan-500/5 flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 text-cyan-500 shrink-0" />
                <p className="text-sm text-cyan-400">{uploadError}</p>
              </motion.div>
            )}
          </form>
        </div>

        {/* Sticky Footer */}
        <div
          className="sticky bottom-0 z-30 backdrop-blur-xl px-4 md:px-8 py-3 md:py-4 border-t shrink-0"
          style={{ borderColor: CUSTOM_THEME.borderColor }}
        >
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                onOpenChange(false);
              }}
              disabled={isSubmitting}
              className="flex-1 h-12 md:h-14 rounded-xl font-semibold border-2 backdrop-blur-sm transition-all hover:scale-[1.01] disabled:hover:scale-100"
              style={{
                borderColor: CUSTOM_THEME.borderColor,
                color: CUSTOM_THEME.secondaryText,
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="flex-1 h-12 md:h-14 rounded-xl font-semibold relative overflow-hidden group transition-all hover:scale-[1.01] disabled:hover:scale-100 shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.buttonBackground} 0%, ${CUSTOM_THEME.secondaryAccent} 100%)`,
                color: CUSTOM_THEME.buttonText,
                boxShadow: `0 4px 20px ${CUSTOM_THEME.accentColor}30`,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-violet-500/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
              <div className="relative flex items-center justify-center gap-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Publishing Song...</span>
                  </>
                ) : uploadProgress === "success" ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Published!</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5" />
                    <Save className="w-5 h-5" />
                    <span>Add Song</span>
                  </>
                )}
              </div>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
