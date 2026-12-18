"use client";

import React, { useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  SlidersHorizontal,
  RotateCcw,
  Power,
  ShieldCheck,
  AlertCircle,
  Activity,
  Gauge,
  Waves,
  Mic2,
  Volume2,
  Radio,
  Sparkles,
  Headphones,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/lib/playerStore";
import {
  AUDIO_LAB_FREQUENCIES,
  AUDIO_LAB_20_FREQUENCIES,
  MIN_PREAMP_GAIN,
  MAX_PREAMP_GAIN,
} from "@/types/audio-lab";
import { useAudioLab } from "@/lib/audio-lab/useAudioLab";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import { Switch } from "@/components/ui/switch";
import { EqCurveVisualizer } from "./EqCurveVisualizer";
import { BandSlider } from "./BandSlider";
import { PresetSelector } from "./PresetSelector";
import { ProfileManager } from "./ProfileManager";

export function AudioLabModal() {
  const isOpen = usePlayerStore((s) => s.isAudioLabOpen);
  const closeAudioLab = usePlayerStore((s) => s.closeAudioLab);
  const masterVolume = usePlayerStore((s) => s.volume);
  const currentSong = usePlayerStore((s) => s.currentSong);

  const {
    bands,
    bands20,
    effects,
    preamp,
    enabled,
    engineStatus,
    currentPresetKey,
    profiles,
    activeProfileId,
    isAuthenticated,
    isSyncing,
    setBandGain,
    setBand20Gain,
    setEqMode,
    updateEffects,
    setPreampGain,
    setDspEnabled,
    selectPreset,
    resetAll,
    resetBand,
    resetBand20,
    saveProfile,
    renameProfile,
    deleteProfile,
    selectProfile,
  } = useAudioLab();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAudioLab();
      }
    },
    [closeAudioLab]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  const activeBands = effects.eqMode === "20-band" ? bands20 : bands;
  const maxPositiveBandGain = Math.max(0, ...activeBands);
  const totalPotentialBoost =
    maxPositiveBandGain + Math.max(0, preamp) + effects.bassBoostDb * 0.4 + effects.trebleBoostDb * 0.4;
  const isHeadroomAtRisk = totalPotentialBoost > 5;

  const detectedSourceQuality = useMemo(
    () => getGenuineAudioQuality(currentSong?.audio_url || currentSong?.audio, currentSong),
    [currentSong]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="audio-lab-title"
          className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-4 md:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeAudioLab}
            className="fixed inset-0 bg-[#04060e]/85 backdrop-blur-xl"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl",
              "border border-cyan-500/25 bg-gradient-to-b from-[#0d1224]/98 via-[#080b16]/98 to-[#050811]/98",
              "p-4 sm:p-6 md:p-7 shadow-[0_25px_90px_rgba(0,0,0,0.95),0_0_50px_rgba(6,182,212,0.16)]",
              "backdrop-blur-2xl text-tx-primary ring-1 ring-indigo-500/20"
            )}
          >
            {/* Ambient Backlight Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 h-60 w-60 rounded-full bg-cyan-500/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-60 w-60 rounded-full bg-indigo-600/20 blur-3xl"
            />

            {/* Header */}
            <div className="relative flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-cyan-500/15">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-indigo-500/25 to-cyan-500/25 shadow-[0_0_25px_rgba(6,182,212,0.22)]">
                  <SlidersHorizontal className="h-6 w-6 text-cyan-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2
                      id="audio-lab-title"
                      className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-indigo-200 bg-clip-text text-transparent"
                    >
                      TuneX Audio Studio
                    </h2>
                    {engineStatus.available ? (
                      enabled ? (
                        <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                          <span>DSP Active</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-950/40 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                          <span>Bypassed</span>
                        </span>
                      )
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-950/40 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                        <AlertCircle className="h-3 w-3" />
                        <span>Native Output</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-cyan-300/60 font-medium">
                    {effects.eqMode === "20-band" ? "20-Band" : "10-Band"} Studio EQ • Spatial Audio • Normalization & Tone Shaping
                  </p>
                </div>
              </div>

              {/* Header Action Controls */}
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {/* 10-Band / 20-Band Mode Switcher */}
                <div className="flex items-center rounded-xl border border-indigo-500/25 bg-[#0a0f20] p-0.5">
                  {(["10-band", "20-band"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setEqMode(mode)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                        effects.eqMode === mode
                          ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-sm"
                          : "text-tx-muted hover:text-tx-primary"
                      )}
                    >
                      {mode === "10-band" ? "10-Band" : "20-Band"}
                    </button>
                  ))}
                </div>

                {/* Master Bypass Toggle */}
                <button
                  type="button"
                  id="audiolab-toggle-bypass-btn"
                  onClick={() => setDspEnabled(!enabled)}
                  disabled={!engineStatus.available}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                    enabled
                      ? "border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 to-indigo-600/20 text-cyan-200 hover:border-cyan-300"
                      : "border-white/10 bg-black/40 text-tx-muted hover:border-white/20"
                  )}
                  title={enabled ? "Bypass Equalizer & DSP" : "Enable Equalizer & DSP"}
                  aria-pressed={enabled}
                >
                  <Power
                    className={cn(
                      "h-3.5 w-3.5 transition",
                      enabled ? "text-cyan-400" : "text-tx-muted"
                    )}
                  />
                  <span>{enabled ? "DSP On" : "Bypassed"}</span>
                </button>

                {/* Reset All */}
                <button
                  type="button"
                  id="audiolab-reset-all-btn"
                  onClick={resetAll}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-semibold text-tx-muted hover:border-cyan-500/30 hover:bg-[#0c102a] hover:text-tx-primary transition"
                  title="Reset all studio settings"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">Reset Studio</span>
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  id="audiolab-close-btn"
                  onClick={closeAudioLab}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-tx-muted hover:border-cyan-500/40 hover:bg-cyan-500/10 hover:text-tx-primary transition"
                  aria-label="Close TuneX Audio Studio"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Bypass / Unavailable Notice */}
            {(!engineStatus.available || !enabled) && (
              <div className="relative mt-4 rounded-2xl border border-indigo-500/30 bg-indigo-950/25 px-4 py-2.5 text-xs text-indigo-200/90 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span>
                    {!engineStatus.available
                      ? engineStatus.reason || "Web Audio DSP is unavailable for this stream. Playing via native browser output."
                      : "Audio Studio DSP is bypassed to save CPU. Audio passes through flat."}
                  </span>
                </div>
                {!enabled && engineStatus.available && (
                  <button
                    type="button"
                    onClick={() => setDspEnabled(true)}
                    className="text-xs font-bold text-cyan-300 underline underline-offset-2 hover:text-white shrink-0"
                  >
                    Enable DSP
                  </button>
                )}
              </div>
            )}

            {/* Body Content */}
            <div className="relative mt-5 space-y-6">
              {/* Realtime Response Spline Visualizer */}
              <EqCurveVisualizer bands={activeBands} preamp={preamp} enabled={enabled} />

              {/* Studio Tone Shaping & Spatial Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Bass Boost */}
                <div className="rounded-2xl border border-cyan-500/20 bg-[#070b1a]/85 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-100">
                      <Waves className="h-3.5 w-3.5 text-cyan-400" />
                      Bass Boost (85 Hz)
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300">+{effects.bassBoostDb.toFixed(1)} dB</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={effects.bassBoostDb}
                    disabled={!enabled}
                    onChange={(e) => updateEffects({ bassBoostDb: parseFloat(e.target.value) })}
                    aria-label="Bass Boost"
                    className="w-full accent-cyan-400 cursor-pointer h-1.5 rounded-lg bg-cyan-950/60"
                  />
                </div>

                {/* Treble Boost */}
                <div className="rounded-2xl border border-indigo-500/20 bg-[#070b1a]/85 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-100">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      Treble Boost (9.5 kHz)
                    </span>
                    <span className="text-[11px] font-mono text-indigo-300">+{effects.trebleBoostDb.toFixed(1)} dB</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={effects.trebleBoostDb}
                    disabled={!enabled}
                    onChange={(e) => updateEffects({ trebleBoostDb: parseFloat(e.target.value) })}
                    aria-label="Treble Boost"
                    className="w-full accent-indigo-400 cursor-pointer h-1.5 rounded-lg bg-indigo-950/60"
                  />
                </div>

                {/* Vocal Enhancement */}
                <div className="rounded-2xl border border-cyan-500/20 bg-[#070b1a]/85 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-100">
                      <Mic2 className="h-3.5 w-3.5 text-cyan-400" />
                      Vocal Clarity (2.2 kHz)
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300">
                      {effects.vocalEnhanceDb >= 0 ? `+${effects.vocalEnhanceDb.toFixed(1)}` : effects.vocalEnhanceDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-6}
                    max={10}
                    step={0.5}
                    value={effects.vocalEnhanceDb}
                    disabled={!enabled}
                    onChange={(e) => updateEffects({ vocalEnhanceDb: parseFloat(e.target.value) })}
                    aria-label="Vocal Enhancement"
                    className="w-full accent-cyan-400 cursor-pointer h-1.5 rounded-lg bg-cyan-950/60"
                  />
                </div>

                {/* Stereo Balance L/R */}
                <div className="rounded-2xl border border-indigo-500/20 bg-[#070b1a]/85 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-100">
                      <Headphones className="h-3.5 w-3.5 text-indigo-400" />
                      Stereo Balance
                    </span>
                    <span className="text-[11px] font-mono text-indigo-300">
                      {effects.stereoPan === 0
                        ? "Center"
                        : effects.stereoPan < 0
                        ? `L ${Math.round(Math.abs(effects.stereoPan) * 100)}%`
                        : `R ${Math.round(effects.stereoPan * 100)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={effects.stereoPan}
                    disabled={!enabled}
                    onChange={(e) => updateEffects({ stereoPan: parseFloat(e.target.value) })}
                    aria-label="Stereo Balance"
                    className="w-full accent-indigo-400 cursor-pointer h-1.5 rounded-lg bg-indigo-950/60"
                  />
                </div>

                {/* 3D Spatial Audio & Volume Normalization */}
                <div className="rounded-2xl border border-cyan-500/20 bg-[#070b1a]/85 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-cyan-100 flex items-center gap-1.5">
                        <Radio className="h-3.5 w-3.5 text-cyan-400" />
                        3D Spatial Surround
                      </p>
                      <p className="text-[10px] text-tx-muted">Haas stereo crossfeed stage</p>
                    </div>
                    <Switch
                      checked={effects.spatial3DEnabled}
                      disabled={!enabled}
                      onCheckedChange={(v) => updateEffects({ spatial3DEnabled: v })}
                      aria-label="3D Spatial Surround"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2">
                    <div>
                      <p className="text-xs font-semibold text-indigo-100 flex items-center gap-1.5">
                        <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                        Volume Normalization
                      </p>
                      <p className="text-[10px] text-tx-muted">Dynamic broadcast limiter</p>
                    </div>
                    <Switch
                      checked={effects.volumeNormalization}
                      disabled={!enabled}
                      onCheckedChange={(v) => updateEffects({ volumeNormalization: v })}
                      aria-label="Volume Normalization"
                    />
                  </div>
                </div>

                {/* Source-Honest Audio Quality Selector */}
                <div className="rounded-2xl border border-indigo-500/20 bg-[#070b1a]/85 p-3.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-100">Stream Quality</span>
                    <span className={cn("text-[10px] font-mono px-2 py-0.5 rounded-full border", detectedSourceQuality.colorClass)}>
                      {detectedSourceQuality.badge} • {detectedSourceQuality.codec}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["auto", "high", "standard"] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateEffects({ preferredQuality: q })}
                        className={cn(
                          "rounded-lg border px-2 py-1 text-[11px] font-medium capitalize transition",
                          effects.preferredQuality === q
                            ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                            : "border-white/10 bg-black/30 text-tx-muted hover:text-tx-primary"
                        )}
                      >
                        {q === "auto" ? "Source" : q}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-tx-muted">
                    {detectedSourceQuality.isLossless
                      ? "Source file supports lossless PCM/FLAC playback."
                      : `Source stream is ${detectedSourceQuality.bitrateEstimate} (${detectedSourceQuality.codec}).`}
                  </p>
                </div>
              </div>

              {/* Preamp & Safe Headroom Stage */}
              <div className="rounded-2xl border border-cyan-500/20 bg-[#060818]/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-cyan-400" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
                      Master Preamp & Headroom Safeguard
                    </span>
                    <span className="text-[11px] font-mono font-bold text-cyan-300 ml-1">
                      {preamp >= 0 ? `+${preamp.toFixed(1)}` : preamp.toFixed(1)} dB
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      {isHeadroomAtRisk ? (
                        <span className="flex items-center gap-1 text-indigo-300">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>Preamp reduction recommended</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Safe dynamic headroom</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreampGain(0)}
                      disabled={preamp === 0 || !enabled}
                      className="text-xs text-cyan-300/60 hover:text-cyan-200 transition disabled:opacity-30"
                    >
                      Reset 0 dB
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-[11px] font-mono text-tx-muted">-12 dB</span>
                  <input
                    type="range"
                    id="audiolab-preamp-slider"
                    min={MIN_PREAMP_GAIN}
                    max={MAX_PREAMP_GAIN}
                    step={0.5}
                    value={preamp}
                    disabled={!enabled}
                    onChange={(e) => setPreampGain(parseFloat(e.target.value))}
                    aria-label="Master Preamp Gain Slider"
                    aria-valuenow={preamp}
                    aria-valuemin={MIN_PREAMP_GAIN}
                    aria-valuemax={MAX_PREAMP_GAIN}
                    className="w-full accent-cyan-400 cursor-pointer h-2 rounded-lg bg-cyan-950/60 disabled:opacity-40"
                  />
                  <span className="text-[11px] font-mono text-tx-muted">+12 dB</span>
                </div>
              </div>

              {/* 10-Band or 20-Band Equalizer Sliders Strip */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-cyan-200/80">
                    {effects.eqMode === "20-band"
                      ? "20-Band Mastering Equalizer Channels"
                      : "10-Band Equalizer Frequency Channels"}
                  </label>
                  <span className="text-[11px] text-tx-muted">
                    Double-click slider or click reset icon to zero band
                  </span>
                </div>

                {effects.eqMode === "20-band" ? (
                  <div className="grid grid-cols-4 sm:grid-cols-10 lg:grid-cols-20 gap-1">
                    {AUDIO_LAB_20_FREQUENCIES.map((freq, index) => (
                      <BandSlider
                        key={freq}
                        frequency={freq}
                        index={index}
                        gain={bands20[index] ?? 0}
                        disabled={!enabled}
                        compact={true}
                        onChange={setBand20Gain}
                        onReset={resetBand20}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
                    {AUDIO_LAB_FREQUENCIES.map((freq, index) => (
                      <BandSlider
                        key={freq}
                        frequency={freq}
                        index={index}
                        gain={bands[index]}
                        disabled={!enabled}
                        onChange={setBandGain}
                        onReset={resetBand}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Presets Grid */}
              <PresetSelector
                currentPreset={currentPresetKey}
                onSelect={selectPreset}
                disabled={!enabled}
              />

              {/* Custom Sound Profiles Section */}
              <div className="pt-2 border-t border-cyan-500/15">
                <ProfileManager
                  profiles={profiles}
                  activeProfileId={activeProfileId}
                  isAuthenticated={isAuthenticated}
                  isSyncing={isSyncing}
                  disabled={!enabled}
                  onSaveProfile={saveProfile}
                  onRenameProfile={renameProfile}
                  onDeleteProfile={deleteProfile}
                  onSelectProfile={selectProfile}
                />
              </div>

              {/* Footer Information */}
              <div className="pt-3 border-t border-cyan-500/15 flex flex-wrap items-center justify-between text-[11px] text-cyan-300/50">
                <div className="flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5 text-cyan-400" />
                  <span>
                    Realtime Web Audio DSP • {effects.eqMode === "20-band" ? "20-Band" : "10-Band"} Biquad Graph • Master Volume ({masterVolume}%)
                  </span>
                </div>
                <div className="text-tx-muted">WorldX Audio Technologies</div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
