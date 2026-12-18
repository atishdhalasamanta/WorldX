"use client";

import { X, ImageIcon, ZoomIn } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";
import { cn } from "@/lib/utils";

export interface ImagePreviewProps {
  src?: string | null;
  alt?: string;
  onRemove?: (() => void) | undefined;
  onReplace?: () => void;
  onZoom?: () => void;
  fallbackType?: "artist" | "song" | "banner" | "movie" | "album" | "playlist";
  aspectRatio?: "square" | "video" | "portrait";
  showBadge?: boolean;
  className?: string;
}

export function ImagePreview({
  src,
  alt = "Image",
  onRemove,
  onReplace,
  onZoom,
  fallbackType = "artist",
  aspectRatio = "square",
  showBadge = true,
  className,
}: ImagePreviewProps) {
  if (!src) {
    return (
      <div className={cn(
        "relative rounded-xl border-2 border-dashed border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-cyan-950/30 p-6 flex items-center justify-center",
        className
      )}>
        <div className="text-center">
          <ImageIcon className="mx-auto size-8 text-violet-400/50" />
          <p className="mt-2 text-xs text-violet-300/70">No image</p>
        </div>
      </div>
    );
  }

  const aspectClass = aspectRatio === "square" ? "aspect-square" : aspectRatio === "portrait" ? "aspect-[3/4]" : "aspect-video";

  return (
    <div className={cn("relative group", className)}>
      <div className="overflow-hidden rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-cyan-950/30 shadow-lg shadow-violet-500/5">
        <div className={cn("relative max-w-full", aspectClass)}>
          <MediaImage
            src={src}
            alt={alt}
            aspectRatio={aspectRatio}
            fallbackType={fallbackType}
            className="border-0"
            priority={false}
          />
        </div>
      </div>

      {/* Hover overlay with gradient */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {showBadge && onRemove && (
        <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
          {onZoom && (
            <button
              type="button"
              onClick={onZoom}
              className="grid size-8 place-items-center rounded-full bg-violet-950/80 backdrop-blur-sm text-violet-300 hover:text-tx-hover hover:bg-violet-950/90 transition-all shadow-lg"
              title="Zoom"
            >
              <ZoomIn className="size-3.5" />
            </button>
          )}
          {onReplace && (
            <button
              type="button"
              onClick={onReplace}
              className="grid size-8 place-items-center rounded-full bg-violet-950/80 backdrop-blur-sm text-violet-300 hover:text-tx-hover hover:bg-violet-950/90 transition-all shadow-lg"
              title="Replace"
            >
              <span className="text-[10px] font-medium">Replace</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="grid size-8 place-items-center rounded-full bg-red-500/20 backdrop-blur-sm text-red-400 hover:bg-red-500/30 hover:text-red-300 transition-all shadow-lg"
            title="Remove"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
