"use client";

import { useState, useRef, useEffect } from "react";
import { Play, Pause, X } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";

export interface VideoPreviewProps {
  src?: string | null;
  thumbnailUrl?: string | null;
  onRemove?: () => void;
  onReplace?: () => void;
  aspectRatio?: "16:9" | "4:3";
  size?: "sm" | "md" | "lg";
}

export function VideoPreview({
  src,
  thumbnailUrl,
  onRemove,
  onReplace,
  aspectRatio = "16:9",
  size = "md",
}: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const togglePlay = () => {
    if (!videoRef.current || !src) return;
    if (hasError) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {
        setHasError(true);
        setIsPlaying(false);
      });
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleEnded = () => setIsPlaying(false);
    video.addEventListener("ended", handleEnded);
    return () => video.removeEventListener("ended", handleEnded);
  }, []);

  const isYouTube = src?.includes("youtube.com") || src?.includes("youtu.be");
  const isDirectVideo = src && !isYouTube;

  const sizeClasses = {
    sm: "max-h-40",
    md: "max-h-56",
    lg: "max-h-72",
  };

  const ratioClasses = aspectRatio === "16:9" ? "aspect-video" : "aspect-square";

  if (!src && !thumbnailUrl) {
    return (
      <div className={`rounded-xl border border-violet-500/20 bg-violet-950/40 ${ratioClasses} ${sizeClasses[size]} flex items-center justify-center`}>
        <p className="text-xs text-violet-300/70">No video</p>
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl border border-violet-500/20 bg-violet-950/40 overflow-hidden ${ratioClasses} ${sizeClasses[size]}`}>
      {isYouTube ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${extractYouTubeId(src!)}?enablejsapi=1`}
          allow="accelerometer; encrypted-media; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
          title="YouTube video"
        />
      ) : isDirectVideo ? (
        <>
          <video
            ref={videoRef}
            src={src}
            poster={thumbnailUrl || undefined}
            preload="metadata"
            playsInline
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={() => setHasError(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
          {!isPlaying && !hasError && (
            <div
              onClick={togglePlay}
              className="absolute inset-0 grid place-items-center cursor-pointer"
            >
              <div className="size-16 rounded-full bg-black/50 text-tx-primary hover:bg-black/70 transition-colors grid place-items-center">
                <Play className="size-6 ml-0.5" />
              </div>
            </div>
          )}
          {isPlaying && (
            <button
              type="button"
              onClick={togglePlay}
              className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-black/40 text-tx-primary hover:bg-black/60 transition-colors"
            >
              <Pause className="size-4" />
            </button>
          )}
        </>
      ) : (
        <div className="absolute inset-0">
          <MediaImage src={thumbnailUrl!} alt="Video thumbnail" aspectRatio="video" fallbackType="song" className="border-0" />
        </div>
      )}

      {(onRemove || onReplace) && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onReplace && (
            <button
              type="button"
              onClick={onReplace}
              className="grid size-7 place-items-center rounded-full bg-violet-950/60 text-violet-300 hover:text-tx-hover hover:bg-violet-950/80 transition-colors"
            >
              <span className="text-xs">Replace</span>
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="grid size-7 place-items-center rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function extractYouTubeId(url: string): string {
  const regExp = "^.*(youtu.be/|v/|u/\\w/|embed/|watch?v=|&v=)(\\S{11})";
  const match = url.match(regExp);
  return match ? match[2] : "";
}
