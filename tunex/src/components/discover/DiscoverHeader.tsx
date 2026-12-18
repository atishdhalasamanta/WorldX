"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Compass,
  Moon,
  Brain,
  Heart,
  Sun,
  Search,
  X,
  ArrowLeft,
  SlidersHorizontal,
  Dumbbell,
  PartyPopper,
  CloudRain,
  Plane,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export interface MoodOption {
  id: string;
  name: string;
  label: string;
  icon: LucideIcon;
  color: string;
  glow: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  {
    id: "all",
    name: "All",
    label: "All Vibrations",
    icon: Compass,
    color: "from-cyan-500 to-blue-600",
    glow: "rgba(6, 182, 212, 0.4)",
  },
  {
    id: "Happy",
    name: "Happy",
    label: "Uplifting & Joyful",
    icon: Sun,
    color: "from-amber-400 to-orange-500",
    glow: "rgba(251, 191, 36, 0.45)",
  },
  {
    id: "Chill",
    name: "Chill",
    label: "Chill & Ambient",
    icon: Moon,
    color: "from-cyan-400 to-teal-500",
    glow: "rgba(34, 211, 238, 0.45)",
  },
  {
    id: "Focus",
    name: "Focus",
    label: "Deep Focus",
    icon: Brain,
    color: "from-blue-500 to-indigo-600",
    glow: "rgba(59, 130, 246, 0.45)",
  },
  {
    id: "Workout",
    name: "Workout",
    label: "High Intensity Beats",
    icon: Dumbbell,
    color: "from-red-500 to-rose-600",
    glow: "rgba(239, 68, 68, 0.45)",
  },
  {
    id: "Romantic",
    name: "Romantic",
    label: "Soulful Romance",
    icon: Heart,
    color: "from-rose-500 to-red-500",
    glow: "rgba(244, 63, 94, 0.45)",
  },
  {
    id: "Party",
    name: "Party",
    label: "Club & Celebration",
    icon: PartyPopper,
    color: "from-fuchsia-500 to-pink-500",
    glow: "rgba(217, 70, 239, 0.45)",
  },
  {
    id: "Sad",
    name: "Sad",
    label: "Melancholy & Reflection",
    icon: CloudRain,
    color: "from-blue-600 to-slate-700",
    glow: "rgba(59, 130, 246, 0.45)",
  },
  {
    id: "Travel",
    name: "Travel",
    label: "Road Trips & Wanderlust",
    icon: Plane,
    color: "from-emerald-400 to-teal-600",
    glow: "rgba(16, 185, 129, 0.45)",
  },
  {
    id: "Devotional",
    name: "Devotional",
    label: "Sacred & Spiritual",
    icon: Sparkles,
    color: "from-amber-500 to-violet-600",
    glow: "rgba(245, 158, 11, 0.45)",
  },
];

