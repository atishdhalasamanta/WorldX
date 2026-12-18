"use client";

import {
  Sparkles,
  Calendar,
  Users,
  CalendarDays,
  ArrowUpDown,
  Filter,
} from "lucide-react";
import type {
  ReleaseRadarTab,
  ReleaseRadarSort,
  ReleaseRadarStats,
} from "@/types/release-radar";

interface ReleaseRadarTabsProps {
  currentTab: ReleaseRadarTab;
  onTabChange: (tab: ReleaseRadarTab) => void;
  selectedType: "all" | "single" | "album";
  onTypeChange: (type: "all" | "single" | "album") => void;
  selectedSort: ReleaseRadarSort;
  onSortChange: (sort: ReleaseRadarSort) => void;
  stats: ReleaseRadarStats;
}

export function ReleaseRadarTabs({
  currentTab,
  onTabChange,
  selectedType,
  onTypeChange,
  selectedSort,
  onSortChange,
  stats,
}: ReleaseRadarTabsProps) {
  const tabs: Array<{
    id: ReleaseRadarTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    {
      id: "new",
      label: "New Releases",
      icon: Calendar,
      count: stats.newReleasesCount,
    },
    {
      id: "upcoming",
      label: "Upcoming Releases",
      icon: Sparkles,
      count: stats.upcomingReleasesCount,
    },
    {
      id: "my-artists",
      label: "My Artists",
      icon: Users,
      count: stats.followedArtistsCount,
    },
    {
      id: "calendar",
      label: "Release Calendar",
      icon: CalendarDays,
    },
  ];

  return (
    <div className="flex flex-col gap-4 border-b border-cyan-500/15 pb-4">
      {/* Primary Tab Navigation */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto scrollbar-hidden">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`group relative flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap border ${
                  isActive
                    ? "border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 via-purple-500/15 to-fuchsia-500/15 text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.25)]"
                    : "border-white/5 bg-white/[0.02] text-tx-muted hover:border-white/15 hover:bg-white/[0.05] hover:text-tx-hover"
                }`}
              >
                <Icon
                  className={`size-4 transition-colors ${
                    isActive ? "text-cyan-400" : "text-tx-muted group-hover:text-tx-hover"
                  }`}
                />
                <span>{tab.label}</span>

                {typeof tab.count === "number" && (
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                      isActive
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                        : "bg-white/10 text-tx-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}

                {isActive && (
                  <div className="absolute -bottom-4.5 left-1/2 -translate-x-1/2 h-0.5 w-12 rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-fuchsia-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Filters Toolbar (Type & Sort) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {/* Release Type Filters */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-tx-muted flex items-center gap-1 mr-1">
            <Filter className="size-3 text-cyan-400" />
            <span>Type:</span>
          </span>
          {(["all", "single", "album"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onTypeChange(type)}
              className={`rounded-xl px-3 py-1 text-xs font-semibold capitalize transition border ${
                selectedType === type
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                  : "border-white/10 bg-black/30 text-tx-muted hover:border-white/20 hover:text-tx-hover"
              }`}
            >
              {type === "all" ? "All Releases" : type === "single" ? "Singles & EPs" : "Albums"}
            </button>
          ))}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-tx-muted flex items-center gap-1">
            <ArrowUpDown className="size-3 text-fuchsia-400" />
            <span>Sort:</span>
          </span>
          <select
            value={selectedSort}
            onChange={(e) => onSortChange(e.target.value as ReleaseRadarSort)}
            aria-label="Sort releases"
            className="rounded-xl border border-white/15 bg-black/60 px-3 py-1 text-xs font-medium text-tx-primary focus:border-cyan-400 focus:outline-none transition"
          >
            <option value="release_date_desc">Release Date (Newest first)</option>
            <option value="release_date_asc">Release Date (Earliest / Soonest)</option>
            <option value="title_asc">Title (A - Z)</option>
            <option value="artist_asc">Artist (A - Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
