"use client";

import {
  Sparkles,
  Palette,
  Sliders,
  Maximize2,
  Check,
  RotateCcw,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  useFullscreenPreferences,
  type ListeningScene,
  type AmbientGlowIntensity,
  type ArtworkSize,
} from "@/lib/player/fullscreenPreferences";

export function PlayerCustomizationPanel() {
  const {
    scene,
    setScene,
    glowIntensity,
    setGlowIntensity,
    artworkSize,
    setArtworkSize,
    showCenterVisualizer,
    setShowCenterVisualizer,
    precisionToolsEnabled,
    setPrecisionToolsEnabled,
    reducedMotionOverride,
    setReducedMotionOverride,
    resetPreferences,
  } = useFullscreenPreferences();

  const scenes: Array<{
    id: ListeningScene;
    name: string;
    description: string;
    badge: string;
    gradient: string;
  }> = [
    {
      id: "aurora",
      name: "Aurora",
      description: "Flowing cyan and violet undulating gradients",
      badge: "DYNAMIC",
      gradient: "from-cyan-500/30 via-violet-500/30 to-fuchsia-500/30",
    },
    {
      id: "deep_space",
      name: "Deep Space",
      description: "Subtle twinkling stars and distant nebula dust",
      badge: "COSMIC",
      gradient: "from-blue-600/30 via-indigo-600/30 to-purple-800/30",
    },
    {
      id: "midnight",
      name: "Midnight",
      description: "Ultra-dark obsidian focus, zero visual distraction",
      badge: "MINIMAL",
      gradient: "from-black via-zinc-950 to-neutral-900",
    },
    {
      id: "pulse",
      name: "Pulse",
      description: "Audio-reactive spectrum reacting to real bass beats",
      badge: "AUDIO REACTIVE",
      gradient: "from-cyan-400/30 via-blue-500/30 to-magenta-500/30",
    },
    {
      id: "cinema",
      name: "Cinema",
      description: "Warm theater backdrop highlighting large album artwork",
      badge: "SHOWCASE",
      gradient: "from-indigo-900/30 via-purple-900/30 to-rose-950/30",
    },
  ];

  const glowLevels: Array<{ id: AmbientGlowIntensity; label: string }> = [
    { id: "off", label: "Off" },
    { id: "subtle", label: "Subtle (35%)" },
    { id: "medium", label: "Medium (75%)" },
    { id: "vibrant", label: "Vibrant (130%)" },
  ];

  const artSizes: Array<{ id: ArtworkSize; label: string; desc: string }> = [
    { id: "compact", label: "Compact", desc: "Smaller art, more room for controls" },
    { id: "balanced", label: "Balanced", desc: "Classic fullscreen proportion" },
    { id: "cinema", label: "Expanded", desc: "Maximized artwork showcase" },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-black/40 backdrop-blur-2xl p-4 space-y-5">
      {/* 1. Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/15 pb-3">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-300">
            <Palette className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-wider uppercase text-tx-heading flex items-center gap-1.5">
              Player Customization
              <span className="text-[9px] font-mono font-bold text-cyan-400 bg-cyan-500/15 px-1.5 py-0.2 rounded">
                STUDIO
              </span>
            </h3>
            <p className="text-[10px] text-cyan-200/60">
              Customize listening scenes, ambient aura, and workspace layout
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetPreferences();
            toast.info("Reset player customization to defaults");
          }}
          className="flex items-center gap-1 text-[10px] text-cyan-200/50 hover:text-tx-hover transition"
          title="Reset to defaults"
        >
          <RotateCcw className="size-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* 2. Dynamic Listening Scene Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <Sparkles className="size-3.5" /> Dynamic Listening Scenes
          </h4>
          <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">
            Active: {scene.replace("_", " ")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {scenes.map((s) => {
            const isSelected = scene === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScene(s.id);
                  toast.success(`Switched to ${s.name} Scene`, {
                    description: s.description,
                  });
                }}
                className={cn(
                  "flex items-center justify-between p-3 rounded-2xl border text-left transition relative overflow-hidden group",
                  isSelected
                    ? "border-cyan-400/60 bg-cyan-950/30 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    : "border-cyan-500/15 bg-black/40 hover:border-cyan-400/30 hover:bg-cyan-950/20"
                )}
              >
                {/* Gradient background preview */}
                <div
                  className={cn(
                    "absolute inset-0 opacity-20 pointer-events-none bg-gradient-to-r",
                    s.gradient
                  )}
                />

                <div className="relative z-10 min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-tx-primary tracking-wide">
                      {s.name}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-cyan-300 bg-cyan-500/20 px-1.5 py-0.2 rounded">
                      {s.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-cyan-200/60 mt-0.5">
                    {s.description}
                  </p>
                </div>

                <div
                  className={cn(
                    "relative z-10 size-6 rounded-full border grid place-items-center shrink-0 transition",
                    isSelected
                      ? "border-cyan-400 bg-cyan-400 text-black shadow-[0_0_10px_rgba(6,182,212,0.8)]"
                      : "border-cyan-500/30 text-transparent"
                  )}
                >
                  <Check className="size-3.5 stroke-[3]" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Ambient Glow Intensity */}
      <div className="space-y-2 rounded-2xl border border-cyan-500/15 bg-black/40 p-3.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
          <Layers className="size-3.5" /> Ambient Aura Intensity
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
          {glowLevels.map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setGlowIntensity(lvl.id)}
              className={cn(
                "py-2 px-2.5 rounded-xl border text-[11px] font-semibold text-center transition",
                glowIntensity === lvl.id
                  ? "border-cyan-400/60 bg-cyan-500/25 text-tx-primary shadow-[0_0_10px_rgba(6,182,212,0.25)]"
                  : "border-cyan-500/15 bg-black/30 text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              {lvl.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Artwork Size Selection */}
      <div className="space-y-2 rounded-2xl border border-cyan-500/15 bg-black/40 p-3.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
          <Maximize2 className="size-3.5" /> Artwork Presentation
        </h4>
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {artSizes.map((sz) => (
            <button
              key={sz.id}
              type="button"
              onClick={() => setArtworkSize(sz.id)}
              className={cn(
                "p-2 rounded-xl border text-center transition",
                artworkSize === sz.id
                  ? "border-cyan-400/60 bg-cyan-500/25 text-tx-primary shadow-[0_0_10px_rgba(6,182,212,0.25)]"
                  : "border-cyan-500/15 bg-black/30 text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              <p className="text-xs font-semibold">{sz.label}</p>
              <p className="text-[9px] text-cyan-200/50 mt-0.5">{sz.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Feature Toggles: Center Visualizer & Precision Tools */}
      <div className="space-y-2.5 rounded-2xl border border-cyan-500/15 bg-black/40 p-3.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
          <Sliders className="size-3.5" /> Workspace Toggles
        </h4>

        {/* Center Visualizer Toggle */}
        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-xs font-semibold text-tx-primary">Center Deck Audio Visualizer</p>
            <p className="text-[10px] text-cyan-200/60">Display real-time audio spectrum bars above timeline</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCenterVisualizer(!showCenterVisualizer)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors border",
              showCenterVisualizer
                ? "bg-cyan-500 border-cyan-400"
                : "bg-white/10 border-white/20"
            )}
          >
            <span
              className={cn(
                "inline-block size-4 transform rounded-full bg-white transition-transform translate-y-0.5",
                showCenterVisualizer ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>

        {/* Precision Playback Tools Toggle */}
        <div className="flex items-center justify-between py-1 border-t border-cyan-500/10">
          <div>
            <p className="text-xs font-semibold text-tx-primary">Precision Playback Deck</p>
            <p className="text-[10px] text-cyan-200/60">Enable A/B looping and precision skip intervals</p>
          </div>
          <button
            type="button"
            onClick={() => setPrecisionToolsEnabled(!precisionToolsEnabled)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors border",
              precisionToolsEnabled
                ? "bg-cyan-500 border-cyan-400"
                : "bg-white/10 border-white/20"
            )}
          >
            <span
              className={cn(
                "inline-block size-4 transform rounded-full bg-white transition-transform translate-y-0.5",
                precisionToolsEnabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>

        {/* Reduced Motion Toggle */}
        <div className="flex items-center justify-between py-1 border-t border-cyan-500/10">
          <div>
            <p className="text-xs font-semibold text-tx-primary">Comfort Mode (Reduced Motion)</p>
            <p className="text-[10px] text-cyan-200/60">Minimize canvas particles and fluid transitions</p>
          </div>
          <button
            type="button"
            onClick={() => setReducedMotionOverride(reducedMotionOverride ? null : true)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors border",
              reducedMotionOverride
                ? "bg-violet-500 border-violet-400"
                : "bg-white/10 border-white/20"
            )}
          >
            <span
              className={cn(
                "inline-block size-4 transform rounded-full bg-white transition-transform translate-y-0.5",
                reducedMotionOverride ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

export default PlayerCustomizationPanel;
