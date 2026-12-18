"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Volume2,
  VolumeX,
  Gauge,
  Sparkles,
  Sliders,
  Moon,
  Clock,
  Check,
  Disc,
  Waves,
} from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { useSleepTimer } from "@/lib/hooks/useSleepTimer";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import * as audioEngine from "@/lib/audioEngine";

export type FullscreenEqPreset =
  | "flat"
  | "bass_boost"
  | "pop"
  | "rock"
  | "electronic"
  | "vocal";

export const FULLSCREEN_EQ_PRESETS: Record<
  FullscreenEqPreset,
  { label: string; description: string; low: number; mid: number; high: number }
> = {
  flat: {
    label: "Flat (Natural)",
    description: "Neutral sound reproduction as mastered in the studio",
    low: 0,
    mid: 0,
    high: 0,
  },
  bass_boost: {
    label: "Bass Boost",
    description: "Deep, resonant low frequencies (+8 dB) for basslines",
    low: 8,
    mid: 2,
    high: -1,
  },
  pop: {
    label: "Pop / Modern",
    description: "Crisp highs and warm mid-tones for radio clarity",
    low: -1,
    mid: 3,
    high: 4,
  },
  rock: {
    label: "Rock / Metal",
    description: "Punchy low-shelf with energetic highs for guitars & drums",
    low: 5,
    mid: 2,
    high: 4,
  },
  electronic: {
    label: "Electronic / Club",
    description: "Sub-bass surge and sparkling synth treble",
    low: 7,
    mid: 1,
    high: 5,
  },
  vocal: {
    label: "Vocal Clarity",
    description: "Forward mid-range (+6 dB) for crystal-clear vocals",
    low: -2,
    mid: 6,
    high: 2,
  },
};

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];
const SLEEP_TIMER_OPTIONS = [
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "45 min", minutes: 45 },
  { label: "60 min", minutes: 60 },
  { label: "End of song", minutes: -1, mode: "end_of_track" as const },
];

type AudioSettingsDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  song: Song;
};

