"use client";

import React, { useEffect, useCallback, useState } from "react";
import {
  X,
  Sliders,
  Sparkles,
  Zap,
  RotateCcw,
  Waves,
  Disc,
  Info,
  Check,
  Gauge,
  Volume2,
  Keyboard,
  Moon,
  StopCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePlayerStore } from "@/lib/playerStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import * as audioEngine from "@/lib/audioEngine";

const DURATION_PRESETS = [
  { label: "Subtle", value: 3 },
  { label: "Balanced", value: 5 },
  { label: "Extended", value: 8 },
  { label: "Max", value: 12 },
];

const SPEED_PRESETS = [
  { label: "0.5x", value: 0.5 },
  { label: "0.75x", value: 0.75 },
  { label: "1.0x", value: 1.0 },
  { label: "1.25x", value: 1.25 },
  { label: "1.5x", value: 1.5 },
  { label: "2.0x", value: 2.0 },
];

const EQ_PRESETS = [
  { id: "flat", label: "Flat", bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0 },
  { id: "bass_boost", label: "Bass Boost", bands: [6, 5, 4, 2, 0, 0, 0, 1, 2, 2], preamp: -2 },
  { id: "vocal", label: "Vocal Clarity", bands: [-2, -2, 0, 2, 4, 4, 3, 1, 0, -1], preamp: 0 },
  { id: "electronic", label: "Electronic", bands: [5, 4, 2, 0, -1, 1, 2, 4, 5, 5], preamp: -1 },
  { id: "rock", label: "Rock", bands: [4, 3, 2, -1, -2, 1, 3, 4, 4, 3], preamp: -1 },
  { id: "pop", label: "Pop", bands: [1, 2, 3, 2, 0, 1, 2, 3, 3, 2], preamp: 0 },
  { id: "classical", label: "Classical", bands: [3, 2, 1, 0, 0, 1, 2, 3, 2, 1], preamp: 0 },
];

const EQ_BAND_LABELS = ["32Hz", "64Hz", "125Hz", "250Hz", "500Hz", "1kHz", "2kHz", "4kHz", "8kHz", "16kHz"];

const QUALITY_PRESETS = [
  { id: "auto", label: "Auto Adaptive", desc: "Dynamically matches connection bitrate" },
  { id: "high", label: "High Fidelity", desc: "Up to 320 kbps / Original upload master" },
  { id: "medium", label: "Standard", desc: "192 kbps balanced streaming" },
  { id: "low", label: "Data Saver", desc: "128 kbps compact bandwidth" },
];

const KEYBOARD_SHORTCUTS = [
  { keys: ["Space"], label: "Play / Pause" },
  { keys: ["←", "→"], label: "Seek Backward / Forward 5s" },
  { keys: ["↑", "↓"], label: "Volume Up / Down 5%" },
  { keys: ["M"], label: "Mute / Unmute" },
  { keys: ["N"], label: "Next Track" },
  { keys: ["P"], label: "Previous Track" },
  { keys: ["R"], label: "Cycle Repeat Mode (Off / All / One)" },
  { keys: ["S"], label: "Toggle Shuffle Mode" },
  { keys: ["Q"], label: "Toggle Playback Queue Panel" },
  { keys: ["/"], label: "Focus Search" },
  { keys: ["Ctrl", "K"], label: "Open Search Command Palette" },
  { keys: ["L"], label: "Toggle Lyrics" },
  { keys: ["F"], label: "Fullscreen Mode" },
  { keys: ["Esc"], label: "Close Panel / Exit Fullscreen" },
];

