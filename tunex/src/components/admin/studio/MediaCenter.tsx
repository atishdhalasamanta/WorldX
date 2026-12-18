"use client";

import { useCallback, useEffect, useRef } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MediaSourceSelector,
  MediaValidationStatus,
  type MediaSource,
  type ValidationState,
} from "@/components/admin/media";
import { Link2, X, RefreshCw, Upload, FileAudio, ImageIcon, Video } from "lucide-react";
import {
  validateAudioFile,
  validateImageFile,
  validateVideoFile,
} from "@/lib/songs/storage";

export type MediaVariant = "audio" | "image" | "video";

export interface MediaItemState {
  file: File | null;
  previewUrl: string | null;
  url: string;
  urlStatus: ValidationState;
  urlMessage: string;
  urlDuration: number | null;
  validationError: string | null;
}

export interface MediaCenterProps {
  label: string;
  icon?: React.ReactNode;
  variant: MediaVariant;
  value: MediaItemState;
  onChange: (state: Partial<MediaItemState>) => void;
  onReady?: (src: string, duration?: number) => void;
  onError?: (message: string) => void;
  required?: boolean;
  accept?: string;
  maxSizeMB?: number;
  disabled?: boolean;
  showPreview?: boolean;
  aspectRatio?: string;
  showUrlDuration?: boolean;
  existingUrl?: string | null;
  onRemoveExisting?: () => void;
}

const MEDIA_CONFIG: Record<MediaVariant, { icon: React.ReactNode; accept: string; maxSizeMB: number; validate: (file: File) => string | null }> = {
  audio: {
    icon: <FileAudio className="size-5 text-cyan-400" />,
    accept: "audio/mpeg,audio/wav,audio/flac,audio/ogg,audio/aac,audio/mp4,audio/x-m4a,audio/mp3",
    maxSizeMB: 50,
    validate: validateAudioFile,
  },
  image: {
    icon: <ImageIcon className="size-5 text-violet-400" />,
    accept: "image/jpeg,image/png,image/webp,image/gif",
    maxSizeMB: 10,
    validate: validateImageFile,
  },
  video: {
    icon: <Video className="size-5 text-fuchsia-400" />,
    accept: "video/mp4,video/webm,video/ogg,video/quicktime",
    maxSizeMB: 500,
    validate: validateVideoFile,
  },
};

const DEFAULT_PLACEHOLDERS: Record<MediaVariant, string> = {
  audio: "https://example.com/song.mp3",
  image: "https://example.com/cover.jpg",
  video: "https://example.com/video.mp4",
};

const URL_VALIDATION_TIMEOUT = 20000;

export function createEmptyMediaState(): MediaItemState {
  return {
    file: null,
    previewUrl: null,
    url: "",
    urlStatus: "idle",
    urlMessage: "",
    urlDuration: null,
    validationError: null,
  };
}

