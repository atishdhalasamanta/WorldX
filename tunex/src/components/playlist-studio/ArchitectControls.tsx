"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Sparkles,
  Heart,
  Cloud,
  Sun,
  Target,
  Zap,
  Flame,
  CloudRain,
  Compass,
  SunMedium,
  Search,
  X,
  SlidersHorizontal,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type {
  ArchitectConfig,
  ArchitectArtistOption,
  MoodMetadata,
  PlaylistMood,
  PlaylistDurationOption,
} from "@/types/playlist-architect";

interface ArchitectControlsProps {
  config: ArchitectConfig;
  onChangeConfig: (newConfig: ArchitectConfig) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  moods: MoodMetadata[];
  languages: string[];
  genres: Array<{ id: string; name: string }>;
  artists: ArchitectArtistOption[];
}

export function ArchitectControls({
  config,
  onChangeConfig,
  onGenerate,
  isGenerating,
  moods,
  languages,
  genres,
  artists,
}: ArchitectControlsProps) {
  const [artistSearch, setArtistSearch] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const getMoodIcon = (moodId: PlaylistMood) => {
    switch (moodId) {
      case "Romantic":
        return Heart;
      case "Chill":
        return Cloud;
      case "Happy":
        return Sun;
      case "Focus":
        return Target;
      case "Workout":
        return Zap;
      case "Party":
        return Flame;
      case "Sad":
        return CloudRain;
      case "Travel":
        return Compass;
      case "Devotional":
        return SunMedium;
      default:
        return Sparkles;
    }
  };

  const handleApplyPreset = (preset: {
    mood: PlaylistMood;
    language: string;
    duration: PlaylistDurationOption;
    genre?: string;
  }) => {
    onChangeConfig({
      ...config,
      mood: preset.mood,
      language: preset.language,
      targetDurationMinutes: preset.duration,
      genre: preset.genre || "all",
    });
  };

  const filteredArtists = artists.filter(
    (a) =>
      a.name.toLowerCase().includes(artistSearch.toLowerCase()) &&
      !config.artistIds.includes(a.id)
  );

  const selectedArtistObjects = artists.filter((a) => config.artistIds.includes(a.id));

  const toggleArtist = (artistId: string) => {
    if (config.artistIds.includes(artistId)) {
      onChangeConfig({
        ...config,
        artistIds: config.artistIds.filter((id) => id !== artistId),
      });
    } else {
      onChangeConfig({
        ...config,
        artistIds: [...config.artistIds, artistId],
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Inspiration Presets Bar */}
      <div className="p-4 rounded-2xl bg-[#060417]/80 border border-violet-500/20 shadow-[0_4px_24px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <Radio className="size-3.5 text-cyan-400 animate-pulse" /> Instant Audio Blueprints
          </span>
          <span className="text-[11px] text-violet-400/60 font-mono">1-Click Launch</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Hindi Romance", mood: "Romantic" as PlaylistMood, language: "Hindi", duration: 30 as PlaylistDurationOption, dot: "bg-rose-500" },
            { label: "Hyper Workout", mood: "Workout" as PlaylistMood, language: "all", duration: 45 as PlaylistDurationOption, dot: "bg-emerald-400" },
            { label: "Chill Frequencies", mood: "Chill" as PlaylistMood, language: "all", duration: 15 as PlaylistDurationOption, dot: "bg-cyan-400" },
            { label: "Divine Aarti", mood: "Devotional" as PlaylistMood, language: "Hindi", duration: 30 as PlaylistDurationOption, dot: "bg-amber-400" },
            { label: "Party Remix", mood: "Party" as PlaylistMood, language: "Punjabi", duration: 60 as PlaylistDurationOption, dot: "bg-fuchsia-400" },
            { label: "Focus Drive", mood: "Focus" as PlaylistMood, language: "all", duration: 45 as PlaylistDurationOption, dot: "bg-indigo-400" },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.03] hover:bg-violet-500/15 border border-violet-500/15 hover:border-cyan-500/30 text-violet-200 hover:text-tx-hover transition-all shadow-sm"
            >
              <span className={`size-2 rounded-full ${preset.dot} shadow-[0_0_6px_currentColor]`} />
              <span>{preset.label}</span>
              <span className="text-[10px] text-cyan-400/70 font-mono">
                {preset.duration}m
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. Mood Matrix */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold text-tx-primary flex items-center gap-2">
            <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4]" />
            1. Select Mood & Vibe
          </label>
          <button
            type="button"
            onClick={() => onChangeConfig({ ...config, mood: "all" })}
            className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
              config.mood === "all"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                : "text-violet-400/60 hover:text-tx-hover"
            }`}
          >
            All Moods
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {moods.map((m) => {
            const Icon = getMoodIcon(m.id);
            const isSelected = config.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeConfig({ ...config, mood: m.id })}
                className={`relative flex flex-col p-3 rounded-2xl border text-left transition-all overflow-hidden group ${
                  isSelected
                    ? "bg-gradient-to-br from-violet-900/40 via-[#0a0720] to-[#111A32] border-cyan-400/60 shadow-[0_0_24px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400/50"
                    : "bg-white/[0.02] hover:bg-violet-950/20 border-violet-500/15 hover:border-violet-500/30 text-violet-300"
                }`}
              >
                {isSelected && (
                  <div
                    className="absolute -top-12 -right-12 size-24 rounded-full blur-xl opacity-30 pointer-events-none"
                    style={{ background: m.gradient }}
                  />
                )}
                <div className="flex items-center justify-between mb-1.5">
                  <div
                    className={`size-8 rounded-xl grid place-items-center transition-transform group-hover:scale-110 ${
                      isSelected
                        ? "bg-cyan-500/20 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                        : "bg-white/[0.04] text-violet-300/80"
                    }`}
                  >
                    <Icon className="size-4" />
                  </div>
                  {isSelected && (
                    <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4]" />
                  )}
                </div>
                <span
                  className={`text-xs font-bold ${
                    isSelected ? "text-tx-active" : "text-violet-200 group-hover:text-tx-hover"
                  }`}
                >
                  {m.name}
                </span>
                <span className="text-[10px] text-violet-400/60 line-clamp-1 mt-0.5">
                  {m.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Language Selector */}
      <div className="space-y-3">
        <label className="text-sm font-bold text-tx-primary flex items-center gap-2">
          <span className="size-2 rounded-full bg-violet-400 shadow-[0_0_8px_#a855f7]" />
          2. Language Frequency
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChangeConfig({ ...config, language: "all" })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              config.language === "all"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/50 shadow-[0_0_14px_rgba(6,182,212,0.25)]"
                : "bg-white/[0.03] text-violet-300/70 hover:text-tx-hover border border-violet-500/15"
            }`}
          >
            All Languages
          </button>
          {languages.map((lang) => {
            const isSelected = config.language.toLowerCase() === lang.toLowerCase();
            return (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeConfig({ ...config, language: lang })}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-gradient-to-r from-violet-600/30 to-cyan-500/20 text-tx-primary border border-cyan-400/50 shadow-[0_0_14px_rgba(6,182,212,0.3)] font-semibold"
                    : "bg-white/[0.03] text-violet-300/70 hover:text-tx-hover hover:bg-violet-500/10 border border-violet-500/15"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Target Duration */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold text-tx-primary flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
            3. Target Duration
          </label>
          <span className="text-xs font-mono text-cyan-300/80">
            {config.targetDurationMinutes} Minutes (~{Math.round((config.targetDurationMinutes * 60) / 210)} tracks)
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {([15, 30, 45, 60] as PlaylistDurationOption[]).map((dur) => {
            const isSelected = config.targetDurationMinutes === dur;
            return (
              <button
                key={dur}
                type="button"
                onClick={() => onChangeConfig({ ...config, targetDurationMinutes: dur })}
                className={`py-3 px-2 rounded-2xl border text-center transition-all ${
                  isSelected
                    ? "bg-gradient-to-b from-cyan-500/20 via-violet-600/20 to-[#03020c] border-cyan-400 text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.3)] ring-1 ring-cyan-400/40"
                    : "bg-white/[0.02] border-violet-500/15 text-violet-300/70 hover:text-tx-hover hover:border-violet-500/30"
                }`}
              >
                <div className="text-base font-black tracking-tight">{dur}m</div>
                <div className="text-[10px] text-violet-400/60 uppercase tracking-widest mt-0.5">
                  {dur === 15 ? "Quick" : dur === 30 ? "Standard" : dur === 45 ? "Long Flow" : "Extended"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Preferred Artists & Genre Filters */}
      <div className="space-y-3">
        <label className="text-sm font-bold text-tx-metadata flex items-center gap-2">
          <span className="size-2 rounded-full bg-pink-400 shadow-[0_0_8px_#ec4899]" />
          4. Preferred Artists & Genre
        </label>

        {/* Selected Artists Pills */}
        {selectedArtistObjects.length > 0 && (
          <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-violet-950/25 border border-violet-500/20">
            {selectedArtistObjects.map((art) => (
              <span
                key={art.id}
                className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-xs font-medium shadow-[0_0_8px_rgba(6,182,212,0.2)]"
              >
                {art.photo_url && (
                  <span className="relative size-4 rounded-full overflow-hidden shrink-0">
                    <SafeImage src={art.photo_url} alt={art.name} fill className="object-cover" />
                  </span>
                )}
                <span>{art.name}</span>
                <button
                  type="button"
                  onClick={() => toggleArtist(art.id)}
                  className="hover:text-rose-300 ml-0.5"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Artist Search / Select */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-violet-400/60" />
            <input
              type="text"
              value={artistSearch}
              onChange={(e) => setArtistSearch(e.target.value)}
              placeholder="Search & prioritize favorite artists..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-black/40 border border-violet-500/20 rounded-xl text-tx-metadata placeholder:text-violet-400/40 focus:outline-none focus:border-cyan-500/40"
            />
          </div>

          {/* Quick Artist Suggestions */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-hidden">
            {filteredArtists.slice(0, 10).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => toggleArtist(art.id)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-violet-500/15 border border-violet-500/15 hover:border-cyan-500/30 text-[11px] text-violet-200 hover:text-tx-hover shrink-0 transition-colors"
              >
                {art.photo_url && (
                  <span className="relative size-4 rounded-full overflow-hidden shrink-0">
                    <SafeImage src={art.photo_url} alt={art.name} fill className="object-cover" />
                  </span>
                )}
                <span>{art.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Genre Tags */}
        <div className="pt-1">
          <div className="text-[11px] font-semibold text-violet-300/70 mb-2">Sound Genre Filter:</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChangeConfig({ ...config, genre: "all" })}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                config.genre === "all"
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                  : "bg-white/[0.02] text-violet-300/60 hover:text-tx-hover border border-violet-500/10"
              }`}
            >
              All Genres
            </button>
            {genres.map((g) => {
              const isSelected = config.genre.toLowerCase() === g.name.toLowerCase();
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, genre: g.name })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    isSelected
                      ? "bg-violet-600/30 text-tx-metadata border border-violet-500/50 shadow-[0_0_10px_rgba(139,92,246,0.3)]"
                      : "bg-white/[0.02] text-violet-300/60 hover:text-tx-hover border border-violet-500/10 hover:bg-violet-500/10"
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Smart Tuning & Advanced Filters Toggle */}
      <div className="pt-2 border-t border-violet-500/15">
        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="flex items-center gap-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
        >
          <SlidersHorizontal className="size-3.5" />
          <span>{showAdvanced ? "Hide Advanced Tuning" : "Show Advanced Tuning & Affinity Settings"}</span>
        </button>

        {showAdvanced && (
          <div className="mt-4 p-4 rounded-2xl bg-black/30 border border-violet-500/20 space-y-4 text-xs">
            {/* Include Liked */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-tx-metadata">Prioritize Liked Songs</div>
                <div className="text-[11px] text-violet-400/60">
                  Boost songs from your favorites & liked tracks list
                </div>
              </div>
              <Switch
                checked={config.includeLiked}
                onCheckedChange={(checked) =>
                  onChangeConfig({
                    ...config,
                    includeLiked: checked,
                    excludeLiked: checked ? false : config.excludeLiked,
                  })
                }
              />
            </div>

            {/* Exclude Liked */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-tx-metadata">Discovery Mode (Exclude Liked)</div>
                <div className="text-[11px] text-violet-400/60">
                  Only find brand-new tracks you haven&apos;t liked yet
                </div>
              </div>
              <Switch
                checked={config.excludeLiked}
                onCheckedChange={(checked) =>
                  onChangeConfig({
                    ...config,
                    excludeLiked: checked,
                    includeLiked: checked ? false : config.includeLiked,
                  })
                }
              />
            </div>

            {/* Avoid Recently Played */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-tx-metadata">Avoid Recently Played</div>
                <div className="text-[11px] text-violet-400/60">
                  Skip tracks you listened to in recent sessions
                </div>
              </div>
              <Switch
                checked={config.excludeRecentlyPlayed}
                onCheckedChange={(checked) =>
                  onChangeConfig({ ...config, excludeRecentlyPlayed: checked })
                }
              />
            </div>

            {/* Allow Duplicates */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-tx-metadata">Allow Duplicate Tracks</div>
                <div className="text-[11px] text-violet-400/60">
                  Repeat high-match tracks if catalogue has fewer songs than target duration
                </div>
              </div>
              <Switch
                checked={config.allowDuplicates}
                onCheckedChange={(checked) =>
                  onChangeConfig({ ...config, allowDuplicates: checked })
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="pt-2">
        <Button
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full py-6 text-sm font-bold tracking-wide uppercase rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-tx-primary shadow-[0_0_35px_rgba(6,182,212,0.45)] hover:shadow-[0_0_45px_rgba(6,182,212,0.65)] transition-all cursor-pointer border border-cyan-400/30"
        >
          {isGenerating ? (
            <div className="flex items-center gap-2">
              <span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Synthesizing Playlist...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4.5 text-cyan-200 animate-pulse" />
              <span>Architect Smart Playlist</span>
            </div>
          )}
        </Button>
      </div>
    </div>
  );
}
