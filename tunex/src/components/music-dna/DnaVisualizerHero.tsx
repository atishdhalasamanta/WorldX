"use client";

import { motion } from "framer-motion";
import {
  Orbit,
  Zap,
  Sparkles,
  Flame,
  Activity,
  Dna,
  Clock,
  Heart,
  Music,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import type { DnaVitals } from "@/app/actions/music-dna";

interface DnaVisualizerHeroProps {
  vitals: DnaVitals;
  userName?: string;
  avatarUrl?: string;
}

const ARCHETYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Orbit,
  Zap,
  Sparkles,
  Flame,
  Activity,
  Dna,
};

export function DnaVisualizerHero({
  vitals,
  userName = "TuneX Listener",
  avatarUrl: _avatarUrl,
}: DnaVisualizerHeroProps) {
  const IconComponent = ARCHETYPE_ICONS[vitals.sonicArchetype.iconName] || Dna;

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Music DNA profile link copied to clipboard!");
    } else {
      toast.info("Share your Music DNA at " + window.location.href);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-[32px] border border-cyan-500/20 bg-gradient-to-b from-[#0a0720]/80 via-[#060417]/90 to-[#02020a] p-6 sm:p-8 md:p-12 shadow-[0_0_50px_rgba(139,92,246,0.15)] backdrop-blur-2xl">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-violet-600/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 size-96 rounded-full bg-cyan-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-80 rounded-full bg-fuchsia-600/10 blur-[140px]" />

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 md:gap-12">
        {/* Left Section: User Identity & Archetype */}
        <div className="flex-1 space-y-5 text-center lg:text-left">
          {/* WorldX Team Header Badge */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-400/30 bg-cyan-950/40 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.25)]">
            <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4] animate-pulse" />
            <span>TuneX Music DNA • Powered by WorldX Team</span>
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-tx-heading">
              {userName}&apos;s <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">Sonic DNA</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-violet-200/70 max-w-xl">
              An acoustic blueprint of your musical taste, calculated from verified listening history, favorite genres, and artist affinities.
            </p>
          </div>

          {/* Sonic Archetype Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-violet-500/30 bg-violet-950/30 p-4 backdrop-blur-xl shadow-[0_0_30px_rgba(139,92,246,0.15)]"
          >
            <div className={`size-14 rounded-xl bg-gradient-to-br ${vitals.sonicArchetype.badgeGradient} p-0.5 shadow-[0_0_20px_rgba(168,85,247,0.4)]`}>
              <div className="size-full rounded-[10px] bg-[#070517] flex items-center justify-center">
                <IconComponent className="size-7 text-cyan-300 animate-pulse" />
              </div>
            </div>
            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  {vitals.sonicArchetype.subtitle}
                </span>
              </div>
              <h3 className="text-xl font-black text-tx-heading">
                {vitals.sonicArchetype.title}
              </h3>
              <p className="text-xs text-violet-300/80 max-w-md mt-0.5">
                {vitals.sonicArchetype.description}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right Section: Animated DNA Helix & Radial Diversity Gauge */}
        <div className="flex flex-col sm:flex-row items-center gap-6 shrink-0">
          {/* Radial Diversity Meter */}
          <div className="relative size-40 sm:size-44 flex items-center justify-center">
            {/* SVG Progress Circle */}
            <svg className="size-full -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="48"
                className="stroke-violet-950/60"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="60"
                cy="60"
                r="48"
                stroke="url(#dnaGradient)"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 48}
                strokeDashoffset={2 * Math.PI * 48 * (1 - vitals.diversityScore / 100)}
                strokeLinecap="round"
                fill="none"
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="dnaGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Diversity
              </span>
              <span className="text-3xl font-black text-tx-heading tracking-tight">
                {vitals.diversityScore}%
              </span>
              <span className="text-[10px] text-violet-300/60 uppercase">
                {vitals.diversityScore >= 70 ? "High Spectrum" : vitals.diversityScore >= 40 ? "Balanced" : "Focused"}
              </span>
            </div>
          </div>

          {/* Share Action */}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-2 rounded-xl border border-violet-500/20 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-violet-200 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-tx-hover"
          >
            <Share2 className="size-4 text-cyan-400" />
            <span>Share Taste Map</span>
          </button>
        </div>
      </div>

      {/* Vitals Metric Cards Grid */}
      <div className="mt-8 pt-8 border-t border-violet-500/15 grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl border border-violet-500/15 bg-white/[0.02] p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-cyan-400 mb-1">
            <Clock className="size-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Listening Time</span>
          </div>
          <div className="text-2xl font-black text-tx-heading tracking-tight">
            {vitals.totalMinutesListened >= 60
              ? `${Math.floor(vitals.totalMinutesListened / 60)}h ${vitals.totalMinutesListened % 60}m`
              : `${vitals.totalMinutesListened}m`}
          </div>
          <div className="text-[10px] text-violet-300/60 mt-0.5">Verified playback telemetry</div>
        </div>

        <div className="rounded-2xl border border-violet-500/15 bg-white/[0.02] p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-fuchsia-400 mb-1">
            <Flame className="size-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Listening Streak</span>
          </div>
          <div className="text-2xl font-black text-tx-heading tracking-tight">
            {vitals.listeningStreakDays} {vitals.listeningStreakDays === 1 ? "Day" : "Days"}
          </div>
          <div className="text-[10px] text-violet-300/60 mt-0.5">Daily sound consistency</div>
        </div>

        <div className="rounded-2xl border border-violet-500/15 bg-white/[0.02] p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-violet-400 mb-1">
            <Heart className="size-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Liked Tracks</span>
          </div>
          <div className="text-2xl font-black text-tx-heading tracking-tight">
            {vitals.likedTracksCount}
          </div>
          <div className="text-[10px] text-violet-300/60 mt-0.5">Core library affinity</div>
        </div>

        <div className="rounded-2xl border border-violet-500/15 bg-white/[0.02] p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-blue-400 mb-1">
            <Music className="size-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Top Frequency</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-tx-heading tracking-tight truncate px-1">
            {vitals.dominantGenre}
          </div>
          <div className="text-[10px] text-violet-300/60 mt-0.5">Dominant style signature</div>
        </div>
      </div>
    </div>
  );
}
