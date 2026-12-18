"use client";

import { useState } from "react";
import {
  Dna,
  Compass,
  Wand2,
  BarChart3,
  Layers,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { DnaVisualizerHero } from "./DnaVisualizerHero";
import { InteractiveTasteMap } from "./InteractiveTasteMap";
import { ExploreBeyondTaste } from "./ExploreBeyondTaste";
import { DnaPlaylistGeneratorSection } from "./DnaPlaylistGeneratorSection";
import { ListeningInsightsGrid } from "./ListeningInsightsGrid";
import { DnaOnboardingState } from "./DnaOnboardingState";
import { DnaUnauthenticatedState } from "./DnaUnauthenticatedState";
import type {
  MusicDnaProfile,
  DnaRecommendationSong,
  DnaPlaylistTrack,
  DnaArtist,
} from "@/app/actions/music-dna";
import type { Song } from "@/lib/playerStore";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface MusicDnaClientProps {
  profile: MusicDnaProfile;
  initialRecommendations: DnaRecommendationSong[];
  catalogueSongs: Song[];
  availableGenres: string[];
  availableLanguages: string[];
  starterSongs: Song[];
  starterArtists: DnaArtist[];
  initialGeneratedTracks: DnaPlaylistTrack[];
}

type TabKey = "overview" | "taste-map" | "explore" | "generator" | "insights";

export function MusicDnaClient({
  profile,
  initialRecommendations,
  catalogueSongs,
  availableGenres,
  availableLanguages,
  starterSongs,
  starterArtists,
  initialGeneratedTracks,
}: MusicDnaClientProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();

  const handleRefresh = () => {
    setIsRefreshing(true);
    toast.info("Recalibrating your Music DNA...");
    router.refresh();
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Music DNA synchronized!");
    }, 1200);
  };

  // If user is not authenticated, render futuristic unauthenticated state
  if (!profile.isAuthenticated) {
    return (
      <div className="relative min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        <DnaUnauthenticatedState previewSongs={catalogueSongs} />
      </div>
    );
  }

  // If user is authenticated but has 0 history / likes / follows, show onboarding calibration
  if (!profile.hasSufficientData) {
    return (
      <div className="relative min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        <DnaOnboardingState
          starterSongs={starterSongs}
          starterArtists={starterArtists}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto space-y-10">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] bg-violet-600/5 rounded-full blur-[140px] animate-pulse" />
        <div
          className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[160px] animate-pulse"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          className="absolute top-2/3 left-1/3 w-[350px] h-[350px] bg-fuchsia-600/5 rounded-full blur-[120px] animate-pulse"
          style={{ animationDelay: "3s" }}
        />
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 space-y-10">
        {/* 1. Hero Holographic DNA Visualizer */}
        <DnaVisualizerHero
          vitals={profile.vitals}
          userName={profile.userSummary.name || "TuneX Listener"}
          avatarUrl={profile.userSummary.avatarUrl}
        />

        {/* Section Navigation Tabs & Quick Recalibrate */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {[
              { id: "overview", label: "All Horizons", icon: Layers },
              { id: "taste-map", label: "Taste Map", icon: Dna },
              { id: "explore", label: "Discovery Engine", icon: Compass },
              { id: "generator", label: "DNA Playlist", icon: Wand2 },
              { id: "insights", label: "Listening Insights", icon: BarChart3 },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabKey)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 border border-cyan-400 text-tx-active font-semibold shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                      : "bg-white/[0.02] border border-white/[0.06] text-tx-muted hover:text-tx-hover hover:bg-white/[0.05]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-cyan-400" : "text-tx-disabled"
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-tx-muted hover:text-tx-hover transition-all disabled:opacity-50 shrink-0"
            title="Recalibrate DNA against latest library data"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefreshing ? "animate-spin text-cyan-400" : ""
              }`}
            />
            <span className="hidden sm:inline">Sync DNA</span>
          </button>
        </div>

        {/* Dynamic Tab Views */}
        {(activeTab === "overview" || activeTab === "taste-map") && (
          <section id="taste-map" className="scroll-mt-24">
            <InteractiveTasteMap
              genres={profile.genres}
              artists={profile.topArtists}
              catalogueSongs={catalogueSongs}
            />
          </section>
        )}

        {(activeTab === "overview" || activeTab === "explore") && (
          <section id="explore" className="scroll-mt-24">
            <ExploreBeyondTaste
              initialRecommendations={initialRecommendations}
              availableGenres={availableGenres}
              availableLanguages={availableLanguages}
            />
          </section>
        )}

        {(activeTab === "overview" || activeTab === "generator") && (
          <section id="generator" className="scroll-mt-24">
            <DnaPlaylistGeneratorSection
              availableGenres={availableGenres}
              availableLanguages={availableLanguages}
              initialTracks={initialGeneratedTracks}
            />
          </section>
        )}

        {(activeTab === "overview" || activeTab === "insights") && (
          <section id="insights" className="scroll-mt-24">
            <div className="mb-4">
              <h2 className="text-2xl font-bold text-tx-heading flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-cyan-400" />
                <span>Deep Listening Insights</span>
              </h2>
              <p className="text-xs text-tx-muted mt-1">
                Acoustic telemetry synthesized from your library, likes, followed artists, and playback activity.
              </p>
            </div>
            <ListeningInsightsGrid
              genres={profile.genres}
              topArtists={profile.topArtists}
              languages={profile.languages}
              vitals={profile.vitals}
              favoriteTracks={profile.favoriteTracks}
            />
          </section>
        )}

        {/* Global Footer Note */}
        <div className="pt-8 pb-12 border-t border-white/[0.06] text-center text-xs text-tx-disabled">
          <p className="flex items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>TuneX Music DNA Architecture — Engineered with Supabase, Clerk, and Web Audio</span>
          </p>
          <p className="mt-1 font-mono text-tx-muted">
            TuneX — Powered by WorldX Team
          </p>
        </div>
      </div>
    </div>
  );
}
