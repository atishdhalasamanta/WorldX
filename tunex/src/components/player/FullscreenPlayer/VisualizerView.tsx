"use client";

import { useState, type RefObject } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { Waves, Activity, Zap } from "lucide-react";

import { AudioVisualizer, type VisualizerStyle } from "@/components/player/AudioVisualizer";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";

const STYLE_OPTIONS: { value: VisualizerStyle; label: string; desc: string }[] = [
  { value: "bars", label: "Neon Bars", desc: "Discrete frequency spectrum analyzer" },
  { value: "waveform", label: "Waveform", desc: "Real-time oscilloscope wave line" },
  { value: "circular", label: "Circular", desc: "Radial 360-degree audio ring" },
  { value: "aurora", label: "Aurora", desc: "Gradient fluid wave atmosphere" },
  { value: "minimal", label: "Minimal", desc: "Streamlined modern audio pulse" },
];

type VisualizerViewProps = {
  song: Song;
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  onSeek?: (time: number) => void;
  analyser?: RefObject<AnalyserNode | null>;
};

export function VisualizerView({
  song,
  audioRef,
  isPlaying,
  analyser,
}: VisualizerViewProps) {
  const storeStyle = usePlayerStore((s) => s.visualizerStyle);
  const setStoreStyle = usePlayerStore((s) => s.setVisualizerStyle);

  const [frequencyStats, setFrequencyStats] = useState({
    bass: 0,
    mid: 0,
    treble: 0,
  });

  const style: VisualizerStyle =
    storeStyle === "waveform" ||
    storeStyle === "circular" ||
    storeStyle === "aurora" ||
    storeStyle === "minimal"
      ? storeStyle
      : "bars";

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6 scrollbar-hidden select-none">
      {/* Visualizer Stage Container */}
      <div className="relative mx-auto flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-b from-[#111A32]/90 via-[#17152e]/95 to-[#090b18]/98 shadow-[0_25px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(6,182,212,0.15)]">
        {/* Subtle Background Album Glow */}
        {song.image ? (
          <SafeImage
            src={song.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 500px"
            className="object-cover opacity-15 blur-2xl"
          />
        ) : null}

        {/* Ambient Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-gradient from-transparent via-black/50 to-black/85"
        />

        {/* Live Audio Visualizer Canvas */}
        <div className="relative z-10 flex h-full w-full items-center justify-center p-6">
          <AudioVisualizer
            audioRef={audioRef}
            analyser={analyser}
            isPlaying={isPlaying}
            isActive
            style={style}
            color="#06b6d4"
            barCount={style === "bars" ? 64 : 48}
            height={200}
            onFrequencyStats={(stats) => {
              if (isPlaying) setFrequencyStats(stats);
            }}
            className="w-full"
          />
        </div>
      </div>

      {/* Style Switcher */}
      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-200/70 flex items-center gap-1.5">
            <Activity className="size-3.5 text-cyan-400" />
            Visualizer Style
          </span>
          <span className="text-[10px] font-mono text-cyan-300/40 uppercase">
            Web Audio API 60FPS
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {STYLE_OPTIONS.map((opt) => {
            const active = style === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStoreStyle(opt.value)}
                className={cn(
                  "flex flex-col items-start rounded-2xl border p-3 text-left transition backdrop-blur-xl",
                  active
                    ? "border-cyan-400/60 bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                    : "border-cyan-500/10 bg-black/40 text-cyan-200/60 hover:border-cyan-500/30 hover:text-tx-hover"
                )}
              >
                <span className="text-xs font-bold text-tx-primary">
                  {opt.label}
                </span>
                <span className="mt-0.5 text-[10px] text-cyan-300/50 line-clamp-1">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-time Frequency Spectrum Meters */}
      <div className="mt-6 rounded-2xl border border-cyan-500/15 bg-black/40 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-100 flex items-center gap-1.5">
            <Zap className="size-3.5 text-cyan-400" />
            Real-Time Spectrum Telemetry
          </span>
          <span className="text-[10px] font-mono text-cyan-300/50">
            {isPlaying ? "Live Analysis" : "Idle"}
          </span>
        </div>

        <div className="space-y-2.5">
          {/* Bass Meter */}
          <div>
            <div className="flex justify-between text-xs font-mono text-cyan-200/70 mb-1">
              <span>Bass (20 - 250 Hz)</span>
              <span className="text-cyan-400">{isPlaying ? frequencyStats.bass : 0}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-cyan-950/60 overflow-hidden border border-cyan-500/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-100 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                style={{ width: `${isPlaying ? frequencyStats.bass : 0}%` }}
              />
            </div>
          </div>

          {/* Mid-range Meter */}
          <div>
            <div className="flex justify-between text-xs font-mono text-cyan-200/70 mb-1">
              <span>Mid-range (250 - 2.5k Hz)</span>
              <span className="text-violet-400">{isPlaying ? frequencyStats.mid : 0}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-cyan-950/60 overflow-hidden border border-cyan-500/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-100 shadow-[0_0_10px_rgba(139,92,246,0.5)]"
                style={{ width: `${isPlaying ? frequencyStats.mid : 0}%` }}
              />
            </div>
          </div>

          {/* Treble Meter */}
          <div>
            <div className="flex justify-between text-xs font-mono text-cyan-200/70 mb-1">
              <span>Treble (2.5k - 16k Hz)</span>
              <span className="text-magenta-400">{isPlaying ? frequencyStats.treble : 0}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-cyan-950/60 overflow-hidden border border-cyan-500/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-magenta-500 transition-all duration-100 shadow-[0_0_10px_rgba(236,72,153,0.5)]"
                style={{ width: `${isPlaying ? frequencyStats.treble : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sonic Canvas Launch Banner */}
      <div className="mt-6 rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-cyan-500/15 via-blue-500/15 to-violet-500/15 p-4 flex items-center justify-between shadow-[0_0_25px_rgba(6,182,212,0.15)]">
        <div>
          <h4 className="text-xs font-bold text-tx-heading flex items-center gap-1.5">
            <Waves className="size-4 text-cyan-400 animate-pulse" />
            Sonic Canvas 2.0 Engine
          </h4>
          <p className="text-[11px] text-cyan-200/60 mt-0.5">
            Immersive GPU 3D reactive particle visualizer
          </p>
        </div>

        <button
          type="button"
          onClick={() => usePlayerStore.getState().openSonicCanvas()}
          className="rounded-xl border border-cyan-400/50 bg-gradient-to-r from-cyan-500 to-violet-500 px-3.5 py-1.5 text-xs font-bold text-tx-active shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:scale-105 active:scale-95 transition"
        >
          Launch Canvas
        </button>
      </div>
    </div>
  );
}

export default VisualizerView;
