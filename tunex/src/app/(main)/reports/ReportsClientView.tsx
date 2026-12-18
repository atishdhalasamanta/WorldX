"use client";

import React, { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  Clock,
  Sparkles,
  Music2,
  Mic2,
  Calendar,
  Disc,
  Play,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import Link from "next/link";
import type { UserListeningStats } from "@/app/actions/listening-insights";

interface ReportsClientViewProps {
  stats: UserListeningStats;
}

export function ReportsClientView({ stats }: ReportsClientViewProps) {
  const [selectedMonth, setSelectedMonth] = useState("November 2026");
  const { playSong } = usePlaybackAccess();

  const months = ["November 2026", "October 2026", "September 2026", "August 2026"];

  return (
    <div className="min-h-screen px-4 md:px-8 py-8 max-w-6xl mx-auto space-y-8">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 border border-[#1e293b] bg-gradient-to-br from-[#0b1020] via-[#090d19] to-[#05070d] shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 text-cyan-400 shadow-lg shadow-cyan-950/50">
              <BarChart3 className="size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Monthly Music Reports</h1>
                <Badge variant="outline" className="border-cyan-500/40 text-cyan-400 text-xs font-mono">
                  Listening Analytics
                </Badge>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Deep-dive analytics into your listening hours, top rotation artists, and evolving taste profile
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/wrapped">
              <Button size="sm" className="bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-medium shadow-lg shadow-cyan-500/20">
                <Sparkles className="size-3.5 mr-1.5" />
                TuneX Wrapped
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Month Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {months.map((m) => (
          <Button
            key={m}
            variant={selectedMonth === m ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedMonth(m)}
            className={
              selectedMonth === m
                ? "bg-cyan-500 hover:bg-cyan-400 text-black font-semibold rounded-xl"
                : "border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300 rounded-xl"
            }
          >
            <Calendar className="size-3.5 mr-1.5" />
            {m}
          </Button>
        ))}
      </div>

      {/* Key Metric Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Total Time</span>
              <Clock className="size-4 text-cyan-400" />
            </div>
            <p className="text-2xl font-black text-white">{stats.totalMinutes.toLocaleString()} min</p>
            <p className="text-[11px] text-cyan-400 font-medium flex items-center">
              <TrendingUp className="size-3 mr-1" /> Active streaming
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Tracks Played</span>
              <Music2 className="size-4 text-violet-400" />
            </div>
            <p className="text-2xl font-black text-white">{stats.totalTracksPlayed}</p>
            <p className="text-[11px] text-slate-400">across library & discovery</p>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Artists Explored</span>
              <Mic2 className="size-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-white">{stats.uniqueArtistsCount}</p>
            <p className="text-[11px] text-slate-400">unique music creators</p>
          </CardContent>
        </Card>

        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Audio Aura</span>
              <Sparkles className="size-4 text-amber-400" />
            </div>
            <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-violet-300 truncate">
              {stats.listeningAura.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stats.listeningAura.description}</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Monthly Chart & Top Songs */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Monthly Activity Breakdown Chart */}
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-white">Monthly Listening Volume</CardTitle>
              <CardDescription className="text-xs text-slate-400">Minutes streamed over previous months</CardDescription>
            </div>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-[10px]">
              2026 Trend
            </Badge>
          </div>

          <div className="pt-6 space-y-3">
            {stats.monthlyBreakdown.map((item) => {
              const maxMinutes = Math.max(...stats.monthlyBreakdown.map((m) => m.minutes), 1);
              const percentage = Math.round((item.minutes / maxMinutes) * 100);

              return (
                <div key={item.month} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-300">{item.month} 2026</span>
                    <span className="text-cyan-400 font-mono font-medium">{item.minutes} mins ({item.tracks} tracks)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800/80 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Top Genre Breakdown */}
        <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-white">Genre Affinity</CardTitle>
              <CardDescription className="text-xs text-slate-400">Dominant music styles and sonic moods</CardDescription>
            </div>
            <Badge variant="outline" className="border-violet-500/30 text-violet-400 text-[10px]">
              Affinity Score
            </Badge>
          </div>

          <div className="pt-4 space-y-3">
            {stats.topGenres.map((g) => (
              <div key={g.genre} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="size-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
                  <span className="text-sm font-semibold text-white">{g.genre}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">{g.count} plays</span>
                  <Badge variant="secondary" className="bg-slate-800 text-cyan-300 border-slate-700 font-mono text-xs">
                    {g.percentage}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top Tracks of the Month */}
      <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-white">Heavy Rotation Tracks</CardTitle>
            <CardDescription className="text-xs text-slate-400">Most replayed tracks for this reporting period</CardDescription>
          </div>
          <Link href="/history">
            <Button variant="ghost" size="sm" className="text-cyan-400 hover:text-cyan-300 text-xs">
              Full History <ArrowUpRight className="size-3.5 ml-1" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-2 pt-2">
          {stats.topSongs.map((song, idx) => (
            <div
              key={song.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="text-sm font-black text-cyan-400 font-mono w-4">{idx + 1}</span>
                <div className="relative size-11 rounded-xl overflow-hidden shrink-0 border border-slate-800 bg-slate-900">
                  {song.coverUrl ? (
                    <SafeImage src={song.coverUrl} alt={song.title} fill className="object-cover" />
                  ) : (
                    <div className="size-full flex items-center justify-center text-slate-600">
                      <Disc className="size-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{song.title}</p>
                  <p className="text-xs text-slate-400 truncate">{song.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-mono">{song.playCount} plays</span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    const songObj: Song = {
                      id: song.id,
                      title: song.title,
                      artist: song.artist,
                      image: song.coverUrl || "",
                      audio: "",
                      cover_url: song.coverUrl,
                    };
                    playSong(songObj);
                  }}
                  className="size-8 text-cyan-400 hover:text-white hover:bg-cyan-500/20"
                >
                  <Play className="size-4 fill-current ml-0.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
