"use client";

import React from "react";
import {
  Sliders,
  Volume2,
  Sparkles,
  Music,
  Zap,
  Waves,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AudioLabPresetKey } from "@/types/audio-lab";
import { AUDIO_LAB_PRESETS } from "@/lib/audio-lab/presets";

interface PresetSelectorProps {
  currentPreset: AudioLabPresetKey;
  onSelect: (preset: AudioLabPresetKey) => void;
  disabled?: boolean;
}

const PRESET_ICONS: Record<AudioLabPresetKey, React.ComponentType<{ className?: string }>> = {
  balanced: Sliders,
  bass_boost: Volume2,
  vocal_clarity: Sparkles,
  acoustic: Music,
  electronic: Zap,
  classical: Waves,
  custom: SlidersHorizontal,
};

export function PresetSelector({
  currentPreset,
  onSelect,
  disabled = false,
}: PresetSelectorProps) {
  const presetKeys = Object.keys(AUDIO_LAB_PRESETS) as AudioLabPresetKey[];
  const activePreset = AUDIO_LAB_PRESETS[currentPreset];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-cyan-200/80">
          DSP Sound Presets
        </label>
        <span className="text-[11px] font-mono text-cyan-400">
          Active: <strong className="font-semibold text-tx-metadata">{activePreset?.name || "Custom"}</strong>
        </span>
      </div>

      {/* Preset Buttons Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
        {presetKeys.map((key) => {
          const preset = AUDIO_LAB_PRESETS[key];
          const Icon = PRESET_ICONS[key];
          const isSelected = currentPreset === key;

          return (
            <button
              key={key}
              id={`preset-btn-${key}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(key)}
              className={cn(
                "group relative flex flex-col items-center justify-center rounded-xl p-2.5 text-center transition border",
                isSelected
                  ? "border-cyan-400 bg-gradient-to-b from-cyan-500/25 via-purple-600/20 to-black/60 text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.35)] ring-1 ring-cyan-400/40"
                  : "border-cyan-500/15 bg-[#070916]/80 text-cyan-200/70 hover:border-cyan-500/30 hover:bg-[#0f1226] hover:text-tx-hover",
                disabled && "opacity-50 pointer-events-none"
              )}
            >
              {isSelected && (
                <div className="absolute top-1.5 right-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-cyan-400 text-black">
                  <Check className="h-2 w-2 stroke-[3]" />
                </div>
              )}
              <Icon
                className={cn(
                  "h-4 w-4 mb-1.5 transition",
                  isSelected
                    ? "text-cyan-300 scale-110 drop-shadow-[0_0_6px_rgba(6,182,212,0.8)]"
                    : "text-cyan-400/60 group-hover:text-cyan-300"
                )}
              />
              <span className="text-xs font-semibold tracking-tight">{preset.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Preset Acoustic Description */}
      <div className="rounded-xl border border-cyan-500/15 bg-[#050714]/80 px-3.5 py-2 text-xs text-cyan-200/75 leading-relaxed flex items-center justify-between">
        <span>{activePreset?.description}</span>
      </div>
    </div>
  );
}
