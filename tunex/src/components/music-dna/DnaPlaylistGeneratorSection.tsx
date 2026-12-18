"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wand2,
  Play,
  Save,
  Check,
  ArrowUp,
  ArrowDown,
  Trash2,
  Clock,
  Music,
  Sparkles,
  Sliders,
  Flame,
  Compass,
  ListPlus,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { MediaImage } from "@/components/media/MediaImage";
import type { Song } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import {
  generateDnaPlaylist,
  saveDnaPlaylist,
  type DnaPlaylistTrack,
} from "@/app/actions/music-dna";
import { toast } from "sonner";

interface DnaPlaylistGeneratorSectionProps {
  availableGenres: string[];
  availableLanguages: string[];
  initialTracks?: DnaPlaylistTrack[];
}

const MOODS = [
  { id: "all", label: "All Vibes", icon: Sparkles },
  { id: "focus", label: "Deep Focus & Cyber Flow", icon: Sliders },
  { id: "neon", label: "Late Night Neon Drive", icon: Flame },
  { id: "energy", label: "High Energy Kinetic Pulse", icon: Compass },
  { id: "chill", label: "Acoustic Horizon & Chill", icon: Music },
];

const DURATIONS = [
  { minutes: 15, label: "15 min", count: 5 },
  { minutes: 30, label: "30 min", count: 8 },
  { minutes: 45, label: "45 min", count: 12 },
  { minutes: 60, label: "60 min", count: 16 },
];

