"use client";

import { memo, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Disc3, RefreshCw, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { SongCard, type Song } from "@/components/shared/SongCard";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";

interface SongGridProps {
  songs: Song[];
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onResetFilters?: () => void;
  selectedMood?: string;
}

export const SongGrid = memo(function SongGrid({
  songs,
  total,
  page,
  totalPages,
  onPageChange,
  onResetFilters,
  selectedMood,
}: SongGridProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSong, addToQueue, addToQueueNext } = usePlaybackAccess();

  const handlePlay = useCallback(
    (song: Song) => {
      void playSong(mapDbSongToPlayer(song), { openFullScreen: false });
    },
    [playSong]
  );

  const handleAddToQueue = useCallback(
    (song: Song) => {
      if (addToQueue(mapDbSongToPlayer(song))) {
        toast.success(`Added "${song.title}" to queue`);
      }
    },
    [addToQueue]
  );

  const handleAddToQueueNext = useCallback(
    (song: Song) => {
      if (addToQueueNext(mapDbSongToPlayer(song))) {
        toast.success(`"${song.title}" will play next`);
      }
    },
    [addToQueueNext]
  );

  // Empty state
  if (!songs || songs.length === 0) {
    return (
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, scale: 0.96 }}
        animate={shouldReduceMotion ? {} : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-3xl border border-cyan-500/15 bg-gradient-to-b from-[#060a1a]/70 to-[#030612]/90 backdrop-blur-2xl shadow-[0_0_50px_rgba(6,182,212,0.06)]"
      >
        <div
          className={`relative mb-6 size-20 rounded-full flex items-center justify-center ${
            shouldReduceMotion ? "" : "animate-pulse"
          }`}
          style={{
            background:
              "radial-gradient(circle at 35% 35%, rgba(34,211,238,0.7) 0%, rgba(6,182,212,0.2) 50%, transparent 100%)",
            boxShadow:
              "0 0 50px -10px rgba(6,182,212,0.4), inset 0 0 20px rgba(34,211,238,0.3)",
          }}
        >
          <Disc3 className="size-9 text-cyan-200" />
        </div>

        <h3 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-cyan-100 via-white to-cyan-200 bg-clip-text text-transparent">
          {selectedMood && selectedMood.toLowerCase() !== "all"
            ? `No ${selectedMood} Frequencies Found`
            : "No Frequencies Found"}
        </h3>

        <p className="mt-2 text-xs sm:text-sm text-cyan-200/50 max-w-md leading-relaxed">
          {selectedMood && selectedMood.toLowerCase() !== "all"
            ? `No tracks currently match the "${selectedMood}" filter. Try adjusting your mood or resetting your filters to discover other sounds.`
            : "No tracks match your current filter selection. Reset your filters to explore the entire TuneX soundscape."}
        </p>

        {onResetFilters && (
          <button
            onClick={onResetFilters}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 via-blue-600/20 to-indigo-600/20 px-6 py-2.5 text-xs font-semibold text-cyan-100 backdrop-blur-xl transition-all duration-300 hover:border-cyan-300 hover:bg-cyan-500/30 hover:text-tx-hover hover:shadow-[0_0_25px_rgba(6,182,212,0.3)]"
          >
            <RefreshCw className="size-3.5" />
            <span>Reset All Filters</span>
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <div className="w-full">
      {/* Track Results Counter & Signal Status */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-cyan-400" />
          <p className="text-xs font-mono font-medium text-cyan-200/70">
            Showing <span className="text-tx-metadata font-semibold">{songs.length}</span> of{" "}
            <span className="text-cyan-300 font-semibold">{total}</span> unique{" "}
            {total === 1 ? "frequency" : "frequencies"}
          </p>
        </div>

        <span className="text-[11px] font-mono text-cyan-300/50 hidden sm:inline">
          Deduplicated • Canonical IDs
        </span>
      </div>

      {/* Responsive Song Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4 md:gap-5 mb-10">
        {songs.map((song, index) => (
          <SongCard
            key={song.id}
            song={song}
            index={index}
            onPlay={handlePlay}
            onAddToQueue={handleAddToQueue}
            onAddToQueueNext={handleAddToQueueNext}
            showQuickActions={true}
          />
        ))}
      </div>

      {/* Futuristic Pagination */}
      {totalPages > 1 && (
        <nav
          className="flex items-center justify-center gap-2 pt-4 pb-8"
          aria-label="Pagination Navigation"
        >
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all duration-300 ${
              page <= 1
                ? "border-cyan-500/10 text-cyan-200/30 cursor-not-allowed bg-transparent"
                : "border-cyan-500/20 bg-[#060a18]/70 text-cyan-100 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-tx-hover"
            }`}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-3.5" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              const isCurrent = pageNum === page;
              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={`size-8 sm:size-9 rounded-xl text-xs font-semibold transition-all duration-300 border ${
                    isCurrent
                      ? "border-cyan-400 bg-cyan-500/25 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.35)]"
                      : "border-cyan-500/15 bg-[#060a18]/50 text-cyan-100/70 hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-tx-hover"
                  }`}
                  aria-current={isCurrent ? "page" : undefined}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all duration-300 ${
              page >= totalPages
                ? "border-cyan-500/10 text-cyan-200/30 cursor-not-allowed bg-transparent"
                : "border-cyan-500/20 bg-[#060a18]/70 text-cyan-100 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-tx-hover"
            }`}
            aria-label="Next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
});
