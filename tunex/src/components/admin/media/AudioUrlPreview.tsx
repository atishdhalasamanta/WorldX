"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, VolumeX } from "lucide-react";

export interface AudioUrlPreviewProps {
  src: string;
  duration: number | null;
  initialDuration?: number | null;
}

export function AudioUrlPreview({
  src,
  duration,
  initialDuration,
}: AudioUrlPreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!src) return;
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
    };
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = src;
    audio.load();
  }, [src]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  }, [isPlaying]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = parseFloat(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const audio = audioRef.current;
      if (!audio) return;
      const vol = parseFloat(e.target.value);
      audio.volume = vol;
      setVolume(vol);
      setIsMuted(vol === 0);
    },
    [],
  );

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !isMuted;
    setIsMuted(!isMuted);
  }, [isMuted]);

  if (!src) return null;

  const totalDuration = duration || initialDuration || 0;
  const displayDuration = totalDuration > 0 ? totalDuration : 0;

  return (
    <div className="space-y-3">
      <audio ref={audioRef} className="hidden" preload="metadata" />
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={togglePlayPause}
          className="h-9 w-9 rounded-full bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
        >
          {isPlaying ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4 ml-0.5" />
          )}
        </Button>
        <div className="flex-1 space-y-1">
          <input
            type="range"
            min={0}
            max={displayDuration || 1}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            disabled={displayDuration === 0}
            className="w-full h-1 rounded-full bg-violet-500/20 appearance-none cursor-pointer disabled:opacity-50"
            style={{
              background: `linear-gradient(to right, #06B6D4 ${displayDuration > 0 ? (currentTime / displayDuration) * 100 : 0}%, rgba(88, 48, 112, 0.2) ${displayDuration > 0 ? (currentTime / displayDuration) * 100 : 0}%)`,
            }}
          />
          <div className="flex items-center justify-between text-[10px] text-violet-300/70">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(displayDuration)}</span>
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
            {isMuted || volume === 0 ? (
              <VolumeX className="size-3.5" />
            ) : (
              <Volume2 className="size-3.5" />
            )}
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
    </div>
  );
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
