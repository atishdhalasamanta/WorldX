"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ImageIcon,
  X,
  Loader2,
  AlertCircle,
  Music2,
  Save,
  Upload,
  Link2,
  Disc,
  Video,
  Search,
  Film,
  Sparkles,
  Zap,
  Play,
  Clock,
  Globe,
  Mic2,
  CalendarDays,
  Tag,
  Languages,
  Star,
  Eye,
  ChevronRight,
  CheckCircle2,
  GripVertical,
  Radio,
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

import { createMovieSong, searchMovies, type Movie } from "@/app/admin/actions/movies";
import { CUSTOM_THEME } from "@/app/admin/ui/theme";
import { MultiArtistSelector } from "@/components/admin/MultiArtistSelector";
import { LyricsEditor } from "@/components/admin/lyrics";


interface FormErrors {
  movie?: string;
  title?: string;
  artist?: string;
  audio?: string;
  cover?: string;
  submit?: string;
}

interface AddMovieSongDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movieName?: string | null;
  onSuccess?: () => void;
}

interface FormData {
  title: string;
  artist_ids: string[];
  artist_names: string[];
  artist: string;
  artist_id: string;
  album: string;
  album_id: string;
  genre: string;
  language: string;
  mood: string;
  lyrics: string;
  lyrics_type: "plain" | "lrc";
  description: string;
  featured_artists: string;
  composer: string;
  lyricist: string;
  releaseDate: string;
  trackNumber: string;
  duration: string;
  explicit: boolean;
  featured: boolean;
  published: boolean;
  status: "active";
}

