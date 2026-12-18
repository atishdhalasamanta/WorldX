"use client";

import SafeImage from "@/components/ui/SafeImage";
import { Radio, Music2, Sparkles } from "lucide-react";
import type { Song } from "@/lib/playerStore";
import type { FloatingReaction } from "@/hooks/useListeningPartySync";

interface PartyVisualizerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  activeCount: number;
  reactions: FloatingReaction[];
  onTriggerReaction: (emoji: string) => void;
  isSynced: boolean;
  driftSeconds: number;
}

const REACTIONS = ["🔥", "🎵", "💖", "⚡", "🚀", "🤯"];

export function PartyVisualizer({
  currentSong,
  isPlaying,
  activeCount,
  reactions,
  onTriggerReaction,
  isSynced,
  driftSeconds,
}: PartyVisualizerProps) {
  const coverUrl = currentSong?.image || currentSong?.cover_url || "/covers/default.png";

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#060c18]/90 via-[#03060d]/95 to-[#020408] p-6 lg:p-8 shadow-[0_0_80px_rgba(6,182,212,0.12)]">
      {/* Background Animated Gradient Aura */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full blur-[100px] transition-all duration-1000 ${
            isPlaying ? "bg-cyan-500/20 scale-125 animate-pulse" : "bg-cyan-950/20 scale-95"
          }`}
        />
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full blur-[70px] transition-all duration-1000 ${
            isPlaying ? "bg-violet-500/20 scale-110" : "bg-violet-950/10 scale-90"
          }`}
        />
      </div>

      {/* Floating Reaction Bubbles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
        {reactions.map((r) => (
          <div
            key={r.id}
            className="absolute bottom-16 animate-float-up flex flex-col items-center select-none"
            style={{ left: `${r.x}%` }}
          >
            <span className="text-3xl drop-shadow-[0_0_12px_rgba(255,255,255,0.6)] animate-bounce">
              {r.emoji}
            </span>
            <span className="text-[10px] font-medium text-cyan-200/80 bg-black/60 px-1.5 py-0.5 rounded-full border border-cyan-500/20 mt-1">
              {r.userName}
            </span>
          </div>
        ))}
      </div>

      {/* Center Stage: Rotating HUD & Album Cover */}
      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Status badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Radio className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
            LIVE PARTY
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
            {activeCount} {activeCount === 1 ? "Listener" : "Listeners"}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              isSynced
                ? "bg-cyan-500/5 border-cyan-500/20 text-cyan-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-300"
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {isSynced ? "In Sync" : `Drift: ${driftSeconds.toFixed(1)}s`}
          </span>
        </div>

        {/* Center Album Artwork with Neon Rings */}
        <div className="relative group my-4">
          {/* Concentric Pulsing Audio Ring */}
          <div
            className={`absolute -inset-4 rounded-full border border-cyan-500/20 transition-all duration-700 pointer-events-none ${
              isPlaying ? "animate-spin-slow scale-105 opacity-100" : "opacity-30 scale-100"
            }`}
            style={{ animationDuration: "20s" }}
          />
          <div
            className={`absolute -inset-8 rounded-full border border-dashed border-violet-500/20 transition-all duration-700 pointer-events-none ${
              isPlaying ? "scale-110 opacity-70" : "opacity-20 scale-95"
            }`}
          />

          {/* Central Cover Container */}
          <div className="relative h-44 w-44 sm:h-52 sm:w-52 md:h-60 md:w-60 rounded-2xl overflow-hidden border-2 border-cyan-500/40 shadow-[0_0_40px_rgba(6,182,212,0.3)] bg-cyan-950/40">
            {currentSong ? (
              <SafeImage
                src={coverUrl}
                alt={currentSong.title || "Track"}
                fill
                className={`object-cover transition-transform duration-700 ${
                  isPlaying ? "scale-105" : "scale-100"
                }`}
                unoptimized
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-cyan-500/40">
                <Music2 className="h-16 w-16 animate-pulse" />
              </div>
            )}

            {/* Glowing Glass Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

            {/* Live Playing Equalizer Badge */}
            {isPlaying && (
              <div className="absolute bottom-2.5 right-2.5 flex items-end gap-0.5 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md border border-cyan-500/30">
                <span className="w-1 h-3 bg-cyan-400 rounded-full animate-pulse" />
                <span className="w-1 h-4 bg-teal-400 rounded-full animate-pulse delay-75" />
                <span className="w-1 h-2.5 bg-cyan-300 rounded-full animate-pulse delay-150" />
              </div>
            )}
          </div>
        </div>

        {/* Current Song Details */}
        <div className="mt-4 max-w-md space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-tx-heading line-clamp-1">
            {currentSong ? currentSong.title : "Waiting for track..."}
          </h2>
          <p className="text-sm font-medium text-cyan-300/80 line-clamp-1">
            {currentSong ? currentSong.artist : "Host will choose a song or pick from queue"}
          </p>
        </div>

        {/* Interactive Emoji Reaction Bar */}
        <div className="mt-6 flex items-center justify-center gap-1.5 sm:gap-2.5 rounded-full border border-cyan-500/20 bg-cyan-950/30 p-1.5 px-3 backdrop-blur-xl shadow-[0_0_20px_rgba(6,182,212,0.1)]">
          <span className="text-[11px] font-semibold text-cyan-400/70 mr-1 hidden sm:inline">
            React:
          </span>
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => onTriggerReaction(emoji)}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-lg sm:text-xl transition-all hover:scale-125 hover:bg-cyan-500/20 active:scale-95"
              title={`React with ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