function formatDuration(seconds: number | null | undefined): string {
  const numeric = Number(seconds);
  if (!Number.isFinite(numeric) || numeric < 0) return "0:00";
  const s = Math.floor(numeric);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function MediaCenter({
  label,
  variant,
  value,
  onChange,
  onReady,
  onError,
  required = false,
  accept,
  maxSizeMB,
  disabled = false,
  showPreview = true,
  aspectRatio = "aspect-square",
  showUrlDuration = false,
  existingUrl,
  onRemoveExisting,
}: MediaCenterProps) {
  const config = MEDIA_CONFIG[variant];
  const fileTypeLabel = variant === "audio" ? "audio" : variant === "image" ? "image" : "video";
  const inputAccept = accept || config.accept;
  const maxMB = maxSizeMB || config.maxSizeMB;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlElementRef = useRef<HTMLVideoElement | HTMLImageElement | HTMLAudioElement | null>(null);
  const validationAbortRef = useRef<AbortController | null>(null);
  const blobUrlRefs = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      blobUrlRefs.current.forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
      blobUrlRefs.current = [];
    };
  }, []);

  const handleFileSelect = useCallback(
    (file: File | null) => {
      if (!file) return;

      const validationError = config.validate(file);
      if (validationError) {
        onChange({
          file: null,
          previewUrl: null,
          validationError,
          url: "",
          urlStatus: "idle",
          urlMessage: "",
          urlDuration: null,
        });
        return;
      }

      if (value.previewUrl && value.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(value.previewUrl);
      }

      const previewUrl = variant === "image" ? URL.createObjectURL(file) : URL.createObjectURL(file);
      blobUrlRefs.current.push(previewUrl);

      onChange({
        file,
        previewUrl,
        validationError: null,
        url: "",
        urlStatus: "idle",
        urlMessage: "",
        urlDuration: null,
      });
    },
    [config, value.previewUrl, variant, onChange]
  );

  const validateUrl = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        onChange({
          url: "",
          urlStatus: "idle",
          urlMessage: "",
          urlDuration: null,
          file: null,
          previewUrl: null,
        });
        onReady?.("");
        return;
      }

      try {
        new URL(trimmed);
      } catch {
        onChange({ urlStatus: "error", urlMessage: "Invalid URL format", urlDuration: null });
        onError?.("Invalid URL format");
        return;
      }

      if (!/^https?:\/\//i.test(trimmed)) {
        onChange({ urlStatus: "error", urlMessage: "URL must start with http:// or https://", urlDuration: null });
        onError?.("URL must start with http:// or https://");
        return;
      }

      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      const controller = new AbortController();
      validationAbortRef.current = controller;

      onChange({ urlStatus: "checking", urlMessage: `Checking ${fileTypeLabel}...` });

      if (variant === "image") {
        const img = new window.Image();
        urlElementRef.current = img;

        const timeout = setTimeout(() => {
          if (!controller.signal.aborted) {
            onChange({ urlStatus: "error", urlMessage: "Image loading timed out" });
            onError?.("Image loading timed out");
          }
        }, URL_VALIDATION_TIMEOUT);

        img.onload = () => {
          if (controller.signal.aborted) return;
          clearTimeout(timeout);
          onChange({ urlStatus: "ready", urlMessage: "Image ready", previewUrl: trimmed, urlDuration: null });
          onReady?.(trimmed);
        };

        img.onerror = () => {
          if (controller.signal.aborted) return;
          clearTimeout(timeout);
          onChange({ urlStatus: "error", urlMessage: "Unable to load this image URL" });
          onError?.("Unable to load this image URL");
        };

        img.src = trimmed;
      } else if (variant === "audio" || variant === "video") {
        const el = document.createElement(variant === "audio" ? "audio" : "video");
        urlElementRef.current = el;
        el.preload = "metadata";
        el.crossOrigin = "anonymous";

        let settled = false;
        const cleanup = () => {
          if (!settled) {
            settled = true;
            el.pause();
            el.removeAttribute("src");
            el.load();
          }
        };

        const timeout = setTimeout(() => {
          if (!settled && !controller.signal.aborted) {
            cleanup();
            onChange({ urlStatus: "error", urlMessage: `${variant === "audio" ? "Audio" : "Video"} validation timed out` });
            onError?.(`${variant === "audio" ? "Audio" : "Video"} validation timed out`);
          }
        }, URL_VALIDATION_TIMEOUT);

        try {
          await new Promise<void>((resolve, reject) => {
            if (controller.signal.aborted) {
              clearTimeout(timeout);
              return reject(new Error("aborted"));
            }

            const handleLoadedMetadata = () => {
              if (controller.signal.aborted) return;
              clearTimeout(timeout);
              settled = true;

              if (variant === "audio") {
                const dur = el.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  const seconds = Math.round(dur);
                  onChange({
                    urlStatus: "ready",
                    urlMessage: `Audio ready — ${formatDuration(seconds)}`,
                    urlDuration: seconds,
                    previewUrl: null,
                  });
                  onReady?.(trimmed, seconds);
                } else {
                  onChange({ urlStatus: "error", urlMessage: "Duration could not be detected" });
                  onError?.("Duration could not be detected");
                }
              } else {
                onChange({ urlStatus: "ready", urlMessage: "Video ready", previewUrl: null });
                onReady?.(trimmed);
              }
              resolve();
            };

            const handleError = () => {
              if (controller.signal.aborted) return;
              clearTimeout(timeout);
              settled = true;
              let msg = `This ${fileTypeLabel} URL could not be loaded.`;
              if (el.error) {
                switch (el.error.code) {
                  case MediaError.MEDIA_ERR_ABORTED:
                    msg = `${fileTypeLabel.charAt(0).toUpperCase() + fileTypeLabel.slice(1)} loading was aborted.`;
                    break;
                  case MediaError.MEDIA_ERR_NETWORK:
                    msg = "Network error while loading media.";
                    break;
                  case MediaError.MEDIA_ERR_DECODE:
                    msg = "Decoding failed. Unsupported format or corrupt file.";
                    break;
                  case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
                    msg = "The server does not allow browser playback, or the format is not supported.";
                    break;
                  default:
                    msg = `Media error code ${el.error.code}`;
                }
              }
              onChange({ urlStatus: "error", urlMessage: msg, urlDuration: null });
              onError?.(msg);
              resolve();
            };

            el.addEventListener("loadedmetadata", handleLoadedMetadata, { once: true });
            el.addEventListener("error", handleError, { once: true });
            el.src = trimmed;
            el.load();

            controller.signal.addEventListener("abort", () => {
              el.removeEventListener("loadedmetadata", handleLoadedMetadata);
              el.removeEventListener("error", handleError);
              cleanup();
              clearTimeout(timeout);
              reject(new Error("aborted"));
            });
          });
        } catch (err) {
          if ((err as Error).message === "aborted") return;
          clearTimeout(timeout);
          onChange({ urlStatus: "error", urlMessage: "Unexpected error validating media" });
          onError?.("Unexpected error validating media");
        }
      }
    },
    [variant, fileTypeLabel, onChange, onReady, onError]
  );

  useEffect(() => {
    return () => {
      if (validationAbortRef.current) {
        validationAbortRef.current.abort();
      }
      if (urlElementRef.current) {
        const el = urlElementRef.current;
        if ("pause" in el && typeof (el as HTMLMediaElement).pause === "function") {
          (el as HTMLMediaElement).pause();
        }
        el.removeAttribute("src");
        if ("load" in el && typeof (el as HTMLMediaElement).load === "function") {
          (el as HTMLMediaElement).load();
        }
        urlElementRef.current = null;
      }
    };
  }, [validateUrl]);

  useEffect(() => {
    if (value.url !== undefined) {
      const timer = setTimeout(() => {
        if (value.url.trim()) {
          validateUrl(value.url);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [value.url, validateUrl]);

  const handleRemoveFile = () => {
    if (value.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
      blobUrlRefs.current = blobUrlRefs.current.filter((u) => u !== value.previewUrl);
    }
    onChange({
      file: null,
      previewUrl: null,
      validationError: null,
    });
  };

  const handleRemoveUrl = () => {
    onChange({
      url: "",
      urlStatus: "idle",
      urlMessage: "",
      urlDuration: null,
      previewUrl: null,
      file: null,
    });
    onReady?.("");
  };

  const handleRetry = () => {
    if (value.url.trim()) {
      validateUrl(value.url);
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ url: e.target.value, urlStatus: "idle", urlMessage: "", urlDuration: null, previewUrl: null, file: null });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files?.[0] || null);
  };

  const currentSource: MediaSource = value.file ? "upload" : value.url ? "url" : "upload";

  const getPreviewUrl = () => {
    if (value.previewUrl) return value.previewUrl;
    if (value.file) {
      if (variant === "image") {
        return URL.createObjectURL(value.file);
      }
    }
    return existingUrl || null;
  };

  const previewUrl = getPreviewUrl();

  return (
    <div className="space-y-3">
      <MediaSourceSelector
        label={label}
        source={currentSource}
        onSourceChange={(source) => {
          if (source === "url" && value.file) {
            if (value.previewUrl && value.previewUrl.startsWith("blob:")) {
              URL.revokeObjectURL(value.previewUrl);
            }
            onChange({ file: null, previewUrl: null });
          }
          if (source === "upload" && value.url) {
            onChange({ url: "", urlStatus: "idle", urlMessage: "", urlDuration: null, previewUrl: null });
          }
        }}
        required={required}
      >
        {currentSource === "url" ? (
          <div className="space-y-2">
            <div className="relative">
              <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
              <Input
                value={value.url}
                onChange={handleUrlChange}
                placeholder={DEFAULT_PLACEHOLDERS[variant]}
                disabled={disabled}
                className="pl-9 h-12 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-500/50"
              />
              {value.url && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleRemoveUrl}
                  className="absolute right-1 top-1/2 size-7 -translate-y-1/2 text-violet-300/70 hover:text-tx-hover"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>
            {value.urlStatus !== "idle" && (
              <div className="flex items-center justify-between">
                <MediaValidationStatus state={value.urlStatus} message={value.urlMessage} />
                {value.urlStatus === "error" && value.url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRetry}
                    className="h-7 gap-1 text-xs text-violet-300/70 hover:text-tx-hover"
                  >
                    <RefreshCw className="size-3" />
                    Retry
                  </Button>
                )}
              </div>
            )}
            {showUrlDuration && value.urlDuration !== null && value.urlDuration > 0 && (
              <p className="text-xs text-emerald-400/80">Duration: {formatDuration(value.urlDuration)}</p>
            )}
            {variant === "video" && value.urlStatus === "ready" && value.url && (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-violet-500/20 bg-violet-950/40">
                <video src={value.url} controls className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        ) : (
          <div
            onClick={() => !disabled && !value.file && fileInputRef.current?.click()}
            className={`relative cursor-pointer rounded-xl border-2 border-dashed p-6 transition-all ${
              value.file || previewUrl
                ? "border-violet-500/30"
                : "border-violet-500/20 hover:border-purple-500/50"
            } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={inputAccept}
              onChange={handleFileChange}
              className="hidden"
              disabled={disabled}
            />

            {value.file ? (
              <div className="flex items-center gap-4">
                {variant === "image" && previewUrl ? (
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage src={previewUrl} alt="Preview" fill className="object-cover" sizes="48px" unoptimized />
                  </div>
                ) : variant === "video" && previewUrl ? (
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                    <video src={previewUrl} className="h-full w-full object-cover" muted />
                  </div>
                ) : (
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
                    {config.icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-tx-primary">{value.file.name}</p>
                  <p className="text-xs text-violet-300/70">{(value.file.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile();
                  }}
                  className="text-violet-300/70 hover:text-tx-hover"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-4">
                <Upload className="size-8 text-violet-300/70" />
                <p className="text-sm text-violet-200/90">Click to upload {fileTypeLabel} file</p>
                <p className="text-xs text-violet-300/70">
                  {variant === "audio"
                    ? "MP3, WAV, FLAC, OGG, AAC, M4A"
                    : variant === "image"
                    ? "JPG, PNG, WEBP, GIF"
                    : "MP4, WEBM, OGG, MOV"}{" "}
                  (Max {maxMB}MB)
                </p>
              </div>
            )}
          </div>
        )}
      </MediaSourceSelector>

      {value.validationError && (
        <p className="text-xs text-cyan-400">{value.validationError}</p>
      )}

      {showPreview && previewUrl && (
        <div className={`relative ${aspectRatio} w-full overflow-hidden rounded-xl border border-violet-500/20 bg-violet-950/40`}>
          {variant === "image" ? (
            <SafeImage src={previewUrl} alt="Preview" fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" unoptimized />
          ) : variant === "video" ? (
            <video src={previewUrl} className="h-full w-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center">
              <FileAudio className="size-12 text-violet-300/50" />
            </div>
          )}
        </div>
      )}

      {existingUrl && !showPreview && (
        <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/40 p-3">
          <div className="truncate text-xs text-violet-300/70">{existingUrl}</div>
          {onRemoveExisting && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRemoveExisting}
              className="ml-auto h-6 text-xs text-violet-300/70 hover:text-tx-hover"
            >
              <X className="size-3" />
              Remove
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
