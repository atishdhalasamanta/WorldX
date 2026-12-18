"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import {
  X,
  SlidersHorizontal,
  Flame,
  Clock,
  Heart,
  ArrowDownAZ,
  RotateCcw,
} from "lucide-react";
import type { DiscoverGenre } from "@/app/actions/discover";

interface FilterSidebarProps {
  genres: DiscoverGenre[];
  moods: string[];
  languages: string[];
  currentFilters: {
    genre?: string;
    mood?: string;
    language?: string;
    sort?: string;
  };
  onFilterChange: (type: "genre" | "mood" | "language" | "sort", value: string) => void;
  onClearFilters: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

const SORT_OPTIONS = [
  { value: "created_at", label: "Newest First", icon: Clock },
  { value: "plays", label: "Most Played", icon: Flame },
  { value: "likes", label: "Most Liked", icon: Heart },
  { value: "title", label: "Title (A-Z)", icon: ArrowDownAZ },
];

export const FilterSidebar = memo(function FilterSidebar({
  genres,
  moods,
  languages,
  currentFilters,
  onFilterChange,
  onClearFilters,
  isOpenMobile,
  onCloseMobile,
}: FilterSidebarProps) {
  const hasActiveFilters = Boolean(
    (currentFilters.genre && currentFilters.genre.toLowerCase() !== "all") ||
      (currentFilters.mood && currentFilters.mood.toLowerCase() !== "all") ||
      (currentFilters.language && currentFilters.language.toLowerCase() !== "all") ||
      (currentFilters.sort && currentFilters.sort !== "created_at")
  );

  const content = (
    <div className="space-y-6">
      {/* Header / Active Filter Summary */}
      <div className="flex items-center justify-between pb-3 border-b border-cyan-500/15">
        <div className="flex items-center gap-2 text-cyan-300">
          <SlidersHorizontal className="size-4" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-200">
            Signal Tuning
          </h3>
        </div>

        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-tx-hover transition-colors"
          >
            <RotateCcw className="size-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Sort By Section */}
      <div>
        <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/80 mb-2.5">
          Sort Frequency
        </label>
        <div className="space-y-1.5">
          {SORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected =
              currentFilters.sort === opt.value || (!currentFilters.sort && opt.value === "created_at");

            return (
              <button
                key={opt.value}
                onClick={() => onFilterChange("sort", opt.value)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                  isSelected
                    ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                    : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
                }`}
              >
                <Icon
                  className={`size-3.5 ${
                    isSelected ? "text-cyan-300" : "text-cyan-400/50"
                  }`}
                />
                <span className="flex-1">{opt.label}</span>
                {isSelected && (
                  <span className="size-1.5 rounded-full bg-cyan-300 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mood Filter Section */}
      <div>
        <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/80 mb-2.5">
          Vibrations (Mood)
        </label>
        <div className="space-y-1.5">
          <button
            onClick={() => onFilterChange("mood", "all")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
              !currentFilters.mood || currentFilters.mood.toLowerCase() === "all"
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
            }`}
          >
            <span>All Vibrations</span>
          </button>
          {moods.map((mood) => {
            const isSelected =
              currentFilters.mood &&
              currentFilters.mood.toLowerCase() === mood.toLowerCase();

            return (
              <button
                key={mood}
                onClick={() => onFilterChange("mood", isSelected ? "all" : mood)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                  isSelected
                    ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                    : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
                }`}
              >
                <span>{mood}</span>
                {isSelected && (
                  <span className="size-1.5 rounded-full bg-cyan-300 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Genres Section */}
      {genres.length > 0 && (
        <div>
          <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/80 mb-2.5">
            Genres
          </label>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }} onContextMenu={(e) => e.preventDefault()}>
            <button
              onClick={() => onFilterChange("genre", "all")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                !currentFilters.genre || currentFilters.genre.toLowerCase() === "all"
                  ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                  : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
              }`}
            >
              <span>All Genres</span>
            </button>
            {genres.map((genre) => {
              const isSelected =
                currentFilters.genre &&
                currentFilters.genre.toLowerCase() === genre.name.toLowerCase();

              return (
                <button
                  key={genre.id}
                  onClick={() => onFilterChange("genre", isSelected ? "all" : genre.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left truncate ${
                    isSelected
                      ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
                  }`}
                >
                  <span className="truncate">{genre.name}</span>
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-cyan-300 shrink-0 ml-2 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Languages Section */}
      {languages.length > 0 && (
        <div>
          <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300/80 mb-2.5">
            Language
          </label>
          <div className="space-y-1.5">
            <button
              onClick={() => onFilterChange("language", "all")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                !currentFilters.language || currentFilters.language.toLowerCase() === "all"
                  ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                  : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
              }`}
            >
              <span>All Languages</span>
            </button>
            {languages.slice(0, 5).map((lang) => {
              const isSelected =
                currentFilters.language &&
                currentFilters.language.toLowerCase() === lang.toLowerCase();

              return (
                <button
                  key={lang}
                  onClick={() => onFilterChange("language", isSelected ? "all" : lang)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 text-left ${
                    isSelected
                      ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/15 border border-cyan-400/50 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      : "border border-transparent text-cyan-100/70 hover:bg-cyan-500/10 hover:border-cyan-500/20 hover:text-tx-hover"
                  }`}
                >
                  <span>{lang}</span>
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-cyan-300 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="w-64 shrink-0 hidden lg:block">
        <div className="sticky top-24 rounded-3xl border border-cyan-500/15 bg-gradient-to-b from-[#060b1c]/70 to-[#020510]/80 p-5 backdrop-blur-2xl shadow-[0_0_35px_rgba(6,182,212,0.08)]">
          {content}
        </div>
      </aside>

      {/* Mobile Drawer Modal */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-[#090b18]/80 backdrop-blur-md transition-opacity"
            onClick={onCloseMobile}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-80 max-w-full h-full bg-[#050917] border-l border-cyan-500/20 p-6 overflow-y-auto z-10 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-cyan-500/15">
                <span className="text-sm font-bold text-tx-primary font-mono">Tuning Controls</span>
                <button
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-full text-cyan-300/70 hover:text-tx-hover hover:bg-cyan-500/20"
                >
                  <X className="size-5" />
                </button>
              </div>
              {content}
            </div>

            <div className="pt-6 mt-6 border-t border-cyan-500/15">
              <button
                onClick={onCloseMobile}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-tx-primary text-xs font-semibold shadow-lg shadow-cyan-500/20 hover:from-cyan-500 hover:to-blue-500 transition-all"
              >
                Apply Signals
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
});