export function AudioSettingsDrawer({
  isOpen,
  onClose,
  song,
}: AudioSettingsDrawerProps) {
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const startSleepTimer = usePlayerStore((s) => s.startSleepTimer);
  const cancelSleepTimer = usePlayerStore((s) => s.cancelSleepTimer);
  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);
  const setCrossfadeEnabled = usePlayerStore((s) => s.setCrossfadeEnabled);
  const crossfadeDuration = usePlayerStore((s) => s.crossfadeDuration);
  const setCrossfadeDuration = usePlayerStore((s) => s.setCrossfadeDuration);
  const gaplessPlayback = usePlayerStore((s) => s.gaplessPlayback);
  const setGaplessPlayback = usePlayerStore((s) => s.setGaplessPlayback);

  const {
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerRemaining,
  } = useSleepTimer();

  const [currentEq, setCurrentEq] = useState<FullscreenEqPreset>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("tunex-preferences-eq");
      if (saved && saved in FULLSCREEN_EQ_PRESETS) {
        return saved as FullscreenEqPreset;
      }
    }
    return "flat";
  });

  const qualityInfo = getGenuineAudioQuality(song.audio, song);

  // Apply EQ preset safely through audioEngine Web Audio graph
  const handleSelectEq = (key: FullscreenEqPreset) => {
    setCurrentEq(key);
    const preset = FULLSCREEN_EQ_PRESETS[key];
    audioEngine.applyEqPreset({
      low: preset.low,
      mid: preset.mid,
      high: preset.high,
    });
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("tunex-preferences-eq", key);
      } catch {}
    }
    // Sync to store if it matches base EqPreset
    if (key === "flat" || key === "bass_boost" || key === "pop" || key === "rock") {
      usePlayerStore.getState().setEqPreset(key);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    audioEngine.setPlaybackRate(speed);
  };

  const formatSleepRemaining = (seconds: number | null | undefined) => {
    if (!seconds || seconds <= 0) return "";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-cyan-500/20 bg-gradient-to-b from-[#111A32]/98 via-[#17152e]/98 to-[#090b18]/98 p-6 text-cyan-50 shadow-[-20px_0_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl overflow-y-auto scrollbar-hidden"
            role="dialog"
            aria-label="Audio and Playback Settings"
          >
            {/* Ambient Top Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-cyan-500/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -left-20 h-56 w-56 rounded-full bg-violet-600/10 blur-3xl"
            />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-cyan-500/15 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]">
                  <Sliders className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight text-tx-heading">
                    Audio Settings
                  </h3>
                  <p className="text-xs text-cyan-200/50">
                    Live Web Audio Engine & DSP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close audio settings"
                className="grid size-8 place-items-center rounded-full text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Content Sections */}
            <div className="mt-6 space-y-6">
              {/* 1. Genuine Audio Quality */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4 backdrop-blur-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/50">
                    Source Audio Quality
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border",
                      qualityInfo.colorClass
                    )}
                  >
                    {qualityInfo.badge}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300">
                    <Disc className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-tx-primary">
                      {qualityInfo.label}
                    </p>
                    <p className="text-xs text-cyan-200/60">
                      {qualityInfo.codec} • {qualityInfo.bitrateEstimate}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-cyan-300/40 leading-relaxed border-t border-cyan-500/10 pt-2">
                  {qualityInfo.description}
                </p>
              </div>

              {/* 2. Output Volume Stage */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Volume2 className="size-4 text-cyan-400" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
                      Master Volume
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="flex items-center gap-1.5 rounded-lg border border-cyan-500/20 bg-cyan-950/30 px-2.5 py-1 text-xs font-medium text-cyan-200/80 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                  >
                    {isMuted || volume === 0 ? (
                      <>
                        <VolumeX className="size-3.5 text-rose-400" />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-3.5 text-cyan-400" />
                        <span>{volume}%</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="pt-1 pb-1">
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(val) => setVolume(val[0] ?? 0)}
                    aria-label="Master volume slider"
                    className="cursor-pointer"
                  />
                </div>
              </div>

              {/* 3. Smart Crossfade & Gapless Transitions */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Waves className="size-4 text-cyan-400" />
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100 block">
                        Smart Crossfade
                      </span>
                      <span className="text-[10px] text-cyan-300/50">
                        Dual-deck smooth transition between songs
                      </span>
                    </div>
                  </div>
                  <Switch
                    checked={crossfadeEnabled}
                    onCheckedChange={setCrossfadeEnabled}
                    aria-label="Toggle crossfade"
                  />
                </div>

                {crossfadeEnabled && (
                  <div className="space-y-2 pt-2 border-t border-cyan-500/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-cyan-200/70">Duration</span>
                      <span className="font-mono font-bold text-cyan-300">{crossfadeDuration}s</span>
                    </div>
                    <Slider
                      value={[crossfadeDuration]}
                      min={1}
                      max={12}
                      step={1}
                      onValueChange={(val) => setCrossfadeDuration(val[0] ?? 5)}
                      aria-label="Crossfade duration slider"
                      className="cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono text-cyan-300/40">
                      <span>1s</span>
                      <span>5s</span>
                      <span>8s</span>
                      <span>12s</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-cyan-500/10">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100 block">
                      Gapless Playback
                    </span>
                    <span className="text-[10px] text-cyan-300/50">
                      Eliminate silent gaps between album tracks
                    </span>
                  </div>
                  <Switch
                    checked={gaplessPlayback}
                    onCheckedChange={setGaplessPlayback}
                    aria-label="Toggle gapless playback"
                  />
                </div>
              </div>

              {/* 4. Playback Speed */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Gauge className="size-4 text-violet-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
                    Playback Speed
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {SPEED_OPTIONS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => handleSpeedChange(speed)}
                      className={cn(
                        "rounded-xl py-2 text-xs font-semibold transition border",
                        playbackSpeed === speed
                          ? "bg-gradient-to-r from-cyan-500 to-violet-500 text-tx-primary border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                          : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-500/30 hover:text-tx-hover"
                      )}
                    >
                      {speed === 1 ? "1.0x" : `${speed}x`}
                    </button>
                  ))}
                </div>
              </div>

              {/* TuneX Audio Lab (10-Band Studio DSP) */}
              <div className="rounded-2xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-950/40 via-purple-950/30 to-cyan-950/30 p-4 shadow-[0_0_20px_rgba(217,70,239,0.15)]">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="grid size-7 place-items-center rounded-lg bg-fuchsia-500/20 border border-fuchsia-500/40 text-fuchsia-300">
                      <Sliders className="size-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-tx-heading uppercase tracking-wider">TuneX Audio Lab</h4>
                      <p className="text-[10px] text-fuchsia-200/70">10-Band Studio DSP • Preamp</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-fuchsia-300">
                    Pro
                  </span>
                </div>
                <p className="text-xs text-cyan-100/70 mb-3 leading-relaxed">
                  Precision calibrated 31 Hz – 16 kHz equalization, safe gain headroom guard, and custom user profiles.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    usePlayerStore.getState().openAudioLab();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-600 px-3 py-2 text-xs font-bold text-tx-primary shadow-[0_0_15px_rgba(217,70,239,0.25)] hover:brightness-110 transition active:scale-[0.99]"
                >
                  <Sliders className="size-3.5" />
                  <span>Launch 10-Band Audio Lab</span>
                </button>
              </div>

              {/* 4. Quick Presets (3-Band DSP) */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-cyan-400" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
                      Equalizer Presets (3-Band DSP)
                    </span>
                  </div>
                  <span className="text-[10px] text-cyan-300/40 uppercase font-mono">
                    Biquad Filter
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(FULLSCREEN_EQ_PRESETS) as FullscreenEqPreset[]).map(
                    (key) => {
                      const preset = FULLSCREEN_EQ_PRESETS[key];
                      const active = currentEq === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleSelectEq(key)}
                          className={cn(
                            "flex flex-col items-start rounded-xl p-3 text-left transition border",
                            active
                              ? "border-cyan-400/60 bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                              : "border-cyan-500/10 bg-cyan-950/15 text-cyan-200/60 hover:border-cyan-500/30 hover:text-cyan-100"
                          )}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-bold text-tx-primary">
                              {preset.label}
                            </span>
                            {active && <Check className="size-3 text-cyan-400" />}
                          </div>
                          <span className="mt-1 text-[10px] text-cyan-300/50 line-clamp-1">
                            {preset.description}
                          </span>
                          <div className="mt-2 flex items-center gap-1.5 text-[9px] font-mono text-cyan-200/40">
                            <span>L:{preset.low > 0 ? `+${preset.low}` : preset.low}</span>
                            <span>•</span>
                            <span>M:{preset.mid > 0 ? `+${preset.mid}` : preset.mid}</span>
                            <span>•</span>
                            <span>H:{preset.high > 0 ? `+${preset.high}` : preset.high}</span>
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* 5. Sleep Timer */}
              <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Moon className="size-4 text-violet-400" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
                      Sleep Timer
                    </span>
                  </div>
                  {sleepTimerEnabled && (
                    <span className="flex items-center gap-1 text-xs font-mono font-bold text-violet-300 animate-pulse">
                      <Clock className="size-3" />
                      {sleepTimerMode === "end_of_track"
                        ? "End of song"
                        : formatSleepRemaining(sleepTimerRemaining)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {SLEEP_TIMER_OPTIONS.map((opt) => {
                    const isSelected =
                      sleepTimerEnabled &&
                      ((opt.mode === "end_of_track" && sleepTimerMode === "end_of_track") ||
                        (opt.minutes > 0 && sleepTimerMode === "minutes"));

                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          if (opt.mode === "end_of_track") {
                            startSleepTimer(-1, "end_of_track");
                          } else {
                            startSleepTimer(opt.minutes, "minutes");
                          }
                        }}
                        className={cn(
                          "rounded-xl py-2 px-2 text-xs font-semibold transition border text-center",
                          isSelected
                            ? "border-violet-400/60 bg-violet-500/25 text-tx-primary shadow-[0_0_12px_rgba(139,92,246,0.3)]"
                            : "border-cyan-500/10 bg-cyan-950/20 text-cyan-200/60 hover:border-cyan-500/30 hover:text-tx-hover"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {sleepTimerEnabled && (
                  <button
                    type="button"
                    onClick={cancelSleepTimer}
                    className="mt-3 w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition text-center"
                  >
                    Cancel Sleep Timer
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default AudioSettingsDrawer;
