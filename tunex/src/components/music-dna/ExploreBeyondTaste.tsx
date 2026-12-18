"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  Sparkles,
  Zap,
  Play,
  ListPlus,
  RefreshCw,
  Heart,
  Radio,
  SlidersHorizontal,
  Flame,
  CheckCircle2,
} from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { getDnaRecommendations, type DnaRecommendationSong } from "@/app/actions/music-dna";
import { toast } from "sonner";

interface ExploreBeyondTasteProps {
  initialRecommendations: DnaRecommendationSong[];
  availableGenres: string[];
  availableLanguages: string[];
}

type DiscoveryMode = "familiar" | "balanced" | "adventurous";

const MODES: {
  id: DiscoveryMode;
  label: string;
  sub: string;
  icon: typeof Sparkles;
  gradient: string;
  glow: string;
  border: string;
}[] = [
  {
    id: "familiar",
    label: "Familiar Favourites",
    sub: "Core comfort soundscape",
    icon: Flame,
    gradient: "from-purple-600 to-indigo-600",
    glow: "rgba(147, 51, 234, 0.4)",
    border: "border-purple-500/30",
  },
  {
    id: "balanced",
    label: "Balanced Discovery",
    sub: "Harmonic golden ratio (50/50)",
    icon: Sparkles,
    gradient: "from-cyan-500 to-blue-600",
    glow: "rgba(6, 182, 212, 0.4)",
    border: "border-cyan-500/30",
  },
  {
    id: "adventurous",
    label: "Explore Something New",
    sub: "Frontier acoustic horizon",
    icon: Compass,
    gradient: "from-fuchsia-500 to-pink-600",
    glow: "rgba(217, 70, 239, 0.4)",
    border: "border-fuchsia-500/30",
  },
];