interface DiscoverHeaderProps {
  currentMood?: string;
  onMoodChange: (mood: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalSongs: number;
  onResetAll: () => void;
  hasActiveFilters: boolean;
  onToggleSidebar?: () => void;
}

export function DiscoverHeader({
  currentMood,
  onMoodChange,
  searchQuery,
  onSearchChange,
  totalSongs,
  onResetAll,
  hasActiveFilters,
  onToggleSidebar,
}: DiscoverHeaderProps) {
  const shouldReduceMotion = useReducedMotion();
  const normalizedMood = currentMood && currentMood.toLowerCase() !== "all" ? currentMood : "all";
  const activeMoodObj = MOOD_OPTIONS.find(
    (m) => m.name.toLowerCase() === normalizedMood.toLowerCase()
  ) || MOOD_OPTIONS[0];

  const ActiveIcon = activeMoodObj.icon;

  return (
    <header className="relative w-full pt-8 pb-6 sm:pt-10 sm:pb-8">
      {/* Top action row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-[#060a17]/60 px-4 py-2 text-xs sm:text-sm font-medium text-cyan-100/90 backdrop-blur-xl transition-all duration-300 hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-tx-hover"
        >
          <ArrowLeft className="size-4 text-cyan-400 transition-transform duration-300 group-hover:-translate-x-1" />
          <span>Home</span>
        </Link>

        <div className="flex items-center gap-2">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="lg:hidden inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-[#060a17]/60 px-3.5 py-2 text-xs font-medium text-cyan-100 backdrop-blur-xl hover:border-cyan-400/40 hover:bg-cyan-500/10 transition-colors"
              aria-label="Toggle Filters"
            >
              <SlidersHorizontal className="size-3.5 text-cyan-400" />
              <span>Filters</span>
            </button>
          )}

          <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-cyan-500/15 bg-[#030614]/70 px-3.5 py-1.5 text-xs text-cyan-200/80 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
            </span>
            <span className="font-mono tracking-wider uppercase text-[11px]">
              Deduplicated Stream Active
            </span>
          </div>
        </div>
      </div>

      {/* Hero Title & Subtitle */}
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
        animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-2 mb-8"
      >
        <div className="flex items-center gap-3">
          <div
            className="grid size-11 sm:size-12 place-items-center rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/60 via-blue-950/40 to-black/80 backdrop-blur-xl shadow-[0_0_25px_rgba(6,182,212,0.2)]"
          >
            <ActiveIcon className="size-5 sm:size-6 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-xs font-bold tracking-widest uppercase text-cyan-400/90 font-mono">
                {activeMoodObj.id === "all" ? "Cosmic Soundscape" : `${activeMoodObj.name} Frequencies`}
              </span>
              <span className="text-cyan-400/40">•</span>
              <span className="text-[10px] sm:text-xs text-cyan-200/60 font-mono">
                {totalSongs} {totalSongs === 1 ? "track" : "unique tracks"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading flex items-center gap-2">
              <span>Discover</span>
              {activeMoodObj.id !== "all" && (
                <span className="bg-gradient-to-r from-cyan-300 via-teal-200 to-indigo-300 bg-clip-text text-transparent">
                  {activeMoodObj.name}
                </span>
              )}
            </h1>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-cyan-100/65 max-w-2xl mt-1 leading-relaxed">
          {activeMoodObj.id === "Chill"
            ? "Curated chill rhythms, ambient soundscapes, and calming melodies for peace of mind."
            : activeMoodObj.id === "Focus"
            ? "Instrumental clarity and flow state harmonies engineered for deep cognitive focus."
            : activeMoodObj.id === "Energetic"
            ? "High-voltage beats, dance grooves, and upbeat rhythm streams."
            : activeMoodObj.id === "Romantic"
            ? "Intimate melodies, timeless soul, and heartfelt Bollywood romance."
            : activeMoodObj.id === "Devotional"
            ? "Spiritual chants, divine bhajans, and sacred Indian soundscapes."
            : activeMoodObj.id === "Happy"
            ? "Uplifting melodies and vibrant pop harmonies designed to brighten your frequency."
            : "Immerse yourself into curated states of sound. Explore unique, deduplicated songs across genres and moods."}
        </p>
      </motion.div>

      {/* Search Input Bar */}
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 10 }}
        animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="relative max-w-3xl mb-6"
      >
        <div className="relative flex items-center rounded-2xl border border-cyan-500/20 bg-[#060b1c]/80 backdrop-blur-2xl transition-all duration-300 focus-within:border-cyan-400 focus-within:shadow-[0_0_30px_rgba(6,182,212,0.22)] focus-within:bg-[#070e24]/90">
          <Search className="ml-4 size-5 text-cyan-400/70 shrink-0" />
          <input
            id="discover-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Search ${activeMoodObj.id !== "all" ? activeMoodObj.name : "all"} tracks by title, artist, or genre...`}
            className="w-full bg-transparent px-3.5 py-3.5 sm:py-4 text-xs sm:text-sm text-cyan-50 placeholder:text-cyan-200/40 focus:outline-none"
            autoComplete="off"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="mr-3 p-1.5 text-cyan-300/60 hover:text-tx-hover rounded-full hover:bg-cyan-500/20 transition-colors"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </motion.div>

      {/* Interactive Mood Filter Chips Bar */}
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 10 }}
        animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="w-full"
      >
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300/70 font-mono">
            Vibe & Mood Signals
          </span>
          {hasActiveFilters && (
            <button
              onClick={onResetAll}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-200 transition-colors"
            >
              <X className="size-3" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {/* Scrollable mood chips */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
          style={{ scrollbarWidth: "none" }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {MOOD_OPTIONS.map((mood) => {
            const Icon = mood.icon;
            const isSelected =
              mood.id === "all"
                ? normalizedMood === "all"
                : normalizedMood.toLowerCase() === mood.name.toLowerCase();

            return (
              <button
                key={mood.id}
                onClick={() => onMoodChange(mood.id === "all" ? "all" : mood.name)}
                className={`group relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shrink-0 transition-all duration-300 snap-start select-none ${
                  isSelected
                    ? "border border-cyan-400 bg-gradient-to-r from-cyan-500/20 via-blue-600/20 to-indigo-600/20 text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.35)]"
                    : "border border-cyan-500/15 bg-[#050a18]/60 text-cyan-100/70 hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-tx-hover"
                }`}
                style={
                  isSelected
                    ? {
                        boxShadow: `0 0 20px -2px ${mood.glow}`,
                      }
                    : undefined
                }
              >
                <Icon
                  className={`size-3.5 transition-colors ${
                    isSelected ? "text-cyan-300" : "text-cyan-400/70 group-hover:text-cyan-300"
                  }`}
                />
                <span>{mood.name}</span>
                {isSelected && (
                  <span className="size-1.5 rounded-full bg-cyan-300 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Filter Pill Badge */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mt-3.5 pt-3 border-t border-cyan-500/10">
            <span className="text-[11px] text-cyan-200/50">Active filters:</span>
            {normalizedMood !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-[11px] font-medium text-cyan-200">
                <Moon className="size-3 text-cyan-300" />
                <span>Mood: {activeMoodObj.name}</span>
                <button
                  onClick={() => onMoodChange("all")}
                  className="hover:text-tx-hover rounded-full"
                  aria-label="Remove mood filter"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-[11px] font-medium text-cyan-200">
                <Search className="size-3 text-cyan-300" />
                <span>Query: &quot;{searchQuery}&quot;</span>
                <button
                  onClick={() => onSearchChange("")}
                  className="hover:text-tx-hover rounded-full"
                  aria-label="Remove search query"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </motion.div>
    </header>
  );
}
