"use client";

import { useState, useRef, useEffect } from "react";
import { Play, Pause, Music } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export interface AudioPreviewProps {
  src?: string | null;
  fileName?: string;
  duration?: number | null;
  onRemove?: () => void;
  _onReplace?: () => void;
  size?: "sm" | "md" | "lg";
}

export function AudioPreview({
  src,
  fileName,
  duration: propDuration,
   onRemove,
   _onReplace,
  size = "md",
}: AudioPreviewProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState<number | null>(propDuration ?? null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / (audio.duration || 1)) * 100);
    };
    const updateDuration = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("ended", () => setIsPlaying(false));

    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("ended", () => setIsPlaying(false));
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current || !src) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !src) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    audioRef.current.currentTime = percent * (audioRef.current.duration || 0);
  };

  if (!src) {
    return (
      <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-4 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-full bg-violet-500/10 text-violet-400">
          <Music className="size-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-violet-300/70">No audio file</p>
        </div>
      </div>
    );
  }

  const sizeClasses = {
    sm: "p-3",
    md: "p-4",
    lg: "p-6",
  };

  return (
    <div className={`rounded-xl border border-violet-500/20 bg-violet-950/40 ${sizeClasses[size]}`}>
      <audio ref={audioRef} src={src} preload="metadata" />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          className="grid size-10 place-items-center rounded-full bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition-all"
        >
          {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-tx-primary truncate">
            {fileName || "Audio file"}
          </p>
          <div
            className="mt-1 h-1 rounded-full bg-violet-500/20 cursor-pointer overflow-hidden"
            onClick={handleSeek}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {duration !== null && (
          <span className="text-xs text-violet-300/70 font-mono">
            {formatDuration(duration)}
          </span>
        )}
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="mt-2 w-full text-xs text-red-400/70 hover:text-red-400 transition-colors"
        >
          Remove audio
        </button>
      )}
    </div>
  );
}