const defaultFormData: FormData = {
  title: "",
  artist_ids: [],
  artist_names: [],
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

const steps = [
  { label: "Movie", icon: Film },
  { label: "Song", icon: Music2 },
  { label: "Media", icon: Disc },
  { label: "Details", icon: Sparkles },
  { label: "Publish", icon: Radio },
];

export function AddMovieSongDialog({
  open,
  onOpenChange,
  movieName,
  onSuccess,
}: AddMovieSongDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [currentStep, setCurrentStep] = useState(0);

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [movieSearch, setMovieSearch] = useState("");
  const [movieResults, setMovieResults] = useState<Movie[]>([]);
  const [isSearchingMovies, setIsSearchingMovies] = useState(false);
  const [showMovieDropdown, setShowMovieDropdown] = useState(false);

  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [useAudioUrl, setUseAudioUrl] = useState(false);
  const [useCoverUrl, setUseCoverUrl] = useState(false);
  const [useVideoUrl, setUseVideoUrl] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  const [uploadProgress, setUploadProgress] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const movieSearchRef = useRef<HTMLDivElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const updateForm = useCallback((patch: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData(defaultFormData);
    setSelectedMovie(null);
    setMovieSearch("");
    setMovieResults([]);
    setShowMovieDropdown(false);
    setAudioFile(null);
    setCoverFile(null);
    setVideoFile(null);
    setAudioPreview(null);
    setCoverPreview(null);
    setVideoPreview(null);
    setUseAudioUrl(false);
    setUseCoverUrl(false);
    setUseVideoUrl(false);
    setAudioUrl("");
    setCoverUrl("");
    setVideoUrl("");
    setErrors({});
    setCurrentStep(0);
    setUploadProgress("idle");
    setUploadError(null);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        resetForm();
        if (movieName) {
          setMovieSearch(movieName);
        }
      });
    }
  }, [open, movieName, resetForm]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (movieSearchRef.current && !movieSearchRef.current.contains(event.target as Node)) {
        setShowMovieDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (movieSearch.trim().length >= 1) {
        setIsSearchingMovies(true);
        try {
          const result = await searchMovies(movieSearch.trim());
          if (!cancelled && result.success && result.data) {
            setMovieResults(result.data);
            setShowMovieDropdown(true);
          } else if (!cancelled) {
            setMovieResults([]);
          }
        } catch {
          if (!cancelled) setMovieResults([]);
        } finally {
          if (!cancelled) setIsSearchingMovies(false);
        }
      } else {
        setMovieResults([]);
        setShowMovieDropdown(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [movieSearch]);

  const selectMovie = useCallback((movie: Movie) => {
    setSelectedMovie(movie);
    setMovieSearch(movie.name);
    setShowMovieDropdown(false);
    setMovieResults([]);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.movie;
      return next;
    });
    setCurrentStep((s) => Math.max(s, 1));
  }, []);

  const clearMovie = useCallback(() => {
    setSelectedMovie(null);
    setMovieSearch("");
    setMovieResults([]);
    setShowMovieDropdown(false);
  }, []);

  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!selectedMovie && !movieSearch.trim()) {
      newErrors.movie = "Please select or enter a movie name";
    }

    if (!formData.title.trim()) {
      newErrors.title = "Song title is required";
    }

    if (!formData.artist_ids || formData.artist_ids.length === 0) {
      newErrors.artist = "At least one artist is required";
    }

    const hasAudio =
      (audioFile && audioFile.size > 0) ||
      (useAudioUrl && audioUrl.trim().length > 0);
    if (!hasAudio) {
      newErrors.audio = "Audio file or audio URL is required";
    }

    const hasCover =
      (coverFile && coverFile.size > 0) ||
      (useCoverUrl && coverUrl.trim().length > 0);
    if (!hasCover) {
      newErrors.cover = "Cover image or cover URL is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [selectedMovie, movieSearch, formData, audioFile, useAudioUrl, audioUrl, coverFile, useCoverUrl, coverUrl]);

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
      fd.append("artist", formData.artist_names[0] || "");
      fd.append("artist_id", formData.artist_ids[0] || "");
      fd.append("artist_ids", JSON.stringify(formData.artist_ids));
      fd.append("album", formData.album);
      fd.append("album_id", formData.album_id);
      fd.append("movie_id", selectedMovie?.id || "");
      fd.append("movie_name", selectedMovie?.name || movieSearch.trim());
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
      if (coverFile) fd.append("coverFile", coverFile);
      if (videoFile) fd.append("videoFile", videoFile);
      if (useAudioUrl && audioUrl.trim()) fd.append("audioUrl", audioUrl.trim());
      if (useCoverUrl && coverUrl.trim()) fd.append("coverUrl", coverUrl.trim());
      if (useVideoUrl && videoUrl.trim()) fd.append("videoUrl", videoUrl.trim());

      const result = await createMovieSong(fd);

      if (result.success) {
        setUploadProgress("success");
        toast({
          title: "Success",
          description: `Song "${formData.title}" added to "${selectedMovie?.name || movieSearch.trim()}"`,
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
    setUseAudioUrl(false);
    setAudioUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.audio;
      return next;
    });
  };

  const handleCoverSelect = (file: File) => {
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setUseCoverUrl(false);
    setCoverUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
  };

  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    setUseVideoUrl(false);
    setVideoUrl("");
  };

  const removeAudio = () => {
    if (audioPreview && audioPreview.startsWith("blob:")) URL.revokeObjectURL(audioPreview);
    setAudioFile(null);
    setAudioPreview(null);
    setAudioUrl("");
    setUseAudioUrl(false);
  };

  const removeCover = () => {
    if (coverPreview && coverPreview.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    setCoverFile(null);
    setCoverPreview(null);
    setCoverUrl("");
    setUseCoverUrl(false);
  };

  const removeVideo = () => {
    if (videoPreview && videoPreview.startsWith("blob:")) URL.revokeObjectURL(videoPreview);
    setVideoFile(null);
    setVideoPreview(null);
    setVideoUrl("");
    setUseVideoUrl(false);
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
    gradient: "pink" | "violet" | "cyan" = "pink"
  ) => (
    <div className="space-y-3">
      {!urlMode ? (
        <>
          {preview ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative w-full rounded-xl overflow-hidden border-2"
              style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}
            >
              {previewType === "audio" && (
                <div className="p-4">
                  <audio controls src={preview} className="w-full" style={{ filter: "invert(1) hue-rotate(180deg)" }} />
                </div>
              )}
              {previewType === "image" && (
                <div className="relative aspect-square w-full max-w-[200px] mx-auto">
                  <SafeImage src={preview} alt="Preview" fill className="object-cover" sizes="(max-width: 200px) 100vw, 200px" />
                </div>
              )}
              {previewType === "video" && (
                <div className="p-3">
                  <video controls src={preview} className="w-full max-h-48 rounded-lg" />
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
                const refs = { audio: audioInputRef, image: coverInputRef, video: videoInputRef } as const;
                const key = previewType === "audio" ? "audio" : previewType === "image" ? "image" : "video";
                (refs[key].current as HTMLInputElement | null)?.click();
              }}
              className="border-2 border-dashed rounded-xl p-5 text-center cursor-pointer hover:border-opacity-70 transition-all group relative overflow-hidden"
              style={{ borderColor: CUSTOM_THEME.borderColor }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient(gradient)} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />
              <div className="relative">
                <div className="relative inline-block mb-3">
                  <div className={`absolute inset-0 bg-gradient-to-r ${uploadCardGradient(gradient)} rounded-full blur-lg opacity-40 group-hover:opacity-70 transition-opacity`} />
                  <Icon className={`w-10 h-10 relative`} style={{ color: CUSTOM_THEME.accentColor }} />
                </div>
                <p className="text-sm font-medium mb-1" style={{ color: CUSTOM_THEME.secondaryText }}>
                  {title}
                </p>
                <p className="text-xs" style={{ color: CUSTOM_THEME.mutedText }}>
                  {description}
                </p>
              </div>
              <input
                ref={previewType === "audio" ? audioInputRef : previewType === "image" ? coverInputRef : videoInputRef}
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

          <div className="flex items-center gap-2">
            <div className="flex-1 h-px" style={{ backgroundColor: CUSTOM_THEME.borderColor }} />
            <span className="text-xs" style={{ color: CUSTOM_THEME.mutedText }}>or</span>
            <div className="flex-1 h-px" style={{ backgroundColor: CUSTOM_THEME.borderColor }} />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={onToggleUrl}
            className="gap-2 w-full"
            style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText }}
          >
            <Link2 className="w-4 h-4" />
            Use {title.replace(" *", "")} URL
          </Button>
        </>
      ) : (
        <div className="space-y-3">
          <div>
            <Label className="mb-2 block text-sm" style={{ color: CUSTOM_THEME.secondaryText }}>
              {title.replace(" *", "")} URL
            </Label>
            <Input
              value={urlValue}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder={`https://example.com/${previewType === "audio" ? "audio" : previewType === "image" ? "image" : "video"}.${previewType === "audio" ? "mp3" : previewType === "image" ? "jpg" : "mp4"}`}
              className="h-11 rounded-xl border-2"
              style={{
                backgroundColor: CUSTOM_THEME.inputBackground,
                borderColor: CUSTOM_THEME.borderColor,
                color: CUSTOM_THEME.inputText,
              }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onToggleUrl}
            className="gap-2 w-full"
            style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText }}
          >
            <Upload className="w-4 h-4" />
            Upload {title.replace(" *", "")} Instead
          </Button>
        </div>
      )}
      {error && (
        <p className="text-cyan-500 text-xs mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {error}
        </p>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        showOverlay={false}
        className="w-[100dvw] md:w-[92vw] lg:w-[88vw] max-w-4xl xl:max-w-5xl max-h-[100dvh] md:max-h-[92vh] lg:max-h-[90vh] p-0 rounded-none md:rounded-2xl border-0 md:border-2 flex flex-col"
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
        {/* Ambient background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-none md:rounded-2xl">
          <div className="absolute -top-32 -right-32 size-[400px] rounded-full bg-indigo-500/5 blur-[100px]" />
          <div className="absolute top-1/2 -left-32 size-[350px] rounded-full bg-violet-500/5 blur-[100px]" />
          <div className="absolute -bottom-32 right-1/4 size-[300px] rounded-full bg-cyan-500/5 blur-[100px]" />
        </div>

        {/* Sticky Header */}
        <div
          className="sticky top-0 z-30 backdrop-blur-xl px-4 md:px-8 pt-4 md:pt-6 pb-4 border-b shrink-0 relative"
          style={{
            borderColor: CUSTOM_THEME.borderColor,
            background: `linear-gradient(to bottom, ${CUSTOM_THEME.cardBackground}ee, ${CUSTOM_THEME.cardBackground}cc)`,
            boxShadow: `0 4px 20px ${CUSTOM_THEME.accentColor}10`,
          }}
        >
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent pointer-events-none" />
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
                    <Film className="w-5 h-5 md:w-6 md:h-6" style={{ color: CUSTOM_THEME.accentColor }} />
                  </div>
                </div>
                <div className="min-w-0">
                  <DialogTitle
                    className="text-xl md:text-3xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent truncate"
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    Add Movie Song
                  </DialogTitle>
                  <DialogDescription
                    className="text-xs md:text-sm mt-0.5"
                    style={{ color: CUSTOM_THEME.mutedText }}
                  >
                    Connect a song to a movie and publish it across TuneX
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
                style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText }}
              >
                <X className="w-4 h-4 md:w-5 md:h-5" />
              </Button>
            </div>

            {/* Step indicator */}
            <div className="flex flex-wrap items-center justify-center gap-x-2 md:gap-x-3 gap-y-2">
              {steps.map((step, index) => (
                <div key={step.label} className="flex items-center gap-1 md:gap-2 shrink-0">
                  {index > 0 && (
                    <div
                      className="w-4 md:w-8 h-px"
                      style={{ backgroundColor: currentStep >= index ? CUSTOM_THEME.accentColor : CUSTOM_THEME.borderColor }}
                    />
                  )}
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <div
                      className="w-6 h-6 md:w-8 md:h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all duration-300 border-2"
                      style={{
                        backgroundColor: currentStep >= index ? `${CUSTOM_THEME.accentColor}20` : CUSTOM_THEME.surfaceColor,
                        borderColor: currentStep >= index ? CUSTOM_THEME.accentColor : CUSTOM_THEME.borderColor,
                        color: currentStep >= index ? CUSTOM_THEME.accentColor : CUSTOM_THEME.mutedText,
                      }}
                    >
                      {currentStep > index ? (
                        <CheckCircle2 className="w-3 h-3 md:w-4 md:h-4" />
                      ) : (
                        <step.icon className="w-3 h-3 md:w-4 md:h-4" />
                      )}
                    </div>
                    <span
                      className="text-[10px] md:text-xs font-medium hidden sm:inline"
                      style={{ color: currentStep >= index ? CUSTOM_THEME.primaryText : CUSTOM_THEME.mutedText }}
                    >
                      {step.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </DialogHeader>
        </div>

        {/* Scrollable Content */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 md:px-8 py-4 md:py-6 scroll-smooth scrollbar-hidden"
        >
          <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4 pb-2">
            {/* Movie Selection Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border-2 relative"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: selectedMovie ? CUSTOM_THEME.accentColor : CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none rounded-2xl" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center border-2" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                    <Film className="w-4 h-4" style={{ color: CUSTOM_THEME.accentColor }} />
                  </div>
                  <h2 className="text-base md:text-lg font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                     Movie Name
                   </h2>
                </div>

                {selectedMovie ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-4 p-4 rounded-xl border-2 relative overflow-hidden"
                    style={{
                      backgroundColor: `${CUSTOM_THEME.accentColor}08`,
                      borderColor: `${CUSTOM_THEME.accentColor}40`,
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 pointer-events-none" />
                    <div className="relative flex items-center gap-4 min-w-0">
                      <div className="relative w-16 h-20 md:w-20 md:h-28 rounded-lg overflow-hidden border-2 shrink-0 shadow-lg" style={{ borderColor: CUSTOM_THEME.borderColor }}>
                        {selectedMovie.poster_url ? (
                          <SafeImage src={selectedMovie.poster_url} alt={selectedMovie.name} fill className="object-cover" sizes="(max-width: 768px) 64px, 80px" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}>
                            <Film className="w-6 h-6 md:w-8 md:h-8" style={{ color: CUSTOM_THEME.iconColor }} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-sm md:text-lg truncate" style={{ color: CUSTOM_THEME.primaryText }}>
                          {selectedMovie.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {selectedMovie.release_year && (
                            <span className="text-[10px] md:text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                              <CalendarDays className="w-3 h-3 inline mr-1" />
                              {selectedMovie.release_year}
                            </span>
                          )}
                          {selectedMovie.language && (
                            <span className="text-[10px] md:text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                              <Languages className="w-3 h-3 inline mr-1" />
                              {selectedMovie.language}
                            </span>
                          )}
                          {selectedMovie.genre && (
                            <span className="text-[10px] md:text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                              <Tag className="w-3 h-3 inline mr-1" />
                              {selectedMovie.genre}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={clearMovie}
                        className="shrink-0 h-8 w-8 rounded-lg hover:bg-cyan-500/5"
                        style={{ color: CUSTOM_THEME.mutedText }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <div ref={movieSearchRef} className="relative">
                    <div className="relative">
                      <Search
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                        style={{ color: CUSTOM_THEME.iconColor }}
                      />
                      <Input
                        value={movieSearch}
                        onChange={(e) => {
                          setMovieSearch(e.target.value);
                          if (errors.movie) setErrors((prev) => ({ ...prev, movie: undefined }));
                        }}
                        onFocus={() => {
                          if (movieSearch.trim().length >= 1 && movieResults.length > 0) {
                            setShowMovieDropdown(true);
                          }
                        }}
                         placeholder="Search movies or type a new movie name..."
                        className="h-11 md:h-12 pl-9 pr-10 rounded-xl border-2 text-sm"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: errors.movie ? "#0ea5e9" : CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                        autoComplete="off"
                      />
                      {isSearchingMovies && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Loader2 className="w-4 h-4 animate-spin" style={{ color: CUSTOM_THEME.iconColor }} />
                        </div>
                      )}
                    </div>

                    <AnimatePresence>
                      {showMovieDropdown && movieResults.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2 }}
                          className="absolute z-50 w-full mt-2 rounded-xl border-2 overflow-hidden shadow-2xl"
                          style={{
                            backgroundColor: CUSTOM_THEME.cardBackground,
                            borderColor: CUSTOM_THEME.borderColor,
                            maxHeight: "320px",
                          }}
                        >
                          <div className="overflow-y-auto scrollbar-hidden" style={{ maxHeight: "320px" }}>
                            {movieResults.map((movie) => (
                              <button
                                key={movie.id}
                                type="button"
                                onClick={() => selectMovie(movie)}
                                className="w-full text-left px-3 md:px-4 py-3 hover:bg-cyan-500/5 transition-colors flex items-center gap-3 border-b last:border-b-0"
                                style={{ borderColor: `${CUSTOM_THEME.borderColor}40`, color: CUSTOM_THEME.secondaryText }}
                              >
                                <div className="relative w-10 h-14 md:w-12 md:h-16 rounded-lg overflow-hidden border-2 shrink-0" style={{ borderColor: CUSTOM_THEME.borderColor }}>
                                  {movie.poster_url ? (
                                    <SafeImage src={movie.poster_url} alt={movie.name} fill className="object-cover" sizes="(max-width: 768px) 40px, 48px" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}>
                                      <Film className="w-4 h-4 md:w-5 md:h-5" style={{ color: CUSTOM_THEME.iconColor }} />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold truncate" style={{ color: CUSTOM_THEME.primaryText }}>
                                    {movie.name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    {movie.release_year && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-md" style={{ backgroundColor: CUSTOM_THEME.surfaceColor, color: CUSTOM_THEME.mutedText }}>
                                        {movie.release_year}
                                      </span>
                                    )}
                                    {movie.language && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-md" style={{ backgroundColor: CUSTOM_THEME.surfaceColor, color: CUSTOM_THEME.mutedText }}>
                                        {movie.language}
                                      </span>
                                    )}
                                    {movie.genre && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-md" style={{ backgroundColor: CUSTOM_THEME.surfaceColor, color: CUSTOM_THEME.mutedText }}>
                                        {movie.genre}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 shrink-0 opacity-50" style={{ color: CUSTOM_THEME.iconColor }} />
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {showMovieDropdown && movieResults.length === 0 && !isSearchingMovies && movieSearch.trim().length >= 1 && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute z-50 w-full mt-2 rounded-xl border-2 p-4 text-center"
                        style={{ backgroundColor: CUSTOM_THEME.cardBackground, borderColor: CUSTOM_THEME.borderColor }}
                      >
                        <Film className="w-8 h-8 mx-auto mb-2" style={{ color: CUSTOM_THEME.iconColor }} />
                         <p className="text-sm" style={{ color: CUSTOM_THEME.mutedText }}>
                           No movies found matching &quot;{movieSearch}&quot;
                         </p>
                         <p className="text-xs mt-1" style={{ color: CUSTOM_THEME.mutedText }}>
                           Press Enter or click outside to use &quot;{movieSearch}&quot; as the movie name
                         </p>
                       </motion.div>
                      )}
                   </div>
                 )}

                {errors.movie && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-cyan-500 text-xs mt-2 flex items-center gap-1"
                  >
                    <AlertCircle className="w-3 h-3" />
                    {errors.movie}
                  </motion.p>
                )}
              </div>
            </motion.section>

            {/* Song Information Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="rounded-2xl border-2 relative"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none rounded-2xl" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center border-2" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                    <Music2 className="w-4 h-4" style={{ color: CUSTOM_THEME.accentColor }} />
                  </div>
                  <h2 className="text-base md:text-lg font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                    Song Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                  {/* Song Title */}
                  <div className="md:col-span-2">
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Song Title *
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.title}
                        onChange={(e) => {
                          updateForm({ title: e.target.value });
                          if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                        }}
                        placeholder="Enter song title"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: errors.title ? "#0ea5e9" : CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Music2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                    {errors.title && (
                      <p className="text-cyan-500 text-xs mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.title}
                      </p>
                    )}
                  </div>

                  {/* Artist */}
                  <div className="md:col-span-2">
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Artist / Singer *
                    </Label>
                    <MultiArtistSelector
                      value={formData.artist_ids}
                      onValueChange={(ids, names) => updateForm({ artist_ids: ids, artist_names: names, artist: names[0] || "", artist_id: ids[0] || "" })}
                      required
                      placeholder="Search and select artists..."
                      error={errors.artist}
                    />
                    {errors.artist && (
                      <p className="text-cyan-500 text-xs mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.artist}
                      </p>
                    )}
                  </div>

                  {/* Featured Artist */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Featured Artist
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.featured_artists}
                        onChange={(e) => updateForm({ featured_artists: e.target.value })}
                        placeholder="Optional"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Star className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  {/* Genre */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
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
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  {/* Language */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Language
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.language}
                        onChange={(e) => updateForm({ language: e.target.value })}
                        placeholder="Hindi, English, etc."
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Duration (seconds)
                    </Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={formData.duration}
                        onChange={(e) => updateForm({ duration: e.target.value })}
                        placeholder="Auto-detect or manual"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  {/* Release Date */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Release Date
                    </Label>
                    <div className="relative">
                      <Input
                        type="date"
                        value={formData.releaseDate}
                        onChange={(e) => updateForm({ releaseDate: e.target.value })}
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  {/* Lyrics */}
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

            {/* Media & Artwork Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="rounded-2xl border-2 relative"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none rounded-2xl" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center border-2" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                    <Disc className="w-4 h-4" style={{ color: CUSTOM_THEME.accentColor }} />
                  </div>
                  <h2 className="text-base md:text-lg font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                    Media & Artwork
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                  {/* Audio */}
                  <div
                    className="p-4 rounded-xl border-2 relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                      borderColor: errors.audio ? "#0ea5e9" : `${CUSTOM_THEME.accentColor}30`,
                    }}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("pink")} pointer-events-none`} />
                    <div className="relative">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center border-2" style={{ borderColor: `${CUSTOM_THEME.accentColor}40`, backgroundColor: `${CUSTOM_THEME.accentColor}15` }}>
                          <Disc className="w-3.5 h-3.5" style={{ color: CUSTOM_THEME.accentColor }} />
                        </div>
                        <h3 className="text-sm font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                          Audio File *
                        </h3>
                      </div>
                      {renderUploadZone(
                        Disc, "Audio File *", "MP3, WAV, FLAC, OGG, AAC up to 50MB",
                        "audio/*", audioPreview, "audio",
                        handleAudioSelect, removeAudio,
                        useAudioUrl, audioUrl, setAudioUrl, () => setUseAudioUrl(!useAudioUrl),
                        errors.audio, "pink"
                      )}
                    </div>
                  </div>

                  {/* Cover Artwork */}
                  <div
                    className="p-4 rounded-xl border-2 relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                      borderColor: errors.cover ? "#0ea5e9" : "#8B5CF640",
                    }}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("violet")} pointer-events-none`} />
                    <div className="relative">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center border-2" style={{ borderColor: "#8B5CF640", backgroundColor: "#8B5CF615" }}>
                          <ImageIcon className="w-3.5 h-3.5" style={{ color: "#8B5CF6" }} />
                        </div>
                        <h3 className="text-sm font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                          Cover Artwork *
                        </h3>
                      </div>
                      {renderUploadZone(
                        ImageIcon, "Cover Artwork *", "PNG, JPG, WEBP up to 10MB",
                        "image/*", coverPreview, "image",
                        handleCoverSelect, removeCover,
                        useCoverUrl, coverUrl, setCoverUrl, () => setUseCoverUrl(!useCoverUrl),
                        errors.cover, "violet"
                      )}
                    </div>
                  </div>

                  {/* Video */}
                  <div
                    className="p-4 rounded-xl border-2 relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                      borderColor: "#06B6D440",
                    }}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${uploadCardGradient("cyan")} pointer-events-none`} />
                    <div className="relative">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center border-2" style={{ borderColor: "#06B6D440", backgroundColor: "#06B6D615" }}>
                          <Video className="w-3.5 h-3.5" style={{ color: "#06B6D4" }} />
                        </div>
                        <h3 className="text-sm font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                          Music Video
                        </h3>
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full ml-auto"
                          style={{ backgroundColor: `${CUSTOM_THEME.accentColor}15`, color: CUSTOM_THEME.mutedText, border: `1px solid ${CUSTOM_THEME.borderColor}40` }}
                        >
                          Optional
                        </span>
                      </div>
                      {renderUploadZone(
                        Video, "Music Video", "MP4, WEBM, OGG up to 500MB",
                        "video/*", videoPreview, "video",
                        handleVideoSelect, removeVideo,
                        useVideoUrl, videoUrl, setVideoUrl, () => setUseVideoUrl(!useVideoUrl),
                        undefined, "cyan"
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* Additional Details Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="rounded-2xl border-2 relative"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                borderColor: CUSTOM_THEME.borderColor,
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none rounded-2xl" />
              <div className="p-4 md:p-6 relative">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center border-2" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                    <Sparkles className="w-4 h-4" style={{ color: CUSTOM_THEME.accentColor }} />
                  </div>
                  <h2 className="text-base md:text-lg font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                    Additional Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Album
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.album}
                        onChange={(e) => updateForm({ album: e.target.value })}
                        placeholder="Album name (optional)"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Music2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Track Number
                    </Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={formData.trackNumber}
                        onChange={(e) => updateForm({ trackNumber: e.target.value })}
                        placeholder="1"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <GripVertical className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Composer
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.composer}
                        onChange={(e) => updateForm({ composer: e.target.value })}
                        placeholder="Composer name (optional)"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Mic2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block text-sm font-medium" style={{ color: CUSTOM_THEME.secondaryText }}>
                      Lyricist
                    </Label>
                    <div className="relative">
                      <Input
                        value={formData.lyricist}
                        onChange={(e) => updateForm({ lyricist: e.target.value })}
                        placeholder="Lyricist name (optional)"
                        className="h-11 md:h-12 pl-10 pr-4 rounded-xl border-2 transition-all"
                        style={{
                          backgroundColor: CUSTOM_THEME.inputBackground,
                          borderColor: CUSTOM_THEME.borderColor,
                          color: CUSTOM_THEME.inputText,
                        }}
                      />
                      <Mic2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: CUSTOM_THEME.iconColor }} />
                    </div>
                  </div>
                </div>



                {/* Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                  {[
                    { key: "published", label: "Published", desc: "Make song publicly visible", checked: formData.published },
                    { key: "featured", label: "Featured", desc: "Mark as featured song", checked: formData.featured },
                    { key: "explicit", label: "Explicit", desc: "Mark as explicit content", checked: formData.explicit },
                  ].map((toggle) => (
                    <div
                      key={toggle.key}
                      className="flex items-center justify-between p-3 rounded-xl border-2"
                      style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: `${CUSTOM_THEME.surfaceColor}80` }}
                    >
                      <div className="min-w-0">
                        <Label className="text-sm font-medium cursor-pointer" style={{ color: CUSTOM_THEME.secondaryText }}>
                          {toggle.label}
                        </Label>
                        <p className="text-[10px] md:text-xs truncate" style={{ color: CUSTOM_THEME.mutedText }}>
                          {toggle.desc}
                        </p>
                      </div>
                      <Switch
                        checked={toggle.checked as boolean}
                        onCheckedChange={(checked) => updateForm({ [toggle.key]: checked })}
                        className="shrink-0"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.section>

            {/* Song Preview */}
            {(formData.title || coverPreview || selectedMovie) && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="rounded-2xl border-2 relative"
                style={{
                  background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
                  borderColor: `${CUSTOM_THEME.accentColor}30`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-cyan-500/5 animate-pulse pointer-events-none rounded-2xl" />
                <div className="p-4 md:p-6 relative">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center border-2" style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                      <Eye className="w-4 h-4" style={{ color: CUSTOM_THEME.accentColor }} />
                    </div>
                    <h2 className="text-base md:text-lg font-bold" style={{ color: CUSTOM_THEME.primaryText }}>
                      Live Preview
                    </h2>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 md:gap-6">
                    <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-xl overflow-hidden border-2 shrink-0 shadow-2xl" style={{ borderColor: CUSTOM_THEME.borderColor }}>
                      {coverPreview ? (
                        <SafeImage src={coverPreview} alt="Cover preview" fill className="object-cover" sizes="(max-width: 768px) 128px, 160px" />
                      ) : selectedMovie?.poster_url ? (
                        <SafeImage src={selectedMovie.poster_url} alt={selectedMovie.name} fill className="object-cover" sizes="(max-width: 768px) 128px, 160px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}>
                          <Music2 className="w-10 h-10 md:w-12 md:h-12" style={{ color: CUSTOM_THEME.iconColor }} />
                        </div>
                      )}
                      {audioPreview && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${CUSTOM_THEME.accentColor}CC` }}>
                            <Play className="w-5 h-5 md:w-6 h-6" style={{ color: CUSTOM_THEME.buttonText }} />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <h3 className="text-lg md:text-xl font-bold truncate" style={{ color: CUSTOM_THEME.primaryText }}>
                        {formData.title || "Untitled Song"}
                      </h3>
                      <p className="text-sm mt-1 truncate" style={{ color: CUSTOM_THEME.secondaryText }}>
                        {formData.artist_names.join(", ") || "Unknown Artist"}
                      </p>
                      {selectedMovie && (
                        <p className="text-xs mt-1 truncate" style={{ color: CUSTOM_THEME.mutedText }}>
                          <Film className="w-3 h-3 inline mr-1" />
                          {selectedMovie.name}
                          {selectedMovie.release_year && ` (${selectedMovie.release_year})`}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                        {formData.genre && (
                          <span className="text-[10px] md:text-xs px-2 py-1 rounded-lg border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                            <Tag className="w-3 h-3 inline mr-1" />
                            {formData.genre}
                          </span>
                        )}
                        {formData.language && (
                          <span className="text-[10px] md:text-xs px-2 py-1 rounded-lg border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                            <Languages className="w-3 h-3 inline mr-1" />
                            {formData.language}
                          </span>
                        )}
                        {formData.duration && (
                          <span className="text-[10px] md:text-xs px-2 py-1 rounded-lg border" style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText, backgroundColor: CUSTOM_THEME.surfaceColor }}>
                            <Clock className="w-3 h-3 inline mr-1" />
                            {Math.floor(parseInt(formData.duration) / 60)}:{(parseInt(formData.duration) % 60).toString().padStart(2, "0")}
                          </span>
                        )}
                        {audioPreview && (
                           <span className="text-[10px] md:text-xs px-2 py-1 rounded-lg border flex items-center gap-1" style={{ borderColor: "#22d3ee40", color: "#22d3ee", backgroundColor: "#22d3ee10" }}>
                             <Disc className="w-3 h-3" />
                             Audio
                           </span>
                         )}
                         {videoPreview && (
                            <span className="text-[10px] md:text-xs px-2 py-1 rounded-lg border flex items-center gap-1" style={{ borderColor: "#06b6d440", color: "#06b6d4", backgroundColor: "#06b6d410" }}>
                             <Video className="w-3 h-3" />
                             Video
                           </span>
                         )}
                       </div>
                     </div>
                   </div>
                 </div>
               </motion.section>
             )}

            {/* Error display */}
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

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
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
                    <span>Add Movie Song</span>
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
