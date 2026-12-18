"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, VolumeX, Download, Music } from "lucide-react";
import { formatDuration } from "@/lib/admin/studio/formatDuration";

export interface AudioIntelligenceProps {
  src: string;
  onDurationDetected?: (seconds: number) => void;
  className?: string;
  autoPlay?: boolean;
}

export function AudioIntelligence({ src, onDurationDetected, className = "", autoPlay = false }: AudioIntelligenceProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number | null>(null);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!src) return;

    const audio = audioRef.current;
    if (!audio) return;

    setIsLoading(true);

    const handleLoadedMetadata = () => {
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 0) {
        const seconds = Math.round(dur);
        setDuration(seconds);
        onDurationDetected?.(seconds);
      }
      setIsLoading(false);
    };

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [src, onDurationDetected]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = src;
    audio.load();
    if (autoPlay) {
      audio.play().catch(() => {});
    }
  }, [src, autoPlay]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const time = percent * duration;
    audio.currentTime = Math.max(0, Math.min(time, duration));
    setCurrentTime(time);
  }, [duration]);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const vol = parseFloat(e.target.value);
    audio.volume = vol;
    setVolume(vol);
    setIsMuted(vol === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !isMuted;
    setIsMuted(!isMuted);
  }, [isMuted]);

  const handleDownload = useCallback(() => {
    if (!src) return;
    const a = document.createElement("a");
    a.href = src;
    a.download = "";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [src]);

  if (!src) {
    return (
      <div className={`rounded-xl border border-violet-500/20 bg-violet-950/40 p-6 text-center ${className}`}>
        <Music className="mx-auto size-8 text-violet-300/50" />
        <p className="mt-2 text-sm text-violet-300/70">No audio file loaded</p>
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <audio ref={audioRef} className="hidden" preload="metadata" />

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={togglePlayPause}
          disabled={isLoading}
          className="h-9 w-9 rounded-full bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
        >
          {isLoading ? (
            <div className="size-4 animate-spin rounded-full border-2 border-violet-300/50 border-t-transparent" />
          ) : isPlaying ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4 ml-0.5" />
          )}
        </Button>

        <div
          className="flex-1 cursor-pointer"
          onClick={handleSeek}
        >
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-violet-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-all duration-150"
              style={{
                width: duration ? `${(currentTime / duration) * 100}%` : "0%",
              }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-violet-300/70">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleMute}
            className="h-8 w-8 text-violet-300/70 hover:text-tx-hover"
          >
            {isMuted || volume === 0 ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
          </Button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-16 h-1 rounded-full bg-violet-500/20 appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #06B6D4 ${(isMuted ? 0 : volume) * 100}%, rgba(88, 48, 112, 0.2) ${(isMuted ? 0 : volume) * 100}%)`,
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          className="h-7 gap-1 text-xs text-violet-300/70 hover:text-tx-hover"
        >
          <Download className="size-3" />
          Download
        </Button>
        {duration && duration > 0 && (
          <span className="text-xs text-violet-300/70">{formatDuration(duration)}</span>
        )}
      </div>
    </div>
  );
}
