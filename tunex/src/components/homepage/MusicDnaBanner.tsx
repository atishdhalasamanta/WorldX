"use client";

import Link from "next/link";
import { Dna, Compass, Wand2, ArrowRight, Zap } from "lucide-react";

export function MusicDnaBanner() {
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-cyan-500/25 bg-gradient-to-r from-[#0c0624] via-[#070319] to-[#03061a] p-6 sm:p-8 md:p-10 shadow-[0_0_50px_rgba(6,182,212,0.12)]">
      {/* Dynamic ambient lights */}
      <div className="absolute -top-24 right-1/4 h-64 w-64 rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-20 left-10 h-64 w-64 rounded-full bg-fuchsia-600/15 blur-[120px] pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-cyan-500/15 via-violet-500/15 to-fuchsia-500/15 border border-cyan-400/30 text-cyan-300 font-display text-xs font-bold tracking-wider uppercase mb-3.5 shadow-sm">
            <Dna className="h-3.5 w-3.5 animate-pulse text-cyan-400" />
            <span>TuneX Music DNA</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-400/20 text-cyan-200">NEW</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-tx-heading leading-tight">
            Discover Your Unique{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Personal Music Taste Map
            </span>
          </h2>

          <p className="mt-3 font-sans text-sm sm:text-base text-slate-300/80 leading-relaxed">
            Unravel your acoustic blueprint. Explore 3D genre constellations, track your sonic archetypes,
            discover songs calibrated to your harmonic frequency, and synthesize custom DNA playlists.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 sm:gap-6 font-display text-xs font-medium text-slate-300">
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              <span>Real Database Telemetry</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-violet-400" />
              <span>3-Mode Discovery</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Wand2 className="h-3.5 w-3.5 text-fuchsia-400" />
              <span>Playlist Synthesizer</span>
            </span>
          </div>
        </div>

        {/* CTA Button */}
        <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3">
          <Link
            href="/music-dna"
            className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-tx-active font-display font-bold text-sm tracking-wide shadow-[0_0_30px_rgba(6,182,212,0.4)] transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
          >
            <span>Explore My Music DNA</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          <span className="text-[11px] font-mono text-numeric text-slate-400/70">
            TuneX — Powered by WorldX Team
          </span>
        </div>
      </div>
    </div>
  );
}
