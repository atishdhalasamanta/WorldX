"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, AlertCircle } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import { getGenuineAudioQuality, type AudioQualityInfo } from "@/lib/audio-quality";

interface AudioPreviewWidgetProps {
  source: string | File | null;
  title?: string;
  artist?: string;
  onDurationDetected?: (duration: number) => void;
}

export function AudioPreviewWidget({
  source,
  title = "Untitled Song",
  artist = "Unknown Artist",
  onDurationDetected,
}: AudioPreviewWidgetProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // Manage Blob URL for File object
  /* eslint-disable react-hooks/set-state-in-effect -- Object URL lifecycle must be created and revoked inside an effect */
  useEffect(() => {
    if (source instanceof File) {
      const url = URL.createObjectURL(source);
      setBlobUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setBlobUrl(null);
      };
    } else {
      setBlobUrl(null);
    }
  }, [source]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const activeSrc = source instanceof File ? blobUrl : typeof source === "string" ? source : null;

  const qualityInfo: AudioQualityInfo = getGenuineAudioQuality(
    source instanceof File ? source.name : typeof source === "string" ? source : null
  );

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !activeSrc) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error("[AudioPreview] Play failed:", err);
          setError("Browser blocked autoplay or media format unsupported");
          setIsPlaying(false);
        });
    }
  }, [isPlaying, activeSrc]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    setIsMuted(v === 0);
    if (audioRef.current) {
      audioRef.current.volume = v;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.muted = false;
      setIsMuted(false);
    } else {
      audioRef.current.muted = true;
      setIsMuted(true);
    }
  };

  if (!activeSrc) {
    return (
      <div className="rounded-2xl border border-dashed border-violet-500/20 bg-violet-950/10 p-5 text-center">
        <p className="text-xs text-violet-300/50">
          Upload an audio file or enter an audio URL above to preview playback before publishing.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#08071a]/95 p-4 shadow-[0_0_30px_rgba(6,182,212,0.15)] backdrop-blur-xl">
      <audio
        ref={audioRef}
        src={activeSrc}
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            const d = Math.round(audioRef.current.duration || 0);
            setDuration(d);
            setError(null);
            if (onDurationDetected && d > 0) {
              onDurationDetected(d);
            }
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setError("Failed to load audio source. Check that URL is valid and CORS is allowed.");
          setIsPlaying(false);
        }}
      />

      {/* Top Header & Quality Pill */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4] animate-pulse" />
          <span className="text-xs font-semibold text-cyan-200">Audio Preview Before Publish</span>
        </div>

        <div className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wider ${qualityInfo.colorClass}`}>
          {qualityInfo.badge} • {qualityInfo.codec}
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="size-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Track Info */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-tx-heading truncate max-w-[200px]">{title}</span>
            <span className="text-violet-300/60 truncate max-w-[150px]">{artist}</span>
          </div>

          {/* Progress / Seek Bar */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-violet-950/60 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-violet-300/60 font-mono">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between pt-1">
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-tx-active text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:brightness-110 transition active:scale-95"
            >
              {isPlaying ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
              <span>{isPlaying ? "Pause" : "Play Preview"}</span>
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="text-violet-300 hover:text-cyan-300 transition"
              >
                {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 bg-violet-950/60 rounded appearance-none cursor-pointer accent-violet-400"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
