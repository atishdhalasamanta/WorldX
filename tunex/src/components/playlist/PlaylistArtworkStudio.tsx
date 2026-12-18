"use client";

import { useState, useRef, useCallback } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Upload, X, RefreshCw, Sparkles, Image as ImageIcon, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface PlaylistArtworkStudioProps {
  currentCoverUrl?: string | null;
  onCoverChange: (file: File | null, previewUrl: string | null) => void;
  candidateSongCovers?: string[];
  disabled?: boolean;
}

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function PlaylistArtworkStudio({
  currentCoverUrl,
  onCoverChange,
  candidateSongCovers = [],
  disabled = false,
}: PlaylistArtworkStudioProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentCoverUrl || null);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingCollage, setIsGeneratingCollage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError(`Image size must be less than 10MB (current: ${(file.size / 1024 / 1024).toFixed(1)}MB).`);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    onCoverChange(file, objectUrl);
  }, [onCoverChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setError(null);
    onCoverChange(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Generate 4-cover collage onto HTML5 canvas
  const handleGenerateCollage = async () => {
    const validCovers = candidateSongCovers.filter(Boolean).slice(0, 4);
    if (validCovers.length === 0) {
      setError("Add at least 1 track with cover artwork to generate an automatic collage.");
      return;
    }

    setIsGeneratingCollage(true);
    setError(null);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 600;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize canvas context");

      // Draw background
      ctx.fillStyle = "#0B1020";
      ctx.fillRect(0, 0, 600, 600);

      // Load images
      const loadedImages = await Promise.all(
        validCovers.map((src) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new window.Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Failed to load track cover"));
            img.src = src;
          })
        )
      );

      if (loadedImages.length === 1) {
        ctx.drawImage(loadedImages[0], 0, 0, 600, 600);
      } else if (loadedImages.length >= 2 && loadedImages.length < 4) {
        // 2 images side by side or repeat to 4
        ctx.drawImage(loadedImages[0], 0, 0, 300, 300);
        ctx.drawImage(loadedImages[1], 300, 0, 300, 300);
        ctx.drawImage(loadedImages[1], 0, 300, 300, 300);
        ctx.drawImage(loadedImages[0], 300, 300, 300, 300);
      } else {
        // 4 images 2x2 grid
        ctx.drawImage(loadedImages[0], 0, 0, 300, 300);
        ctx.drawImage(loadedImages[1], 300, 0, 300, 300);
        ctx.drawImage(loadedImages[2], 0, 300, 300, 300);
        ctx.drawImage(loadedImages[3], 300, 300, 300, 300);
      }

      // Add subtle TuneX atmospheric overlay
      const gradient = ctx.createLinearGradient(0, 0, 600, 600);
      gradient.addColorStop(0, "rgba(6, 182, 212, 0.08)");
      gradient.addColorStop(1, "rgba(99, 102, 241, 0.12)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 600, 600);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError("Failed to export artwork collage.");
            setIsGeneratingCollage(false);
            return;
          }
          const file = new File([blob], `collage-${Date.now()}.webp`, { type: "image/webp" });
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          onCoverChange(file, url);
          setIsGeneratingCollage(false);
        },
        "image/webp",
        0.9
      );
    } catch {
      setError("Could not generate collage from song covers (CORS or network error). You can upload a custom cover directly.");
      setIsGeneratingCollage(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#B8C4D9] flex items-center gap-1.5">
          <ImageIcon className="size-3.5 text-[#06B6D4]" />
          Playlist Artwork Studio
        </label>
        {previewUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            disabled={disabled}
            className="h-6 px-2 text-[11px] text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <X className="size-3 mr-1" /> Remove
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Cover Preview Box */}
        <div className="relative size-36 shrink-0 rounded-2xl overflow-hidden border border-[#263451] bg-[#0E1528] group shadow-[0_0_20px_rgba(6,182,212,0.1)] flex items-center justify-center">
          {previewUrl ? (
            <>
              <SafeImage
                src={previewUrl}
                alt="Playlist cover preview"
                fill
                unoptimized
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                  className="h-7 text-xs border-cyan-500/40 bg-[#111A32]/90 text-cyan-300 hover:bg-[#17213B]"
                >
                  <RefreshCw className="size-3 mr-1" /> Replace
                </Button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="flex flex-col items-center justify-center w-full h-full text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B]/40 transition-colors p-3 text-center"
            >
              <Upload className="size-6 mb-1.5 text-[#06B6D4]" />
              <span className="text-[11px] font-medium leading-tight">Upload Cover</span>
              <span className="text-[9px] text-[#64748B] mt-0.5">JPG, PNG, WebP</span>
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex-1 w-full space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleInputChange}
            className="hidden"
            disabled={disabled}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="h-8 text-xs border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:border-[#06B6D4]/40"
            >
              <Upload className="size-3.5 mr-1.5 text-[#06B6D4]" />
              {previewUrl ? "Change Image" : "Upload File"}
            </Button>

            {candidateSongCovers.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateCollage}
                    disabled={disabled || isGeneratingCollage}
                    className="h-8 text-xs border-violet-500/30 bg-[#141232] text-violet-300 hover:text-cyan-300 hover:border-violet-500/50"
                  >
                    <Sparkles className={cn("size-3.5 mr-1.5 text-violet-400", isGeneratingCollage && "animate-spin")} />
                    {isGeneratingCollage ? "Collaging..." : "Auto 4-Cover Collage"}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-[#111A32] border-[#263451] text-xs text-violet-200">
                  Stitches the first 4 track album arts into a dynamic 2×2 grid collage
                </TooltipContent>
              </Tooltip>
            )}
          </div>

          <p className="text-[10px] text-[#8291AA] leading-relaxed">
            High quality square artwork (at least 600×600 recommended). Max 10MB.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-red-950/40 border border-red-500/30 text-red-300 text-xs">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
