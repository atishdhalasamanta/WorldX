"use client";

import Link from "next/link";
import { Heart, Clock, ListMusic, Flame, Users, RotateCcw, Radio, Sparkles, Dna } from "lucide-react";

const TABS = [
  { id: "favorites", label: "Liked Songs", icon: Heart },
  { id: "playlists", label: "Playlists", icon: ListMusic },
  { id: "recently-played", label: "Recently Played", icon: Clock },
  { id: "most-played", label: "Most Played", icon: Flame },
  { id: "artists", label: "Followed Artists", icon: Users },
  { id: "history", label: "History", icon: RotateCcw },
  { id: "queue", label: "Queue", icon: Radio },
];

interface LibraryTabsProps {
  currentTab: string;
}

export function LibraryTabs({ currentTab }: LibraryTabsProps) {
  return (
    <nav className="mb-8 -mx-4 sm:-mx-6 lg:mx-0">
      <div className="relative bg-gradient-to-b from-[#060a1a]/60 to-[#020510]/80 border border-cyan-500/15 rounded-2xl overflow-hidden">
        <div className="flex items-center gap-2 p-2 overflow-x-auto scrollbar-hidden">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;

            return (
              <Link
                key={tab.id}
                href={`/library?tab=${tab.id}`}
                className="relative flex items-center gap-2.5 px-5 py-3 rounded-xl font-display text-sm font-semibold tracking-wide transition-all duration-200 whitespace-nowrap"
              >
                {isActive && (
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-600/15 border border-cyan-400/30" />
                )}
                <div className="relative flex items-center gap-2">
                  <Icon
                    className={`size-4 transition-all ${
                      isActive
                        ? "text-cyan-300"
                        : "text-cyan-300/40 group-hover:text-cyan-300/70"
                    }`}
                  />
                  <span
                    className={isActive ? "text-tx-primary" : "text-slate-400"}
                  >
                    {tab.label}
                  </span>
                </div>
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600" />
                )}
              </Link>
            );
          })}

          <div className="flex items-center gap-2 ml-auto shrink-0">
            <Link
              href="/release-radar"
              className="relative flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-wider text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 transition-all whitespace-nowrap shadow-[0_0_12px_rgba(244,63,94,0.25)]"
            >
              <Radio className="size-3.5 text-rose-300 animate-pulse" />
              <span>Release Radar</span>
            </Link>

            <Link
              href="/time-capsule"
              className="relative flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-wider text-purple-200 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-400/30 transition-all whitespace-nowrap shadow-[0_0_12px_rgba(168,85,247,0.25)]"
            >
              <Clock className="size-3.5 text-purple-300 animate-pulse" />
              <span>Time Capsule</span>
            </Link>

            <Link
              href="/music-dna"
              className="relative flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-wider text-fuchsia-200 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-400/30 transition-all whitespace-nowrap shadow-[0_0_12px_rgba(217,70,239,0.25)]"
            >
              <Dna className="size-3.5 text-fuchsia-300 animate-pulse" />
              <span>Music DNA</span>
            </Link>

            <Link
              href="/playlist-studio"
              className="relative flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-wider text-cyan-200 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 transition-all whitespace-nowrap shadow-[0_0_12px_rgba(6,182,212,0.2)]"
            >
              <Sparkles className="size-3.5 text-cyan-300 animate-pulse" />
              <span>Playlist Studio</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
