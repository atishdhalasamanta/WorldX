"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import {
  Radio,
  Waves,
  Play,
  Pause,
  Plus,
  ListPlus,
  Disc3,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { WhyThisSongBadge, TuneXFlowButton } from "@/components/player/TuneXFlow";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Song } from "@/types";

interface TuneXFlowSectionProps {
  songs: Song[];
}

export function TuneXFlowSection({ songs }: TuneXFlowSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const {
    playSong,
    startTuneXFlow,
    addToQueue,
    addToQueueNext,
  } = usePlaybackAccess();

  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const tuneXFlowEnabled = usePlayerStore((state) => state.tuneXFlowEnabled);
  const tuneXFlowLoading = usePlayerStore((state) => state.tuneXFlowLoading);
  const tuneXFlowRecommendations = usePlayerStore((state) => state.tuneXFlowRecommendations);
  const tuneXFlowSource = usePlayerStore((state) => state.tuneXFlowSource);
  const openFullScreen = usePlayerStore((state) => state.openFullScreen);

  const [activeTab, setActiveTab] = useState<"starters" | "recommendations">(
    tuneXFlowRecommendations.length > 0 ? "recommendations" : "starters"
  );

  // Pick up to 8 starter songs for radio launchers
  const starterSongs = songs.slice(0, 8);

  // Check if current playing song is currently the radio seed
  const isCurrentSeed =
    tuneXFlowSource?.type === "song" &&
    currentSong &&
    String(tuneXFlowSource.id) === String(currentSong.id);

  const handleStartRadio = async (song: Song, startPlay = true) => {
    try {
      const playerSong = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      const started = await startTuneXFlow(playerSong, { startPlayback: startPlay });
      if (started) {
        setActiveTab("recommendations");
        toast.success(`TuneX Flow started from "${song.title}"`);
      }
    } catch (err) {
      console.error("Failed to start TuneX Flow radio:", err);
      toast.error("Unable to start radio station right now");
    }
  };

  const handleAddAllToQueue = () => {
    if (tuneXFlowRecommendations.length === 0) return;
    let addedCount = 0;
    for (const rec of tuneXFlowRecommendations) {
      addToQueue(rec, { isManual: true });
      addedCount++;
    }
    toast.success(`Added ${addedCount} Flow recommendations to your playback queue`);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-[28px] border border-[#263451] bg-[#111A32]/95 p-5 sm:p-7 backdrop-blur-2xl shadow-[0_12px_45px_rgba(0,0,0,0.5)]">
      {/* Background ambient lighting */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full blur-[100px] opacity-25"
        style={{
          background: "radial-gradient(circle, rgba(6,182,212,0.4) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-[100px] opacity-25"
        style={{
          background: "radial-gradient(circle, rgba(139,92,246,0.35) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* Header Bar */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
        <div className="flex items-start gap-3.5">
          <div className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/20 via-violet-500/20 to-indigo-500/20 border border-cyan-400/30 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <Radio className="size-6 text-cyan-300 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex size-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-cyan-500 shadow-[0_0_8px_#06b6d4]" />
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-cyan-200 via-violet-200 to-indigo-200 bg-clip-text text-transparent">
                TuneX Flow
              </h2>
              <span className="px-2.5 py-0.5 rounded-full font-display text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
                Smart Radio
              </span>
            </div>
            <p className="font-sans text-xs sm:text-sm text-violet-200/70 mt-1 max-w-xl">
              Dynamic infinite radio stations powered by Supabase artist relationships, genres, languages, and listening tastes.
            </p>
          </div>
        </div>

        {/* Tab Switcher & Status */}
        <div className="flex flex-wrap items-center gap-2">
          {tuneXFlowRecommendations.length > 0 && (
            <div className="flex rounded-xl bg-white/[0.04] p-1 border border-white/[0.08]">
              <button
                onClick={() => setActiveTab("starters")}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-display text-xs font-semibold tracking-wide transition-all",
                  activeTab === "starters"
                    ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-cyan-200 border border-cyan-400/30 shadow-sm"
                    : "text-violet-200/60 hover:text-tx-hover"
                )}
              >
                Radio Starters
              </button>
              <button
                onClick={() => setActiveTab("recommendations")}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-display text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5",
                  activeTab === "recommendations"
                    ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-cyan-200 border border-cyan-400/30 shadow-sm"
                    : "text-violet-200/60 hover:text-tx-hover"
                )}
              >
                <span>Live Stream</span>
                <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="font-mono text-numeric text-[10px] opacity-80">({tuneXFlowRecommendations.length})</span>
              </button>
            </div>
          )}

          {currentSong && !isCurrentSeed && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                startTuneXFlow(currentSong, { startPlayback: false });
                setActiveTab("recommendations");
                toast.success(`TuneX Flow radio launched for "${currentSong.title}"`);
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-xs font-semibold text-cyan-200 transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)]"
            >
              <Waves className="size-3.5 text-cyan-300" />
              <span>Flow from Current Song</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Active Flow Banner (if Flow is currently running) */}
      {tuneXFlowEnabled && (
        <div className="relative z-10 mt-5 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 via-violet-950/30 to-indigo-950/40 p-3.5 sm:p-4 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/30">
                <Waves className="size-4 text-cyan-300 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-cyan-300">Station Active</span>
                  <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
                  {currentSong && (
                    <span className="text-xs text-violet-200/70 truncate">
                      Flowing from: <strong className="text-tx-primary font-medium">{currentSong.title}</strong>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-violet-300/60 truncate">
                  {tuneXFlowRecommendations.length} related songs queued • Infinite autoplay enabled
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tuneXFlowRecommendations.length > 0 && (
                <button
                  onClick={handleAddAllToQueue}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-violet-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <ListPlus className="size-3.5" />
                  <span>Queue All</span>
                </button>
              )}
              <button
                onClick={openFullScreen}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 to-violet-500/20 hover:from-cyan-500/30 hover:to-violet-500/30 border border-cyan-400/30 text-xs text-cyan-200 font-semibold transition-all"
              >
                Now Playing View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="relative z-10 mt-6">
        {/* Loading State */}
        {tuneXFlowLoading && (
          <div className="py-8 text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="size-3 rounded-full bg-cyan-400 animate-bounce" />
              <div className="size-3 rounded-full bg-violet-400 animate-bounce [animation-delay:0.2s]" />
              <div className="size-3 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]" />
            </div>
            <p className="text-sm font-semibold text-cyan-200">
              Synthesizing smart radio stream...
            </p>
            <p className="text-xs text-violet-300/60 mt-1">
              Matching artists, genres, languages, and user listening patterns
            </p>
          </div>
        )}

        {/* Tab 1: Live Stream Recommendations */}
        {!tuneXFlowLoading && activeTab === "recommendations" && (
          <div>
            {tuneXFlowRecommendations.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {tuneXFlowRecommendations.slice(0, 8).map((recSong, idx) => {
                  const isCurrent = currentSong?.id === recSong.id;
                  const isCurrentPlaying = isCurrent && isPlaying;
                  const artistName = recSong.artist || "Unknown Artist";

                  return (
                    <motion.div
                      key={`${recSong.id}-${idx}`}
                      initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
                      animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.04 }}
                      className={cn(
                        "group relative flex flex-col justify-between rounded-2xl p-3.5 transition-all duration-300 border select-none",
                        isCurrent
                          ? "border-cyan-400/50 bg-gradient-to-b from-cyan-950/40 to-violet-950/40 shadow-[0_0_25px_rgba(6,182,212,0.2)]"
                          : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-cyan-500/30 hover:shadow-[0_8px_25px_rgba(6,182,212,0.12)]"
                      )}
                    >
                      {/* Top: Artwork + Info */}
                      <div className="flex items-start gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#070512]">
                          <SafeImage
                            src={recSong.image || recSong.cover_url || "/covers/default.png"}
                            alt={recSong.title}
                            fill
                            sizes="56px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <button
                            type="button"
                            onClick={() => playSong(recSong)}
                            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            {isCurrentPlaying ? (
                              <Pause className="size-5 text-cyan-300 fill-cyan-300" />
                            ) : (
                              <Play className="size-5 text-tx-primary fill-current ml-0.5" />
                            )}
                          </button>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-tx-heading truncate group-hover:text-cyan-200 transition-colors">
                            {recSong.title}
                          </h4>
                          <p className="text-[11px] text-violet-200/60 truncate mt-0.5">
                            {artistName}
                          </p>

                          {/* "Why this song?" Badge */}
                          <div className="mt-2">
                            <WhyThisSongBadge explanation={recSong.explanation} />
                          </div>
                        </div>
                      </div>

                      {/* Bottom Quick Actions */}
                      <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                        <TuneXFlowButton
                          song={recSong}
                          variant="pill"
                          actionType="radio"
                          className="text-[11px] py-1 px-2.5"
                        />

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              addToQueueNext(recSong);
                              toast.success(`"${recSong.title}" will play next`);
                            }}
                            title="Play Next"
                            className="p-1.5 rounded-lg text-violet-300/60 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
                          >
                            <Play className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addToQueue(recSong, { isManual: true });
                              toast.success(`"${recSong.title}" added to queue`);
                            }}
                            title="Add to Queue"
                            className="p-1.5 rounded-lg text-violet-300/60 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                <Radio className="size-8 mx-auto text-cyan-400/40 mb-2" />
                <p className="text-sm font-semibold text-tx-metadata">No active radio stream yet</p>
                <p className="text-xs text-violet-200/60 mt-1 max-w-sm mx-auto">
                  Pick any song below to start an intelligent TuneX Flow radio station tailored to its mood, genre, and artist.
                </p>
                <button
                  onClick={() => setActiveTab("starters")}
                  className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 text-xs font-semibold text-cyan-200 hover:brightness-110 transition-all"
                >
                  Browse Radio Starters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Radio Starters Grid */}
        {(!tuneXFlowLoading && (activeTab === "starters" || tuneXFlowRecommendations.length === 0)) && (
          <div>
            {starterSongs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {starterSongs.map((song, index) => {
                  const isCurrent = currentSong?.id === song.id;
                  const isCurrentPlaying = isCurrent && isPlaying;
                  const artistName =
                    (song as { artists?: Array<{ name: string }> }).artists?.[0]?.name ||
                    song.artist ||
                    "Unknown Artist";

                  return (
                    <motion.div
                      key={song.id}
                      initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
                      animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: index * 0.04 }}
                      className={cn(
                        "group relative flex flex-col justify-between rounded-2xl p-3.5 transition-all duration-300 border select-none",
                        isCurrent
                          ? "border-cyan-400/40 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                          : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-violet-500/30 hover:shadow-[0_8px_25px_rgba(139,92,246,0.12)]"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#070512]">
                          <SafeImage
                            src={song.cover_url || (song as { image?: string }).image || "/covers/default.png"}
                            alt={song.title}
                            fill
                            sizes="56px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              const playerSong = mapDbSongToPlayer(
                                song as unknown as Parameters<typeof mapDbSongToPlayer>[0]
                              );
                              playSong(playerSong);
                            }}
                            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            {isCurrentPlaying ? (
                              <Pause className="size-5 text-cyan-300 fill-cyan-300" />
                            ) : (
                              <Play className="size-5 text-tx-primary fill-current ml-0.5" />
                            )}
                          </button>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-tx-heading truncate group-hover:text-cyan-200 transition-colors">
                            {song.title}
                          </h4>
                          <p className="text-[11px] text-violet-200/60 truncate mt-0.5">
                            {artistName}
                          </p>

                          <div className="flex items-center gap-1.5 mt-2">
                            {song.genre && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 truncate max-w-[90px]">
                                {song.genre.split(",")[0]}
                              </span>
                            )}
                            {song.language && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-500/10 text-violet-300 border border-violet-500/20">
                                {song.language}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Launch Radio Button */}
                      <div className="mt-3.5 pt-2.5 border-t border-white/[0.06] flex items-center justify-between">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleStartRadio(song, true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-violet-500/20 hover:from-cyan-500/30 hover:to-violet-500/30 border border-cyan-400/30 text-xs font-semibold text-cyan-200 transition-all shadow-[0_0_12px_rgba(6,182,212,0.1)] w-full justify-center"
                        >
                          <Radio className="size-3.5 text-cyan-300" />
                          <span>Start Song Radio</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                <Disc3 className="size-8 mx-auto text-violet-400/40 mb-2" />
                <p className="text-sm font-semibold text-tx-metadata">No tracks available for radio starters</p>
                <p className="text-xs text-violet-200/50 mt-1">
                  Upload or publish tracks to build your TuneX Flow radio universe.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
