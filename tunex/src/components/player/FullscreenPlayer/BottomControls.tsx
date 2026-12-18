"use client";

import {
  Gauge,
  ListMusic,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Repeat2,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlayerSlider } from "@/components/player/PlayerSlider";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";
import { cn } from "@/lib/utils";
import type { Song, RepeatMode } from "@/lib/playerStore";
import * as audioEngine from "@/lib/audioEngine";

type BottomControlsProps = {
  song: Song;
  isPlaying: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  onToggleShuffle: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onCycleRepeat: () => void;
  currentTime: number;
  duration: number;
  buffered?: number;
  onSeek: (time: number) => void;
  onSeekEnd?: () => void;
  volume: number;
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  isNativeFullscreen: boolean;
  onOpenQueue: () => void;
  queueOpen: boolean;
  onOpenSleepTimer: () => void;
  sleepActive: boolean;
  sleepRemaining?: number | null;
  playbackSpeed?: number;
  onPlaybackSpeedChange?: (speed: number) => void;
  canNext?: boolean;
  canPrevious?: boolean;
};

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function BottomControls({
  song,
  isPlaying,
  isShuffle,
  repeatMode,
  onToggleShuffle,
  onTogglePlay,
  onNext,
  onPrevious,
  onCycleRepeat,
  currentTime,
  duration,
  buffered,
  onSeek,
  onSeekEnd,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  onToggleFullscreen,
  isNativeFullscreen,
  onOpenQueue,
  queueOpen,
  onOpenSleepTimer,
  sleepActive,
  sleepRemaining,
  playbackSpeed = 1,
  onPlaybackSpeedChange,
  canNext = true,
  canPrevious = true,
}: BottomControlsProps) {
  const safeDuration = duration > 0 ? duration : 0;
  const hasDuration = safeDuration > 0;
  const safeVolume = isMuted ? 0 : volume;

  return (
    <footer className="relative z-20 shrink-0 border-t border-cyan-500/10 bg-gradient-to-b from-[#111A32]/40 via-[#111A32]/85 to-[#090b18]/95 px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-4 backdrop-blur-2xl sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
        {/* ---------------------------------------------------------------- */}
        {/* Seek bar                                                        */}
        {/* ---------------------------------------------------------------- */}
        <div className="flex items-center gap-3">
          <span className="w-11 shrink-0 text-right text-[11px] font-medium tabular-nums text-cyan-200/60">
            {formatTime(currentTime)}
          </span>
          <PlayerSlider
            label="Seek"
            min={0}
            max={hasDuration ? safeDuration : 1}
            step={hasDuration ? Math.min(1, safeDuration / 200) : 1}
            value={Math.min(currentTime, safeDuration || currentTime)}
            onChange={(value) => onSeek(value)}
              onCommit={() => onSeekEnd?.()}
            disabled={!hasDuration}
            buffered={buffered}
            valueText={`${formatTime(currentTime)} of ${formatTime(safeDuration)}`}
            className="flex-1"
          />
          <span className="w-11 shrink-0 text-[11px] font-medium tabular-nums text-cyan-200/60">
            {formatTime(safeDuration)}
          </span>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Controls                                                        */}
        {/* ---------------------------------------------------------------- */}
        <div className="flex items-center justify-between gap-3">
          {/* Now playing (desktop) */}
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            {song.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={song.image}
                alt=""
                className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-cyan-500/20"
              />
            ) : null}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-cyan-50/90">{song.title}</p>
              <p className="truncate text-xs text-cyan-200/45">{song.artist}</p>
            </div>
          </div>

          {/* Transport */}
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <IconButton
              label={isShuffle ? "Shuffle on" : "Shuffle off"}
              active={isShuffle}
              onClick={onToggleShuffle}
            >
              <Shuffle className="size-4" />
            </IconButton>

            <IconButton
              label="Previous track"
              onClick={onPrevious}
              disabled={!canPrevious}
              className="size-11"
            >
              <SkipBack className="size-5 fill-current" />
            </IconButton>

            <button
              type="button"
              aria-label={isPlaying ? "Pause" : "Play"}
              onClick={onTogglePlay}
              className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-[#020205] shadow-[0_0_40px_rgba(6,182,212,0.4),0_0_80px_rgba(139,92,246,0.25)] transition hover:scale-105 active:scale-95"
            >
              {isPlaying ? (
                <Pause className="size-6 fill-current" />
              ) : (
                <Play className="ml-0.5 size-6 fill-current" />
              )}
            </button>

            <IconButton
              label="Next track"
              onClick={onNext}
              disabled={!canNext}
              className="size-11"
            >
              <SkipForward className="size-5 fill-current" />
            </IconButton>

            <IconButton
              label={`Repeat: ${repeatMode}`}
              active={repeatMode !== "off"}
              onClick={onCycleRepeat}
            >
              <span className="relative">
                <Repeat2 className="size-4" />
                {repeatMode === "one" ? (
                  <span className="absolute inset-0 grid place-items-center text-[8px] font-black">
                    1
                  </span>
                ) : null}
              </span>
            </IconButton>
          </div>

          {/* Secondary controls */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5">
            {/* Volume */}
            <div className="flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-950/20 px-2.5 py-1.5 backdrop-blur-xl">
              <IconButton
                label={isMuted || safeVolume === 0 ? "Unmute" : "Mute"}
                onClick={onToggleMute}
                className="size-8"
              >
                {isMuted || safeVolume === 0 ? (
                  <VolumeX className="size-4" />
                ) : safeVolume < 45 ? (
                  <Volume1 className="size-4" />
                ) : (
                  <Volume2 className="size-4" />
                )}
              </IconButton>
              <span className="hidden w-8 text-right text-[10px] font-semibold tabular-nums text-cyan-200/60 sm:block">
                {safeVolume}
              </span>
              <PlayerSlider
                label="Volume"
                min={0}
                max={100}
                step={1}
                value={safeVolume}
                onChange={onVolumeChange}
                valueText={`${safeVolume}%`}
                className="hidden w-24 sm:flex"
              />
            </div>

            <IconButton
              label="Queue"
              active={queueOpen}
              onClick={onOpenQueue}
            >
              <ListMusic className="size-4" />
            </IconButton>

            <ConnectDeviceButton className="size-9 rounded-full" />

            <IconButton
              label={
                sleepActive
                  ? `Sleep timer: ${
                      sleepRemaining ? `${Math.floor(sleepRemaining / 60)} min left` : "active"
                    }`
                  : "Sleep timer"
              }
              active={sleepActive}
              onClick={onOpenSleepTimer}
            >
              <Moon className="size-4" />
            </IconButton>

            {onPlaybackSpeedChange ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Playback speed: ${playbackSpeed}x`}
                    className="relative grid size-9 place-items-center rounded-full text-cyan-200/50 hover:bg-cyan-500/10 hover:text-cyan-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
                  >
                    <Gauge className="size-4" />
                    <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-violet-500 px-1 text-[8px] font-bold leading-none text-tx-primary">
                      {playbackSpeed}x
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="end"
                  className="w-32 border-cyan-500/25 bg-[#020205]/95 backdrop-blur-2xl p-1"
                >
                  {SPEED_OPTIONS.map((speed) => (
                    <DropdownMenuItem
                      key={speed}
                      onClick={() => {
                        onPlaybackSpeedChange(speed);
                        audioEngine.setPlaybackRate(speed);
                      }}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition",
                        playbackSpeed === speed
                          ? "bg-gradient-to-r from-cyan-500 to-violet-500 text-tx-primary"
                          : "text-cyan-200/70 hover:bg-cyan-500/10 hover:text-cyan-100"
                      )}
                    >
                      {speed === 1 ? "1.0x (Normal)" : `${speed}x`}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}

            <IconButton
              label={isNativeFullscreen ? "Exit browser fullscreen" : "Enter browser fullscreen"}
              onClick={onToggleFullscreen}
              className="size-9"
            >
              {isNativeFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </IconButton>
          </div>
        </div>

        <p className="text-center text-[9px] uppercase tracking-[0.35em] text-cyan-200/25 lg:hidden">
          Now Playing
        </p>
      </div>
    </footer>
  );
}

function IconButton({
  label,
  onClick,
  active = false,
  disabled = false,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={onClick}
          disabled={disabled}
          className={cn(
            "relative grid size-9 place-items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50",
            active
              ? "bg-cyan-500/20 text-cyan-200"
              : "text-cyan-200/50 hover:bg-cyan-500/10 hover:text-cyan-100",
            disabled && "cursor-not-allowed opacity-30",
            className,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

export default BottomControls;
