"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { X, Upload, RotateCcw, CheckCircle, AlertTriangle } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface StudioUploaderProps {
  label: string;
  description?: string;
  value?: File | null;
  previewUrl?: string | null;
  error?: string;
  accept?: string;
  maxSizeMB?: number;
  onChange: (file: File | null) => void;
  onFileSelect?: (file: File | null) => void;
  onRemove?: () => void;
  onUpload?: () => void;
  icon?: React.ReactNode;
  aspectRatio?: "square" | "video" | "portrait";
  fallbackType?: "artist" | "song" | "banner" | "movie" | "album" | "playlist";
  showLargePreview?: boolean;
  uploadEndpoint?: string;
  onUploadComplete?: (result: { url: string; publicId: string }) => void;
}

interface UploadState {
  status: "idle" | "uploading" | "success" | "error";
  progress: number;
  error?: string;
  retries: number;
  maxRetries: number;
}

export function StudioUploader({
  label,
  description,
  value: _value,
  previewUrl,
  error: propError,
  accept = "image/*",
  maxSizeMB = 5,
  onChange,
  onFileSelect,
  onRemove: _onRemove,
  onUpload,
  icon,
  aspectRatio = "square",
  fallbackType = "artist",
  showLargePreview = false,
  uploadEndpoint = "/api/cloudinary/upload/image",
  onUploadComplete,
}: StudioUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    status: "idle",
    progress: 0,
    retries: 0,
    maxRetries: 3,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const uploadFileRef = useRef<((file: File, isRetry?: boolean) => void) | null>(null);
  const inputRef = useCallback(
    (el: HTMLInputElement | null) => {
      if (el) el.accept = accept;
    },
    [accept]
  );

  const inputId = useMemo(() => `uploader-${label.toLowerCase().replace(/\s+/g, '-')}-${label.split('').reduce((acc, char) => acc + char.charCodeAt(0).toString(36), '')}`, [label]);

  const validateFile = useCallback((file: File): string | null => {
    const allowedTypes = accept.split(",").map((t) => t.trim());
    if (!allowedTypes.some((t) => file.type.match(t.replace("*", "")))) {
      return `Invalid file type. Allowed: ${allowedTypes.join(", ")}`;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      return `File too large. Maximum size: ${maxSizeMB}MB`;
    }

    return null;
  }, [accept, maxSizeMB]);

  const uploadFile = useCallback(async (file: File, isRetry = false) => {
    if (!isRetry) {
      setUploadState({
        status: "uploading",
        progress: 0,
        retries: 0,
        maxRetries: 3,
      });
    } else {
      setUploadState((prev) => ({
        ...prev,
        status: "uploading",
        retries: prev.retries + 1,
      }));
    }

    abortControllerRef.current = new AbortController();

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(uploadEndpoint, {
        method: "POST",
        body: formData,
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload failed: ${response.status}`);
      }

      const result = await response.json();

      setUploadState({
        status: "success",
        progress: 100,
        retries: uploadState.retries,
        maxRetries: 3,
      });

      onUploadComplete?.({ url: result.secure_url, publicId: result.public_id });

      // Reset to idle after a delay to show success
      setTimeout(() => {
        setUploadState({ status: "idle", progress: 0, retries: 0, maxRetries: 3 });
      }, 2000);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return; // Upload was cancelled
      }

      const errorMessage = error instanceof Error ? error.message : "Upload failed";

      if (uploadState.retries < uploadState.maxRetries) {
        // Show error state with retry info
        setUploadState((prev) => ({
          ...prev,
          status: "error",
          error: `${errorMessage} (Retrying... ${prev.retries + 1}/${prev.maxRetries})`,
        }));
        
        // Schedule retry
        const attemptRetry = () => {
          if (abortControllerRef.current) {
            setUploadState({ status: "idle", progress: 0, retries: 0, maxRetries: 3 });
            uploadFileRef.current?.(file, true);
          }
        };
        
        setTimeout(attemptRetry, 1000 * (uploadState.retries + 1)); // Exponential backoff
      } else {
        setUploadState({
          status: "error",
          progress: 0,
          error: errorMessage,
          retries: uploadState.maxRetries,
          maxRetries: 3,
        });
        toast.error(`Upload failed: ${errorMessage}`);
      }
    }
  }, [uploadEndpoint, onUploadComplete, uploadState.retries, uploadState.maxRetries]);

  useEffect(() => {
    uploadFileRef.current = uploadFile;
  }, [uploadFile]);

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      onChange(null);
      onFileSelect?.(null);
      return;
    }

    const validationError = validateFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSelectedFile(file);
    setUploadState({ status: "idle", progress: 0, retries: 0, maxRetries: 3 });
    onChange(file);
    onFileSelect?.(file);

    // Auto-upload if endpoint is provided
    if (uploadEndpoint) {
      uploadFile(file);
    }
  };

  const handleRemove = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setSelectedFile(null);
    setUploadState({ status: "idle", progress: 0, retries: 0, maxRetries: 3 });
    onChange(null);
    onFileSelect?.(null);
    _onRemove?.();
  };

  const handleRetry = () => {
    if (selectedFile) {
      uploadFile(selectedFile, true);
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setUploadState({ status: "idle", progress: 0, retries: 0, maxRetries: 3 });
  };

  const aspectClass = aspectRatio === "square" ? "aspect-square" : aspectRatio === "portrait" ? "aspect-[3/4]" : "aspect-video";

  const displayError = propError || (uploadState.status === "error" ? uploadState.error : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
          {icon}
          {label}
        </Label>
      )}
      {description && <p className="text-[11px] text-[#8B5CF6]/50">{description}</p>}

      <div
        className={cn(
          "relative rounded-xl border-2 border-dashed transition-all duration-200",
          dragOver ? "border-[#d946ef]/40 bg-[#d946ef]/5" : "border-[#8b5cf6]/20 bg-gradient-to-br from-[#0f0a28]/40 to-violet-950/30",
          displayError ? "border-[#d946ef]/50" : "",
          previewUrl || selectedFile ? "border-[#8b5cf6]/30" : "hover:border-[#8b5cf6]/30 hover:bg-[#8b5cf6]/5",
          uploadState.status === "uploading" ? "border-cyan-500/40" : ""
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFileSelect(file);
        }}
        onClick={() => uploadState.status === "idle" && onUpload?.()}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
          className="hidden"
          disabled={uploadState.status === "uploading"}
          aria-label={`Upload ${label}`}
          aria-describedby={displayError ? `${inputId}-error` : undefined}
          aria-invalid={uploadState.status === "error"}
        />
        {displayError && (
          <div id={`${inputId}-error`} className="sr-only" role="alert" aria-live="polite">
            {displayError}
          </div>
        )}

        {uploadState.status === "uploading" && (
          <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center z-10">
            <div className="text-center p-4">
              <div className="size-10 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm font-medium text-white">{Math.round(uploadState.progress)}%</p>
              <p className="text-xs text-cyan-300/70">Uploading... {uploadState.retries > 0 && `(Retry ${uploadState.retries}/${uploadState.maxRetries})`}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                className="mt-2 text-white hover:text-cyan-300"
                aria-label="Cancel upload"
              >
                <X className="size-3.5 mr-1.5" aria-hidden="true" />
                Cancel
              </Button>
            </div>
          </div>
        )}

        {previewUrl || selectedFile ? (
          showLargePreview ? (
            <div className="p-4">
              <div className={cn("relative w-full max-h-48 overflow-hidden rounded-lg ring-1 ring-[#8b5cf6]/20 bg-violet-950/40", aspectClass)}>
                <MediaImage
                  src={previewUrl || (selectedFile ? URL.createObjectURL(selectedFile) : "")}
                  alt={label}
                  aspectRatio={aspectRatio}
                  fallbackType={fallbackType}
                  className="border-0"
                />
                {uploadState.status === "success" && (
                  <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle className="size-8 text-emerald-400" />
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-sm font-medium text-[#f5f3ff] truncate">{label}</p>
                <div className="flex items-center gap-2">
                  {uploadState.status === "error" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      className="text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                      aria-label={`Retry upload of ${label}`}
                    >
                      <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
                      Retry
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleRemove}
                    className="size-7 rounded-full text-[#8B5CF6]/70 hover:text-[#f5f3ff] hover:bg-[#d946ef]/10"
                    disabled={uploadState.status === "uploading"}
                    aria-label={`Remove ${label}`}
                  >
                    <X className="size-3" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {uploadState.status === "uploading" && (
                <div className="mt-2">
                  <Progress value={uploadState.progress} className="h-1.5" />
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 flex items-center gap-3">
              <div className="relative size-16 overflow-hidden rounded-lg ring-1 ring-[#8b5cf6]/20 bg-violet-950/40">
                <MediaImage
                  src={previewUrl || (selectedFile ? URL.createObjectURL(selectedFile) : "")}
                  alt={label}
                  aspectRatio={aspectRatio}
                  fallbackType={fallbackType}
                  className="border-0"
                />
                {uploadState.status === "uploading" && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="size-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {uploadState.status === "success" && (
                  <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle className="size-6 text-emerald-400" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#f5f3ff] truncate">{label}</p>
                {uploadState.status === "uploading" && (
                  <div className="mt-1 flex items-center gap-2">
                    <Progress value={uploadState.progress} className="flex-1 h-1.5" />
                    <span className="text-xs font-mono text-cyan-300">{Math.round(uploadState.progress)}%</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {uploadState.status === "error" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                    className="text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                    aria-label={`Retry upload of ${label}`}
                  >
                    <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
                    Retry
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleRemove}
                  className="size-7 rounded-full text-[#8B5CF6]/70 hover:text-[#f5f3ff] hover:bg-[#d946ef]/10"
                  disabled={uploadState.status === "uploading"}
                  aria-label={`Remove ${label}`}
                >
                  <X className="size-3" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center gap-3 py-8">
            <div className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-[#d946ef]/20 to-violet-500/20 text-[#d946ef] shadow-lg shadow-violet-500/10">
              <Upload className="size-6" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-[#c4b5fd]">{label}</p>
              <p className="text-[11px] text-[#8B5CF6]/50 mt-1">
                Click to upload or drag & drop
              </p>
              <p className="text-[10px] text-[#8B5CF6]/40 mt-0.5">
                {accept.includes("image") ? "PNG, JPG, WEBP" : accept.includes("audio") ? "MP3, WAV, FLAC, OGG" : accept.includes("video") ? "MP4, WebM" : "File"} up to {maxSizeMB}MB
              </p>
            </div>
          </div>
        )}
      </div>

      {displayError && (
        <p className="text-[11px] text-[#d946ef] flex items-center gap-1">
          <AlertTriangle className="size-3" />
          {displayError}
        </p>
      )}

      {uploadState.status === "success" && !previewUrl && (
        <p className="text-[11px] text-emerald-400 flex items-center gap-1">
          <CheckCircle className="size-3" />
          Upload complete
        </p>
      )}
    </div>
  );
}