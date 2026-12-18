"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  Play,
  Disc3,
  Gem,
  Compass,
  Calendar,
  ArrowRight,
  Radio,
  ListMusic,
  RefreshCw,
} from "lucide-react";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongsToPlayer, mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import type { ScoredTrack, SmartRecommendationsBundle } from "@/lib/services/ai-recommendations";
import SafeImage from "@/components/ui/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDuration } from "@/lib/utils";

type HubTab = "discover-weekly" | "daily-mixes" | "hidden-gems" | "similar" | "albums";

export function SmartRecommendationsHub() {
  const [bundle, setBundle] = useState<SmartRecommendationsBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HubTab>("discover-weekly");
  const { playSong, playCollection } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const loadRecommendations = useCallback(async (seedId?: string | null) => {
    setLoading(true);
    try {
      const qs = seedId ? `?seedSongId=${encodeURIComponent(seedId)}&limit=12` : "?limit=12";
      const res = await fetch(`/api/recommendations${qs}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setBundle(json.data);
        }
      }
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const seedId = currentSong?.id || null;
    const id = setTimeout(() => {
      void loadRecommendations(seedId);
    }, 0);
    return () => clearTimeout(id);
    // Only refresh on initial mount or when user clicks refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePlayTrack = (track: ScoredTrack) => {
    const mapped = mapDbSongToPlayer(track as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
    void playSong(mapped);
  };

  const handlePlayList = (tracks: ScoredTrack[]) => {
    if (!tracks.length) return;
    const mapped = mapDbSongsToPlayer(tracks as unknown as Parameters<typeof mapDbSongsToPlayer>[0]);
    playCollection(mapped, 0);
  };

  if (loading && !bundle) {
    return (
      <section className="rounded-3xl border border-[#263451] bg-[#0D1426]/85 p-5 sm:p-7 space-y-4">
        <Skeleton className="h-7 w-64 bg-cyan-500/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl bg-indigo-500/10" />
          ))}
        </div>
      </section>
    );
  }

  if (!bundle) return null;

  const { preferenceProfile, discoverWeekly, dailyMixes, hiddenGems, similarSongs, recommendedAlbums } = bundle;

  const tabs: Array<{ id: HubTab; label: string; icon: typeof Sparkles }> = [
    { id: "discover-weekly", label: "Discover Weekly", icon: Calendar },
    { id: "daily-mixes", label: "Daily Mixes", icon: ListMusic },
    { id: "hidden-gems", label: "Hidden Gems", icon: Gem },
    { id: "similar", label: "Similar Vibe", icon: Radio },
    { id: "albums", label: "Albums For You", icon: Disc3 },
  ];

  const activeTracks =
    activeTab === "discover-weekly"
      ? discoverWeekly
      : activeTab === "hidden-gems"
      ? hiddenGems
      : activeTab === "similar"
      ? similarSongs
      : [];

  return (
    <section className="rounded-3xl border border-[#263451] bg-[#0D1426]/90 p-5 sm:p-7 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-[#06B6D4]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              AI Sonic Discovery Engine
            </h2>
            <Badge className="border-indigo-500/30 bg-indigo-500/15 text-indigo-200 text-[10px]">
              {preferenceProfile.coldStart ? "Adaptive Starter" : "Personalized"}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#8291AA]">
            Scored from your listening history, likes, followed artists, skip patterns &amp; selected moods.
          </p>

          {/* Taste Profile Chips */}
          {(preferenceProfile.topGenres.length > 0 || preferenceProfile.selectedMoods.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-[#8291AA]">Your Profile:</span>
              {preferenceProfile.topGenres.slice(0, 3).map((g) => (
                <Badge key={g.name} variant="outline" className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] capitalize">
                  {g.name}
                </Badge>
              ))}
              {preferenceProfile.selectedMoods.slice(0, 3).map((m) => (
                <Badge key={m} variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-[10px] capitalize">
                  Mood: {m}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadRecommendations(currentSong?.id || null)}
            className="h-8 rounded-xl border-[#263451] bg-[#111A32] text-xs text-[#B8C4D9] hover:text-cyan-300 gap-1.5"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
          <Link
            href="/moods"
            className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition"
          >
            <Compass className="size-3.5" />
            Mood Studio
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap border transition-all",
                active
                  ? "border-cyan-400/50 bg-gradient-to-r from-[#6366F1]/25 to-[#06B6D4]/25 text-[#F8FAFC] shadow-[0_0_15px_rgba(6,182,212,0.18)]"
                  : "border-[#263451] bg-[#111A32]/70 text-[#8291AA] hover:text-[#F8FAFC]"
              )}
            >
              <Icon className={cn("size-3.5", active ? "text-cyan-300" : "text-[#8291AA]")} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {activeTab === "daily-mixes" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dailyMixes.map((mix) => (
            <div
              key={mix.id}
              onClick={() => handlePlayList(mix.songs)}
              className="group cursor-pointer rounded-2xl border border-[#263451] bg-[#111A32]/85 p-3.5 hover:border-cyan-400/50 hover:bg-[#17213B] transition space-y-3"
            >
              <div className="relative aspect-square rounded-xl overflow-hidden border border-[#263451]">
                <SafeImage src={mix.coverUrl} alt={mix.title} fill sizes="220px" className="object-cover group-hover:scale-105 transition duration-300" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080b16]/90 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 right-2.5 size-9 rounded-full bg-cyan-400 text-black grid place-items-center shadow-lg">
                  <Play className="size-4 fill-current ml-0.5" />
                </div>
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#F8FAFC] truncate">{mix.title}</h3>
                <p className="text-xs text-[#8291AA] line-clamp-2 mt-0.5">{mix.subtitle}</p>
                <p className="text-[11px] text-cyan-300 mt-1">{mix.songs.length} tracks</p>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === "albums" ? (
        recommendedAlbums.length === 0 ? (
          <p className="text-sm text-[#8291AA] py-6 text-center">
            No grouped albums found yet in your current recommendations.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendedAlbums.map((alb) => (
              <div
                key={alb.name}
                onClick={() => handlePlayList(alb.songs)}
                className="group cursor-pointer rounded-2xl border border-[#263451] bg-[#111A32]/85 p-3.5 hover:border-indigo-400/50 hover:bg-[#17213B] transition space-y-3"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden border border-[#263451]">
                  <SafeImage src={alb.coverUrl} alt={alb.name} fill sizes="220px" className="object-cover group-hover:scale-105 transition duration-300" />
                  <div className="absolute bottom-2.5 right-2.5 size-9 rounded-full bg-indigo-500 text-white grid place-items-center shadow-lg">
                    <Play className="size-4 fill-current ml-0.5" />
                  </div>
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-[#F8FAFC] truncate">{alb.name}</h3>
                  <p className="text-xs text-[#8291AA] truncate">{alb.artist}</p>
                  <p className="text-[11px] text-indigo-300 mt-1">{alb.trackCount} tracks</p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#8291AA]">
              {activeTracks.length} curated tracks from the TuneX catalogue
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => handlePlayList(activeTracks)}
              disabled={activeTracks.length === 0}
              className="h-8 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold gap-1.5"
            >
              <Play className="size-3 fill-current" />
              Play All
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeTracks.slice(0, 9).map((track) => {
              const active = currentSong?.id === track.id && isPlaying;
              return (
                <div
                  key={track.id}
                  onClick={() => handlePlayTrack(track)}
                  className={cn(
                    "group flex items-center justify-between gap-3 rounded-2xl border p-3 cursor-pointer transition-all",
                    active
                      ? "border-cyan-400/60 bg-[#17213B]"
                      : "border-[#263451] bg-[#111A32]/75 hover:border-cyan-400/40 hover:bg-[#17213B]"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative size-12 rounded-xl overflow-hidden shrink-0 border border-[#263451]">
                      <SafeImage src={track.cover_url} alt={track.title} fill sizes="48px" className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate group-hover:text-cyan-300 transition-colors">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#8291AA] truncate">{track.artist}</p>
                      <p className="text-[10px] text-cyan-300/80 truncate mt-0.5">
                        {track.explanation.reason}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#8291AA] shrink-0">
                    {formatDuration(track.duration)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
