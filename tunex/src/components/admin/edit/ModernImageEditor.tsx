"use client";

import React, { useState, useRef } from "react";
import {
  Upload,
  ImageIcon,
  X,
  Eye,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface ModernImageEditorProps {
  label: string;
  helperText?: string;
  urlValue: string;
  onUrlChange: (url: string) => void;
  fileValue?: File | null;
  onFileChange?: (file: File | null) => void;
  previewUrl?: string | null;
  aspectRatio?: "square" | "video" | "portrait" | "banner";
  maxSizeMB?: number;
  error?: string;
  disabled?: boolean;
  className?: string;
  isUploading?: boolean;
}

export function ModernImageEditor({
  label,
  helperText,
  urlValue,
  onUrlChange,
  fileValue,
  onFileChange,
  previewUrl,
  aspectRatio = "square",
  maxSizeMB = 10,
  error,
  disabled = false,
  className = "",
  isUploading = false,
}: ModernImageEditorProps) {
  const [mode, setMode] = useState<"url" | "upload">(fileValue ? "upload" : "url");
  const [imageError, setImageError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displaySrc = previewUrl || (fileValue ? URL.createObjectURL(fileValue) : urlValue);

  const aspectClass = {
    square: "aspect-square max-w-[240px]",
    video: "aspect-video max-w-[360px]",
    portrait: "aspect-[3/4] max-w-[220px]",
    banner: "aspect-[21/9] max-w-[480px]",
  }[aspectRatio];

  const aspectLabel = {
    square: "1:1 Square (Recommended: 1000x1000px)",
    video: "16:9 Landscape (Recommended: 1920x1080px)",
    portrait: "3:4 Portrait (Recommended: 750x1000px)",
    banner: "21:9 Ultra-Wide (Recommended: 1920x820px)",
  }[aspectRatio];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSizeMB * 1024 * 1024) {
      alert(`File is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max size is ${maxSizeMB}MB.`);
      return;
    }

    setImageError(false);
    onFileChange?.(file);
  };

  const handleRemove = () => {
    setImageError(false);
    onUrlChange("");
    onFileChange?.(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
          <ImageIcon className="size-3.5 text-cyan-400" />
          <span>{label}</span>
        </Label>
        <span className="text-[11px] text-violet-300/50">{aspectLabel}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[auto_1fr] items-start">
        {/* Artwork Preview Card */}
        <div
          className={cn(
            "relative mx-auto sm:mx-0 w-full overflow-hidden rounded-2xl border-2 border-violet-500/25 bg-[#050816] shadow-xl group",
            aspectClass
          )}
        >
          {displaySrc && !imageError ? (
            <>
              {/* Image element */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displaySrc}
                alt={label}
                onError={() => setImageError(true)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                <span className="text-[10px] text-cyan-300 font-medium truncate max-w-[150px]">
                  {fileValue ? fileValue.name : "Active Artwork"}
                </span>
                <div className="flex items-center gap-1">
                  {urlValue && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => window.open(urlValue, "_blank")}
                      className="size-7 bg-black/60 text-cyan-300 hover:bg-black/90"
                      title="View full image"
                    >
                      <Eye className="size-3.5" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={handleRemove}
                    className="size-7 bg-red-500/60 text-white hover:bg-red-600"
                    title="Remove artwork"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-violet-400/50">
              {imageError ? (
                <>
                  <AlertCircle className="size-8 text-amber-400 mb-1" />
                  <span className="text-xs text-amber-300">Image failed to load</span>
                  <span className="text-[10px] text-violet-300/40 mt-1">Check URL or upload a new file</span>
                </>
              ) : (
                <>
                  <ImageIcon className="size-8 text-cyan-400/40 mb-1" />
                  <span className="text-xs text-violet-300/60">No artwork selected</span>
                </>
              )}
            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
              <Loader2 className="size-6 animate-spin text-cyan-400 mb-2" />
              <span className="text-xs text-cyan-300">Uploading to cloud...</span>
            </div>
          )}
        </div>

        {/* Input Controls */}
        <div className="space-y-3 w-full">
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as "url" | "upload")}
            className="w-full"
          >
            <TabsList className="grid grid-cols-2 h-9 bg-violet-950/40 border border-violet-500/20 p-0.5 rounded-xl">
              <TabsTrigger
                value="url"
                className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg"
              >
                Image URL
              </TabsTrigger>
              <TabsTrigger
                value="upload"
                className="text-xs data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg"
              >
                Upload File
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {mode === "url" ? (
            <div className="space-y-2">
              <div className="relative">
                <Input
                  type="url"
                  placeholder="https://example.com/artwork.jpg"
                  value={urlValue}
                  onChange={(e) => {
                    setImageError(false);
                    onUrlChange(e.target.value);
                    if (fileValue) onFileChange?.(null);
                  }}
                  disabled={disabled}
                  className="h-10 bg-violet-950/30 border-violet-500/25 text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-500/60 pr-9 rounded-xl text-xs"
                />
                {urlValue && (
                  <button
                    type="button"
                    onClick={() => onUrlChange("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-400 hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-violet-300/50">
                Direct HTTPS URL from Cloudinary, Unsplash, or CDN.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileSelect}
                disabled={disabled}
                className="hidden"
                id={`file-upload-${label.replace(/\s+/g, "-")}`}
              />
              <label
                htmlFor={`file-upload-${label.replace(/\s+/g, "-")}`}
                className={cn(
                  "flex h-20 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-violet-500/30 bg-violet-950/20 px-4 text-center transition-all hover:border-cyan-400/60 hover:bg-cyan-500/5",
                  disabled && "pointer-events-none opacity-50"
                )}
              >
                <Upload className="size-5 text-cyan-400 mb-1" />
                <span className="text-xs font-medium text-cyan-200">
                  {fileValue ? fileValue.name : "Click or drop image to upload"}
                </span>
                <span className="text-[10px] text-violet-300/40">
                  PNG, JPG, WEBP up to {maxSizeMB}MB
                </span>
              </label>

              {fileValue && (
                <div className="flex items-center justify-between rounded-lg border border-violet-500/20 bg-violet-950/40 px-3 py-1.5 text-xs text-violet-200">
                  <span className="truncate max-w-[220px] font-mono text-[11px]">
                    {fileValue.name} ({(fileValue.size / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onFileChange?.(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="text-red-400 hover:text-red-300 ml-2"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {helperText && (
            <p className="text-[11px] text-violet-300/60">{helperText}</p>
          )}

          {error && (
            <p className="text-xs font-medium text-red-400 flex items-center gap-1">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

