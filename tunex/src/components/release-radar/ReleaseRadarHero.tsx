"use client";

import { Radio, Search, Sparkles, Calendar, Users, Bell } from "lucide-react";
import type { ReleaseRadarStats } from "@/types/release-radar";

interface ReleaseRadarHeroProps {
  stats: ReleaseRadarStats;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function ReleaseRadarHero({
  stats,
  searchQuery,
  onSearchChange,
}: ReleaseRadarHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-fuchsia-500/25 bg-gradient-to-br from-[#0c041a] via-[#060a16] to-[#090b18] p-6 sm:p-8 shadow-[0_0_50px_rgba(217,70,239,0.12)]">
      {/* Background Animated Radar Grid & Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-gradient-to-br from-fuchsia-600/20 to-cyan-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-cyan-600/15 blur-3xl"
      />

      {/* Futuristic Radar Rings graphic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-12 -translate-y-1/2 hidden md:block opacity-20"
      >
        <div className="relative size-64">
          <div className="absolute inset-0 rounded-full border border-fuchsia-400 animate-ping opacity-25" />
          <div className="absolute inset-8 rounded-full border border-cyan-400/50" />
          <div className="absolute inset-16 rounded-full border border-purple-400/40" />
          <div className="absolute inset-24 rounded-full border border-fuchsia-400/60" />
          <div className="absolute top-1/2 left-0 right-0 h-px bg-cyan-400/30" />
          <div className="absolute top-0 bottom-0 left-1/2 w-px bg-fuchsia-400/30" />
        </div>
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Left Column: Title & Description */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.25)] mb-3">
            <Radio className="size-3.5 text-fuchsia-400 animate-pulse" />
            <span>TuneX Radar Engine</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading">
            Release{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              Radar
            </span>
          </h1>

          <p className="mt-2 text-sm sm:text-base text-cyan-100/70 leading-relaxed">
            Your personalized frequency scanner. Track brand new tracks, upcoming album drops,
            and set verified drop reminders for artists in your circle.
          </p>

          {/* Search bar */}
          <div className="mt-5 relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by title, artist, or album..."
              className="w-full rounded-2xl border border-cyan-500/20 bg-black/50 py-2.5 pl-10 pr-4 text-sm text-cyan-100 placeholder:text-cyan-200/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition backdrop-blur-xl"
            />
          </div>
        </div>

        {/* Right Column: Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0">
          <div className="rounded-2xl border border-cyan-500/20 bg-black/40 p-3 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-cyan-400 mb-1">
              <Calendar className="size-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200/60">
                New Releases
              </span>
            </div>
            <p className="text-2xl font-black text-tx-heading">{stats.newReleasesCount}</p>
            <p className="text-[10px] text-cyan-300/40 mt-0.5">Streamable now</p>
          </div>

          <div className="rounded-2xl border border-fuchsia-500/20 bg-black/40 p-3 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-fuchsia-400 mb-1">
              <Sparkles className="size-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-200/60">
                Upcoming Drops
              </span>
            </div>
            <p className="text-2xl font-black text-tx-heading">{stats.upcomingReleasesCount}</p>
            <p className="text-[10px] text-fuchsia-300/40 mt-0.5">Verified dates</p>
          </div>

          <div className="rounded-2xl border border-purple-500/20 bg-black/40 p-3 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-purple-400 mb-1">
              <Users className="size-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200/60">
                My Artists
              </span>
            </div>
            <p className="text-2xl font-black text-tx-heading">{stats.followedArtistsCount}</p>
            <p className="text-[10px] text-purple-300/40 mt-0.5">Followed circle</p>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-black/40 p-3 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-emerald-400 mb-1">
              <Bell className="size-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/60">
                Reminders
              </span>
            </div>
            <p className="text-2xl font-black text-tx-heading">{stats.activeRemindersCount}</p>
            <p className="text-[10px] text-emerald-300/40 mt-0.5">Active drop alerts</p>
          </div>
        </div>
      </div>
    </div>
  );
}
