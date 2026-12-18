"use client";

import {
  ChevronDown,
  Music2,
  Film,
  Mic2,
  Waves,
  Sliders,
  Maximize2,
  Minimize2,
  X,
  Palette,
} from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { getGenuineAudioQuality } from "@/lib/audio-quality";

export type PlayerViewMode = "audio" | "video" | "lyrics" | "visualizer";
export type FullscreenPanel = "none" | "queue" | "sleep" | "shortcuts" | "details" | "settings";

type TopBarProps = {
  onClose: () => void;
  viewMode: PlayerViewMode;
  onViewModeChange: (mode: PlayerViewMode) => void;
  canVideo: boolean;
  hasLyrics: boolean;
  song?: Song | null;
  playbackStatus: string;
  isCinemaMode: boolean;
  onToggleCinema: () => void;
  onOpenSettings: () => void;
  onOpenCustomization?: () => void;
  isNativeFullscreen: boolean;
  onToggleNativeFullscreen: () => void;
};

export function TopBar({
  onClose,
  viewMode,
  onViewModeChange,
  canVideo,
  hasLyrics,
  song,
  playbackStatus,
  isCinemaMode,
  onToggleCinema,
  onOpenSettings,
  onOpenCustomization,
  isNativeFullscreen,
  onToggleNativeFullscreen,
}: TopBarProps) {
  const quality = song ? getGenuineAudioQuality(song.audio, song) : null;

  return (
    <header className="relative z-30 shrink-0 border-b border-cyan-500/10 bg-[#0b1224]/80 backdrop-blur-2xl">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
      {/* Left Section: Back Button & TuneX Futuristic Branding */}
      <div className="flex min-w-0 items-center gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit fullscreen player (Esc)"
              className="grid size-10 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/80 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.1)]"
            >
              <ChevronDown className="size-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Collapse / Back (Esc)</TooltipContent>
        </Tooltip>

        {/* Branding & Status */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-gradient-to-r from-cyan-950/40 via-black to-indigo-950/40 px-2.5 py-1 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
            <div className="relative size-5 shrink-0 flex items-center justify-center">
              <Logo
                variant="icon"
                size={18}
                glow
                alt="TuneX Logo"
              />
            </div>
            <span className="text-xs font-black tracking-widest text-tx-primary">
              TUNEX
            </span>
            <span className="text-[9px] font-mono font-bold text-cyan-400 bg-cyan-500/15 px-1 rounded">
              2.0
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 pl-1 border-l border-cyan-500/15">
            <span className="text-[11px] font-medium text-cyan-200/60 truncate max-w-[200px]">
              {playbackStatus}
            </span>
            {quality && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.2 text-[9px] font-black uppercase tracking-wider border",
                  quality.colorClass
                )}
              >
                {quality.badge}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center Section: Media Mode Switcher (Desktop & Tablet) */}
      <nav
        role="tablist"
        aria-label="Media presentation mode"
        className="hidden sm:flex items-center gap-1 rounded-2xl border border-cyan-500/20 bg-black/45 p-1 backdrop-blur-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "audio"}
          onClick={() => onViewModeChange("audio")}
          className={cn(
            "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
            viewMode === "audio"
              ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.24)]"
              : "text-cyan-200/55 hover:text-tx-hover"
          )}
        >
          <Music2 className="size-3.5" />
          <span>Audio</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "video"}
          disabled={!canVideo}
          title={canVideo ? "Switch to Video Mode" : "No music video available for this track"}
          onClick={() => canVideo && onViewModeChange("video")}
          className={cn(
            "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
            !canVideo && "opacity-40 cursor-not-allowed",
            viewMode === "video"
              ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.24)]"
              : "text-cyan-200/55 hover:text-tx-hover"
          )}
        >
          <Film className="size-3.5" />
          <span>Video</span>
          {canVideo && (
            <span className="size-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.85)]" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "lyrics"}
          onClick={() => onViewModeChange("lyrics")}
          className={cn(
            "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
            viewMode === "lyrics"
              ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.24)]"
              : "text-cyan-200/55 hover:text-tx-hover"
          )}
        >
          <Mic2 className="size-3.5" />
          <span>Lyrics</span>
          {hasLyrics && (
            <span className="size-1.5 rounded-full bg-indigo-400 shadow-[0_0_6px_rgba(99,102,241,0.85)]" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "visualizer"}
          onClick={() => onViewModeChange("visualizer")}
          className={cn(
            "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
            viewMode === "visualizer"
              ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.24)]"
              : "text-cyan-200/55 hover:text-tx-hover"
          )}
        >
          <Waves className="size-3.5" />
          <span>Visualizer</span>
        </button>
      </nav>

      {/* Right Section: Actions & Utilities */}
      <div className="flex items-center gap-2">
        {/* Cinema Mode Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onToggleCinema}
              aria-label={isCinemaMode ? "Exit cinema mode (C)" : "Enter cinema mode (C)"}
              className={cn(
                "grid size-10 place-items-center rounded-2xl border transition",
                isCinemaMode
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                  : "border-cyan-500/20 bg-cyan-950/20 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover"
              )}
            >
              <Maximize2 className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {isCinemaMode ? "Exit Cinema (C)" : "Cinema Mode (C)"}
          </TooltipContent>
        </Tooltip>

        {/* Audio Settings Drawer */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Audio settings and EQ (S)"
              className="grid size-10 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover transition"
            >
              <Sliders className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Audio Settings (S)</TooltipContent>
        </Tooltip>

        {/* Dynamic Scenes & Customization */}
        {onOpenCustomization && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onOpenCustomization}
                aria-label="Listening scenes and player customization"
                className="grid size-10 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover transition"
              >
                <Palette className="size-4 text-cyan-300" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Scenes & Style</TooltipContent>
          </Tooltip>
        )}

        {/* Native Browser Fullscreen */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onToggleNativeFullscreen}
              aria-label={isNativeFullscreen ? "Exit native fullscreen (F)" : "Native browser fullscreen (F)"}
              className={cn(
                "hidden sm:grid size-10 place-items-center rounded-2xl border transition",
                isNativeFullscreen
                  ? "border-indigo-400/50 bg-indigo-500/20 text-indigo-300"
                  : "border-cyan-500/20 bg-cyan-950/20 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover"
              )}
            >
              {isNativeFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {isNativeFullscreen ? "Exit Fullscreen (F)" : "Browser Fullscreen (F)"}
          </TooltipContent>
        </Tooltip>

        {/* Close Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close fullscreen player"
              className="grid size-10 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-950/20 text-cyan-200/70 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300 transition"
            >
              <X className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Close (Esc)</TooltipContent>
        </Tooltip>
      </div>
      </div>

      {/* Mobile Mode Switcher Row (< sm) */}
      <nav
        role="tablist"
        aria-label="Mobile presentation mode"
        className="flex sm:hidden items-center justify-around gap-1 border-t border-cyan-500/10 bg-black/40 px-3 py-1.5"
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
                "flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition",
                disabled && "opacity-40 cursor-not-allowed",
                active
                  ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/30 text-tx-primary border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                  : "text-cyan-200/55 hover:text-tx-hover"
              )}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
              {tab.dot && <span className="size-1.5 rounded-full bg-cyan-400" />}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

export default TopBar;
