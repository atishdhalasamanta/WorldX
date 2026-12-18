"use client";

import React, { useState, useCallback } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Music2,
  Mic2,
  Clock,
  Share2,
  ChevronRight,
  ChevronLeft,
  Disc,
  Play,
  RotateCcw,
  Check,
  Award,
  Download,
  BarChart3,
  Globe2,
  Shield,
  Calendar,
  Compass,
  Headphones,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { toast } from "sonner";
import type { UserListeningStats } from "@/app/actions/listening-insights";
import { cn } from "@/lib/utils";

interface WrappedClientViewProps {
  initialStats: UserListeningStats;
  isSignedIn: boolean;
}

export function WrappedClientView({ initialStats, isSignedIn }: WrappedClientViewProps) {
  const [stats, setStats] = useState<UserListeningStats>(initialStats);
  const [loadingPeriod, setLoadingPeriod] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const [optOut, setOptOut] = useState(initialStats.analyticsOptOut);
  const { playSong } = usePlaybackAccess();

  const totalSlides = 5;

  const switchPeriod = useCallback(async (nextPeriod: "monthly" | "yearly") => {
    if (nextPeriod === stats.period) return;
    setLoadingPeriod(true);
    try {
      const res = await fetch(`/api/user/wrapped?period=${nextPeriod}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setStats(json.data);
          setCurrentSlide(0);
        }
      }
    } catch {
      toast.error("Could not switch report period");
    } finally {
      setLoadingPeriod(false);
    }
  }, [stats.period]);

  const handleTogglePrivacy = async (allowTracking: boolean) => {
    const nextOptOut = !allowTracking;
    setOptOut(nextOptOut);
    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ analytics_opt_out: nextOptOut }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(
        nextOptOut
          ? "Listening analytics paused for privacy"
          : "Listening analytics tracking enabled"
      );
    } catch {
      setOptOut(!nextOptOut);
      toast.error("Failed to update analytics privacy preference");
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `My TuneX Wrapped (${stats.periodLabel})`,
      text: `I spent ${stats.totalMinutes.toLocaleString()} minutes streaming on TuneX (${stats.periodLabel})! Top track: "${stats.topSongs[0]?.title || "TuneX"}" by ${stats.topSongs[0]?.artist || "TuneX"}. Audio Aura: ${stats.listeningAura.title}.`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success("Shared Wrapped summary!");
        return;
      } catch {}
    }

    await navigator.clipboard.writeText(`${shareData.text}\n${window.location.href}`);
    setCopied(true);
    toast.success("Copied Wrapped card summary to clipboard!");
    setTimeout(() => setCopied(false), 3000);
  };

  const handleDownloadReport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      platform: "TuneX Music Wrapped",
      period: stats.period,
      periodLabel: stats.periodLabel,
      summary: {
        totalMinutes: stats.totalMinutes,
        totalTracksPlayed: stats.totalTracksPlayed,
        uniqueArtistsCount: stats.uniqueArtistsCount,
        longestSessionMinutes: stats.longestSessionMinutes,
        audioAura: stats.listeningAura,
      },
      topSongs: stats.topSongs,
      topArtists: stats.topArtists,
      topAlbums: stats.topAlbums,
      topGenres: stats.topGenres,
      topLanguages: stats.topLanguages,
      recentlyDiscoveredArtists: stats.recentlyDiscoveredArtists,
      dailyActivity: stats.dailyActivity,
      monthlyBreakdown: stats.monthlyBreakdown,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tunex-wrapped-${stats.period}-${stats.periodLabel.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded TuneX Wrapped report!");
  };

  const topSong = stats.topSongs[0];

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-5">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl border border-cyan-500/30 bg-[#111A32] text-cyan-400">
          <BarChart3 className="size-10" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">TuneX Music Wrapped</h1>
        <p className="text-sm text-[#8291AA] max-w-md mx-auto">
          Sign in to unlock your personalized monthly and yearly listening statistics, activity charts, and shareable Wrapped cards.
        </p>
        <Link href="/user/login?redirect_url=/wrapped">
          <Button className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold px-6">
            Sign In to View Wrapped
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-10 select-none">
      {/* Top Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs">
            <Sparkles className="size-3.5 mr-1.5" />
            TuneX Music Wrapped • {stats.periodLabel}
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
            Your Listening Universe
          </h1>
          <p className="text-sm text-[#8291AA]">
            Built exclusively from your real recorded streaming sessions on TuneX.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Monthly vs Yearly Switcher */}
          <div className="flex items-center rounded-xl border border-[#263451] bg-[#111A32] p-1">
            {(["monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                disabled={loadingPeriod}
                onClick={() => void switchPeriod(p)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition",
                  stats.period === p
                    ? "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white shadow-sm"
                    : "text-[#8291AA] hover:text-[#F8FAFC]"
                )}
              >
                {p === "monthly" ? "This Month" : "Yearly Report"}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadReport}
            disabled={!stats.hasRecordedActivity}
            className="rounded-xl border-[#263451] bg-[#111A32] text-[#F8FAFC] hover:border-cyan-400/50 gap-1.5"
          >
            <Download className="size-4 text-cyan-400" />
            Download Report
          </Button>
        </div>
      </div>

      {/* Privacy Control Banner */}
      <Card className="border-[#263451] bg-[#111A32]/80 backdrop-blur-xl">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              <Shield className="size-5" />
            </div>
            <div>
              <Label htmlFor="analytics-privacy-switch" className="text-sm font-semibold text-[#F8FAFC] cursor-pointer">
                Analytics Privacy Control
              </Label>
              <p className="text-xs text-[#8291AA]">
                {optOut
                  ? "Paused: new playback activity is excluded from your Wrapped metrics."
                  : "Active: your real playback sessions power your Wrapped stats and charts."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-[#B8C4D9]">
              {optOut ? "Tracking Paused" : "Recording Active"}
            </span>
            <Switch
              id="analytics-privacy-switch"
              checked={!optOut}
              onCheckedChange={(checked) => void handleTogglePrivacy(checked)}
            />
          </div>
        </CardContent>
      </Card>

      {!stats.hasRecordedActivity ? (
        <Card className="border-[#263451] bg-[#0D1426]/90 p-10 text-center space-y-4">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Headphones className="size-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            No Recorded Plays for {stats.periodLabel} Yet
          </h2>
          <p className="text-sm text-[#8291AA] max-w-md mx-auto">
            TuneX only displays genuine listening statistics. Play songs across the platform to populate your Wrapped cards, daily trends, and top artists.
          </p>
          <Link href="/explore">
            <Button className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold">
              Explore Music Now
            </Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-[#8291AA] flex items-center gap-1.5">
                  <Clock className="size-3.5 text-cyan-400" />
                  Total Listening Time
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#F8FAFC] font-mono">
                  {stats.totalMinutes.toLocaleString()} <span className="text-sm font-normal text-cyan-300">min</span>
                </p>
              </CardContent>
            </Card>
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-[#8291AA] flex items-center gap-1.5">
                  <Music2 className="size-3.5 text-indigo-400" />
                  Songs Played
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#F8FAFC] font-mono">
                  {stats.totalTracksPlayed.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-[#8291AA] flex items-center gap-1.5">
                  <Mic2 className="size-3.5 text-cyan-400" />
                  Unique Artists
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#F8FAFC] font-mono">
                  {stats.uniqueArtistsCount}
                </p>
              </CardContent>
            </Card>
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-[#8291AA] flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-indigo-400" />
                  Longest Session
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#F8FAFC] font-mono">
                  {stats.longestSessionMinutes} <span className="text-sm font-normal text-indigo-300">min</span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Interactive Story Slides + Shareable Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Story Deck */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-md flex items-center gap-1.5 mb-4">
                {Array.from({ length: totalSlides }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentSlide(i)}
                    className="flex-1 h-1.5 rounded-full overflow-hidden bg-[#17213B]"
                    aria-label={`Slide ${i + 1}`}
                  >
                    <div
                      className={cn(
                        "h-full transition-all duration-300",
                        i <= currentSlide
                          ? "bg-gradient-to-r from-[#06B6D4] to-[#6366F1]"
                          : "bg-transparent"
                      )}
                    />
                  </button>
                ))}
              </div>

              <div className="relative w-full max-w-md aspect-[9/12] max-h-[540px] rounded-3xl border border-cyan-500/25 bg-[#0c1224]/95 backdrop-blur-2xl p-6 flex flex-col justify-between shadow-2xl overflow-hidden">
                <div className="absolute -top-24 -right-24 size-48 rounded-full bg-cyan-500/15 blur-2xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 size-48 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

                <AnimatePresence mode="wait">
                  {currentSlide === 0 && (
                    <motion.div
                      key="slide-0"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-950/30">
                          {stats.periodLabel}
                        </Badge>
                        <Sparkles className="size-5 text-cyan-400" />
                      </div>
                      <div className="text-center space-y-3 my-auto">
                        <div className="p-4 size-18 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 mx-auto flex items-center justify-center">
                          <Clock className="size-9" />
                        </div>
                        <p className="text-xs uppercase tracking-widest text-[#8291AA]">You Streamed</p>
                        <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-indigo-300">
                          {stats.totalMinutes.toLocaleString()}
                        </h2>
                        <p className="text-sm font-bold text-cyan-400">Minutes of Music</p>
                        <p className="text-xs text-[#8291AA]">
                          Across {stats.totalTracksPlayed} plays and {stats.uniqueArtistsCount} artists
                        </p>
                      </div>
                      <p className="text-center text-[11px] text-[#8291AA]">TuneX Wrapped</p>
                    </motion.div>
                  )}

                  {currentSlide === 1 && (
                    <motion.div
                      key="slide-1"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="border-indigo-500/40 text-indigo-300 bg-indigo-950/30">
                          #1 Most Played
                        </Badge>
                        <Award className="size-5 text-cyan-400" />
                      </div>
                      <div className="my-auto text-center space-y-4">
                        <div className="relative size-40 mx-auto rounded-2xl overflow-hidden border-2 border-cyan-400/40 shadow-2xl">
                          {topSong?.coverUrl ? (
                            <SafeImage src={topSong.coverUrl} alt={topSong.title} fill className="object-cover" />
                          ) : (
                            <div className="size-full flex items-center justify-center bg-[#111A32] text-[#8291AA]">
                              <Disc className="size-12" />
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-xl font-bold text-white truncate max-w-xs mx-auto">
                            {topSong?.title || "Top Track"}
                          </h3>
                          <p className="text-sm text-cyan-400 font-medium">{topSong?.artist}</p>
                          <p className="text-xs text-[#8291AA]">
                            Played <span className="text-white font-bold">{topSong?.playCount || 0} times</span>
                          </p>
                        </div>
                        {topSong && (
                          <Button
                            size="sm"
                            onClick={() => {
                              const songObj: Song = {
                                id: topSong.id,
                                title: topSong.title,
                                artist: topSong.artist,
                                image: topSong.coverUrl || "",
                                audio: "",
                                cover_url: topSong.coverUrl,
                              };
                              void playSong(songObj);
                            }}
                            className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold rounded-full px-5"
                          >
                            <Play className="size-3.5 fill-current mr-1.5" />
                            Play #1 Track
                          </Button>
                        )}
                      </div>
                      <p className="text-center text-[11px] text-[#8291AA]">On heavy rotation</p>
                    </motion.div>
                  )}

                  {currentSlide === 2 && (
                    <motion.div
                      key="slide-2"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="border-indigo-500/40 text-indigo-300 bg-indigo-950/30">
                          Top Artists
                        </Badge>
                        <Mic2 className="size-5 text-indigo-400" />
                      </div>
                      <div className="my-auto space-y-2.5">
                        {stats.topArtists.slice(0, 5).map((artist, idx) => (
                          <div
                            key={artist.name}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#111A32] border border-[#263451]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-sm font-black text-cyan-400 font-mono w-5">#{idx + 1}</span>
                              <p className="text-sm font-bold text-white truncate">{artist.name}</p>
                            </div>
                            <Badge className="bg-indigo-500/15 text-indigo-200 border-indigo-500/30 text-[10px]">
                              {artist.playCount} plays
                            </Badge>
                          </div>
                        ))}
                      </div>
                      <p className="text-center text-[11px] text-[#8291AA]">
                        {stats.uniqueArtistsCount} artists streamed
                      </p>
                    </motion.div>
                  )}

                  {currentSlide === 3 && (
                    <motion.div
                      key="slide-3"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-950/30">
                          Audio Aura
                        </Badge>
                        <Music2 className="size-5 text-cyan-400" />
                      </div>
                      <div className="my-auto text-center space-y-4">
                        <div className={`size-28 mx-auto rounded-full bg-gradient-to-tr ${stats.listeningAura.gradient} p-1 flex items-center justify-center`}>
                          <div className="size-full rounded-full bg-[#0c1224] flex items-center justify-center p-2">
                            <span className="text-xs font-black text-cyan-200">{stats.listeningAura.title}</span>
                          </div>
                        </div>
                        <p className="text-xs text-[#8291AA]">{stats.listeningAura.description}</p>
                        <div className="space-y-1.5 text-left">
                          {stats.topGenres.slice(0, 3).map((g) => (
                            <div key={g.genre} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-[#B8C4D9]">{g.genre}</span>
                                <span className="text-cyan-400 font-mono">{g.percentage}%</span>
                              </div>
                              <div className="h-1.5 bg-[#17213B] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-[#06B6D4] to-[#6366F1]"
                                  style={{ width: `${g.percentage}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <p className="text-center text-[11px] text-[#8291AA]">Your sonic signature</p>
                    </motion.div>
                  )}

                  {currentSlide === 4 && (
                    <motion.div
                      key="slide-4"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      className="flex-1 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-950/30">
                          Shareable Card
                        </Badge>
                        <Sparkles className="size-5 text-cyan-400" />
                      </div>
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-950/40 via-[#111A32] to-indigo-950/40 border border-cyan-500/30 space-y-3">
                        <div className="flex items-center justify-between border-b border-[#263451] pb-2">
                          <span className="text-xs font-bold text-cyan-400">TUNEX WRAPPED</span>
                          <span className="text-[10px] text-[#8291AA]">{stats.periodLabel}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2 rounded-lg bg-[#080b16]/70 border border-[#263451]">
                            <p className="text-[10px] text-[#8291AA] uppercase">Minutes</p>
                            <p className="text-base font-black text-white">{stats.totalMinutes}</p>
                          </div>
                          <div className="p-2 rounded-lg bg-[#080b16]/70 border border-[#263451]">
                            <p className="text-[10px] text-[#8291AA] uppercase">Top Artist</p>
                            <p className="text-xs font-bold text-cyan-300 truncate">{stats.topArtists[0]?.name || "—"}</p>
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-[#080b16]/70 border border-[#263451]">
                          <p className="text-[10px] text-[#8291AA] uppercase">Top Track</p>
                          <p className="text-xs font-bold text-white truncate">{topSong?.title || "—"}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Button
                          onClick={handleShare}
                          className="w-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-bold rounded-xl"
                        >
                          {copied ? <><Check className="size-4 mr-1.5" /> Copied Summary</> : <><Share2 className="size-4 mr-1.5" /> Share Wrapped Card</>}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => setCurrentSlide(0)}
                          className="w-full text-xs text-[#8291AA] hover:text-white"
                        >
                          <RotateCcw className="size-3.5 mr-1" /> Replay Slides
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-4 mt-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentSlide((c) => Math.max(0, c - 1))}
                  disabled={currentSlide === 0}
                  className="rounded-full border-[#263451] bg-[#111A32]"
                >
                  <ChevronLeft className="size-5" />
                </Button>
                <span className="text-xs text-[#8291AA] font-mono">
                  {currentSlide + 1} / {totalSlides}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentSlide((c) => Math.min(totalSlides - 1, c + 1))}
                  disabled={currentSlide === totalSlides - 1}
                  className="rounded-full border-[#263451] bg-[#111A32]"
                >
                  <ChevronRight className="size-5" />
                </Button>
              </div>
            </div>

            {/* Charts Column */}
            <div className="lg:col-span-7 space-y-6">
              {/* Daily Activity Chart */}
              <Card className="border-[#263451] bg-[#111A32]/85">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-display text-[#F8FAFC]">
                    Listening Activity by Day (Minutes)
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.dailyActivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#263451" />
                      <XAxis dataKey="day" stroke="#8291AA" fontSize={12} />
                      <YAxis stroke="#8291AA" fontSize={12} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#0d1224",
                          borderColor: "#263451",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                      />
                      <Bar dataKey="minutes" name="Minutes" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Monthly Trends Chart */}
              <Card className="border-[#263451] bg-[#111A32]/85">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-display text-[#F8FAFC]">
                    Monthly Listening Trends
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.monthlyBreakdown}>
                      <defs>
                        <linearGradient id="wrappedTrendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366F1" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#263451" />
                      <XAxis dataKey="month" stroke="#8291AA" fontSize={12} />
                      <YAxis stroke="#8291AA" fontSize={12} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#0d1224",
                          borderColor: "#263451",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="minutes"
                        name="Minutes"
                        stroke="#6366F1"
                        fill="url(#wrappedTrendGrad)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Detailed Breakdown Grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Most Played Songs */}
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-display text-[#F8FAFC]">Most Played Songs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {stats.topSongs.slice(0, 6).map((s, idx) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-cyan-400 w-4">#{idx + 1}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F8FAFC] truncate">{s.title}</p>
                        <p className="text-[11px] text-[#8291AA] truncate">{s.artist}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="border-[#263451] text-cyan-300 text-[10px]">
                      {s.playCount}x
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Favourite Albums & Languages */}
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
                  <Globe2 className="size-4 text-cyan-400" />
                  Languages &amp; Albums
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8291AA] uppercase">Favourite Languages</p>
                  {stats.topLanguages.length === 0 ? (
                    <p className="text-xs text-[#8291AA]">No language metadata recorded yet.</p>
                  ) : (
                    stats.topLanguages.slice(0, 4).map((l) => (
                      <div key={l.language} className="flex items-center justify-between text-xs">
                        <span className="text-[#F8FAFC]">{l.language}</span>
                        <span className="font-mono text-cyan-300">{l.percentage}%</span>
                      </div>
                    ))
                  )}
                </div>

                {stats.topAlbums.length > 0 && (
                  <div className="space-y-2 border-t border-[#263451] pt-3">
                    <p className="text-xs font-semibold text-[#8291AA] uppercase">Favourite Albums</p>
                    {stats.topAlbums.slice(0, 3).map((a) => (
                      <div key={a.title} className="flex items-center justify-between text-xs">
                        <span className="text-[#F8FAFC] truncate">{a.title}</span>
                        <span className="font-mono text-indigo-300">{a.playCount} plays</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recently Discovered Artists */}
            <Card className="border-[#263451] bg-[#111A32]/85">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
                  <Compass className="size-4 text-indigo-400" />
                  Recently Discovered Artists
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {stats.recentlyDiscoveredArtists.length === 0 ? (
                  <p className="text-xs text-[#8291AA]">Play new artists to see your recent discoveries.</p>
                ) : (
                  stats.recentlyDiscoveredArtists.map((d) => (
                    <div key={d.name} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F8FAFC] truncate">{d.name}</p>
                        <p className="text-[11px] text-[#8291AA] truncate">First heard: {d.songTitle}</p>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                        {new Date(d.firstPlayedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
