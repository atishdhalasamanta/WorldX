"use client";

import React, { useCallback } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AUDIO_LAB_BAND_LABELS,
  AudioLabFrequency,
  formatFrequencyLabel,
  MIN_EQ_GAIN,
  MAX_EQ_GAIN,
} from "@/types/audio-lab";

interface BandSliderProps {
  frequency: number;
  index: number;
  gain: number;
  disabled?: boolean;
  compact?: boolean;
  onChange: (index: number, gain: number) => void;
  onReset: (index: number) => void;
}

export function BandSlider({
  frequency,
  index,
  gain,
  disabled = false,
  compact = false,
  onChange,
  onReset,
}: BandSliderProps) {
  const meta = AUDIO_LAB_BAND_LABELS[frequency as AudioLabFrequency] || {
    label: `${formatFrequencyLabel(frequency)} Hz`,
    tag: frequency < 120 ? "Bass" : frequency < 1000 ? "Low-Mid" : frequency < 4000 ? "Mid" : "High",
  };

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(index, parseFloat(e.target.value));
    },
    [index, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      let delta = 0;
      if (e.key === "ArrowUp") delta = 0.5;
      else if (e.key === "ArrowDown") delta = -0.5;
      else if (e.key === "PageUp") delta = 2;
      else if (e.key === "PageDown") delta = -2;
      else if (e.key === "Home") {
        e.preventDefault();
        onReset(index);
        return;
      }

      if (delta !== 0) {
        e.preventDefault();
        const next = Math.max(MIN_EQ_GAIN, Math.min(MAX_EQ_GAIN, gain + delta));
        onChange(index, Math.round(next * 10) / 10);
      }
    },
    [gain, index, onChange, onReset]
  );

  const isBoost = gain > 0;
  const isCut = gain < 0;
  const isZero = Math.abs(gain) < 0.1;

  // Percentage from -12 (0%) to +12 (100%)
  const percentage = ((gain - MIN_EQ_GAIN) / (MAX_EQ_GAIN - MIN_EQ_GAIN)) * 100;

  return (
    <div
      className={cn(
        "group relative flex flex-col items-center justify-between rounded-xl p-2 transition",
        "border border-cyan-500/10 bg-[#070916]/70 hover:border-cyan-500/30 hover:bg-[#0c0e24]/80",
        disabled && "opacity-50 pointer-events-none"
      )}
    >
      {/* Top Gain Readout */}
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "text-[11px] font-mono font-semibold tracking-tight tabular-nums transition",
            isZero && "text-tx-muted",
            isBoost && "text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]",
            isCut && "text-pink-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]"
          )}
        >
          {isBoost ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
          <span className="text-[9px] text-tx-muted ml-0.5">dB</span>
        </span>
      </div>

      {/* Vertical Slider Track Container */}
      <div className="relative my-2 flex h-36 sm:h-44 w-8 items-center justify-center">
        {/* Zero dB Center Notch */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 bg-white/20 z-0 pointer-events-none"
        />

        {/* Vertical Track Background */}
        <div
          aria-hidden="true"
          className="relative h-full w-2 rounded-full bg-[#03040c] border border-cyan-500/15 overflow-hidden"
        >
          {/* Active fill from center */}
          {isBoost && (
            <div
              className="absolute left-0 right-0 bottom-1/2 bg-gradient-to-t from-cyan-500 to-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.8)]"
              style={{ height: `${(gain / MAX_EQ_GAIN) * 50}%` }}
            />
          )}
          {isCut && (
            <div
              className="absolute left-0 right-0 top-1/2 bg-gradient-to-b from-purple-500 to-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.8)]"
              style={{ height: `${(Math.abs(gain) / Math.abs(MIN_EQ_GAIN)) * 50}%` }}
            />
          )}
        </div>

        {/* Standard Accessible Vertical Input */}
        <input
          type="range"
          id={`audiolab-band-${frequency}`}
          min={MIN_EQ_GAIN}
          max={MAX_EQ_GAIN}
          step={0.5}
          value={gain}
          disabled={disabled}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onDoubleClick={() => onReset(index)}
          aria-label={`${meta.label} (${meta.tag}) Equalizer Slider`}
          aria-valuenow={gain}
          aria-valuemin={MIN_EQ_GAIN}
          aria-valuemax={MAX_EQ_GAIN}
          aria-valuetext={`${gain > 0 ? "+" : ""}${gain.toFixed(1)} dB`}
          className={cn(
            "absolute h-36 sm:h-44 w-8 opacity-0 cursor-pointer z-10",
            "[writing-mode:vertical-lr] [direction:rtl]"
          )}
        />

        {/* Custom Thumb Visual Following Position */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-1/2 h-4 w-6 -translate-x-1/2 -translate-y-1/2 rounded-md",
            "border border-white/60 shadow-[0_2px_8px_rgba(0,0,0,0.8)] transition-transform duration-75",
            isZero && "bg-slate-300 text-black",
            isBoost && "bg-gradient-to-r from-cyan-400 to-blue-400 border-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.8)]",
            isCut && "bg-gradient-to-r from-purple-400 to-pink-400 border-pink-200 shadow-[0_0_12px_rgba(236,72,153,0.8)]"
          )}
          style={{ bottom: `calc(${percentage}% - 2px)` }}
        >
          <div className="h-full w-full flex items-center justify-center">
            <div className="h-0.5 w-3 bg-black/60 rounded" />
          </div>
        </div>
      </div>

      {/* Bottom Labels */}
      <div className="flex flex-col items-center text-center">
        <button
          type="button"
          onClick={() => onReset(index)}
          title={`Reset ${meta.label} to 0 dB`}
          disabled={isZero || disabled}
          aria-label={`Reset ${meta.label} to 0 dB`}
          className={cn(
            "mb-1 flex h-4 w-4 items-center justify-center rounded text-tx-muted hover:text-tx-hover transition",
            isZero && "invisible"
          )}
        >
          <RotateCcw className="h-2.5 w-2.5" />
        </button>

        <span className="text-[11px] font-bold text-tx-primary tracking-tight">
          {formatFrequencyLabel(frequency)}
        </span>
        {!compact && (
          <span className="text-[9px] text-cyan-300/60 font-medium whitespace-nowrap">
            {meta.tag}
          </span>
        )}
      </div>
    </div>
  );
}
