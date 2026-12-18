"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, Play, Pause, Radio, ListPlus } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { RecommendedSong } from "@/app/actions/recommendations";

interface RecommendationsSectionProps {
  songs: RecommendedSong[];
  title?: string;
  subtitle?: string;
}

export function RecommendationsSection({
  songs,
  title = "Made For You",
  subtitle = "Personalized audio recommendations based on your listening patterns & catalogue affinity",
}: RecommendationsSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSong, addToQueue, startTuneXFlow } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  if (!songs || songs.length === 0) return null;

  const handlePlay = (song: RecommendedSong, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    void playSong(playerSong);
  };

  const handleAddToQueue = (song: RecommendedSong, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    if (addToQueue(playerSong, { isManual: true })) {
      toast.success(`Added "${song.title}" to queue`);
    }
  };

  const handleStartRadio = async (song: RecommendedSong, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      const started = await startTuneXFlow(playerSong, { startPlayback: true });
      if (started) {
        toast.success(`Starting TuneX Flow from "${song.title}"`);
      }
    } catch {
      toast.error("Unable to start Flow station");
    }
  };

  return (
    <section className="w-full">
      <div className="flex items-end justify-between mb-4 sm:mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="size-4 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="font-sans text-xs sm:text-sm text-[#8291AA] font-normal">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {songs.slice(0, 8).map((song, index) => {
          const isCurrent = Boolean(currentSong?.id === song.id && isPlaying);

          return (
            <motion.div
              key={song.id}
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 12 }}
              whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              onClick={(e) => handlePlay(song, e)}
              className={cn(
                "group relative flex flex-col justify-between rounded-2xl p-3.5 transition-all duration-300 cursor-pointer border select-none overflow-hidden",
                isCurrent
                  ? "border-[#06B6D4]/60 bg-gradient-to-br from-[#17213B] to-[#111A32] shadow-[0_0_25px_rgba(6,182,212,0.25)]"
                  : "border-[#263451] bg-[#111A32]/80 hover:bg-[#17213B] hover:border-[#6366F1]/50 hover:shadow-[0_4px_25px_rgba(99,102,241,0.15)]"
              )}
            >
              {/* Top row: Cover Art + Info + Play Button */}
              <div className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 rounded-xl overflow-hidden bg-[#111A32] border border-[#263451] shadow-md">
                  <SafeImage
                    src={song.cover_url || song.image || "/covers/default.png"}
                    alt={song.title}
                    fill
                    sizes="56px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className={cn(
                      "absolute inset-0 grid place-items-center bg-black/40 transition-opacity",
                      isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    )}
                  >
                    <div className="grid size-8 place-items-center rounded-full bg-[#06B6D4] text-black shadow-lg">
                      {isCurrent ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
                    </div>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="font-display font-semibold text-xs sm:text-sm text-[#F8FAFC] truncate group-hover:text-[#06B6D4] transition-colors">
                    {song.title}
                  </h4>
                  <p className="font-sans text-xs text-[#8291AA] truncate">
                    {song.artist}
                  </p>
                </div>
              </div>

              {/* Bottom: Recommendation Badge & Actions */}
              <div className="mt-3 pt-2.5 border-t border-[#263451] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] truncate font-medium text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-0.5 rounded-full border border-[#06B6D4]/20">
                    {song.explanation?.reason || "Recommended"}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => handleAddToQueue(song, e)}
                        className="grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#17213B] transition"
                        aria-label="Add to Queue"
                      >
                        <ListPlus className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Add to Queue</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => handleStartRadio(song, e)}
                        className="grid size-7 place-items-center rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#06B6D4]/10 transition"
                        aria-label="Start TuneX Flow"
                      >
                        <Radio className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Start Radio</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
