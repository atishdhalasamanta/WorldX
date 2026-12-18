"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import {
  Sparkles,
  Play,
  Shuffle,
  SlidersHorizontal,
  Check,
  Heart,
  Disc3,
  Globe2,
  Music2,
  BookmarkCheck,
  ListMusic,
} from "lucide-react";
import { toast } from "sonner";
import { TUNEX_MOODS, songMatchesMood, type MoodDefinition } from "@/lib/moods/catalog";
import type { ScoredTrack } from "@/lib/services/ai-recommendations";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { mapDbSongsToPlayer, mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import SafeImage from "@/components/ui/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatDuration } from "@/lib/utils";

interface MoodDiscoveryClientProps {
  songs: ScoredTrack[];
  initialSavedMoods: string[];
  initialMood?: string;
}

export function MoodDiscoveryClient({
  songs,
  initialSavedMoods,
  initialMood,
}: MoodDiscoveryClientProps) {
  const { isSignedIn } = useUser();
  const reduceMotion = useReducedMotion();
  const { playSong, playCollection } = usePlaybackAccess();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [selectedMoodId, setSelectedMoodId] = useState<string>(
    initialMood && TUNEX_MOODS.some((m) => m.id === initialMood.toLowerCase())
      ? initialMood.toLowerCase()
      : "happy"
  );
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [savedMoods, setSavedMoods] = useState<string[]>(initialSavedMoods);
  const [savingMood, setSavingMood] = useState(false);

  const activeMood: MoodDefinition = useMemo(
    () => TUNEX_MOODS.find((m) => m.id === selectedMoodId) || TUNEX_MOODS[0],
    [selectedMoodId]
  );

  // Extract real genres & languages from the TuneX catalog
  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      if (s.genre) {
        s.genre
          .split(/[,/&]+/)
          .map((g) => g.trim())
          .filter(Boolean)
          .forEach((g) => set.add(g));
      }
    }
    return Array.from(set).sort();
  }, [songs]);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      if (s.language) {
        s.language
          .split(/[,/&]+/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((l) => set.add(l));
      }
    }
    return Array.from(set).sort();
  }, [songs]);

  // Score and filter songs for selected mood + genre/language filters
  const moodTracks = useMemo(() => {
    const filtered = songs.filter((s) => {
      if (genreFilter !== "all") {
        if (!(s.genre || "").toLowerCase().includes(genreFilter.toLowerCase())) {
          return false;
        }
      }
      if (languageFilter !== "all") {
        if (!(s.language || "").toLowerCase().includes(languageFilter.toLowerCase())) {
          return false;
        }
      }
      return true;
    });

    const scored = filtered
      .map((s) => ({
        song: s,
        moodScore: songMatchesMood(s, activeMood),
      }))
      .sort((a, b) => b.moodScore - a.moodScore || b.song.score - a.song.score);

    const exactMatches = scored.filter((item) => item.moodScore > 0).map((item) => item.song);
    return exactMatches.length > 0 ? exactMatches : scored.map((item) => item.song).slice(0, 12);
  }, [songs, activeMood, genreFilter, languageFilter]);

  const isExactMoodAvailable = useMemo(
    () => songs.some((s) => songMatchesMood(s, activeMood) > 0),
    [songs, activeMood]
  );

  // Build Mood-based Playlists from the 12 moods
  const moodPlaylists = useMemo(() => {
    return TUNEX_MOODS.map((m) => {
      const matched = songs
        .map((s) => ({ s, score: songMatchesMood(s, m) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.s);
      return {
        mood: m,
        tracks: matched,
        cover: matched[0]?.cover_url || "/covers/default.png",
      };
    }).filter((p) => p.tracks.length > 0);
  }, [songs]);

  const handlePlayAll = useCallback(
    (tracks: ScoredTrack[], shuffle = false) => {
      if (tracks.length === 0) {
        toast.info("No tracks match the current filters.");
        return;
      }
      const list = shuffle ? [...tracks].sort(() => Math.random() - 0.5) : tracks;
      const mapped = mapDbSongsToPlayer(list as unknown as Parameters<typeof mapDbSongsToPlayer>[0]);
      playCollection(mapped, 0, { type: "mood", id: activeMood.id, ref: activeMood.name });
    },
    [playCollection, activeMood]
  );

  const handlePlaySingle = useCallback(
    (song: ScoredTrack) => {
      const mapped = mapDbSongToPlayer(song as unknown as Parameters<typeof mapDbSongToPlayer>[0]);
      void playSong(mapped, { context: { type: "mood", id: activeMood.id, ref: activeMood.name } });
    },
    [playSong, activeMood]
  );

  const handleToggleFavoriteMood = async (moodId: string) => {
    if (!isSignedIn) {
      toast.info("Sign in to save your preferred moods for personalized mixes.");
      return;
    }
    const next = savedMoods.includes(moodId)
      ? savedMoods.filter((m) => m !== moodId)
      : [...savedMoods, moodId];

    setSavedMoods(next);
    setSavingMood(true);
    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ preferred_moods: next }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success(
        next.includes(moodId)
          ? `Added "${activeMood.name}" to your taste profile`
          : `Removed "${activeMood.name}" from your taste profile`
      );
    } catch {
      toast.error("Failed to save mood preference");
    } finally {
      setSavingMood(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-10 select-none">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <Badge className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs">
            <Sparkles className="size-3.5 mr-1.5" />
            Mood Discovery Studio
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
            Choose Your Sonic Mood
          </h1>
          <p className="text-sm text-[#8291AA] max-w-2xl">
            Manually select how you feel or what you&apos;re doing. Filter by genre and language, save favorite moods to train your AI recommendations, and launch one-click playback.
          </p>
        </div>

        {/* Genre & Language Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={genreFilter} onValueChange={setGenreFilter}>
            <SelectTrigger className="w-[155px] bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] rounded-xl">
              <Disc3 className="size-3.5 text-cyan-400 mr-1.5" />
              <SelectValue placeholder="All Genres" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All Genres</SelectItem>
              {availableGenres.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={languageFilter} onValueChange={setLanguageFilter}>
            <SelectTrigger className="w-[155px] bg-[#111A32] border-[#263451] text-xs text-[#F8FAFC] rounded-xl">
              <Globe2 className="size-3.5 text-indigo-400 mr-1.5" />
              <SelectValue placeholder="All Languages" />
            </SelectTrigger>
            <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
              <SelectItem value="all">All Languages</SelectItem>
              {availableLanguages.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 12 Mood Categories Selector Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#8291AA]">
            12 Curated Mood Dimensions
          </h2>
          {savedMoods.length > 0 && (
            <span className="text-xs text-cyan-300 flex items-center gap-1">
              <BookmarkCheck className="size-3.5" />
              {savedMoods.length} saved in profile
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {TUNEX_MOODS.map((mood) => {
            const isSelected = mood.id === selectedMoodId;
            const isSaved = savedMoods.includes(mood.id);
            return (
              <motion.button
                key={mood.id}
                type="button"
                whileHover={reduceMotion ? {} : { y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedMoodId(mood.id)}
                className={cn(
                  "relative text-left rounded-2xl p-3.5 border transition-all bg-gradient-to-br backdrop-blur-xl",
                  mood.accentGradient,
                  isSelected
                    ? "border-cyan-400 ring-2 ring-cyan-400/30 shadow-[0_0_25px_rgba(6,182,212,0.2)]"
                    : mood.borderClass
                )}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="font-display font-bold text-sm text-[#F8FAFC]">
                    {mood.name}
                  </span>
                  {isSaved && <Heart className="size-3.5 text-cyan-400 fill-cyan-400 shrink-0" />}
                </div>
                <p className="text-[11px] text-[#B8C4D9] line-clamp-1">{mood.tagline}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Active Mood Spotlight + Personalized Tracks */}
      <section className="rounded-3xl border border-[#263451] bg-[#0D1426]/90 p-5 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#263451] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
                {activeMood.name} Radio & Mix
              </h2>
              <Badge className={cn("text-xs border", activeMood.badgeClass)}>
                {activeMood.tagline}
              </Badge>
            </div>
            <p className="text-sm text-[#8291AA]">{activeMood.description}</p>
            {!isExactMoodAvailable && (
              <p className="text-xs text-indigo-300">
                Showing closest personalized matches from the TuneX catalogue.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={() => handlePlayAll(moodTracks, false)}
              disabled={moodTracks.length === 0}
              className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold gap-2 shadow-[0_0_20px_rgba(6,182,212,0.25)]"
            >
              <Play className="size-4 fill-current" />
              Play {activeMood.name}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handlePlayAll(moodTracks, true)}
              disabled={moodTracks.length === 0}
              className="rounded-xl border-[#263451] bg-[#111A32] text-[#F8FAFC] hover:border-cyan-400/50 gap-2"
            >
              <Shuffle className="size-4 text-cyan-400" />
              Shuffle
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={savingMood}
              onClick={() => handleToggleFavoriteMood(activeMood.id)}
              className={cn(
                "rounded-xl border-[#263451] bg-[#111A32] gap-2",
                savedMoods.includes(activeMood.id)
                  ? "border-cyan-400/50 text-cyan-300"
                  : "text-[#B8C4D9]"
              )}
            >
              {savedMoods.includes(activeMood.id) ? (
                <>
                  <Check className="size-4 text-cyan-400" />
                  Saved Mood
                </>
              ) : (
                <>
                  <Heart className="size-4" />
                  Save Mood
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Tracklist */}
        {moodTracks.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <SlidersHorizontal className="size-8 text-cyan-400/60 mx-auto" />
            <p className="text-sm font-semibold text-[#F8FAFC]">No tracks match these filters</p>
            <p className="text-xs text-[#8291AA]">
              Try resetting the genre or language filter to explore all {activeMood.name} tracks.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setGenreFilter("all");
                setLanguageFilter("all");
              }}
              className="mt-2 border-[#263451] bg-[#111A32]"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {moodTracks.map((track, idx) => {
              const active = currentSong?.id === track.id && isPlaying;
              return (
                <div
                  key={track.id}
                  onClick={() => handlePlaySingle(track)}
                  className={cn(
                    "group flex items-center justify-between gap-3 rounded-2xl border p-3 cursor-pointer transition-all",
                    active
                      ? "border-cyan-400/60 bg-[#17213B]"
                      : "border-[#263451] bg-[#111A32]/75 hover:border-indigo-500/50 hover:bg-[#17213B]"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-center text-xs font-mono text-[#8291AA]">
                      {idx + 1}
                    </span>
                    <div className="relative size-12 rounded-xl overflow-hidden shrink-0 border border-[#263451]">
                      <SafeImage
                        src={track.cover_url || "/covers/default.png"}
                        alt={track.title}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate group-hover:text-cyan-300 transition-colors">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#8291AA] truncate">{track.artist}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {track.genre && (
                          <span className="text-[10px] text-cyan-300/80">{track.genre.split(",")[0]}</span>
                        )}
                        {track.language && (
                          <span className="text-[10px] text-indigo-300/80">• {track.language.split(/[,/]/)[0]}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono text-[#8291AA]">
                      {formatDuration(track.duration)}
                    </span>
                    <div className="size-8 rounded-full bg-cyan-500/15 border border-cyan-400/30 grid place-items-center text-cyan-300 group-hover:bg-cyan-400 group-hover:text-black transition">
                      <Play className="size-3.5 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Mood-Based Curated Playlists */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ListMusic className="size-5 text-indigo-400" />
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
            Mood-Based Playlists
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {moodPlaylists.map(({ mood, tracks, cover }) => (
            <div
              key={mood.id}
              onClick={() => {
                setSelectedMoodId(mood.id);
                handlePlayAll(tracks, false);
              }}
              className="group cursor-pointer rounded-2xl border border-[#263451] bg-[#111A32]/80 p-4 hover:border-cyan-400/50 hover:bg-[#17213B] transition-all space-y-3"
            >
              <div className="relative aspect-square rounded-xl overflow-hidden border border-[#263451]">
                <SafeImage src={cover} alt={mood.name} fill sizes="240px" className="object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080b16]/90 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <Badge className={cn("text-[10px] border", mood.badgeClass)}>
                    {mood.name} Mix
                  </Badge>
                  <div className="size-9 rounded-full bg-cyan-400 text-black grid place-items-center shadow-lg opacity-90 group-hover:scale-110 transition">
                    <Play className="size-4 fill-current ml-0.5" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#F8FAFC]">{mood.name} Frequencies</h3>
                <p className="text-xs text-[#8291AA] flex items-center gap-1 mt-0.5">
                  <Music2 className="size-3 text-cyan-400" />
                  {tracks.length} tracks • One-click playback
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
