"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion, useReducedMotion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Minimize2,
  Heart,
  Music2,
  Film,
  Mic2,
  Waves,
  Gauge,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import { useLyricsPreferences } from "@/lib/lyrics/preferences";
import {
  KaraokeLyricsStage,
  KaraokeSubtitleOverlay,
  KaraokeSyncBadge,
} from "@/components/player/KaraokeLyricsStage";
import { AudioVisualizer } from "@/components/player/AudioVisualizer";
import { PlayerSlider } from "@/components/player/PlayerSlider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PlayerViewMode } from "./TopBar";
import { VideoView } from "./VideoView";
import * as audioEngine from "@/lib/audioEngine";

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

type CinemaModeViewProps = {
  song: Song;
  viewMode: PlayerViewMode;
  onViewModeChange: (mode: PlayerViewMode) => void;
  canVideo: boolean;
  hasLyrics: boolean;
  audioRef?: RefObject<HTMLAudioElement | null>;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onVideoNodeChange?: (el: HTMLVideoElement | null) => void;
  analyser?: RefObject<AnalyserNode | null>;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onExitCinema: () => void;
  onClosePlayer?: () => void;
  volume: number;
  isMuted: boolean;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  playbackSpeed?: number;
  onPlaybackSpeedChange?: (speed: number) => void;
  isLiked?: boolean;
  onToggleLike?: () => void;
  currentTime: number;
  duration: number;
  buffered?: number;
  onSeek: (time: number) => void;
  onSeekEnd?: () => void;
  videoError?: boolean;
  videoLoading?: boolean;
  onVideoError?: () => void;
  onVideoLoadingChange?: (loading: boolean) => void;
  onRetryVideo?: () => void;
  canNext?: boolean;
  canPrevious?: boolean;
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function CinemaModeView({
  song,
  viewMode,
  onViewModeChange,
  canVideo,
  hasLyrics,
  audioRef,
  videoRef,
  onVideoNodeChange,
  analyser,
  isPlaying,
  onTogglePlay,
  onNext,
  onPrevious,
  onExitCinema,
  onClosePlayer,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  playbackSpeed = 1,
  onPlaybackSpeedChange,
  isLiked,
  onToggleLike,
  currentTime,
  duration,
  buffered = 0,
  onSeek,
  onSeekEnd,
  videoError = false,
  videoLoading = false,
  onVideoError,
  onVideoLoadingChange,
  onRetryVideo,
  canNext = true,
  canPrevious = true,
}: CinemaModeViewProps) {
  const reduceMotion = useReducedMotion();
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quality = getGenuineAudioQuality(song.audio, song);

  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);
  const visualizerStyle = usePlayerStore((s) => s.visualizerStyle);

  const videoInfo = useMemo(
    () =>
      resolveSongVideoInfo(
        song as Partial<Song> & Record<string, unknown>,
        videoSources,
        selectedVideoQuality
      ),
    [song, videoSources, selectedVideoQuality]
  );

  // Real-time word-by-word karaoke lyrics for Cinema Mode
  const [showAudioKaraoke, setShowAudioKaraoke] = useState(true);
  const { fontSize, autoScroll, glowEnabled, timingOffset } = useLyricsPreferences(song.id);
  const {
    lines: karaokeLines,
    plainLines,
    syncMode,
    isLoading: isWordSyncLoading,
  } = useWordSyncedLyrics({
    songId: song.id,
    originalLyrics: song.lyrics,
    version: "original",
    targetLanguage: "original",
  });

  // Auto-hide controls after inactivity while playing
  const handleUserActivity = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (isPlaying) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3200);
    }
  };

  useEffect(() => {
    window.addEventListener("mousemove", handleUserActivity);
    return () => {
      window.removeEventListener("mousemove", handleUserActivity);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const safeDuration = duration > 0 ? duration : 0;
  const hasDuration = safeDuration > 0;
  const safeVolume = isMuted ? 0 : volume;
  const showBottomCapsule = !(viewMode === "video" && videoInfo.hasVideo && !videoError);

  return (
    <div
      onMouseMove={handleUserActivity}
      onTouchStart={handleUserActivity}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#060916]"
    >
      {/* Background Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {song.image ? (
          <SafeImage
            src={song.image}
            alt=""
            fill
            sizes="100vw"
            quality={40}
            className="object-cover scale-150 blur-[140px] opacity-30"
          />
        ) : null}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.08)_0%,rgba(17,26,50,0.65)_45%,rgba(6,9,22,0.96)_100%)]" />
      </div>

      {/* Top Cinema Mode Bar with Audio | Video | Lyrics | Visualizer Switcher */}
      <motion.div
        animate={{
          opacity: controlsVisible || !isPlaying ? 1 : 0,
          y: controlsVisible || !isPlaying ? 0 : -16,
        }}
        transition={{ duration: 0.25 }}
        className="absolute inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-300">
            Cinema Mode
          </span>
          <span className="hidden md:inline truncate text-xs font-semibold text-slate-200/80 max-w-[220px]">
            {song.title} · {song.artist}
          </span>
        </div>

        <nav
          role="tablist"
          aria-label="Cinema mode view switcher"
          className="flex items-center gap-1 rounded-2xl border border-cyan-500/25 bg-black/65 p-1 backdrop-blur-2xl shadow-[0_0_25px_rgba(6,182,212,0.15)]"
        >
          {(
            [
              { id: "audio", label: "Audio", icon: Music2, dot: false },
              { id: "video", label: "Video", icon: Film, dot: canVideo },
              { id: "lyrics", label: "Lyrics", icon: Mic2, dot: hasLyrics },
              { id: "visualizer", label: "Visualizer", icon: Waves, dot: false },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            const disabled = tab.id === "video" && !canVideo;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                title={disabled ? "No video available for this track" : undefined}
                onClick={() => !disabled && onViewModeChange(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition",
                  disabled && "opacity-40 cursor-not-allowed",
                  active
                    ? "bg-gradient-to-r from-cyan-500/30 to-indigo-500/35 text-white border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.28)]"
                    : "text-cyan-200/60 hover:text-white"
                )}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.dot && <span className="size-1.5 rounded-full bg-cyan-400" />}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExitCinema}
            aria-label="Exit cinema mode"
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-black/60 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50 hover:text-white transition backdrop-blur-xl"
          >
            <Minimize2 className="size-3.5" />
            <span className="hidden sm:inline">Exit Cinema</span>
          </button>
          {onClosePlayer && (
            <button
              type="button"
              onClick={onClosePlayer}
              aria-label="Exit fullscreen player"
              className="grid size-8 place-items-center rounded-xl border border-cyan-500/25 bg-black/60 text-cyan-200/75 hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 transition backdrop-blur-xl"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </motion.div>

      {/* Main Stage */}
      {viewMode === "video" ? (
        <div className="relative z-10 flex w-full flex-1 items-center justify-center px-4 py-16 sm:px-8">
          <VideoView
            song={song}
            videoRef={videoRef}
            onVideoNodeChange={onVideoNodeChange}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={safeDuration}
            buffered={buffered}
            onTogglePlay={onTogglePlay}
            onSeek={onSeek}
            onSeekEnd={onSeekEnd}
            onNext={onNext}
            onPrevious={onPrevious}
            onError={() => onVideoError?.()}
            onLoadingChange={(l) => onVideoLoadingChange?.(l)}
            error={videoError}
            loading={videoLoading}
            onRetry={onRetryVideo}
            volume={volume}
            isMuted={isMuted}
            onVolumeChange={onVolumeChange}
            onToggleMute={onToggleMute}
            playbackSpeed={playbackSpeed}
            onPlaybackSpeedChange={onPlaybackSpeedChange}
            onSwitchToAudio={() => onViewModeChange("audio")}
            onSwitchToLyrics={() => onViewModeChange("lyrics")}
            onSwitchToVisualizer={() => onViewModeChange("visualizer")}
            onExitFullscreenPlayer={onExitCinema}
            canNext={canNext}
            canPrevious={canPrevious}
            variant="cinema"
          />
        </div>
      ) : viewMode === "visualizer" ? (
        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
          <div className="w-full rounded-3xl border border-cyan-500/25 bg-black/45 p-6 sm:p-10 backdrop-blur-2xl shadow-[0_30px_100px_rgba(0,0,0,0.8),0_0_50px_rgba(6,182,212,0.18)]">
            <AudioVisualizer
              audioRef={audioRef}
              analyser={analyser}
              isPlaying={isPlaying}
              isActive
              style={visualizerStyle === "spectrum" ? "bars" : visualizerStyle}
              color="#06b6d4"
              barCount={64}
              height={260}
              className="w-full"
            />
          </div>
          <div className="mt-6 space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-tx-heading">{song.title}</h1>
            <p className="text-base text-cyan-200/80">{song.artist}</p>
          </div>
        </div>
      ) : viewMode === "lyrics" ? (
        <div className="relative z-10 flex w-full max-w-4xl flex-1 flex-col items-center px-6 pt-20 pb-24 text-center overflow-hidden">
          <div className="mb-4 flex flex-col items-center gap-2 shrink-0">
            <h2 className="text-xl sm:text-2xl font-bold text-tx-heading">{song.title}</h2>
            <p className="text-sm text-cyan-200/70">{song.artist}</p>
            <KaraokeSyncBadge syncMode={syncMode} isAligning={isWordSyncLoading} />
          </div>
          {karaokeLines.length > 0 || plainLines.length > 0 ? (
            <div className="w-full flex-1 min-h-0 overflow-y-auto scrollbar-hidden">
              <KaraokeLyricsStage
                lines={karaokeLines}
                plainLines={plainLines}
                syncMode={syncMode}
                currentTime={currentTime}
                timingOffsetSec={timingOffset}
                fontSize={fontSize}
                autoScroll={autoScroll}
                glowEnabled={glowEnabled}
                onSeek={onSeek}
                className="mx-auto max-w-3xl py-6 text-center"
              />
            </div>
          ) : (
            <p className="mt-10 text-sm text-cyan-200/60">No lyrics available for this track.</p>
          )}
        </div>
      ) : (
        /* Audio Cinema Stage */
        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-6">
          <motion.div
            animate={
              reduceMotion || !isPlaying
                ? { scale: 1 }
                : { scale: [1, 1.025, 1] }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 6, repeat: Infinity, ease: "easeInOut" }
            }
            className="relative aspect-square w-[min(56vh,30rem)] sm:w-[min(64vh,34rem)] overflow-hidden rounded-[2.5rem] sm:rounded-[3rem] border border-cyan-500/30 bg-black/50 shadow-[0_30px_120px_rgba(0,0,0,0.9),0_0_80px_rgba(6,182,212,0.2)]"
          >
            {song.image ? (
              <SafeImage
                src={song.image}
                alt={song.title}
                fill
                sizes="(max-width: 768px) 90vw, 34rem"
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-950 via-black to-indigo-950 text-cyan-400/40">
                <Music2 className="size-24" />
              </div>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-white/10"
            />
          </motion.div>

          {/* Track Title and Artist */}
          <div className="mt-6 sm:mt-8 space-y-2">
            <div className="flex items-center justify-center gap-3">
              <h1 className="text-2xl font-black tracking-tight text-tx-heading drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-4xl">
                {song.title}
              </h1>
              {onToggleLike && (
                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label={isLiked ? "Unlike song" : "Like song"}
                  className={cn(
                    "grid size-9 place-items-center rounded-full transition",
                    isLiked
                      ? "text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.6)]"
                      : "text-tx-muted hover:text-tx-hover"
                  )}
                >
                  <Heart className={cn("size-5", isLiked && "fill-current")} />
                </button>
              )}
            </div>
            <p className="text-base font-medium text-cyan-200/80 sm:text-xl">
              {song.artist}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {song.album && (
                <span className="text-xs text-cyan-300/60 font-medium">
                  {song.album}
                </span>
              )}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border",
                  quality.colorClass
                )}
              >
                {quality.badge}
              </span>
              {syncMode !== "plain" && karaokeLines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAudioKaraoke((prev) => !prev)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border transition-colors",
                    showAudioKaraoke
                      ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-100"
                      : "border-white/15 bg-white/5 text-slate-300 hover:text-white"
                  )}
                >
                  {showAudioKaraoke ? "Karaoke On" : "Karaoke Off"}
                </button>
              )}
            </div>
            {showAudioKaraoke && syncMode !== "plain" && karaokeLines.length > 0 && (
              <div className="mt-3 w-full max-w-xl">
                <KaraokeSubtitleOverlay
                  lines={karaokeLines}
                  syncMode={syncMode}
                  currentTime={currentTime}
                  timingOffsetSec={timingOffset}
                  onSeek={onSeek}
                  showNextLine
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Minimal Glass Controls Capsule (for Audio, Lyrics, Visualizer, or Video Unavailable) */}
      {showBottomCapsule && (
        <motion.div
          animate={{
            opacity: controlsVisible || !isPlaying ? 1 : 0,
            y: controlsVisible || !isPlaying ? 0 : 20,
          }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-4 sm:bottom-6 z-30 flex w-[calc(100%-2rem)] max-w-2xl flex-col gap-2.5 rounded-3xl border border-cyan-500/25 bg-[#0d1426]/90 px-4 py-3 sm:px-6 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(6,182,212,0.16)] backdrop-blur-2xl"
        >
          {/* Seek Bar */}
          <div className="flex items-center gap-2.5">
            <span className="w-10 text-right text-[11px] font-mono tabular-nums text-cyan-200/75">
              {formatTime(currentTime)}
            </span>
            <PlayerSlider
              label="Cinema timeline seek"
              min={0}
              max={hasDuration ? safeDuration : 1}
              step={hasDuration ? Math.min(0.5, safeDuration / 300) : 0.5}
              value={Math.min(currentTime, safeDuration || currentTime)}
              onChange={onSeek}
              onCommit={onSeekEnd}
              disabled={!hasDuration}
              buffered={buffered}
              valueText={`${formatTime(currentTime)} of ${formatTime(safeDuration)}`}
              className="flex-1"
            />
            <span className="w-10 text-left text-[11px] font-mono tabular-nums text-cyan-200/60">
              {formatTime(safeDuration)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Transport */}
            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={onPrevious}
                disabled={!canPrevious}
                aria-label="Previous track"
                className={cn(
                  "grid size-9 place-items-center rounded-full text-cyan-200/80 hover:bg-cyan-500/15 hover:text-white transition",
                  !canPrevious && "opacity-35 cursor-not-allowed"
                )}
              >
                <SkipBack className="size-4.5 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="grid size-11 sm:size-12 place-items-center rounded-full bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-500 text-slate-950 shadow-[0_0_28px_rgba(6,182,212,0.45)] hover:scale-105 active:scale-95 transition"
              >
                {isPlaying ? (
                  <Pause className="size-5 fill-current text-black" />
                ) : (
                  <Play className="size-5 fill-current text-black ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next track"
                className={cn(
                  "grid size-9 place-items-center rounded-full text-cyan-200/80 hover:bg-cyan-500/15 hover:text-white transition",
                  !canNext && "opacity-35 cursor-not-allowed"
                )}
              >
                <SkipForward className="size-4.5 fill-current" />
              </button>
            </div>

            {/* Volume + Speed + Exit Cinema */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted || safeVolume === 0 ? "Unmute" : "Mute"}
                  className="grid size-8 place-items-center rounded-full text-cyan-200/75 hover:text-white transition"
                >
                  {isMuted || safeVolume === 0 ? (
                    <VolumeX className="size-4 text-rose-400" />
                  ) : (
                    <Volume2 className="size-4 text-cyan-400" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={safeVolume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Volume slider"
                  className="hidden sm:block w-16 accent-cyan-400 h-1.5 rounded-lg bg-cyan-950 cursor-pointer"
                />
              </div>

              {onPlaybackSpeedChange && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Playback speed: ${playbackSpeed}x`}
                      className="flex items-center gap-1 rounded-full border border-cyan-500/25 bg-black/50 px-2.5 py-1 text-[11px] font-mono font-bold text-cyan-200 hover:border-cyan-400/50 transition"
                    >
                      <Gauge className="size-3 text-indigo-400" />
                      <span>{playbackSpeed}x</span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    side="top"
                    align="end"
                    className="bg-[#0d1426]/95 border-cyan-500/30 text-cyan-50 backdrop-blur-2xl w-32 z-[250]"
                  >
                    {SPEED_OPTIONS.map((speed) => (
                      <DropdownMenuItem
                        key={speed}
                        onClick={() => {
                          onPlaybackSpeedChange(speed);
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
              )}

              <button
                type="button"
                onClick={onExitCinema}
                aria-label="Exit cinema mode (Esc or C)"
                title="Exit cinema mode (Esc or C)"
                className="flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:text-white transition"
              >
                <Minimize2 className="size-3.5" />
                <span className="hidden sm:inline">Exit Cinema</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default CinemaModeView;
