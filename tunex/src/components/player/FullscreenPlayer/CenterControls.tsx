"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Shuffle,
  Repeat2,
  Volume2,
  Volume1,
  VolumeX,
  Gauge,
  Sliders,
  Mic2,
  ListMusic,
  Maximize2,
  Repeat,
  X,
  Moon,
  Compass,
  BarChart2,
  Palette,
} from "lucide-react";
import { toast } from "sonner";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { PlayerSlider } from "@/components/player/PlayerSlider";
import { AudioVisualizer } from "@/components/player/AudioVisualizer";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";
import { cn } from "@/lib/utils";
import type { Song, RepeatMode } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import * as audioEngine from "@/lib/audioEngine";
import { useFullscreenPreferences } from "@/lib/player/fullscreenPreferences";

export type RightPanelTabType =
  | "lyrics"
  | "queue"
  | "moods"
  | "insights"
  | "visualizer"
  | "details"
  | "customization";

type CenterControlsProps = {
  song: Song;
  audioRef: RefObject<HTMLAudioElement | null>;
  analyser?: RefObject<AnalyserNode | null>;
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
  playbackSpeed?: number;
  onPlaybackSpeedChange?: (speed: number) => void;
  onOpenSettings: () => void;
  onOpenCinema: () => void;
  rightPanelTab: RightPanelTabType;
  onSelectRightTab: (tab: RightPanelTabType) => void;
  canNext?: boolean;
  canPrevious?: boolean;
};

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function CenterControls({
  song,
  audioRef,
  analyser,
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
  buffered = 0,
  onSeek,
  onSeekEnd,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  playbackSpeed = 1,
  onPlaybackSpeedChange,
  onOpenSettings,
  onOpenCinema,
  rightPanelTab,
  onSelectRightTab,
  canNext = true,
  canPrevious = true,
}: CenterControlsProps) {
  // Preference for showing center visualizer
  const { showCenterVisualizer, precisionToolsEnabled } = useFullscreenPreferences();

  // Sleep timer store state
  const sleepTimerEnabled = usePlayerStore((s) => s.sleepTimerEnabled);
  const sleepTimerMode = usePlayerStore((s) => s.sleepTimerMode);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const cancelSleepTimer = usePlayerStore((s) => s.cancelSleepTimer);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!sleepTimerEnabled || sleepTimerMode !== "minutes" || !sleepTimerEndsAt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEnabled, sleepTimerMode, sleepTimerEndsAt]);

  const sleepRemainingSecs =
    sleepTimerEnabled && sleepTimerMode === "minutes" && sleepTimerEndsAt
      ? Math.max(0, Math.round((sleepTimerEndsAt - now) / 1000))
      : null;

  // A/B Precision Loop State (scoped by song.id so it resets automatically when song changes)
  const [loopState, setLoopState] = useState<{ songId: string; a: number | null; b: number | null }>({
    songId: song.id,
    a: null,
    b: null,
  });

  const loopA = loopState.songId === song.id ? loopState.a : null;
  const loopB = loopState.songId === song.id ? loopState.b : null;
  const isLoopActive = loopA !== null && loopB !== null && loopB > loopA;

  // Handle active A/B loop replay trigger
  useEffect(() => {
    if (!isLoopActive || loopA === null || loopB === null || !isPlaying) return;
    if (currentTime >= loopB) {
      onSeek(loopA);
    }
  }, [currentTime, isLoopActive, loopA, loopB, isPlaying, onSeek]);

  const handleSetLoopA = () => {
    const safeTime = Math.max(0, Math.min(duration, currentTime));
    setLoopState((prev) => ({
      songId: song.id,
      a: safeTime,
      b: prev.songId === song.id && prev.b !== null && prev.b > safeTime ? prev.b : null,
    }));
    toast.success(`Loop Point A set at ${formatTime(safeTime)}`);
  };

  const handleSetLoopB = () => {
    const safeTime = Math.max(0, Math.min(duration, currentTime));
    const currentA = loopA ?? 0;
    if (safeTime <= currentA) {
      toast.error("Point B must be after Point A");
      return;
    }
    setLoopState({
      songId: song.id,
      a: currentA,
      b: safeTime,
    });
    toast.success(`A/B Loop active: ${formatTime(currentA)} → ${formatTime(safeTime)}`);
  };

  const handleClearLoop = () => {
    setLoopState({ songId: song.id, a: null, b: null });
    toast.info("A/B Loop cleared");
  };

  const handleLoopARef = useRef(handleSetLoopA);
  const handleLoopBRef = useRef(handleSetLoopB);
  const handleClearLoopRef = useRef(handleClearLoop);

  useEffect(() => {
    handleLoopARef.current = handleSetLoopA;
    handleLoopBRef.current = handleSetLoopB;
    handleClearLoopRef.current = handleClearLoop;
  });

  // Keyboard shortcuts with input safeguard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "[") {
        e.preventDefault();
        handleLoopARef.current();
      } else if (e.key === "]") {
        e.preventDefault();
        handleLoopBRef.current();
      } else if (e.key === "\\") {
        e.preventDefault();
        handleClearLoopRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const safeDuration = duration > 0 ? duration : 0;
  const hasDuration = safeDuration > 0;
  const safeVolume = isMuted ? 0 : volume;

  const jumpTime = (delta: number) => {
    const next = Math.max(0, Math.min(safeDuration, currentTime + delta));
    onSeek(next);
  };

  const abLoopRange = isLoopActive && loopA !== null && loopB !== null
    ? { start: loopA, end: loopB }
    : null;

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-6 sm:px-8">
      {/* 1. Ambient Live Spectrum Visualizer Stage */}
      {showCenterVisualizer ? (
        <div className="relative w-full rounded-3xl border border-cyan-500/15 bg-gradient-to-b from-[#111A32]/80 via-[#17152e]/80 to-[#090b18]/90 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.06)] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-cyan-500/10 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
              </span>
              <span className="font-display text-[11px] font-bold uppercase tracking-widest text-cyan-200">
                Live Acoustic Spectrum
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Sleep timer status badge */}
              {sleepTimerEnabled && (
                <div className="flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-950/40 px-2.5 py-0.5 text-[10px] font-mono text-numeric text-violet-300">
                  <Moon className="size-3" />
                  <span>
                    {sleepTimerMode === "end_of_track"
                      ? "End of song"
                      : sleepRemainingSecs !== null
                        ? `${Math.floor(sleepRemainingSecs / 60)}:${String(sleepRemainingSecs % 60).padStart(2, "0")}`
                        : "Active"}
                  </span>
                  <button
                    type="button"
                    onClick={() => cancelSleepTimer()}
                    className="hover:text-tx-hover ml-0.5"
                    title="Cancel Sleep Timer"
                  >
                    <X className="size-2.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenCinema}
                className="font-display flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-950/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-200 hover:border-cyan-400/50 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                title="Enter Cinema Mode (C)"
              >
                <Maximize2 className="size-3" />
                <span className="hidden sm:inline">Cinema Mode</span>
              </button>
            </div>
          </div>

          <div className="h-28 w-full flex items-center justify-center">
            <AudioVisualizer
              audioRef={audioRef}
              analyser={analyser}
              isPlaying={isPlaying}
              isActive
              style="bars"
              barCount={56}
              height={112}
              color="#06b6d4"
              className="w-full"
            />
          </div>
        </div>
      ) : null}

      {/* 2. Timeline, A/B Loop & Scrubbing Slider */}
      <div className="my-auto w-full max-w-2xl mx-auto space-y-4">
        {/* Precision A/B Loop Indicator & Toolbar */}
        {precisionToolsEnabled && (
          <div className="flex items-center justify-between px-1 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400/80 flex items-center gap-1">
                <Repeat className="size-3" /> A/B Precision Loop:
              </span>
              <button
                type="button"
                onClick={handleSetLoopA}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-mono font-bold transition border",
                  loopA !== null
                    ? "border-cyan-400/60 bg-cyan-500/25 text-tx-primary"
                    : "border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:border-cyan-400"
                )}
                title="Set Loop Point A ([)"
              >
                [A] {loopA !== null ? formatTime(loopA) : "Set"}
              </button>
              <button
                type="button"
                onClick={handleSetLoopB}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-mono font-bold transition border",
                  loopB !== null
                    ? "border-fuchsia-400/60 bg-fuchsia-500/25 text-tx-primary"
                    : "border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:border-cyan-400"
                )}
                title="Set Loop Point B (])"
              >
                [B] {loopB !== null ? formatTime(loopB) : "Set"}
              </button>
              {isLoopActive && (
                <button
                  type="button"
                  onClick={handleClearLoop}
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold text-rose-400 bg-rose-950/30 border border-rose-500/30 hover:bg-rose-900/40 transition"
                  title="Clear Loop (\)"
                >
                  <X className="size-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {isLoopActive && (
              <span className="text-[10px] font-mono font-bold text-fuchsia-300 animate-pulse">
                Repeating {formatTime(loopA!)} → {formatTime(loopB!)}
              </span>
            )}
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-numeric font-medium text-cyan-200/80">
            <span className="tabular-nums">{formatTime(currentTime)}</span>
            <span className="tabular-nums">{formatTime(safeDuration)}</span>
          </div>

          <div className="relative">
            <PlayerSlider
              label="Track timeline scrub"
              min={0}
              max={hasDuration ? safeDuration : 1}
              step={hasDuration ? Math.min(1, safeDuration / 300) : 1}
              value={Math.min(currentTime, safeDuration || currentTime)}
              onChange={onSeek}
              onCommit={onSeekEnd}
              disabled={!hasDuration}
              buffered={buffered}
              loopRange={abLoopRange}
              valueText={`${formatTime(currentTime)} of ${formatTime(safeDuration)}`}
              className="w-full"
            />
          </div>
        </div>

        {/* 3. Futuristic Transport Controls Deck */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 pt-2">
          {/* Shuffle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label={isShuffle ? "Shuffle on" : "Shuffle off"}
                className={cn(
                  "grid size-11 place-items-center rounded-2xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                  isShuffle
                    ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                    : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:border-cyan-500/30 hover:text-cyan-100"
                )}
              >
                <Shuffle className="size-4.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Shuffle ({isShuffle ? "On" : "Off"})</TooltipContent>
          </Tooltip>

          {/* Previous Track */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onPrevious}
                disabled={!canPrevious}
                aria-label="Previous track (P)"
                className={cn(
                  "grid size-11 place-items-center rounded-2xl border border-cyan-500/10 bg-cyan-950/20 text-cyan-200/80 hover:border-cyan-500/30 hover:text-tx-hover transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                  !canPrevious && "opacity-35 cursor-not-allowed"
                )}
              >
                <SkipBack className="size-5 fill-current" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Previous (P)</TooltipContent>
          </Tooltip>

          {/* Precision Jump -10s */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => jumpTime(-10)}
                aria-label="Seek backward 10 seconds (Left Arrow or J)"
                className="grid size-10 place-items-center rounded-2xl border border-cyan-500/10 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-500/30 hover:text-tx-hover transition"
              >
                <RotateCcw className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Rewind 10s (← / J)</TooltipContent>
          </Tooltip>

          {/* Hero Neon Play / Pause Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? "Pause playback (Space)" : "Start playback (Space)"}
                className="relative grid size-18 sm:size-20 place-items-center rounded-3xl bg-gradient-to-br from-cyan-400 via-violet-500 to-magenta-500 text-black shadow-[0_0_35px_rgba(6,182,212,0.45),0_0_70px_rgba(139,92,246,0.3)] hover:scale-106 active:scale-95 transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400/50"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 rounded-3xl bg-gradient-to-br from-cyan-400 to-violet-600 opacity-40 blur-md"
                />
                <div className="relative z-10">
                  {isPlaying ? (
                    <Pause className="size-8 fill-current text-[#090b18]" />
                  ) : (
                    <Play className="size-8 fill-current text-[#090b18] ml-1" />
                  )}
                </div>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {isPlaying ? "Pause (Space)" : "Play (Space)"}
            </TooltipContent>
          </Tooltip>

          {/* Precision Jump +10s */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => jumpTime(10)}
                aria-label="Seek forward 10 seconds (Right Arrow or L)"
                className="grid size-10 place-items-center rounded-2xl border border-cyan-500/10 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-500/30 hover:text-tx-hover transition"
              >
                <RotateCw className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Forward 10s (→ / L)</TooltipContent>
          </Tooltip>

          {/* Next Track */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next track (N)"
                className={cn(
                  "grid size-11 place-items-center rounded-2xl border border-cyan-500/10 bg-cyan-950/20 text-cyan-200/80 hover:border-cyan-500/30 hover:text-tx-hover transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                  !canNext && "opacity-35 cursor-not-allowed"
                )}
              >
                <SkipForward className="size-5 fill-current" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Next (N)</TooltipContent>
          </Tooltip>

          {/* Repeat */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label={`Repeat mode: ${repeatMode}`}
                className={cn(
                  "relative grid size-11 place-items-center rounded-2xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                  repeatMode !== "off"
                    ? "border-violet-400/50 bg-violet-500/20 text-violet-300 shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                    : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/50 hover:border-cyan-500/30 hover:text-cyan-100"
                )}
              >
                <Repeat2 className="size-4.5" />
                {repeatMode === "one" && (
                  <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-violet-500 text-[9px] font-black text-tx-primary">
                    1
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Repeat: {repeatMode === "one" ? "Repeat One" : repeatMode === "all" ? "Repeat All" : "Off"}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* 4. Bottom Control Bar: Volume, Speed, Settings & Quick Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cyan-500/10 pt-4">
        {/* Volume Module */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-500/20 bg-black/40 px-3 py-2 backdrop-blur-xl">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted || safeVolume === 0 ? "Unmute (M)" : "Mute (M)"}
                className="grid size-8 place-items-center rounded-xl text-cyan-200/70 hover:bg-cyan-500/15 hover:text-tx-hover transition"
              >
                {isMuted || safeVolume === 0 ? (
                  <VolumeX className="size-4 text-rose-400" />
                ) : safeVolume < 45 ? (
                  <Volume1 className="size-4 text-cyan-300" />
                ) : (
                  <Volume2 className="size-4 text-cyan-400" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {isMuted || safeVolume === 0 ? "Unmute (M)" : "Mute (M)"}
            </TooltipContent>
          </Tooltip>

          <div className="w-24 sm:w-28">
            <Slider
              value={[safeVolume]}
              min={0}
              max={100}
              step={1}
              onValueChange={(val) => onVolumeChange(val[0] ?? 0)}
              aria-label="Master volume slider"
              className="py-1 cursor-pointer"
            />
          </div>

          <span className="w-8 text-right font-mono text-numeric text-xs font-semibold text-cyan-200/70 tabular-nums">
            {safeVolume}%
          </span>
        </div>

        {/* Speed & Audio Settings */}
        <div className="flex items-center gap-2">
          {/* Speed Selector (shadcn DropdownMenu) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-2xl border border-cyan-500/20 bg-black/40 px-3 py-2 font-mono text-numeric text-xs font-semibold text-cyan-200 hover:border-cyan-400/40 hover:text-tx-hover transition"
              >
                <Gauge className="size-3.5 text-violet-400" />
                <span>{playbackSpeed}x</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-[#111A32]/95 border-cyan-500/30 text-cyan-50 backdrop-blur-2xl w-32">
              {SPEED_OPTIONS.map((speed) => (
                <DropdownMenuItem
                  key={speed}
                  onClick={() => {
                    onPlaybackSpeedChange?.(speed);
                    audioEngine.setPlaybackRate(speed);
                  }}
                  className={cn(
                    "font-mono text-xs cursor-pointer",
                    playbackSpeed === speed && "bg-cyan-500/20 text-cyan-300 font-bold"
                  )}
                >
                  {speed === 1 ? "1.0x (Normal)" : `${speed}x`}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Audio Settings Drawer Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-2xl border border-cyan-500/20 bg-black/40 px-3.5 py-2 font-display text-xs font-semibold tracking-wide text-cyan-200 hover:border-cyan-400/40 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.1)]"
            title="Audio settings, EQ & sleep timer (S)"
          >
            <Sliders className="size-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <ConnectDeviceButton
            className="h-9 px-3 rounded-2xl border border-cyan-500/20 bg-black/40"
            showLabel
          />
        </div>

        {/* Quick Right Panel Switcher Pills */}
        <div className="flex items-center gap-1 rounded-2xl border border-cyan-500/20 bg-black/40 p-1">
          <button
            type="button"
            onClick={() => onSelectRightTab("lyrics")}
            className={cn(
              "flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-semibold tracking-wide transition",
              rightPanelTab === "lyrics"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
            title="Lyrics Companion"
          >
            <Mic2 className="size-3.5" />
            <span className="hidden xl:inline">Lyrics</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRightTab("queue")}
            className={cn(
              "flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-semibold tracking-wide transition",
              rightPanelTab === "queue"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
            title="Queue & Smart DJ"
          >
            <ListMusic className="size-3.5" />
            <span className="hidden xl:inline">Queue</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRightTab("moods")}
            className={cn(
              "flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-semibold tracking-wide transition",
              rightPanelTab === "moods"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
            title="Listening Mood Studio"
          >
            <Compass className="size-3.5" />
            <span className="hidden xl:inline">Moods</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRightTab("insights")}
            className={cn(
              "flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-semibold tracking-wide transition",
              rightPanelTab === "insights"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
            title="Personal Insights"
          >
            <BarChart2 className="size-3.5" />
            <span className="hidden xl:inline">Insights</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRightTab("customization")}
            className={cn(
              "flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-semibold tracking-wide transition",
              rightPanelTab === "customization"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                : "text-cyan-200/50 hover:text-tx-hover"
            )}
            title="Scenes & Customization"
          >
            <Palette className="size-3.5" />
            <span className="hidden xl:inline">Scenes</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default CenterControls;
