"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Logo } from "@/components/shared/Logo";
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat2,
  Volume2,
  VolumeX,
  Heart,
  Sliders,
  Music2,
  Waves,
  Flame,
  Radio,
  Disc,
  Eye,
  Activity,
  Maximize2,
  Minimize2,
  Film,
  Mic2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePlayerStore, type SonicCanvasMode, type Song } from "@/lib/playerStore";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { SonicCanvasEngine } from "./SonicCanvasEngine";
import { SonicCanvasSettingsPanel } from "./SonicCanvasSettings";
import { useSonicCanvasAudio } from "./useSonicCanvasAudio";
import type { SonicCanvasSettings, SonicCanvasPreset } from "./types";
import { DEFAULT_SETTINGS } from "./types";

const SETTINGS_STORAGE_KEY = "tunex-sonic-canvas-settings";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function SonicCanvasModal() {
  const isSonicCanvasOpen = usePlayerStore((s) => s.isSonicCanvasOpen);
  const closeSonicCanvas = usePlayerStore((s) => s.closeSonicCanvas);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const storeSonicMode = usePlayerStore((s) => s.sonicCanvasMode);
  const setStoreSonicMode = usePlayerStore((s) => s.setSonicCanvasMode);
  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);

  const switchFullscreenMode = useCallback(
    (mode: "audio" | "video" | "lyrics") => {
      const store = usePlayerStore.getState();
      if (mode === "video" && currentSong) {
        const info = resolveSongVideoInfo(
          currentSong as Partial<Song> & Record<string, unknown>,
          videoSources,
          selectedVideoQuality
        );
        store.setPlayerMode(info.hasVideo && !info.isYouTube ? "video" : "audio");
      } else {
        store.setPlayerMode("audio");
      }
      store.setActiveFullscreenMode(mode);
      closeSonicCanvas();
      store.openFullScreen();
    },
    [currentSong, videoSources, selectedVideoQuality, closeSonicCanvas]
  );

  const { isLiked, toggleLike } = useLikedSongs();

  // Settings state initialized from localStorage
  const [settings, setSettings] = useState<SonicCanvasSettings>(() => {
    if (typeof window === "undefined") return DEFAULT_SETTINGS;
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch {
      // fallback
    }
    return DEFAULT_SETTINGS;
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekTime, setSeekTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const effectiveSettings = useMemo(
    () => ({ ...settings, mode: storeSonicMode || settings.mode }),
    [settings, storeSonicMode]
  );

  const updateSettings = useCallback(
    (newPartial: Partial<SonicCanvasSettings>) => {
      setSettings((prev) => {
        const updated = { ...prev, ...newPartial };
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
        }
        if (newPartial.mode) {
          setStoreSonicMode(newPartial.mode);
        }
        return updated;
      });
    },
    [setStoreSonicMode]
  );

  const handleSelectPreset = useCallback(
    (preset: SonicCanvasPreset) => {
      updateSettings(preset.settings);
    },
    [updateSettings]
  );

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setStoreSonicMode(DEFAULT_SETTINGS.mode);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(SETTINGS_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }, [setStoreSonicMode]);

  // Audio metrics & FFT hook
  const { metricsRef, updateMetrics, isAudioReal } = useSonicCanvasAudio({
    isPlaying,
    isActive: isSonicCanvasOpen,
    sensitivity: settings.sensitivity,
  });

  // Seek handler
  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSeekTime(parseFloat(e.target.value));
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
    setSeekTime(currentTime);
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
    setCurrentTime(seekTime);
    const audio = usePlayerStore.getState().audioElement;
    if (audio) {
      try {
        audio.currentTime = seekTime;
      } catch {
        // ignore
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isSonicCanvasOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "Escape":
          e.preventDefault();
          if (isSettingsOpen) {
            setIsSettingsOpen(false);
          } else {
            closeSonicCanvas();
          }
          break;
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          {
            const audio = usePlayerStore.getState().audioElement;
            const target = Math.max(0, currentTime - 5);
            if (audio) audio.currentTime = target;
            setCurrentTime(target);
          }
          break;
        case "ArrowRight":
          e.preventDefault();
          {
            const audio = usePlayerStore.getState().audioElement;
            const target = Math.min(duration, currentTime + 5);
            if (audio) audio.currentTime = target;
            setCurrentTime(target);
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(100, volume + 5));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, volume - 5));
          break;
        case "m":
        case "M":
          e.preventDefault();
          toggleMute();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isSonicCanvasOpen,
    isSettingsOpen,
    closeSonicCanvas,
    togglePlay,
    currentTime,
    duration,
    setCurrentTime,
    volume,
    setVolume,
    toggleMute,
  ]);

  const toggleBrowserFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  }, []);

  const displayCurrentTime = isSeeking ? seekTime : currentTime;
  const isSongLiked = currentSong ? isLiked(currentSong.id) : false;

  const modeQuickChips: {
    id: SonicCanvasMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = useMemo(
    () => [
      { id: "neon-pulse", label: "Neon Pulse", icon: Waves },
      { id: "aurora", label: "Aurora", icon: Flame },
      { id: "cosmic-waves", label: "Cosmic", icon: Radio },
      { id: "spectrum-ring", label: "Ring", icon: Disc },
      { id: "minimal-motion", label: "Minimal", icon: Eye },
    ],
    []
  );

  if (!isSonicCanvasOpen || !currentSong) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="tunex-sonic-canvas-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="TuneX Sonic Canvas Music Visualizer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[180] flex flex-col justify-between overflow-hidden bg-[#02020a] select-none"
      >
        {/* Background Visualizer Canvas */}
        <SonicCanvasEngine
          mode={effectiveSettings.mode}
          settings={effectiveSettings}
          metricsRef={metricsRef}
          updateMetrics={updateMetrics}
          isPlaying={isPlaying}
          currentTime={currentTime}
          albumArtRadius={140}
        />

        {/* TOP BAR */}
        <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 bg-gradient-to-b from-[#02020a]/90 via-[#02020a]/50 to-transparent backdrop-blur-md">
          {/* Brand & Reactivity Status */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2">
              <div className="relative size-8 shrink-0 grid place-items-center rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 shadow-[0_0_20px_rgba(6,182,212,0.4)] p-1">
                <Logo
                  variant="icon"
                  size={24}
                  glow
                  alt="TuneX Logo"
                />
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-wide text-tx-heading">Sonic Canvas</h1>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                    Pro
                  </span>
                </div>
                <p className="text-[10px] text-cyan-300/60 font-medium">
                  TuneX — Powered by WorldX Team
                </p>
              </div>
            </div>

            {/* Audio Signal Status Pill */}
            <div
              title={
                isAudioReal
                  ? "Real-time Web Audio API AnalyserNode FFT Signal"
                  : "Graceful harmonic tempo-synced ambient fallback"
              }
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border backdrop-blur-xl transition ${
                isAudioReal
                  ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                  : "border-purple-500/40 bg-purple-950/40 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.25)]"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isAudioReal ? "bg-emerald-400 animate-pulse" : "bg-purple-400"
                }`}
              />
              <span className="truncate max-w-[130px] sm:max-w-[200px]">
                {isAudioReal ? "Web Audio FFT" : "Harmonic Rhythm"}
              </span>
            </div>
          </div>

          {/* Quick Mode Switcher Chips (Center/Right) */}
          <nav
            aria-label="Visualizer Modes"
            className="hidden md:flex items-center gap-1 p-1 rounded-full border border-cyan-500/20 bg-black/40 backdrop-blur-xl"
          >
            {modeQuickChips.map((chip) => {
              const Icon = chip.icon;
              const isActive = effectiveSettings.mode === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => updateSettings({ mode: chip.id })}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 border border-cyan-400/50 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                      : "text-cyan-200/60 hover:text-tx-hover hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions: Presentation Mode Switch, Settings, Fullscreen, Close */}
          <div className="flex items-center gap-2">
            {/* Switch to Audio / Video / Lyrics */}
            <div className="flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-black/50 p-1 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => switchFullscreenMode("audio")}
                aria-label="Switch to Audio mode"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200/70 hover:text-white hover:bg-cyan-500/15 transition"
              >
                <Music2 className="size-3.5" />
                <span className="hidden xl:inline">Audio</span>
              </button>
              <button
                type="button"
                onClick={() => switchFullscreenMode("video")}
                aria-label="Switch to Video mode"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200 hover:text-white bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-400/35 hover:border-cyan-400/60 transition"
              >
                <Film className="size-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Video</span>
              </button>
              <button
                type="button"
                onClick={() => switchFullscreenMode("lyrics")}
                aria-label="Switch to Lyrics mode"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200/70 hover:text-white hover:bg-cyan-500/15 transition"
              >
                <Mic2 className="size-3.5" />
                <span className="hidden xl:inline">Lyrics</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsSettingsOpen((prev) => !prev)}
              aria-label="Open visualizer settings"
              aria-expanded={isSettingsOpen}
              className={`grid size-9 place-items-center rounded-xl border transition ${
                isSettingsOpen
                  ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                  : "border-cyan-500/20 bg-cyan-950/20 text-cyan-200/80 hover:bg-cyan-500/10 hover:text-tx-hover"
              }`}
            >
              <Sliders className="size-4" />
            </button>

            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
              className="hidden sm:grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/80 hover:bg-cyan-500/10 hover:text-tx-hover transition"
            >
              {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>

            <button
              type="button"
              onClick={closeSonicCanvas}
              aria-label="Close Sonic Canvas (Esc)"
              className="grid size-9 place-items-center rounded-xl border border-red-500/30 bg-red-950/20 text-red-300 hover:bg-red-500/20 hover:text-tx-hover transition"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>

        {/* Customization Settings Drawer */}
        <SonicCanvasSettingsPanel
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          settings={effectiveSettings}
          onUpdateSettings={updateSettings}
          onSelectPreset={handleSelectPreset}
          onReset={handleResetSettings}
        />

        {/* CENTER STAGE: Album Art & Song Metadata */}
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-center max-w-sm sm:max-w-md text-center">
            {/* Artwork Container */}
            <div
              className={`relative mb-6 overflow-hidden transition-all duration-500 ${
                effectiveSettings.mode === "spectrum-ring"
                  ? "size-52 sm:size-64 rounded-full border-4 border-cyan-400/40 shadow-[0_0_50px_rgba(6,182,212,0.4)]"
                  : "size-48 sm:size-60 rounded-3xl border border-cyan-500/30 shadow-[0_20px_80px_rgba(0,0,0,0.8),0_0_40px_rgba(139,92,246,0.25)]"
              }`}
            >
              {currentSong.image ? (
                <SafeImage
                  src={currentSong.image}
                  alt={`${currentSong.title} cover art`}
                  fill
                  sizes="260px"
                  priority
                  className={`object-cover ${
                    effectiveSettings.mode === "spectrum-ring" && isPlaying && !effectiveSettings.reduceMotion
                      ? "animate-spin [animation-duration:22s]"
                      : ""
                  }`}
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-violet-950 via-[#070314] to-cyan-950 text-cyan-400">
                  <Music2 className="size-16 opacity-40" />
                </div>
              )}

              {/* Center vinyl spindle hole for spectrum-ring */}
              {effectiveSettings.mode === "spectrum-ring" && (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="size-10 rounded-full border-2 border-cyan-400/80 bg-[#02020a] shadow-inner" />
                </div>
              )}

              {/* Glowing overlay pulse on playback */}
              {isPlaying && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
              )}
            </div>

            {/* Song Title & Artist */}
            <div className="space-y-1.5 px-4">
              <div className="flex items-center justify-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-tx-heading drop-shadow-md truncate max-w-[280px] sm:max-w-[360px]">
                  {currentSong.title}
                </h2>
                {isPlaying && (
                  <span className="flex items-center gap-0.5 text-cyan-400">
                    <Activity className="size-4 animate-pulse" />
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-base font-semibold text-cyan-200/80 truncate max-w-[280px] sm:max-w-[360px]">
                {currentSong.artist}
              </p>

              {currentSong.album && (
                <p className="text-xs text-cyan-300/50 truncate max-w-[280px] sm:max-w-[360px]">
                  {currentSong.album}
                </p>
              )}
            </div>
          </div>
        </main>

        {/* BOTTOM FLOATING PLAYBACK DOCK */}
        <footer className="relative z-20 px-3 pb-4 sm:px-8 sm:pb-6">
          <div className="mx-auto max-w-3xl rounded-3xl border border-cyan-500/25 bg-[#070214]/85 p-3.5 sm:p-4 shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
            {/* Timeline Progress Bar */}
            <div className="flex items-center gap-2.5 mb-2.5 text-xs text-cyan-300/70 font-mono">
              <span className="w-10 text-right">{formatTime(displayCurrentTime)}</span>
              <div className="relative flex-1 flex items-center">
                <input
                  type="range"
                  min="0"
                  max={duration || 1}
                  step="0.1"
                  value={displayCurrentTime}
                  onMouseDown={handleSeekStart}
                  onTouchStart={handleSeekStart}
                  onChange={handleSeekChange}
                  onMouseUp={handleSeekEnd}
                  onTouchEnd={handleSeekEnd}
                  aria-label="Audio progress slider"
                  className="w-full accent-cyan-400 bg-cyan-950/60 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>
              <span className="w-10 text-left">{formatTime(duration)}</span>
            </div>

            {/* Playback Controls Row */}
            <div className="flex items-center justify-between gap-2">
              {/* Left group: Shuffle & Repeat */}
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label={isShuffle ? "Shuffle on" : "Shuffle off"}
                  className={`p-2 rounded-xl transition ${
                    isShuffle
                      ? "text-cyan-400 bg-cyan-500/15"
                      : "text-cyan-300/60 hover:text-tx-hover hover:bg-white/[0.04]"
                  }`}
                >
                  <Shuffle className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeatMode}
                  aria-label={`Repeat mode: ${repeatMode}`}
                  className={`relative p-2 rounded-xl transition ${
                    repeatMode !== "off"
                      ? "text-cyan-400 bg-cyan-500/15"
                      : "text-cyan-300/60 hover:text-tx-hover hover:bg-white/[0.04]"
                  }`}
                >
                  <Repeat2 className="size-4" />
                  {repeatMode === "one" && (
                    <span className="absolute bottom-1 right-1 text-[8px] font-black text-cyan-300">
                      1
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => toggleLike(currentSong.id)}
                  aria-label={isSongLiked ? "Unlike song" : "Like song"}
                  className={`p-2 rounded-xl transition ${
                    isSongLiked
                      ? "text-pink-400 bg-pink-500/15"
                      : "text-cyan-300/60 hover:text-tx-hover hover:bg-white/[0.04]"
                  }`}
                >
                  <Heart className={`size-4 ${isSongLiked ? "fill-current" : ""}`} />
                </button>
              </div>

              {/* Center group: Prev, Play/Pause, Next */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={playPrevious}
                  aria-label="Previous track"
                  className="p-2.5 rounded-2xl text-cyan-200 hover:text-tx-hover hover:bg-white/[0.06] transition"
                >
                  <SkipBack className="size-5 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause track" : "Play track"}
                  className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 text-tx-active shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition"
                >
                  {isPlaying ? (
                    <Pause className="size-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 size-5 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={playNext}
                  aria-label="Next track"
                  className="p-2.5 rounded-2xl text-cyan-200 hover:text-tx-hover hover:bg-white/[0.06] transition"
                >
                  <SkipForward className="size-5 fill-current" />
                </button>
              </div>

              {/* Right group: Volume Control */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="p-2 rounded-xl text-cyan-300/70 hover:text-tx-hover hover:bg-white/[0.04] transition"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="size-4 text-red-400" />
                  ) : (
                    <Volume2 className="size-4" />
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  aria-label="Volume slider"
                  className="hidden sm:block w-20 accent-cyan-400 bg-cyan-950/60 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </footer>
      </motion.div>
    </AnimatePresence>
  );
}
