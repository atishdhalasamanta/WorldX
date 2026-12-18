"use client";

import React, { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion } from "framer-motion";
import {
  History,
  Play,
  Pause,
  Disc,
  Clock,
  Trash2,
  ListMusic,
  Info,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePlayerStore, type Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { toast } from "sonner";
import Link from "next/link";
import type { ListeningHistoryItem } from "@/app/actions/listening-insights";

interface HistoryClientViewProps {
  initialItems: ListeningHistoryItem[];
}

export function HistoryClientView({ initialItems }: HistoryClientViewProps) {
  const [items, setItems] = useState<ListeningHistoryItem[]>(initialItems);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playSong, togglePlay, addToQueue } = usePlaybackAccess();
  const openSongCredits = usePlayerStore((s) => s.openSongCredits);

  const formatPlayedAt = (dateString: string) => {
    try {
      const d = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return "Recently";
    }
  };

  const handlePlayItem = (item: ListeningHistoryItem) => {
    if (currentSong?.id === item.songId) {
      togglePlay();
      return;
    }

    const songObj: Song = {
      id: item.songId,
      title: item.title,
      artist: item.artist,
      image: item.coverUrl || "",
      audio: item.audioUrl || "",
      cover_url: item.coverUrl,
      audio_url: item.audioUrl,
      duration: item.duration,
      genre: item.genre,
    };

    playSong(songObj);
  };

  const handleClearHistory = () => {
    setItems([]);
    usePlayerStore.getState().clearListeningSessionHistory();
    toast.success("Listening history cleared");
  };

  return (
    <div className="min-h-screen px-4 md:px-8 py-8 max-w-6xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 border border-[#1e293b] bg-gradient-to-br from-[#0c1222] via-[#090d16] to-[#06080e] shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 text-cyan-400 shadow-lg shadow-cyan-950/50">
              <History className="size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Listening History</h1>
                <Badge variant="outline" className="border-cyan-500/40 text-cyan-400 text-xs">
                  {items.length} Tracks
                </Badge>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Your personal chronological stream of songs played across all devices
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/reports">
              <Button variant="outline" size="sm" className="border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200">
                <Sparkles className="size-3.5 mr-1.5 text-cyan-400" />
                Monthly Reports
              </Button>
            </Link>
            <Link href="/wrapped">
              <Button size="sm" className="bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-medium shadow-lg shadow-cyan-500/20">
                TuneX Wrapped
                <ArrowRight className="size-3.5 ml-1.5" />
              </Button>
            </Link>
            {items.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearHistory}
                className="text-slate-400 hover:text-red-400 hover:bg-red-950/20"
              >
                <Trash2 className="size-3.5 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* History Items List */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center space-y-3">
          <Disc className="size-10 text-slate-600 mx-auto animate-spin-slow" />
          <h3 className="text-base font-semibold text-slate-300">No playback history recorded yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Play music from any album, playlist, or artist page to start tracking your journey.
          </p>
          <Link href="/discover">
            <Button size="sm" className="mt-2 bg-cyan-500 text-black font-semibold hover:bg-cyan-400">
              Discover Music
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-2">
          {items.map((item, idx) => {
            const isItemPlaying = currentSong?.id === item.songId && isPlaying;
            const isItemActive = currentSong?.id === item.songId;

            return (
              <motion.div
                key={`${item.songId}-${idx}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.4) }}
                className={`group flex items-center justify-between p-3 rounded-2xl border transition-all ${
                  isItemActive
                    ? "bg-cyan-950/30 border-cyan-500/40 shadow-lg shadow-cyan-950/20"
                    : "bg-[#0b0f19]/70 border-slate-800/80 hover:bg-slate-800/40 hover:border-slate-700"
                }`}
              >
                {/* Left: Artwork + Track Details */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="relative size-12 rounded-xl overflow-hidden shrink-0 border border-slate-800 bg-slate-900 shadow-md">
                    {item.coverUrl ? (
                      <SafeImage src={item.coverUrl} alt={item.title} fill className="object-cover" />
                    ) : (
                      <div className="size-full flex items-center justify-center text-slate-600">
                        <Disc className="size-5" />
                      </div>
                    )}
                    <button
                      onClick={() => handlePlayItem(item)}
                      className={`absolute inset-0 flex items-center justify-center bg-black/60 transition-opacity ${
                        isItemPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isItemPlaying ? (
                        <Pause className="size-5 fill-cyan-400 text-cyan-400" />
                      ) : (
                        <Play className="size-5 fill-cyan-400 text-cyan-400 ml-0.5" />
                      )}
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold truncate ${isItemActive ? "text-cyan-400" : "text-white"}`}>
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{item.artist}</p>
                  </div>
                </div>

                {/* Genre Badge */}
                {item.genre && (
                  <Badge variant="secondary" className="hidden sm:inline-flex bg-slate-800/60 text-slate-300 border-slate-700/60 text-[10px] mx-4">
                    {item.genre}
                  </Badge>
                )}

                {/* Right: Timestamp & Actions */}
                <div className="flex items-center gap-3 text-xs text-slate-400 shrink-0">
                  <span className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                    <Clock className="size-3 text-slate-600" />
                    {formatPlayedAt(item.playedAt)}
                  </span>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const songObj: Song = {
                            id: item.songId,
                            title: item.title,
                            artist: item.artist,
                            image: item.coverUrl || "",
                            audio: item.audioUrl || "",
                            cover_url: item.coverUrl,
                            audio_url: item.audioUrl,
                            duration: item.duration,
                          };
                          addToQueue(songObj);
                          toast.success("Added to queue", { description: item.title });
                        }}
                        className="text-slate-400 hover:text-cyan-400 size-8"
                      >
                        <ListMusic className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Add to Queue</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const songObj: Song = {
                            id: item.songId,
                            title: item.title,
                            artist: item.artist,
                            image: item.coverUrl || "",
                            audio: item.audioUrl || "",
                            cover_url: item.coverUrl,
                          };
                          openSongCredits(songObj);
                        }}
                        className="text-slate-400 hover:text-cyan-400 size-8"
                      >
                        <Info className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">View Credits</TooltipContent>
                  </Tooltip>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
