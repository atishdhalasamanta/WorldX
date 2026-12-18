"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward } from "lucide-react";
import { formatDuration } from "@/lib/admin/studio/formatDuration";

export interface LiveAudioPlayerProps {
  src?: string | null;
  title?: string;
  artistName?: string;
  duration?: number | null;
  className?: string;
  compact?: boolean;
}

const SKIP_SECONDS = 10;

export function LiveAudioPlayer({
  src,
  title,
  artistName,
  duration: initialDuration,
  className = "",
  compact = false,
}: LiveAudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number | null>(initialDuration ?? null);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!src) return;
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 0) {
        setDuration(Math.round(dur));
      }
    };
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    audio.src = src;
    audio.load();
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying, src]);

  const togglePlayPause = useCallback(() => {
    if (!src) return;
    setIsPlaying((prev) => !prev);
  }, [src]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    audio.currentTime = percent * duration;
    setCurrentTime(percent * duration);
  }, [duration]);

  const handleSkipBackward = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, audio.currentTime - SKIP_SECONDS);
  }, []);

  const handleSkipForward = useCallback(() => {
    const audio = audioRef.current;
    const dur = duration ?? initialDuration;
    if (!audio || !dur) return;
    audio.currentTime = Math.min(dur, audio.currentTime + SKIP_SECONDS);
  }, [duration, initialDuration]);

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

  if (!src) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-violet-500/20 bg-violet-950/40 p-4 text-center ${className}`}>
        <p className="text-xs text-violet-300/70">Add an audio file to preview</p>
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <audio
        ref={audioRef}
        className="hidden"
        preload="metadata"
        onEnded={() => setIsPlaying(false)}
      />

      {!compact && (title || artistName) && (
        <div>
          <p className="truncate text-sm font-medium text-tx-heading">{title || "Unknown Track"}</p>
          {artistName && <p className="truncate text-xs text-violet-300/70">{artistName}</p>}
        </div>
      )}

      <div
        className="relative h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-violet-500/20"
        onClick={handleSeek}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 transition-all"
          style={{
            width: duration ? `${(currentTime / duration) * 100}%` : "0%",
          }}
        />
      </div>

      <div className="flex items-center justify-between text-[10px] text-violet-300/70">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(duration)}</span>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleSkipBackward}
          className="h-7 w-7 text-violet-300/70 hover:text-tx-hover"
        >
          <SkipBack className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={togglePlayPause}
          className="h-8 w-8 rounded-full bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
        >
          {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 ml-0.5" />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleSkipForward}
          className="h-7 w-7 text-violet-300/70 hover:text-tx-hover"
        >
          <SkipForward className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleMute}
          className="h-7 w-7 text-violet-300/70 hover:text-tx-hover"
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
          className="w-12 h-1 rounded-full bg-violet-500/20 appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #06B6D4 ${(isMuted ? 0 : volume) * 100}%, rgba(88, 48, 112, 0.2) ${(isMuted ? 0 : volume) * 100}%)`,
          }}
        />
      </div>
    </div>
  );
}
