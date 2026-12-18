"use client";

import Link from "next/link";
import { Radio, Users, ArrowRight, Zap, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ListeningPartySection() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-r from-[#060e1f]/95 via-[#08152e]/90 to-[#040916] p-6 sm:p-8 lg:p-10 shadow-[0_0_60px_rgba(6,182,212,0.12)]">
      {/* Ambient Cosmic Glows */}
      <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-cyan-500/15 blur-[90px] pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-violet-500/15 blur-[90px] pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-display font-bold tracking-wider uppercase bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
              <Radio className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
              NEW FEATURE • LIVE AUDIO EXPERIENCE
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-display font-semibold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              Zero Lag Sync
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-tx-heading tracking-tight">
            TuneX <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-400">Listening Party</span>
          </h2>

          <p className="font-sans text-xs sm:text-sm text-cyan-100/70 leading-relaxed max-w-xl">
            Vibe together across any distance. Create private lounges or open public rooms with synchronized audio playback, democratic song queues, upvoting, and live emoji reactions.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 font-display text-xs font-medium text-cyan-300/80">
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-cyan-400" /> Drift-Compensated Sync
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-teal-400" /> Host Control & Permissions
            </span>
            <span className="flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-pink-400" /> Democratic Voting Queue
            </span>
          </div>
        </div>

        {/* CTA */}
        <div className="shrink-0 w-full sm:w-auto">
          <Link href="/listening-party">
            <Button className="w-full sm:w-auto h-12 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-blue-500 text-tx-active font-display font-bold text-sm tracking-wide shadow-[0_0_30px_rgba(6,182,212,0.35)] hover:scale-105 active:scale-95 transition-all gap-2">
              <Radio className="h-4 w-4" /> Enter Listening Lounge <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