export function PlaybackSettingsModal() {
  const isOpen = usePlayerStore((s) => s.isPlaybackSettingsOpen);
  const setIsOpen = usePlayerStore((s) => s.setIsPlaybackSettingsOpen);
  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);
  const setCrossfadeEnabled = usePlayerStore((s) => s.setCrossfadeEnabled);
  const crossfadeDuration = usePlayerStore((s) => s.crossfadeDuration);
  const setCrossfadeDuration = usePlayerStore((s) => s.setCrossfadeDuration);
  const gaplessPlayback = usePlayerStore((s) => s.gaplessPlayback);
  const setGaplessPlayback = usePlayerStore((s) => s.setGaplessPlayback);
  const isCrossfading = usePlayerStore((s) => s.isCrossfading);
  const resetPlaybackSettings = usePlayerStore((s) => s.resetPlaybackSettings);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const sleepTimerEnabled = usePlayerStore((s) => s.sleepTimerEnabled);
  const sleepTimerMode = usePlayerStore((s) => s.sleepTimerMode);
  const sleepTimerRemaining = usePlayerStore((s) => s.sleepTimerRemaining);
  const startSleepTimer = usePlayerStore((s) => s.startSleepTimer);
  const cancelSleepTimer = usePlayerStore((s) => s.cancelSleepTimer);

  const [eqEnabled, setEqEnabled] = useState<boolean>(() => audioEngine.isAudioLabEnabled());
  const [eqBands, setEqBands] = useState<number[]>(() => [...audioEngine.getAudioLabBands()]);
  const [preamp, setPreamp] = useState<number>(() => audioEngine.getAudioLabPreamp());
  const [activeEqPreset, setActiveEqPreset] = useState<string>("custom");

  const handleBandChange = (index: number, val: number) => {
    audioEngine.setAudioLabBandGain(index, val);
    setEqBands([...audioEngine.getAudioLabBands()]);
    setActiveEqPreset("custom");
  };

  const handlePreampChange = (val: number) => {
    audioEngine.setAudioLabPreamp(val);
    setPreamp(val);
    setActiveEqPreset("custom");
  };

  const handleToggleEq = (enabled: boolean) => {
    setEqEnabled(enabled);
    audioEngine.setAudioLabEnabled(enabled);
    toast.success(enabled ? "Web Audio Equalizer Active" : "Equalizer Bypassed (Flat)");
  };

  const handleApplyPreset = (preset: typeof EQ_PRESETS[number]) => {
    audioEngine.setAudioLabBands(preset.bands);
    audioEngine.setAudioLabPreamp(preset.preamp);
    setEqBands([...preset.bands]);
    setPreamp(preset.preamp);
    setActiveEqPreset(preset.id);
    if (!eqEnabled) {
      setEqEnabled(true);
      audioEngine.setAudioLabEnabled(true);
    }
    toast.success(`Equalizer: ${preset.label}`);
  };

  const handleResetEq = () => {
    audioEngine.resetAudioLabBands();
    audioEngine.setAudioLabPreamp(0);
    setEqBands(new Array(10).fill(0));
    setPreamp(0);
    setActiveEqPreset("flat");
    toast.success("Equalizer reset to Flat");
  };

  const [qualityPref, setQualityPref] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("tunex_audio_quality_pref") || "auto";
    }
    return "auto";
  });

  const handleQualityChange = (id: string) => {
    setQualityPref(id);
    if (typeof window !== "undefined") {
      localStorage.setItem("tunex_audio_quality_pref", id);
    }
    const label = QUALITY_PRESETS.find((q) => q.id === id)?.label || id;
    toast.success(`Streaming profile updated to ${label}`, {
      description: "Audio pipeline respects your bandwidth and fidelity choice.",
    });
  };

  const handleSpeedChange = (speed: number) => {
    const safe = Math.min(2, Math.max(0.5, speed));
    setPlaybackSpeed(safe);
    audioEngine.setPlaybackRate(safe);
    toast.success(`Playback speed: ${safe.toFixed(2).replace(/\.00$/, "")}x`);
  };

  // Close on Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    },
    [setIsOpen]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  const handleReset = () => {
    resetPlaybackSettings();
    setPlaybackSpeed(1);
    audioEngine.setPlaybackRate(1);
    setQualityPref("auto");
    if (typeof window !== "undefined") {
      localStorage.removeItem("tunex_audio_quality_pref");
    }
    toast.success("Playback settings reset to default", {
      description: "Speed: 1.0x, Crossfade: 5.0s, Gapless: Active, Quality: Auto.",
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="playback-settings-title"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-[#090b18]/85 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className={cn(
              "relative w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl",
              "border border-cyan-500/25 bg-gradient-to-b from-[#0e1022]/95 via-[#080916]/98 to-[#04050d]/98",
              "shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(6,182,212,0.15)]",
              "backdrop-blur-2xl text-tx-primary ring-1 ring-cyan-500/20"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Glowing Ambient Accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-purple-600/20 blur-3xl"
            />

            {/* Header */}
            <div className="relative flex items-center justify-between p-6 pb-4 border-b border-cyan-500/15 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 via-purple-500/20 to-blue-500/20 shadow-[0_0_20px_rgba(6,182,212,0.25)]">
                  <Sliders className="h-5 w-5 text-cyan-300" />
                </div>
                <div>
                  <h2
                    id="playback-settings-title"
                    className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-purple-200 bg-clip-text text-transparent"
                  >
                    Audio & Playback Settings
                  </h2>
                  <p className="text-xs text-cyan-300/60 font-medium">
                    Speed, crossfade transitions, streaming fidelity & shortcuts
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsOpen(false)}
                aria-label="Close settings"
                className="rounded-full border border-white/10 bg-white/5 text-tx-muted hover:bg-white/10 hover:text-tx-hover"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Live Crossfading Status Badge */}
            <AnimatePresence>
              {isCrossfading && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden px-6 shrink-0"
                >
                  <div className="flex items-center justify-between rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-cyan-500/15 via-blue-500/15 to-purple-500/15 px-4 py-2 shadow-[0_0_25px_rgba(6,182,212,0.25)]">
                    <div className="flex items-center gap-2.5">
                      <Waves className="h-4 w-4 text-cyan-400 animate-pulse" />
                      <span className="text-xs font-semibold tracking-wide text-cyan-100">
                        Crossfading in Progress
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-widest text-cyan-300 border-cyan-400/40 bg-cyan-950/60">
                      Blending Decks
                    </Badge>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Settings Body with Tabs */}
            <div className="relative overflow-y-auto px-6 py-4 flex-1 pr-5">
              <Tabs defaultValue="playback" className="w-full">
                <TabsList className="grid grid-cols-5 w-full bg-black/40 border border-cyan-500/20 rounded-2xl p-1 mb-5">
                  <TabsTrigger value="playback" className="rounded-xl text-xs font-semibold data-[state=active]:bg-cyan-500/25 data-[state=active]:text-cyan-200">
                    <Gauge className="size-3.5 mr-1" />
                    Playback
                  </TabsTrigger>
                  <TabsTrigger value="equalizer" className="rounded-xl text-xs font-semibold data-[state=active]:bg-cyan-500/25 data-[state=active]:text-cyan-200">
                    <Sliders className="size-3.5 mr-1" />
                    Equalizer
                  </TabsTrigger>
                  <TabsTrigger value="transitions" className="rounded-xl text-xs font-semibold data-[state=active]:bg-cyan-500/25 data-[state=active]:text-cyan-200">
                    <Zap className="size-3.5 mr-1" />
                    Transitions
                  </TabsTrigger>
                  <TabsTrigger value="sleeptimer" className="rounded-xl text-xs font-semibold data-[state=active]:bg-cyan-500/25 data-[state=active]:text-cyan-200">
                    <Moon className="size-3.5 mr-1" />
                    Sleep Timer
                  </TabsTrigger>
                  <TabsTrigger value="shortcuts" className="rounded-xl text-xs font-semibold data-[state=active]:bg-cyan-500/25 data-[state=active]:text-cyan-200">
                    <Keyboard className="size-3.5 mr-1" />
                    Shortcuts
                  </TabsTrigger>
                </TabsList>

                {/* Tab 1: Playback Speed & Quality */}
                <TabsContent value="playback" className="space-y-4 focus-visible:outline-none">
                  {/* Playback Speed */}
                  <div className="rounded-2xl border border-cyan-500/20 bg-white/[0.02] p-4 transition hover:border-cyan-500/40">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Gauge className="h-4 w-4 text-cyan-400" />
                        <span className="text-sm font-semibold text-tx-primary">
                          Playback Speed
                        </span>
                      </div>
                      <Badge variant="outline" className="font-mono font-bold text-cyan-300 bg-cyan-500/20 border-cyan-400/30">
                        {playbackSpeed.toFixed(2).replace(/\.00$/, "")}x
                      </Badge>
                    </div>

                    <div className="py-2">
                      <Slider
                        value={[playbackSpeed]}
                        min={0.5}
                        max={2.0}
                        step={0.05}
                        onValueChange={(val) => handleSpeedChange(val[0] ?? 1)}
                        aria-label="Playback Speed slider"
                        className="cursor-pointer"
                      />
                    </div>

                    <div className="flex justify-between text-[10px] font-mono text-tx-muted mt-1 px-0.5">
                      <span>0.5x</span>
                      <span>1.0x (Normal)</span>
                      <span>1.5x</span>
                      <span>2.0x</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {SPEED_PRESETS.map((preset) => {
                        const isSelected = Math.abs(playbackSpeed - preset.value) < 0.02;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleSpeedChange(preset.value)}
                            className={cn(
                              "flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                              isSelected
                                ? "bg-gradient-to-r from-cyan-500/30 to-purple-500/30 text-cyan-200 border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                                : "bg-white/5 text-tx-muted border-white/10 hover:bg-white/10 hover:text-tx-hover"
                            )}
                          >
                            {isSelected && <Check className="h-3 w-3 text-cyan-300" />}
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Audio Streaming Quality Preference */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-cyan-500/30">
                    <div className="flex items-center gap-2 mb-2">
                      <Volume2 className="h-4 w-4 text-cyan-400" />
                      <span className="text-sm font-semibold text-tx-primary">
                        Streaming Audio Quality
                      </span>
                    </div>
                    <p className="text-xs text-tx-muted mb-3 leading-relaxed">
                      Select target bitrate profile. TuneX streams directly from the verified highest-bitrate master available.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {QUALITY_PRESETS.map((preset) => {
                        const isSelected = qualityPref === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleQualityChange(preset.id)}
                            className={cn(
                              "flex flex-col text-left rounded-xl p-2.5 transition border cursor-pointer",
                              isSelected
                                ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                                : "bg-white/[0.03] border-white/10 text-tx-muted hover:bg-white/[0.06] hover:text-tx-primary"
                            )}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-tx-heading flex items-center gap-1.5">
                                {isSelected && <Check className="h-3.5 w-3.5 text-cyan-300" />}
                                {preset.label}
                              </span>
                            </div>
                            <span className="text-[11px] text-tx-muted leading-tight">
                              {preset.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 2: Functional 10-Band Web Audio Equalizer */}
                <TabsContent value="equalizer" className="space-y-4 focus-visible:outline-none">
                  <div className="rounded-2xl border border-cyan-500/20 bg-white/[0.02] p-4 space-y-4">
                    {/* Equalizer Header with Toggle & Reset */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Sliders className="size-4 text-cyan-400" />
                        <div>
                          <p className="text-sm font-semibold text-tx-primary">10-Band Parametric EQ</p>
                          <p className="text-[11px] text-cyan-300/50">Real Web Audio API BiquadFilter DSP chain</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleResetEq}
                          className="h-7 px-2 text-xs text-slate-400 hover:text-cyan-200"
                        >
                          <RotateCcw className="size-3 mr-1" />
                          Reset
                        </Button>
                        <div className="flex items-center gap-2 pl-2 border-l border-cyan-500/15">
                          <span className="text-xs text-slate-300 font-medium">{eqEnabled ? "Active" : "Bypass"}</span>
                          <Switch
                            checked={eqEnabled}
                            onCheckedChange={handleToggleEq}
                            aria-label="Toggle Equalizer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Preamp Slider */}
                    <div className="rounded-xl border border-cyan-500/15 bg-black/40 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-300">Preamp Gain</span>
                        <span className="font-mono text-cyan-300 font-bold">
                          {preamp > 0 ? `+${preamp.toFixed(1)}` : preamp.toFixed(1)} dB
                        </span>
                      </div>
                      <Slider
                        value={[preamp]}
                        min={-6}
                        max={6}
                        step={0.5}
                        disabled={!eqEnabled}
                        onValueChange={(val) => handlePreampChange(val[0] ?? 0)}
                        aria-label="Preamp Gain slider"
                        className="cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] font-mono text-slate-500">
                        <span>-6 dB</span>
                        <span>0 dB (Unity)</span>
                        <span>+6 dB</span>
                      </div>
                    </div>

                    {/* Presets */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">Presets</span>
                      <div className="flex flex-wrap gap-1.5">
                        {EQ_PRESETS.map((preset) => {
                          const isSelected = activeEqPreset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleApplyPreset(preset)}
                              className={cn(
                                "flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                                isSelected
                                  ? "bg-cyan-500/25 text-cyan-200 border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                                  : "bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-slate-200"
                              )}
                            >
                              {isSelected && <Check className="size-3 text-cyan-300" />}
                              <span>{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 10 Equalizer Bands */}
                    <div className="space-y-2 pt-2 border-t border-cyan-500/15">
                      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center">
                        {EQ_BAND_LABELS.map((label, idx) => {
                          const gain = eqBands[idx] ?? 0;
                          return (
                            <div key={label} className="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-black/40 border border-cyan-500/10">
                              <span className="text-[10px] font-bold text-slate-300">{label}</span>
                              <span className={cn(
                                "text-[10px] font-mono font-bold",
                                gain > 0 ? "text-cyan-300" : gain < 0 ? "text-violet-300" : "text-slate-500"
                              )}>
                                {gain > 0 ? `+${gain.toFixed(0)}` : gain.toFixed(0)}
                              </span>
                              <div className="h-24 py-1 flex items-center justify-center">
                                <Slider
                                  value={[gain]}
                                  min={-12}
                                  max={12}
                                  step={0.5}
                                  disabled={!eqEnabled}
                                  orientation="vertical"
                                  onValueChange={(val) => handleBandChange(idx, val[0] ?? 0)}
                                  className="h-full cursor-pointer"
                                  aria-label={`${label} frequency gain`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* DSP Status Notice */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-cyan-500/10">
                      <span className="flex items-center gap-1.5">
                        <Waves className="size-3.5 text-cyan-400" />
                        AudioContext DSP Pipeline: 10 BiquadFilterNodes Active
                      </span>
                      <Badge variant="outline" className="text-[9px] bg-cyan-950/40 text-cyan-300 border-cyan-500/20">
                        Zero Latency
                      </Badge>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 3: Transitions & Crossfade */}
                <TabsContent value="transitions" className="space-y-4 focus-visible:outline-none">
                  {/* Smart Crossfade */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-cyan-500/30">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1 pr-4">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-cyan-400" />
                          <span className="text-sm font-semibold text-tx-primary">
                            Smart Crossfade
                          </span>
                          {crossfadeEnabled && (
                            <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider text-cyan-300 bg-cyan-500/20 border-cyan-400/30">
                              Active
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-tx-muted leading-relaxed">
                          Dual-deck engine ramps volume smoothly between outgoing and incoming songs.
                        </p>
                      </div>

                      <Switch
                        checked={crossfadeEnabled}
                        onCheckedChange={setCrossfadeEnabled}
                        aria-label="Toggle Smart Crossfade"
                      />
                    </div>

                    {/* Crossfade Duration Slider */}
                    <div
                      className={cn(
                        "mt-4 pt-3 border-t border-white/5 transition",
                        crossfadeEnabled ? "opacity-100" : "opacity-40 pointer-events-none"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-xs text-tx-muted">
                          <Disc className="h-3.5 w-3.5 text-purple-400" />
                          <span>Transition Duration</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-cyan-300">
                          {crossfadeDuration.toFixed(1)}s
                        </span>
                      </div>

                      <div className="py-2">
                        <Slider
                          value={[crossfadeDuration]}
                          min={1}
                          max={12}
                          step={0.5}
                          disabled={!crossfadeEnabled}
                          onValueChange={(val) => setCrossfadeDuration(val[0] ?? 5)}
                          aria-label="Crossfade Duration in seconds"
                          className="cursor-pointer"
                        />
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {DURATION_PRESETS.map((preset) => {
                          const isSelected = crossfadeDuration === preset.value;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              disabled={!crossfadeEnabled}
                              onClick={() => setCrossfadeDuration(preset.value)}
                              className={cn(
                                "flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                                isSelected
                                  ? "bg-gradient-to-r from-cyan-500/30 to-purple-500/30 text-cyan-200 border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                                  : "bg-white/5 text-tx-muted border-white/10 hover:bg-white/10 hover:text-tx-hover"
                              )}
                            >
                              {isSelected && <Check className="h-3 w-3 text-cyan-300" />}
                              <span>
                                {preset.label} ({preset.value}s)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Gapless Playback Toggle */}
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-purple-500/30">
                    <div className="space-y-1 pr-4">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-purple-400" />
                        <span className="text-sm font-semibold text-tx-primary">
                          Gapless Playback
                        </span>
                        {gaplessPlayback && (
                          <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider text-purple-300 bg-purple-500/20 border-purple-400/30">
                            Enabled
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-tx-muted leading-relaxed">
                        Pre-buffers upcoming queue tracks into memory to eliminate pause gaps between tracks.
                      </p>
                    </div>

                    <Switch
                      checked={gaplessPlayback}
                      onCheckedChange={setGaplessPlayback}
                      aria-label="Toggle Gapless Playback"
                    />
                  </div>

                  {/* Audio Engine Info Callout */}
                  <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-3 text-xs text-cyan-200/80 leading-relaxed">
                    <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>
                      TuneX dual-deck architecture maintains synchronized audio elements with hardware acceleration for glitch-free crossfades and gapless album reproduction.
                    </span>
                  </div>
                </TabsContent>

                {/* Tab 4: Sleep Timer */}
                <TabsContent value="sleeptimer" className="space-y-4 focus-visible:outline-none">
                  {/* Status Card */}
                  <div className="rounded-2xl border border-cyan-500/20 bg-white/[0.02] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Moon className="size-4 text-cyan-400" />
                        <span className="text-sm font-semibold text-tx-primary">Sleep Timer Status</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-mono font-bold text-xs uppercase tracking-wider",
                          sleepTimerEnabled
                            ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40 animate-pulse"
                            : "bg-white/5 text-tx-muted border-white/10"
                        )}
                      >
                        {sleepTimerEnabled
                          ? sleepTimerMode === "end_of_track"
                            ? "End of Song"
                            : `${Math.ceil((sleepTimerRemaining ?? 0) / 60)}m Remaining`
                          : "Inactive"}
                      </Badge>
                    </div>

                    {sleepTimerEnabled ? (
                      <div className="flex flex-col gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-cyan-100">
                            Playback will pause automatically {sleepTimerMode === "end_of_track" ? "when the current track completes." : "when the timer counts down to zero."}
                          </span>
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            cancelSleepTimer();
                            toast.info("Sleep Timer cancelled");
                          }}
                          className="w-full text-xs font-semibold gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                        >
                          <StopCircle className="size-4" />
                          Cancel Active Timer
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-tx-muted leading-relaxed">
                        Choose a duration below to auto-pause audio playback. Perfect for winding down at night.
                      </p>
                    )}
                  </div>

                  {/* Preset Durations */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <span className="text-xs font-semibold text-tx-primary mb-3 block">Set Timer Duration</span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                      {[5, 10, 15, 30, 45, 60].map((mins) => (
                        <Button
                          key={mins}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            startSleepTimer(mins, "minutes");
                            toast.success(`🌙 Sleep timer set for ${mins} minutes`);
                          }}
                          className="rounded-xl border-cyan-500/20 bg-black/40 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:border-cyan-400/40"
                        >
                          {mins}m
                        </Button>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        startSleepTimer(-1, "end_of_track");
                        toast.success("🌙 Sleep timer set for end of track");
                      }}
                      className="w-full rounded-xl border-purple-500/30 bg-purple-500/10 text-xs font-semibold text-purple-200 hover:bg-purple-500/20 hover:border-purple-400/40"
                    >
                      <Disc className="size-3.5 mr-2" />
                      Pause at End of Current Song
                    </Button>
                  </div>
                </TabsContent>

                {/* Tab 3: Keyboard Shortcuts Guide */}
                <TabsContent value="shortcuts" className="space-y-2 focus-visible:outline-none">
                  <div className="rounded-2xl border border-cyan-500/20 bg-white/[0.02] p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Keyboard className="size-4 text-cyan-400" />
                      <span className="text-sm font-semibold text-tx-primary">Hardware Shortcuts</span>
                    </div>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {KEYBOARD_SHORTCUTS.map((sc) => (
                        <div
                          key={sc.label}
                          className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-white/[0.02] border border-white/5"
                        >
                          <span className="text-xs text-cyan-100/70">{sc.label}</span>
                          <div className="flex items-center gap-1">
                            {sc.keys.map((k) => (
                              <Kbd key={k}>{k}</Kbd>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* Footer Buttons */}
            <div className="relative flex items-center justify-between p-6 pt-4 border-t border-white/10 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="text-xs text-tx-muted hover:text-tx-hover gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Defaults</span>
              </Button>

              <Button
                size="sm"
                onClick={() => setIsOpen(false)}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:opacity-95"
              >
                Done
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default PlaybackSettingsModal;
