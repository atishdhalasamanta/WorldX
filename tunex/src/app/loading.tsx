"use client";

import { Logo } from "@/components/shared/Logo";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090b18] text-slate-100 select-none">
      {/* Ambient background visual glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-72 rounded-full bg-violet-600/15 blur-[100px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-4">
        {/* Animated TuneX Logo Container */}
        <div className="relative mb-6 flex size-20 items-center justify-center rounded-3xl border border-cyan-500/30 bg-[#111A32]/90 shadow-[0_0_35px_rgba(6,182,212,0.35)] backdrop-blur-xl animate-pulse">
          <Logo
            variant="icon"
            size={56}
            priority
            glow
            alt="TuneX Logo"
          />
        </div>

        {/* Brand Wordmark & Animated Equalizer Bars */}
        <div className="flex items-center gap-2 mb-3">
          <span className="font-display text-xl font-bold tracking-[0.2em] bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-100 bg-clip-text text-transparent">
            TUNEX
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-[9px] font-mono font-bold tracking-wider text-cyan-300">
            WORLDX
          </span>
        </div>

        <div className="flex items-center gap-1 h-4 mb-4" aria-hidden="true">
          <span className="w-1 bg-cyan-400 rounded-full h-full animate-[bgEqualizerBar_0.9s_ease-in-out_infinite]" />
          <span className="w-1 bg-blue-400 rounded-full h-3/5 animate-[bgEqualizerBar_0.9s_ease-in-out_0.2s_infinite]" />
          <span className="w-1 bg-violet-400 rounded-full h-4/5 animate-[bgEqualizerBar_0.9s_ease-in-out_0.4s_infinite]" />
          <span className="w-1 bg-cyan-300 rounded-full h-2/5 animate-[bgEqualizerBar_0.9s_ease-in-out_0.15s_infinite]" />
          <span className="w-1 bg-violet-300 rounded-full h-3/4 animate-[bgEqualizerBar_0.9s_ease-in-out_0.35s_infinite]" />
        </div>

        <p className="font-mono text-xs text-cyan-200/70 tracking-wider">
          Loading audio universe…
        </p>
      </div>
    </div>
  );
}
