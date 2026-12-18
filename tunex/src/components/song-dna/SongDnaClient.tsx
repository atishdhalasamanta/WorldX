"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Sparkles,
  GitFork,
  Search,
  Music2,
  User,
  Zap,
  Globe2,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { getSongDnaAnalysis } from "@/app/actions/song-dna";
import type {
  SongDnaAnalysis,
  SongDnaNode,
  SongWithDna,
} from "@/lib/song-dna/types";
import { SongDnaHero } from "./SongDnaHero";
import { SongConnectionMap } from "./SongConnectionMap";
import { NodeInspector } from "./NodeInspector";
import { SongDnaCard } from "./SongDnaCard";
import { TrackPickerModal } from "./TrackPickerModal";

interface SongDnaClientProps {
  initialAnalysis: SongDnaAnalysis | null;
  initialSongId?: string;
}

export function SongDnaClient({
  initialAnalysis,
  initialSongId: _initialSongId,
}: SongDnaClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [analysis, setAnalysis] = useState<SongDnaAnalysis | null>(initialAnalysis);
  const [selectedNode, setSelectedNode] = useState<SongDnaNode | null>(null);
  const [viewMode, setViewMode] = useState<"map" | "grid">("map");
  const [activeCategory, setActiveCategory] = useState<
    "closest" | "artists" | "genre" | "serendipity"
  >("closest");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Load or change active track
  const loadSongDna = useCallback((songId?: string) => {
    startTransition(async () => {
      setSelectedNode(null);
      const res = await getSongDnaAnalysis(songId);
      if (res) {
        setAnalysis(res);
        // Update URL query parameter
        router.replace(`/song-dna?id=${res.sourceSong.id}`, { scroll: false });
      } else {
        toast.error("Unable to generate Song DNA for this track");
      }
    });
  }, [router]);

  // If user navigates with a different ?id in searchParams
  useEffect(() => {
    const urlId = searchParams.get("id");
    if (urlId && analysis && String(analysis.sourceSong.id) !== String(urlId)) {
      loadSongDna(urlId);
    }
  }, [searchParams, analysis, loadSongDna]);

  // Handle pivoting to another song's DNA
  const handlePivotSong = (newSongId: string) => {
    toast.info("Pivoting Song DNA genome...");
    loadSongDna(newSongId);
  };

  // Handle song selection from the search/picker modal
  const handleSelectSongFromPicker = (song: Song) => {
    loadSongDna(String(song.id));
  };

  // Filter current displayed list for Grid mode
  const getDisplayedTracks = (): SongWithDna[] => {
    if (!analysis) return [];
    switch (activeCategory) {
      case "artists":
        return analysis.artistKinship;
      case "genre":
        return analysis.genreAndLanguageKinship;
      case "serendipity":
        return analysis.serendipityMatches;
      case "closest":
      default:
        return analysis.closestMatches;
    }
  };

  const displayedTracks = getDisplayedTracks();

  // Loading skeleton state
  if (isPending && !analysis) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8 animate-pulse">
        <div className="h-64 rounded-3xl bg-cyan-950/20 border border-cyan-500/10" />
        <div className="h-[500px] rounded-3xl bg-cyan-950/10 border border-cyan-500/10" />
      </div>
    );
  }

  // Error / Empty state
  if (!analysis) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <div className="grid size-16 place-items-center rounded-3xl border border-cyan-500/30 bg-cyan-950/30 text-cyan-400 mx-auto shadow-[0_0_30px_rgba(6,182,212,0.2)]">
          <GitFork className="size-8" />
        </div>
        <h2 className="text-xl font-black text-tx-heading">No Song DNA Available</h2>
        <p className="text-sm text-cyan-200/60 max-w-md mx-auto">
          We couldn&apos;t load the song connections. Select any track from your library or search below to explore its musical genome.
        </p>
        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-black shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:brightness-110 transition"
        >
          <Search className="size-4" />
          <span>Pick a Song to Analyze</span>
        </button>
        <TrackPickerModal
          isOpen={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          onSelectSong={handleSelectSongFromPicker}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-8">
      {/* 1. Hero Showcase Section */}
      <SongDnaHero
        sourceSong={analysis.sourceSong}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenTrackPicker={() => setIsPickerOpen(true)}
        totalAnalyzed={analysis.catalogueStats.totalAnalyzed}
      />

      {/* 2. Primary Connection Presentation: Map Mode vs Grid Mode */}
      {viewMode === "map" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main Interactive Canvas Connection Map */}
          <div className={cn("transition-all duration-300", selectedNode ? "lg:col-span-2" : "lg:col-span-3")}>
            <SongConnectionMap
              graphData={analysis.graphData}
              sourceSong={analysis.sourceSong}
              selectedNode={selectedNode}
              onSelectNode={setSelectedNode}
              onPivotSong={handlePivotSong}
            />
          </div>

          {/* Node Inspector Drawer (Shown when a node is selected) */}
          {selectedNode && (
            <div className="lg:col-span-1">
              <NodeInspector
                node={selectedNode}
                sourceSong={analysis.sourceSong}
                onClose={() => setSelectedNode(null)}
                onPivotSong={handlePivotSong}
              />
            </div>
          )}
        </div>
      ) : null}

      {/* 3. Artist Collaborator Network Pills */}
      {analysis.collaborators.length > 0 && (
        <div className="rounded-3xl border border-cyan-500/15 bg-black/40 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between pb-3 border-b border-cyan-500/10">
            <div className="flex items-center gap-2">
              <User className="size-4 text-violet-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-tx-heading">
                Collaborator &amp; Artist Network ({analysis.collaborators.length})
              </h3>
            </div>
            <span className="text-[11px] text-cyan-300/40 font-mono">
              Direct &amp; Shared Credits
            </span>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2.5">
            {analysis.collaborators.map((collab) => (
              <Link
                key={collab.id}
                href={`/artists/${collab.slug || collab.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                className="group flex items-center gap-2.5 rounded-2xl border border-violet-500/20 bg-violet-950/20 p-1.5 pr-3 hover:border-violet-400/50 hover:bg-violet-950/40 transition shadow-sm"
              >
                <div className="relative aspect-square size-8 overflow-hidden rounded-xl bg-black border border-violet-500/30">
                  {collab.photoUrl ? (
                    <SafeImage
                      src={collab.photoUrl}
                      alt={collab.name}
                      fill
                      sizes="32px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-violet-400/50">
                      <User className="size-4" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-tx-metadata group-hover:text-violet-300 transition">
                    {collab.name}
                  </p>
                  <p className="text-[10px] text-cyan-200/50">
                    {collab.role || "Artist"}
                  </p>
                </div>

                <ExternalLink className="size-3 text-violet-400/40 group-hover:text-violet-300 ml-1 transition" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 4. Categorized Discovery Hub (Grid & Deep Exploration) */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-500/15 pb-4">
          {/* Category Tabs */}
          <nav
            role="tablist"
            aria-label="Discovery categories"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-cyan-500/20 bg-black/60 p-1.5 backdrop-blur-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "closest"}
              onClick={() => setActiveCategory("closest")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                activeCategory === "closest"
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                  : "text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              <Sparkles className="size-3.5 text-cyan-400" />
              <span>Closest Matches</span>
              <span className="rounded-full bg-cyan-950/80 px-1.5 py-0.2 text-[10px] font-mono text-cyan-300">
                {analysis.closestMatches.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "artists"}
              onClick={() => setActiveCategory("artists")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                activeCategory === "artists"
                  ? "bg-violet-500/20 text-violet-200 border border-violet-400/40 shadow-[0_0_15px_rgba(139,92,246,0.25)]"
                  : "text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              <User className="size-3.5 text-violet-400" />
              <span>Artist Kinship</span>
              <span className="rounded-full bg-violet-950/80 px-1.5 py-0.2 text-[10px] font-mono text-violet-300">
                {analysis.artistKinship.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "genre"}
              onClick={() => setActiveCategory("genre")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                activeCategory === "genre"
                  ? "bg-blue-500/20 text-blue-200 border border-blue-400/40 shadow-[0_0_15px_rgba(59,130,246,0.25)]"
                  : "text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              <Globe2 className="size-3.5 text-blue-400" />
              <span>Genre &amp; Language</span>
              <span className="rounded-full bg-blue-950/80 px-1.5 py-0.2 text-[10px] font-mono text-blue-300">
                {analysis.genreAndLanguageKinship.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "serendipity"}
              onClick={() => setActiveCategory("serendipity")}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                activeCategory === "serendipity"
                  ? "bg-amber-500/20 text-amber-200 border border-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                  : "text-cyan-200/60 hover:text-tx-hover"
              )}
            >
              <Zap className="size-3.5 text-amber-400" />
              <span>Discover Something Different</span>
              <span className="rounded-full bg-amber-950/80 px-1.5 py-0.2 text-[10px] font-mono text-amber-300">
                {analysis.serendipityMatches.length}
              </span>
            </button>
          </nav>
        </div>

        {/* Tab Category Description */}
        <div className="flex items-center justify-between text-xs text-cyan-200/60">
          <p>
            {activeCategory === "closest" &&
              "Top tracks with the highest overall musical, dimensional, and acoustic kinship."}
            {activeCategory === "artists" &&
              "Songs sharing primary artists, featured vocalists, or frequent collaborator credits."}
            {activeCategory === "genre" &&
              "Tracks from the same genre cluster or linguistic heritage across different artists."}
            {activeCategory === "serendipity" &&
              "Curated horizon tracks that explore distinct genres or aesthetics while preserving a genuine musical bridge."}
          </p>
        </div>

        {/* Tracks Grid */}
        {displayedTracks.length === 0 ? (
          <div className="rounded-3xl border border-cyan-500/10 bg-black/30 p-12 text-center space-y-2">
            <Music2 className="size-8 text-cyan-400/40 mx-auto" />
            <p className="text-sm font-semibold text-tx-metadata">
              No tracks found in this category
            </p>
            <p className="text-xs text-cyan-200/50">
              Try switching tabs above or picking another song to discover wider connections.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedTracks.map((item, index) => (
              <SongDnaCard
                key={`${item.song.id}-${activeCategory}-${index}`}
                item={item}
                onPivotSong={handlePivotSong}
                index={index}
              />
            ))}
          </div>
        )}
      </div>

      {/* Track Picker Dialog Modal */}
      <TrackPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectSong={handleSelectSongFromPicker}
      />
    </div>
  );
}