export function DnaPlaylistGeneratorSection({
  availableGenres,
  availableLanguages,
  initialTracks = [],
}: DnaPlaylistGeneratorSectionProps) {
  const [selectedMood, setSelectedMood] = useState("all");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [discoveryBlend, setDiscoveryBlend] = useState<"familiar" | "balanced" | "adventurous">(
    "balanced"
  );

  const [playlistTitle, setPlaylistTitle] = useState("My TuneX DNA Mix");
  const [tracks, setTracks] = useState<DnaPlaylistTrack[]>(initialTracks);
  const [isGenerating, startGenerateTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);
  const [savedPlaylistId, setSavedPlaylistId] = useState<string | null>(null);

  const { playCollection, playSong, addToQueue } = usePlaybackAccess();

  // Synthesize / Generate action
  const handleGenerate = () => {
    startGenerateTransition(async () => {
      try {
        setSavedPlaylistId(null);
        const generated = await generateDnaPlaylist({
          mood: selectedMood !== "all" ? selectedMood : undefined,
          genre: selectedGenre !== "All" ? selectedGenre : undefined,
          language: selectedLanguage !== "All" ? selectedLanguage : undefined,
          durationMinutes,
          discoveryBlend,
        });

        if (generated.length === 0) {
          toast.warning("No songs matched the filter criteria in the catalogue. Try broadening your settings.");
          return;
        }

        setTracks(generated);
        // Suggest a thematic title
        const moodLabel = MOODS.find((m) => m.id === selectedMood)?.label.split("&")[0].trim() || "Harmonic";
        const genreLabel = selectedGenre !== "All" ? selectedGenre : "Multiverse";
        setPlaylistTitle(`TuneX DNA: ${genreLabel} ${moodLabel} Mix`);
        toast.success(`Synthesized ${generated.length} tracks matching your acoustic blueprint!`);
      } catch (err) {
        console.error("Playlist generation error:", err);
        toast.error("Failed to synthesize playlist.");
      }
    });
  };

  // Reordering helpers
  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const copy = [...tracks];
    const temp = copy[index];
    copy[index] = copy[index - 1];
    copy[index - 1] = temp;
    setTracks(copy);
  };

  const handleMoveDown = (index: number) => {
    if (index >= tracks.length - 1) return;
    const copy = [...tracks];
    const temp = copy[index];
    copy[index] = copy[index + 1];
    copy[index + 1] = temp;
    setTracks(copy);
  };

  // Removal
  const handleRemoveTrack = (index: number) => {
    const copy = [...tracks];
    const removed = copy.splice(index, 1);
    setTracks(copy);
    toast.info(`Removed "${removed[0]?.title}" from playlist`);
  };

  // Play preview in player store
  const handlePlayPreview = () => {
    if (tracks.length === 0) return;
    const playableSongs: Song[] = tracks.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      duration: t.duration || 0,
      image: t.coverUrl || "/placeholder-album.png",
      audio: t.audioUrl || "",
      cover_url: t.coverUrl,
      audio_url: t.audioUrl,
      genre: t.genre,
    }));

    void playCollection(playableSongs, 0).then((ok) => {
      if (ok) toast.success(`Playing DNA Playlist preview (${playableSongs.length} tracks)`);
    });
  };

  // Save to user library
  const handleSaveToLibrary = async () => {
    if (tracks.length === 0) {
      toast.error("Cannot save an empty playlist.");
      return;
    }

    try {
      setIsSaving(true);
      const songIds = tracks.map((t) => t.id);
      const res = await saveDnaPlaylist({
        title: playlistTitle,
        description: `Synthesized with TuneX Music DNA (${discoveryBlend} discovery ratio, ${durationMinutes} min) • Powered by WorldX Team`,
        songIds,
      });

      if (res.success && res.playlistId) {
        setSavedPlaylistId(res.playlistId);
        toast.success("Playlist saved to your TuneX Library!");
      } else {
        toast.error(res.error || "Failed to save playlist. Please ensure you are signed in.");
      }
    } catch (err) {
      console.error("Save error:", err);
      toast.error("An unexpected error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-[32px] border border-fuchsia-500/20 bg-gradient-to-b from-[#080518]/95 via-[#050312]/95 to-[#02020a] p-6 sm:p-8 md:p-10 backdrop-blur-2xl shadow-[0_0_60px_rgba(217,70,239,0.06)] relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/4 -left-20 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-purple-600/10 blur-[140px] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 pb-8 border-b border-white/[0.08]">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 text-xs font-semibold tracking-wider uppercase mb-3">
          <Wand2 className="h-3.5 w-3.5" />
          <span>Intelligent Sequence Synthesizer</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-tx-heading flex items-center gap-3">
          <span>DNA Playlist Generator</span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-300 font-mono font-medium">
            Dynamic Blend
          </span>
        </h2>
        <p className="mt-2 text-sm text-tx-muted max-w-2xl leading-relaxed">
          Craft custom playlists tailored to your acoustic signature. Balance familiar songs with
          curated discoveries, filter by mood or language, preview and rearrange before saving to your library.
        </p>
      </div>

      {/* Interactive Controls Form */}
      <div className="relative z-10 pt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Mood Selector */}
        <div>
          <label className="block text-xs font-semibold text-tx-primary uppercase tracking-wider mb-2.5">
            Acoustic Mood
          </label>
          <div className="space-y-1.5">
            {MOODS.map((m) => {
              const active = selectedMood === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedMood(m.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left ${
                    active
                      ? "bg-fuchsia-500/20 border border-fuchsia-400 text-fuchsia-200 shadow-[0_0_15px_rgba(217,70,239,0.25)]"
                      : "bg-white/[0.03] border border-white/[0.06] text-tx-muted hover:text-tx-hover hover:bg-white/[0.06]"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-fuchsia-400" : "text-tx-disabled"}`} />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Discovery Blend & Duration */}
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-tx-primary uppercase tracking-wider mb-2.5">
              Discovery Blend
            </label>
            <div className="space-y-2">
              {[
                { id: "familiar", label: "80% Familiar • 20% New", hint: "Comfort" },
                { id: "balanced", label: "50% Familiar • 50% New", hint: "Balanced" },
                { id: "adventurous", label: "20% Familiar • 80% New", hint: "Adventurous" },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setDiscoveryBlend(b.id as "familiar" | "balanced" | "adventurous")}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                    discoveryBlend === b.id
                      ? "bg-purple-500/20 border border-purple-400 text-purple-200 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                      : "bg-white/[0.03] border border-white/[0.06] text-tx-muted hover:text-tx-hover hover:bg-white/[0.06]"
                  }`}
                >
                  <span>{b.label}</span>
                  <span className="text-[10px] text-tx-disabled uppercase">{b.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-tx-primary uppercase tracking-wider mb-2.5">
              Target Duration
            </label>
            <div className="grid grid-cols-2 gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d.minutes}
                  onClick={() => setDurationMinutes(d.minutes)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                    durationMinutes === d.minutes
                      ? "bg-fuchsia-500/20 border border-fuchsia-400 text-fuchsia-200"
                      : "bg-white/[0.03] border border-white/[0.06] text-tx-muted hover:text-tx-hover"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{d.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Genre & Language Filters */}
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-tx-primary uppercase tracking-wider mb-2.5">
              Sonic Genre
            </label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full bg-black/60 border border-white/10 text-tx-primary rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-fuchsia-500"
            >
              <option value="All">All Genres (Adaptive Blend)</option>
              {availableGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-tx-primary uppercase tracking-wider mb-2.5">
              Language Focus
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full bg-black/60 border border-white/10 text-tx-primary rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-fuchsia-500"
            >
              <option value="All">All Languages</option>
              {availableLanguages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-purple-600 to-indigo-600 hover:from-fuchsia-400 hover:via-purple-500 hover:to-indigo-500 text-tx-primary font-bold text-sm shadow-[0_0_25px_rgba(217,70,239,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Wand2 className={`h-4 w-4 ${isGenerating ? "animate-spin" : ""}`} />
              <span>{isGenerating ? "Synthesizing DNA Mix..." : "Synthesize Playlist"}</span>
            </button>
          </div>
        </div>

        {/* Playlist Summary & Quick Stats */}
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-tx-muted uppercase tracking-wider mb-2">
              Output Blueprint
            </div>
            <div className="font-bold text-tx-metadata text-base">
              {tracks.length > 0 ? `${tracks.length} Tracks Prepared` : "Ready to Synthesize"}
            </div>
            <p className="text-xs text-tx-muted mt-1 leading-relaxed">
              {tracks.length > 0
                ? `${tracks.filter((t) => t.isFamiliar).length} familiar favourites blended with ${
                    tracks.filter((t) => !t.isFamiliar).length
                  } discovery tracks.`
                : "Select your vibe parameters and press Synthesize Playlist to preview tracks."}
            </p>
          </div>

          {tracks.length > 0 && (
            <div className="pt-4 border-t border-white/[0.06] space-y-2">
              <button
                onClick={handlePlayPreview}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-tx-metadata text-xs font-semibold transition-all"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play Preview in Queue</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Track Preview List */}
      {tracks.length > 0 && (
        <div className="relative z-10 mt-10 pt-8 border-t border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={playlistTitle}
                onChange={(e) => setPlaylistTitle(e.target.value)}
                className="bg-black/60 border border-white/20 focus:border-fuchsia-500 text-tx-heading font-bold text-lg sm:text-xl rounded-xl px-3 py-1.5 focus:outline-none max-w-sm sm:max-w-md"
              />
              <span className="text-xs text-tx-disabled font-mono hidden sm:inline">
                ({tracks.length} songs)
              </span>
            </div>

            {/* Save & Play Actions */}
            <div className="flex items-center gap-3">
              {savedPlaylistId ? (
                <Link
                  href={`/playlists/${savedPlaylistId}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/30 transition-all"
                >
                  <Check className="h-4 w-4" />
                  <span>View in Library</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : (
                <button
                  onClick={handleSaveToLibrary}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-tx-active font-semibold text-xs shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                >
                  <Save className={`h-4 w-4 ${isSaving ? "animate-spin" : ""}`} />
                  <span>{isSaving ? "Saving to Library..." : "Save to My Library"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Tracks Table */}
          <div className="space-y-2">
            <AnimatePresence>
              {tracks.map((track, index) => (
                <motion.div
                  key={track.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="group flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-fuchsia-500/30 transition-all"
                >
                  {/* Left: Reorder buttons, Index, Cover, Title */}
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Reorder controls */}
                    <div className="flex flex-col items-center gap-0.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="p-1 text-tx-muted hover:text-tx-hover disabled:opacity-20"
                        title="Move Up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleMoveDown(index)}
                        disabled={index === tracks.length - 1}
                        className="p-1 text-tx-muted hover:text-tx-hover disabled:opacity-20"
                        title="Move Down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="font-mono text-xs text-tx-disabled w-5 text-center">
                      {index + 1}
                    </span>

                    {/* Cover Image */}
                    <div className="relative h-11 w-11 rounded-lg overflow-hidden bg-black/60 shrink-0">
                      <MediaImage
                        src={track.coverUrl}
                        alt={track.title}
                        className="object-cover"
                      />
                      <button
                        onClick={() =>
                          playSong({
                            id: track.id,
                            title: track.title,
                            artist: track.artist,
                            duration: track.duration || 0,
                            image: track.coverUrl || "/placeholder-album.png",
                            audio: track.audioUrl || "",
                            cover_url: track.coverUrl,
                            audio_url: track.audioUrl,
                          })
                        }
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-tx-metadata"
                        title="Play Track"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0">
                      <div className="font-medium text-tx-metadata text-sm truncate group-hover:text-fuchsia-300 transition-colors">
                        {track.title}
                      </div>
                      <div className="text-xs text-tx-secondary/80 truncate flex items-center gap-2 mt-0.5">
                        <span>{track.artist}</span>
                        {track.genre && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-tx-secondary/80">
                            {track.genre}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Familiar/Discovery Badge, Explanation, Duration, Remove */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden md:flex flex-col items-end text-right">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          track.isFamiliar
                            ? "bg-purple-500/10 border-purple-500/30 text-purple-300"
                            : "bg-cyan-500/10 border-cyan-500/30 text-cyan-300"
                        }`}
                      >
                        {track.isFamiliar ? "Familiar Favorite" : "Curated Discovery"}
                      </span>
                      <span className="text-[11px] text-tx-muted truncate max-w-xs mt-0.5 italic">
                        {track.explanation}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        addToQueue(
                          {
                            id: track.id,
                            title: track.title,
                            artist: track.artist,
                            duration: track.duration || 0,
                            image: track.coverUrl || "/placeholder-album.png",
                            audio: track.audioUrl || "",
                          },
                          { isManual: true }
                        )
                      }
                      className="p-2 rounded-lg text-neutral-400 hover:text-tx-hover hover:bg-white/10 transition-colors"
                      title="Add to queue"
                    >
                      <ListPlus className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => handleRemoveTrack(index)}
                      className="p-2 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Remove from playlist"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="relative z-10 mt-8 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-2">
        <span>Curated playlist engine uses real TuneX catalogue records</span>
        <span className="font-mono text-neutral-400">TuneX — Powered by WorldX Team</span>
      </div>
    </div>
  );
}
