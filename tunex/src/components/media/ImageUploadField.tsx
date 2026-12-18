"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  X,
  ImageIcon,
  AlertCircle,
  ExternalLink,
  Upload,
  Eye,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MediaImage } from "./MediaImage";
import { useImagePreview } from "@/hooks/useImagePreview";
import type { ImageUploadFieldProps } from "@/types/image";

export function ImageUploadField({
  label,
  required = false,
  imageSource,
  onFileChange,
  onUrlChange,
  onRemove,
  error,
  aspectRatio = "square",
  fallbackType = "generic",
  validationOptions,
  disabled = false,
}: ImageUploadFieldProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- Object URL lifecycle must be created and revoked inside an effect */
  useEffect(() => {
    if (imageSource.file && imageSource.file.type.startsWith("image/")) {
      const url = URL.createObjectURL(imageSource.file);
      setThumbUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setThumbUrl(null);
      };
    }
    setThumbUrl(null);
  }, [imageSource.file]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const {
    preview,
    isLoading,
    error: previewError,
    setFile,
    setUrl,
    remove,
  } = useImagePreview(imageSource, validationOptions);

  const handleFileSelect = useCallback(
    (file: File | null) => {
      const result = setFile(file);
      if (result !== null) {
        onFileChange(result);
        onUrlChange("");
      } else if (file === null) {
        onFileChange(null);
      }
    },
    [setFile, onFileChange, onUrlChange]
  );

  const handleUrlChange = useCallback(
    (url: string) => {
      setUrl(url);
      onUrlChange(url);
      if (url && imageSource.file) {
        onFileChange(null);
      }
    },
    [setUrl, onUrlChange, onFileChange, imageSource.file]
  );

  const handleClearUrl = useCallback(() => {
    setUrl("");
    onUrlChange("");
  }, [setUrl, onUrlChange]);

  const handleRemoveAll = useCallback(() => {
    remove();
    onFileChange(null);
    onUrlChange("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  }, [remove, onFileChange, onUrlChange, onRemove]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      if (disabled) return;

      const file = e.dataTransfer.files?.[0];
      if (file) {
        handleFileSelect(file);
      }
    },
    [disabled, handleFileSelect]
  );

  const displayError = error || previewError;
  const activeImage =
    preview || imageSource.file || imageSource.url || imageSource.existingUrl;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-[#8B5CF6]">
          {label} {required && <span className="text-[#06B6D4]">*</span>}
        </label>
        {activeImage && !disabled && (
          <button
            type="button"
            onClick={handleRemoveAll}
            className="inline-flex items-center gap-1.5 text-xs text-rose-400/80 hover:text-rose-300 transition"
            title="Remove and clear image"
          >
            <X className="size-3.5" />
            Clear Image
          </button>
        )}
      </div>

      {/* Active Preview Box */}
      {activeImage ? (
        <div className="flex flex-col sm:flex-row gap-4 p-3 rounded-2xl border border-violet-500/20 bg-[#111A32]/60 backdrop-blur-sm">
          <div className="relative size-28 sm:size-32 shrink-0 rounded-xl overflow-hidden border border-violet-500/30 group">
            <MediaImage
              src={preview}
              alt={label}
              aspectRatio={aspectRatio}
              fallbackType={fallbackType}
              className="size-full object-cover transition-transform group-hover:scale-105"
              unoptimized={!!preview?.startsWith("blob:")}
            />
            {preview && (
              <div
                onClick={() => {
                  if (!preview.startsWith("blob:")) {
                    window.open(preview, "_blank", "noopener,noreferrer");
                  }
                }}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer text-tx-primary"
                title="View image"
              >
                <Eye className="size-5" />
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-between min-w-0 py-1">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Check className="size-3" />
                  {imageSource.file
                    ? "New file selected"
                    : imageSource.url
                      ? "Custom URL set"
                      : "Current image loaded"}
                </span>
                {isLoading && (
                  <span className="text-xs text-[#06B6D4] animate-pulse">
                    Verifying...
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A0B0D8] truncate font-mono">
                {imageSource.file
                  ? imageSource.file.name
                  : imageSource.url || imageSource.existingUrl}
              </p>
              {imageSource.file && (
                <p className="text-[11px] text-[#8291AA]">
                  {(imageSource.file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-violet-950/60 hover:bg-violet-900/60 text-[#B8C4D9] border border-violet-500/30 transition disabled:opacity-50"
              >
                <Upload className="size-3.5" />
                Replace File
              </button>
              {preview && !preview.startsWith("blob:") && (
                <a
                  href={preview}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#111A32] hover:bg-[#17213B] text-[#A0B0D8] border border-violet-500/20 transition"
                >
                  <ExternalLink className="size-3.5" />
                  Preview
                </a>
              )}
              <button
                type="button"
                onClick={handleRemoveAll}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 transition disabled:opacity-50"
              >
                <X className="size-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Meaningful Empty State */
        <div className="rounded-xl border border-dashed border-violet-500/20 bg-[#111A32]/40 p-4 text-center">
          <ImageIcon className="mx-auto size-8 text-violet-400/40 mb-1.5" />
          <p className="text-xs text-violet-300/70 font-medium">
            No cover image selected
          </p>
          <p className="text-[11px] text-[#8291AA] mt-0.5">
            Upload an image file or paste a direct image URL below.
          </p>
        </div>
      )}

      {/* File Upload Area */}
      <label
        className={cn(
          "group relative flex min-h-[3.75rem] cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-4 py-2 transition-all",
          isDragging
            ? "border-[#06B6D4] bg-[#06B6D4]/10"
            : "border-[#6366F1]/25 bg-[#111A32] hover:border-[#06B6D4]/50",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {thumbUrl ? (
          <div className="size-10 shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbUrl}
              alt=""
              className="h-full w-full object-cover object-center"
            />
          </div>
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d946ef]/15 text-[#06B6D4]">
            <Upload className="size-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#A0B0D8]">
            {imageSource.file ? imageSource.file.name : "Choose an image file"}
          </p>
          <p className="truncate text-xs text-[#8291AA]">
            {imageSource.file
              ? `${(imageSource.file.size / 1024 / 1024).toFixed(2)} MB`
              : "Drag & drop or click to browse (JPG, PNG, WEBP, GIF up to 10MB)"}
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
          disabled={disabled}
          className="hidden"
        />
        {imageSource.file && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onFileChange(null);
            }}
            className="rounded-lg p-2 text-[#8291AA] transition hover:bg-[#17213B]/50 hover:text-[#A0B0D8]"
            title="Remove selected file"
          >
            <X className="size-4" />
          </button>
        )}
      </label>

      {/* URL Input */}
      <div>
        <div className="flex items-center gap-2 text-center mb-3">
          <div className="flex-1 h-px bg-[#6366F1]/25" />
          <span className="text-xs text-[#8291AA] uppercase tracking-wider font-semibold">
            Or paste image URL
          </span>
          <div className="flex-1 h-px bg-[#6366F1]/25" />
        </div>

        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="url"
              value={imageSource.url || ""}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://example.com/cover-image.jpg"
              disabled={disabled}
              className={cn(
                "h-12 w-full rounded-xl border bg-[#111A32] px-4 pr-10 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10",
                displayError ? "border-rose-500/50" : "border-[#263451]/40",
                disabled && "opacity-50 cursor-not-allowed"
              )}
            />
            {imageSource.url && !disabled && (
              <button
                type="button"
                onClick={handleClearUrl}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8291AA] hover:text-[#B8C4D9] transition p-1 rounded-md"
                title="Clear URL"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {imageSource.url && (
            <button
              type="button"
              onClick={() =>
                window.open(imageSource.url, "_blank", "noopener,noreferrer")
              }
              className="h-12 px-3.5 rounded-xl border border-violet-500/25 bg-[#111A32] text-[#A0B0D8] hover:text-tx-hover hover:border-[#06B6D4]/50 transition flex items-center justify-center shrink-0"
              title="Open URL in new tab"
            >
              <ExternalLink className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Error display */}
      {displayError && (
        <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
          <AlertCircle className="size-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}
    </div>
  );
}