export function ExploreBeyondTaste({
  initialRecommendations,
  availableGenres,
  availableLanguages,
}: ExploreBeyondTasteProps) {
  const [mode, setMode] = useState<DiscoveryMode>("balanced");
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("All");
  const [songs, setSongs] = useState<DnaRecommendationSong[]>(initialRecommendations);
  const [isPending, startTransition] = useTransition();

  const {
    playSong,
    playCollection,
    addToQueue,
    startTuneXFlow,
  } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const { isLiked, toggleLike } = useLikedSongs();

  const activeModeConfig = MODES.find((m) => m.id === mode) || MODES[1];

  const fetchRecommendations = (newMode = mode, newGenre = selectedGenre, newLang = selectedLanguage) => {
    startTransition(async () => {
      try {
        const results = await getDnaRecommendations({
          mode: newMode,
          genre: newGenre !== "All" ? newGenre : undefined,
          language: newLang !== "All" ? newLang : undefined,
          limit: 12,
        });
        setSongs(results);
      } catch (err) {
        console.error("Failed to load recommendations:", err);
        toast.error("Could not refresh recommendations.");
      }
    });
  };

  const handleModeChange = (newMode: DiscoveryMode) => {
    setMode(newMode);
    fetchRecommendations(newMode, selectedGenre, selectedLanguage);
  };

  const handleGenreChange = (genre: string) => {
    setSelectedGenre(genre);
    fetchRecommendations(mode, genre, selectedLanguage);
  };

  const handleLanguageChange = (lang: string) => {
    setSelectedLanguage(lang);
    fetchRecommendations(mode, selectedGenre, lang);
  };

  const handlePlaySong = (song: DnaRecommendationSong) => {
    void playSong(song);
  };

  const handlePlayAll = () => {
    if (songs.length === 0) return;
    void playCollection(songs, 0).then((ok) => {
      if (ok) toast.success(`Playing all ${songs.length} discovery recommendations`);
    });
  };

  const handleAddToQueue = (song: DnaRecommendationSong) => {
    if (addToQueue(song, { isManual: true })) {
      toast.success(`Added "${song.title}" to queue`);
    }
  };

  const handleToggleLike = async (songId: string, title: string) => {
    try {
      await toggleLike(songId);
      toast.success(isLiked(songId) ? `Removed "${title}" from Liked Songs` : `Saved "${title}" to your Library`);
    } catch {
      toast.error("Could not update likes.");
    }
  };

  return (
    <div className="rounded-[32px] border border-cyan-500/20 bg-gradient-to-b from-[#080518]/95 via-[#050312]/95 to-[#02020a] p-6 sm:p-8 md:p-10 backdrop-blur-2xl shadow-[0_0_60px_rgba(6,182,212,0.06)] relative overflow-hidden">
      {/* Background ambient glow */}
      <div
        className="absolute -top-32 right-1/4 h-80 w-80 rounded-full blur-[140px] pointer-events-none transition-colors duration-700"
        style={{ background: activeModeConfig.glow }}
      />
      <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-600/10 blur-[130px] pointer-events-none" />

      {/* Header & Controls */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold tracking-wider uppercase mb-3">
            <Compass className="h-3.5 w-3.5 animate-spin-slow" />
            <span>Harmonic Exploration Horizon</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-tx-heading flex items-center gap-3">
            <span>Explore Beyond My Taste</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-cyan-300 font-mono font-medium">
              Real Catalogue
            </span>
          </h2>
          <p className="mt-2 text-sm text-neutral-400 max-w-2xl leading-relaxed">
            Tune your discovery antenna. Toggle between familiar resonance, a calibrated 50/50 balance, or
            venture into uncharted genres matched to your acoustic frequency.
          </p>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => fetchRecommendations()}
            disabled={isPending}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-neutral-300 hover:text-tx-hover transition-all disabled:opacity-50"
            title="Refresh recommendations"
          >
            <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin text-cyan-400" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handlePlayAll}
            disabled={songs.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-tx-active font-semibold text-sm shadow-[0_0_24px_rgba(6,182,212,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Play All ({songs.length})</span>
          </button>
        </div>
      </div>

      {/* Discovery Mode Switcher */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-8">
        {MODES.map((item) => {
          const isSelected = mode === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => handleModeChange(item.id)}
              className={`relative text-left p-4 sm:p-5 rounded-2xl border transition-all duration-300 ${
                isSelected
                  ? `bg-gradient-to-br ${item.gradient}/20 ${item.border} shadow-[0_0_30px_${item.glow}]`
                  : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12]"
              }`}
            >
              <div className="flex items-start justify-between">
                <div
                  className={`p-2.5 rounded-xl bg-gradient-to-br ${
                    isSelected ? item.gradient : "from-neutral-800 to-neutral-900"
                  } text-tx-primary shadow-lg`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {isSelected && (
                  <motion.div
                    layoutId="active-mode-badge"
                    className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-tx-primary text-[11px] font-semibold tracking-wider uppercase border border-white/20"
                  >
                    <CheckCircle2 className="h-3 w-3 text-cyan-400" />
                    Active
                  </motion.div>
                )}
              </div>
              <div className="mt-3.5">
                <div className="font-bold text-tx-primary text-base tracking-tight">{item.label}</div>
                <div className="text-xs text-tx-muted mt-0.5">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Row: Genres & Languages */}
      <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-4 py-3 px-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
        {/* Genre Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full py-1">
          <span className="text-xs text-tx-disabled font-medium shrink-0 flex items-center gap-1.5 mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-tx-muted" />
            Genre:
          </span>
          {["All", ...availableGenres.slice(0, 7)].map((genre) => {
            const isActive = selectedGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => handleGenreChange(genre)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all shrink-0 ${
                  isActive
                    ? "bg-cyan-500/20 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                    : "bg-white/[0.04] border border-white/[0.08] text-tx-muted hover:text-tx-hover hover:bg-white/[0.08]"
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Language Filter */}
        {availableLanguages.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-tx-disabled font-medium">Language:</span>
            <select
              value={selectedLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-black/60 border border-white/10 text-tx-primary rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-cyan-500"
            >
              <option value="All">All Languages</option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Songs Grid */}
      <div className="relative z-10 mt-8">
        {isPending ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 h-48"
              />
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-white/10 bg-white/[0.01]">
            <Compass className="h-10 w-10 text-cyan-400/60 mx-auto animate-spin-slow mb-3" />
            <h3 className="text-lg font-bold text-tx-heading">No exact harmonic matches found</h3>
            <p className="text-sm text-neutral-400 mt-1 max-w-md mx-auto">
              Try switching your discovery mode or resetting genre filters to reveal broader catalogue tracks.
            </p>
            <button
              onClick={() => {
                setSelectedGenre("All");
                setSelectedLanguage("All");
                fetchRecommendations(mode, "All", "All");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/30 transition-all"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout">
              {songs.map((song, idx) => {
                const isCurrentPlaying = currentSong?.id === song.id && isPlaying;
                const liked = isLiked(song.id);

                return (
                  <motion.div
                    key={song.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25, delay: idx * 0.03 }}
                    className="group relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-black/40 p-4 hover:border-cyan-500/40 hover:bg-white/[0.07] transition-all duration-300 hover:shadow-[0_8px_30px_rgba(6,182,212,0.15)] overflow-hidden"
                  >
                    {/* Top Row: Cover, Info, Play overlay */}
                    <div>
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/60 shadow-lg">
                        <MediaImage
                          src={song.cover_url || song.image}
                          alt={song.title}
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Affinity badge */}
                        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-cyan-400/40 text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1 shadow-md">
                          <Zap className="h-3 w-3 text-cyan-400" />
                          <span>{song.dnaAffinity}%</span>
                        </div>

                        {/* Genre pill if available */}
                        {song.genre && (
                          <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-medium text-neutral-300 border border-white/10">
                            {song.genre}
                          </div>
                        )}

                        {/* Play trigger overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
                          <button
                            onClick={() => handlePlaySong(song)}
                            className="p-3.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-tx-active shadow-xl hover:scale-110 active:scale-95 transition-all"
                            title="Play song"
                          >
                            <Play className="h-5 w-5 fill-current ml-0.5" />
                          </button>
                          <button
                            onClick={() => handleAddToQueue(song)}
                            className="p-3 rounded-full bg-black/70 border border-white/20 text-tx-primary hover:bg-white/20 hover:scale-110 active:scale-95 transition-all"
                            title="Add to queue"
                          >
                            <ListPlus className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Playing equalizer indicator */}
                        {isCurrentPlaying && (
                          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-0.5 px-2 py-1 rounded-full bg-cyan-500/90 text-tx-primary text-xs shadow-lg">
                            <span className="w-1 h-3 bg-white rounded-full animate-bounce" />
                            <span className="w-1 h-4 bg-white rounded-full animate-bounce [animation-delay:150ms]" />
                            <span className="w-1 h-2 bg-white rounded-full animate-bounce [animation-delay:300ms]" />
                          </div>
                        )}
                      </div>

                      {/* Song Title & Artist */}
                      <div className="mt-3.5">
                        <h4 className="font-semibold text-tx-heading text-sm truncate tracking-tight group-hover:text-tx-hover transition-colors">
                          {song.title}
                        </h4>
                        <p className="text-xs text-tx-secondary/80 truncate mt-0.5">{song.artist}</p>
                      </div>
                    </div>

                    {/* Bottom: DNA Match Explanation & Actions */}
                    <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <p className="text-[11px] text-tx-muted line-clamp-1 italic">
                        {song.dnaReason}
                      </p>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleToggleLike(song.id, song.title)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            liked
                              ? "text-rose-500 hover:text-rose-400 bg-rose-500/10"
                              : "text-tx-disabled hover:text-tx-hover hover:bg-white/10"
                          }`}
                          title={liked ? "Remove from Library" : "Save to Library"}
                        >
                          <Heart className={`h-4 w-4 ${liked ? "fill-rose-500" : ""}`} />
                        </button>
                        <button
                          onClick={() => {
                            startTuneXFlow(song, { startPlayback: true });
                            toast.success(`Starting TuneX Flow Radio from "${song.title}"`);
                          }}
                          className="p-1.5 rounded-lg text-tx-disabled hover:text-cyan-400 hover:bg-white/10 transition-colors"
                          title="Start TuneX Flow Radio"
                        >
                          <Radio className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <div className="relative z-10 mt-8 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between text-xs text-tx-disabled gap-2">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          Harmonic Affinity Matrix verified against TuneX audio library
        </span>
        <span className="font-mono text-tx-muted">TuneX — Powered by WorldX Team</span>
      </div>
    </div>
  );
}
