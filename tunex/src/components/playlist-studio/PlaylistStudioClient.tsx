"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Sliders, ArrowLeft } from "lucide-react";
import { ArchitectControls } from "./ArchitectControls";
import { TracklistPreview } from "./TracklistPreview";
import { AddSongModal } from "./AddSongModal";
import { ReplaceSongModal } from "./ReplaceSongModal";
import { SavePlaylistDialog } from "./SavePlaylistDialog";
import { generateArchitectPlaylist } from "@/app/actions/playlist-architect";
import type { Song } from "@/types";
import type {
  ArchitectConfig,
  ArchitectGenerationResult,
  ArchitectMetadataResponse,
  ArchitectSongMatch,
} from "@/types/playlist-architect";

interface PlaylistStudioClientProps {
  initialMetadata: ArchitectMetadataResponse;
  initialPlayableSongs: Song[];
  initialResult?: ArchitectGenerationResult | null;
}

export function PlaylistStudioClient({
  initialMetadata,
  initialPlayableSongs,
  initialResult = null,
}: PlaylistStudioClientProps) {
  const [config, setConfig] = useState<ArchitectConfig>({
    mood: "Romantic",
    language: "Hindi",
    genre: "all",
    artistIds: [],
    targetDurationMinutes: 30,
    includeLiked: true,
    excludeLiked: false,
    excludeRecentlyPlayed: false,
    allowDuplicates: false,
    tempoCurve: "all",
  });

  const [generationResult, setGenerationResult] = useState<ArchitectGenerationResult | null>(
    initialResult
  );
  const [trackMatches, setTrackMatches] = useState<ArchitectSongMatch[]>(
    initialResult?.tracks || []
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [replaceTargetSong, setReplaceTargetSong] = useState<Song | null>(null);

  // Synthesize / Generate smart playlist
  const handleGenerate = useCallback(
    async (overrideConfig?: ArchitectConfig) => {
      const activeConfig = overrideConfig || config;
      setIsGenerating(true);
      try {
        const res = await generateArchitectPlaylist(activeConfig);
        setGenerationResult(res);
        setTrackMatches(res.tracks);
        toast.success("Architect Playlist Synthesized", {
          description: `Generated ${res.tracks.length} matching track${res.tracks.length === 1 ? "" : "s"} for your ${activeConfig.targetDurationMinutes}m target.`,
        });
      } catch (err) {
        console.error("[PlaylistStudioClient] generation error:", err);
        toast.error("Failed to generate smart playlist. Please try again.");
      } finally {
        setIsGenerating(false);
      }
    },
    [config]
  );

  // Handle adding a track from the catalogue
  const handleAddSong = (newSong: Song) => {
    const newMatch: ArchitectSongMatch = {
      song: newSong,
      matchScore: 80,
      matchExplanation: "Manually appended to Architect mix",
      matchTags: ["Manual Addition", newSong.language || "TuneX"].filter(Boolean),
      position: trackMatches.length,
    };
    const updated = [...trackMatches, newMatch];
    setTrackMatches(updated);
    toast.success(`Added "${newSong.title}" to tracklist`);
  };

  // Handle replacing a track with another candidate
  const handleReplaceSong = (newSong: Song) => {
    if (!replaceTargetSong) return;
    const targetId = String(replaceTargetSong.id);
    const updated = trackMatches.map((m) => {
      if (String(m.song.id) === targetId) {
        return {
          song: newSong,
          matchScore: m.matchScore,
          matchExplanation: "Replaced with catalogue alternative",
          matchTags: ["Replacement", newSong.language || "TuneX"].filter(Boolean),
          position: m.position,
        };
      }
      return m;
    });
    setTrackMatches(updated);
    toast.success(`Replaced with "${newSong.title}"`);
    setReplaceTargetSong(null);
  };

  const handleOpenReplace = (song: Song) => {
    setReplaceTargetSong(song);
    setIsReplaceModalOpen(true);
  };

  return (
    <div className="relative min-h-full w-full px-4 sm:px-6 lg:px-8 pt-6 pb-32">
      {/* Background Neon Aura Accents */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-[140px] animate-pulse" />
        <div
          className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-violet-600/8 rounded-full blur-[150px] animate-pulse"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          className="absolute bottom-1/4 left-1/3 w-[450px] h-[450px] bg-fuchsia-600/6 rounded-full blur-[160px] animate-pulse"
          style={{ animationDelay: "3s" }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Back navigation */}
        <div>
          <Link
            href="/playlists"
            className="inline-flex items-center gap-2 text-sm text-violet-300/80 hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Playlists</span>
          </Link>
        </div>

        {/* Futuristic Studio Hero Banner */}
        <div className="relative overflow-hidden rounded-[30px] border border-cyan-500/25 bg-gradient-to-r from-[#060417] via-[#090624] to-[#040312] p-6 sm:p-8 shadow-[0_16px_60px_rgba(6,182,212,0.18)] backdrop-blur-2xl">
          {/* Subtle Cyber Grid Accent */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.12),transparent_60%),radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,0.12),transparent_60%)] pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              {/* WorldX Branding Badge */}
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]">
                  <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
                  TuneX • Powered by WorldX
                </span>
                <span className="text-[11px] font-mono text-violet-300/60 uppercase">
                  v2.0 Neural Audio Engine
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading">
                TuneX Smart{" "}
                <span className="bg-gradient-to-r from-cyan-400 via-violet-300 to-fuchsia-400 bg-clip-text text-transparent">
                  Playlist Architect
                </span>
              </h1>

              <p className="text-sm text-violet-200/80 leading-relaxed">
                Synthesize custom playlist frequencies engineered from real catalogue recordings.
                Configure mood, language, target duration, and favorite artists to generate your
                seamless listening flow.
              </p>
            </div>

            {/* Live Audio Visualizer Graphics */}
            <div className="shrink-0 flex items-center gap-3 p-4 rounded-2xl bg-black/40 border border-violet-500/20 shadow-inner">
              <div className="flex items-end gap-1.5 h-12">
                {[40, 75, 55, 95, 30, 85, 60, 100, 45, 90, 70, 40].map((h, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-gradient-to-t from-cyan-500 via-blue-500 to-violet-400 animate-pulse"
                    style={{
                      height: `${h}%`,
                      animationDuration: `${0.6 + (i % 5) * 0.2}s`,
                    }}
                  />
                ))}
              </div>
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  Target Flow
                </div>
                <div className="text-lg font-black text-tx-metadata font-mono">
                  {config.targetDurationMinutes}:00
                </div>
                <div className="text-[10px] text-violet-300/60 font-mono">
                  {config.language} • {config.mood}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Studio Grid: Controls (Left) vs Tracklist Preview (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-[28px] bg-[#050314]/80 border border-violet-500/20 shadow-[0_16px_50px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
              <div className="flex items-center justify-between pb-3 mb-5 border-b border-violet-500/15">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Sliders className="size-4 text-cyan-400" /> Architect Console
                </span>
                <span className="text-[11px] font-mono text-violet-400/60">
                  Real Metadata Powered
                </span>
              </div>

              <ArchitectControls
                config={config}
                onChangeConfig={setConfig}
                onGenerate={() => handleGenerate()}
                isGenerating={isGenerating}
                moods={initialMetadata.moods}
                languages={initialMetadata.languages}
                genres={initialMetadata.genres}
                artists={initialMetadata.artists}
              />
            </div>
          </div>

          {/* Tracklist Preview Column */}
          <div className="lg:col-span-7">
            <TracklistPreview
              result={generationResult}
              trackMatches={trackMatches}
              onUpdateTracks={setTrackMatches}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onOpenReplaceModal={handleOpenReplace}
              onOpenSaveModal={() => setIsSaveModalOpen(true)}
              onRegenerate={() => handleGenerate()}
              isGenerating={isGenerating}
            />
          </div>
        </div>
      </div>

      {/* Add Track Modal */}
      <AddSongModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        availableSongs={initialPlayableSongs}
        existingSongIds={trackMatches.map((t) => String(t.song.id))}
        onAddSong={handleAddSong}
      />

      {/* Replace Track Modal */}
      <ReplaceSongModal
        isOpen={isReplaceModalOpen}
        onClose={() => {
          setIsReplaceModalOpen(false);
          setReplaceTargetSong(null);
        }}
        targetSong={replaceTargetSong}
        availableSongs={initialPlayableSongs}
        existingSongIds={trackMatches.map((t) => String(t.song.id))}
        onReplace={handleReplaceSong}
      />

      {/* Save Playlist Dialog */}
      <SavePlaylistDialog
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        defaultTitle={generationResult?.suggestedTitle || "TuneX Smart Playlist"}
        defaultDescription={
          generationResult?.suggestedDescription ||
          `Engineered with TuneX Smart Playlist Architect. Mood: ${config.mood}. Duration: ${config.targetDurationMinutes}m.`
        }
        tracks={trackMatches.map((t) => t.song)}
        onSavedSuccess={(_id) => {
          // Playlist saved successfully
        }}
      />
    </div>
  );
}
