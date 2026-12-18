"use client";

import React from "react";
import {
  X,
  Sparkles,
  Sliders,
  RotateCcw,
  Waves,
  Flame,
  Radio,
  Disc,
  Eye,
  Check,
} from "lucide-react";
import type {
  SonicCanvasMode,
  SonicCanvasSettings,
  SonicCanvasPreset,
  GlowIntensity,
  MotionSpeed,
} from "./types";
import { PRESETS } from "./types";

interface SonicCanvasSettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SonicCanvasSettings;
  onUpdateSettings: (newSettings: Partial<SonicCanvasSettings>) => void;
  onSelectPreset: (preset: SonicCanvasPreset) => void;
  onReset: () => void;
}

const MODES: {
  id: SonicCanvasMode;
  name: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}[] = [
  {
    id: "neon-pulse",
    name: "Neon Pulse",
    desc: "Audio spectrum bars with glowing peak-decay caps",
    icon: Waves,
    accentColor: "from-cyan-500 to-blue-600",
  },
  {
    id: "aurora",
    name: "Aurora",
    desc: "Flowing ambient multi-layered cosmic ribbon waves",
    icon: Flame,
    accentColor: "from-purple-500 to-pink-500",
  },
  {
    id: "cosmic-waves",
    name: "Cosmic Waves",
    desc: "Pulsing concentric shocks and orbiting stardust",
    icon: Radio,
    accentColor: "from-violet-500 to-cyan-500",
  },
  {
    id: "spectrum-ring",
    name: "Spectrum Ring",
    desc: "Circular sound spikes radiating around artwork",
    icon: Disc,
    accentColor: "from-fuchsia-500 to-cyan-400",
  },
  {
    id: "minimal-motion",
    name: "Minimal Motion",
    desc: "Gentle Lissajous breathing curves for calm focus",
    icon: Eye,
    accentColor: "from-indigo-400 to-purple-600",
  },
];

const GLOW_OPTIONS: { id: GlowIntensity; label: string }[] = [
  { id: "subtle", label: "Subtle" },
  { id: "balanced", label: "Balanced" },
  { id: "vibrant", label: "Vibrant" },
];

const SPEED_OPTIONS: { id: MotionSpeed; label: string }[] = [
  { id: "relaxed", label: "Relaxed" },
  { id: "normal", label: "Normal" },
  { id: "energetic", label: "Energetic" },
];

export function SonicCanvasSettingsPanel({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onSelectPreset,
  onReset,
}: SonicCanvasSettingsPanelProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Sonic Canvas Customization Settings"
      aria-modal="true"
      className="absolute right-3 top-16 z-50 w-80 sm:w-96 max-h-[calc(100vh-100px)] overflow-y-auto rounded-3xl border border-cyan-500/30 bg-[#070314]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl text-cyan-50 scrollbar-thin scrollbar-thumb-cyan-500/20"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-500/30 to-violet-500/30 border border-cyan-500/30">
            <Sliders className="size-4 text-cyan-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-wide text-tx-heading">Canvas Settings</h3>
            <p className="text-[10px] text-cyan-300/60 font-mono uppercase tracking-wider">
              TuneX Visualizer v2.4
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="rounded-xl p-1.5 text-cyan-300/70 hover:bg-cyan-500/10 hover:text-tx-hover transition"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-4 space-y-5">
        {/* Presets quick row */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-cyan-200/90 flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-violet-400" />
              Presets
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => {
              const isMatch = settings.mode === p.settings.mode;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p)}
                  className={`group flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    isMatch
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      : "border-cyan-500/15 bg-white/[0.02] text-cyan-300/70 hover:bg-white/[0.06] hover:text-tx-hover"
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  {isMatch && <Check className="size-3 text-cyan-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visualizer Modes */}
        <div>
          <label className="text-xs font-semibold text-cyan-200/90 block mb-2">
            Visualizer Mode
          </label>
          <div className="space-y-1.5">
            {MODES.map((m) => {
              const Icon = m.icon;
              const isActive = settings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSettings({ mode: m.id })}
                  className={`w-full flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                    isActive
                      ? "border-cyan-400/60 bg-gradient-to-r from-cyan-500/20 via-violet-500/15 to-transparent text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                      : "border-cyan-500/15 bg-black/30 text-cyan-200/70 hover:bg-white/[0.04] hover:text-tx-hover"
                  }`}
                >
                  <div
                    className={`grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${m.accentColor} text-tx-primary shadow-md`}
                  >
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{m.name}</span>
                      {isActive && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-cyan-500/30 text-cyan-300 border border-cyan-400/40">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[10px] text-cyan-300/60 mt-0.5">{m.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliders & Selection: Sensitivity, Glow, Speed */}
        <div className="space-y-4 pt-2 border-t border-cyan-500/15">
          {/* Reactivity Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-cyan-200/80">Reactivity Sensitivity</span>
              <span className="font-mono text-cyan-400 font-bold">
                {Math.round(settings.sensitivity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.05"
              value={settings.sensitivity}
              onChange={(e) =>
                onUpdateSettings({ sensitivity: parseFloat(e.target.value) })
              }
              aria-label="Reactivity Sensitivity"
              className="w-full accent-cyan-400 bg-cyan-950/60 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Glow Intensity Selector */}
          <div>
            <span className="text-xs text-cyan-200/80 block mb-1.5">Background Glow</span>
            <div className="grid grid-cols-3 gap-1">
              {GLOW_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ glowIntensity: opt.id })}
                  className={`py-1 px-2 rounded-xl text-xs font-medium transition text-center ${
                    settings.glowIntensity === opt.id
                      ? "bg-cyan-500/25 border border-cyan-400/50 text-cyan-100"
                      : "bg-white/[0.02] border border-cyan-500/15 text-cyan-300/70 hover:bg-white/[0.04]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Motion Speed Selector */}
          <div>
            <span className="text-xs text-cyan-200/80 block mb-1.5">Motion Speed</span>
            <div className="grid grid-cols-3 gap-1">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ motionSpeed: opt.id })}
                  className={`py-1 px-2 rounded-xl text-xs font-medium transition text-center ${
                    settings.motionSpeed === opt.id
                      ? "bg-cyan-500/25 border border-cyan-400/50 text-cyan-100"
                      : "bg-white/[0.02] border border-cyan-500/15 text-cyan-300/70 hover:bg-white/[0.04]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Accessibility & Particles Toggles */}
        <div className="space-y-2 pt-2 border-t border-cyan-500/15">
          <label className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-cyan-500/15 hover:bg-white/[0.04] cursor-pointer">
            <span className="text-xs text-cyan-200/90 font-medium">Ambient Particle Stardust</span>
            <input
              type="checkbox"
              checked={settings.particlesEnabled}
              onChange={(e) => onUpdateSettings({ particlesEnabled: e.target.checked })}
              className="size-4 accent-cyan-400 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-cyan-500/15 hover:bg-white/[0.04] cursor-pointer">
            <div className="flex flex-col">
              <span className="text-xs text-cyan-200/90 font-medium">Reduce Motion</span>
              <span className="text-[10px] text-cyan-300/50">Accessibility: Calm visualizer</span>
            </div>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => onUpdateSettings({ reduceMotion: e.target.checked })}
              className="size-4 accent-cyan-400 rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-3 border-t border-cyan-500/15">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-cyan-400/70 hover:text-cyan-300 transition"
          >
            <RotateCcw className="size-3.5" />
            Reset Defaults
          </button>

          <span className="text-[9px] font-mono text-cyan-400/40 uppercase tracking-widest">
            WorldX Audio
          </span>
        </div>
      </div>
    </div>
  );
}
