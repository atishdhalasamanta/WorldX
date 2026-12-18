"use client";

import { useMemo } from "react";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  RefreshCw,
  Crown,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatDuration } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";

interface PartyControlsProps {
  isHost: boolean;
  hostName: string;
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (position: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onResync: () => void;
  isSynced: boolean;
}

export function PartyControls({
  isHost,
  hostName,
  currentSong,
  isPlaying,
  currentTime,
  duration,
  onPlay,
  onPause,
  onSeek,
  onNext,
  onPrev,
  onResync,
  isSynced,
}: PartyControlsProps) {
  const effectiveDuration = duration || currentSong?.duration || 180;
  const progressPercent = useMemo(() => {
    if (!effectiveDuration) return 0;
    return Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));
  }, [currentTime, effectiveDuration]);

  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);

  return (
    <div className="w-full rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#070e1c]/80 to-[#030710]/95 p-5 backdrop-blur-xl shadow-[0_0_40px_rgba(6,182,212,0.1)] space-y-4">
      {/* Progress & Time */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono text-cyan-300/70">
          <span>{formatDuration(currentTime)}</span>
          {isHost ? (
            <span className="flex items-center gap-1 text-[11px] font-sans font-medium text-cyan-400">
              <Crown className="h-3 w-3 text-amber-400" /> Host Playback Control
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] font-sans text-cyan-400/80">
              <Lock className="h-3 w-3 text-cyan-500/70" /> Synced to {hostName}
            </span>
          )}
          <span>{formatDuration(effectiveDuration)}</span>
        </div>

        {isHost ? (
          <Slider
            min={0}
            max={effectiveDuration || 100}
            step={1}
            value={[currentTime]}
            onValueChange={([val]) => onSeek(val)}
            className="cursor-pointer py-1"
          />
        ) : (
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-cyan-950/40 border border-cyan-500/20">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-teal-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {/* Main Control Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        {/* Left: Volume / Resync */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4 text-cyan-500/60" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <div className="w-20 sm:w-24">
            <Slider
              min={0}
              max={100}
              step={1}
              value={[isMuted ? 0 : volume]}
              onValueChange={([val]) => setVolume(val)}
              className="py-1"
            />
          </div>

          {!isHost && (
            <Button
              size="sm"
              variant="outline"
              onClick={onResync}
              className={`ml-2 text-xs border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10 gap-1.5 h-8 px-2.5 ${
                !isSynced ? "animate-pulse border-amber-500/50 text-amber-300" : ""
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              {isSynced ? "Resync" : "Sync Drift"}
            </Button>
          )}
        </div>

        {/* Center: Playback Buttons */}
        <div className="flex items-center gap-3">
          {isHost ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={onPrev}
                className="h-9 w-9 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-full"
                title="Restart Track / Previous"
              >
                <SkipBack className="h-4 w-4" />
              </Button>

              <Button
                onClick={isPlaying ? onPause : onPlay}
                size="icon"
                className="h-12 w-12 rounded-full bg-gradient-to-r from-cyan-500 to-teal-500 text-tx-active shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition-all"
                title={isPlaying ? "Pause Party" : "Play Party"}
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={onNext}
                className="h-9 w-9 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-full"
                title="Next Song from Queue"
              >
                <SkipForward className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/20 text-xs font-medium text-cyan-300">
              <span className={`h-2 w-2 rounded-full ${isPlaying ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
              {isPlaying ? "Synchronized Live Audio" : "Host Paused Audio"}
            </div>
          )}
        </div>

        {/* Right Info */}
        <div className="text-right hidden sm:block">
          <span className="text-[11px] font-mono text-cyan-400/60 uppercase">
            TuneX Sync Engine v2
          </span>
        </div>
      </div>
    </div>
  );
}
