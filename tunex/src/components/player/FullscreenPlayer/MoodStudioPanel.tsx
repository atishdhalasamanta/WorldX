"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Compass,
  Headphones,
  Coffee,
  Heart,
  Zap,
  Sparkles,
  Film,
  Moon,
  Play,
  Pause,
  Plus,
  Check,
  ListPlus,
  Loader2,
  RefreshCw,
  Radio,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type MoodId =
  | "focus"
  | "chill"
  | "romantic"
  | "energetic"
  | "devotional"
  | "cinematic"
  | "late_night";

export interface MoodConfig {
  id: MoodId;
  label: string;
  tagline: string;
  queryParam: string;
  icon: typeof Compass;
  accentColor: string;
  borderColor: string;
  bgGradient: string;
  keywords: string[];
}

export const LISTENING_MOODS: MoodConfig[] = [
  {
    id: "focus",
    label: "Focus",
    tagline: "Lo-Fi, ambient beats & deep concentration instrumentals",
    queryParam: "focus",
    icon: Headphones,
    accentColor: "text-cyan-400",
    borderColor: "border-cyan-500/40",
    bgGradient: "from-cyan-950/40 via-blue-950/20 to-transparent",
    keywords: ["focus", "ambient", "study", "lofi", "instrumental", "calm", "piano"],
  },
  {
    id: "chill",
    label: "Chill",
    tagline: "Slow acoustic, relaxed melodies & evening downtime",
    queryParam: "chill",
    icon: Coffee,
    accentColor: "text-emerald-400",
    borderColor: "border-emerald-500/40",
    bgGradient: "from-emerald-950/40 via-teal-950/20 to-transparent",
    keywords: ["chill", "acoustic", "relax", "lounge", "slow", "peaceful", "indie"],
  },
  {
    id: "romantic",
    label: "Romantic",
    tagline: "Love ballads, soulful duets & heartfelt melodies",
    queryParam: "romantic",
    icon: Heart,
    accentColor: "text-rose-400",
    borderColor: "border-rose-500/40",
    bgGradient: "from-rose-950/40 via-fuchsia-950/20 to-transparent",
    keywords: ["romantic", "love", "heart", "ballad", "soulful", "duet", "romance"],
  },
  {
    id: "energetic",
    label: "Energetic",
    tagline: "High-BPM club anthems, workout pumps & electric beats",
    queryParam: "energetic",
    icon: Zap,
    accentColor: "text-amber-400",
    borderColor: "border-amber-500/40",
    bgGradient: "from-amber-950/40 via-orange-950/20 to-transparent",
    keywords: ["energetic", "dance", "workout", "electronic", "club", "upbeat", "edm", "party"],
  },
  {
    id: "devotional",
    label: "Devotional",
    tagline: "Sacred chants, meditative peace & soulful hymns",
    queryParam: "devotional",
    icon: Sparkles,
    accentColor: "text-violet-400",
    borderColor: "border-violet-500/40",
    bgGradient: "from-violet-950/40 via-purple-950/20 to-transparent",
    keywords: ["devotional", "bhajan", "spiritual", "sacred", "chant", "meditation", "peace"],
  },
  {
    id: "cinematic",
    label: "Cinematic",
    tagline: "Epic movie scores, sweeping strings & soundtrack drama",
    queryParam: "cinematic",
    icon: Film,
    accentColor: "text-indigo-400",
    borderColor: "border-indigo-500/40",
    bgGradient: "from-indigo-950/40 via-violet-950/20 to-transparent",
    keywords: ["cinematic", "soundtrack", "score", "epic", "orchestral", "movie", "dramatic"],
  },
  {
    id: "late_night",
    label: "Late Night",
    tagline: "Midnight synthwave, dark R&B & atmospheric shadows",
    queryParam: "late_night",
    icon: Moon,
    accentColor: "text-fuchsia-400",
    borderColor: "border-fuchsia-500/40",
    bgGradient: "from-fuchsia-950/40 via-purple-950/20 to-transparent",
    keywords: ["late night", "midnight", "synthwave", "dark", "r&b", "night", "mellow"],
  },
];

type MoodStudioPanelProps = {
  onClose?: () => void;
};

export function MoodStudioPanel({ onClose: _onClose }: MoodStudioPanelProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const songsInCatalogue = usePlayerStore((s) => s.songs);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const [selectedMoodId, setSelectedMoodId] = useState<MoodId>("focus");
  const [moodTracks, setMoodTracks] = useState<Song[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const currentMoodConfig = useMemo(() => {
    return LISTENING_MOODS.find((m) => m.id === selectedMoodId) || LISTENING_MOODS[0];
  }, [selectedMoodId]);

  const loadMoodSongs = useCallback(
    async (moodConfig: MoodConfig) => {
      await Promise.resolve();
      setIsLoading(true);
      setLoadError(null);

      try {
        const res = await fetch("/api/player/mood-radio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mood: moodConfig.queryParam, limit: 16 }),
        });

        let fetchedSongs: Song[] = [];

        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data?.songs)) {
            fetchedSongs = json.data.songs;
          }
        }

        const keywords = moodConfig.keywords;
        const matchingLocal = songsInCatalogue.filter((s) => {
          if (!s || !s.audio) return false;
          const hay = `${s.mood || ""} ${s.genre || ""} ${s.title || ""} ${s.artist || ""}`.toLowerCase();
          return keywords.some((kw) => hay.includes(kw));
        });

        const combined = new Map<string, Song>();
        for (const s of [...fetchedSongs, ...matchingLocal]) {
          if (s && s.id && s.audio && !combined.has(String(s.id))) {
            combined.set(String(s.id), s);
          }
        }

        const finalResults = Array.from(combined.values()).slice(0, 20);
        setMoodTracks(finalResults);
      } catch (err) {
        console.warn("[MoodStudioPanel] Failed to load mood tracks:", err);
        setLoadError("Failed to fetch tracks for this mood. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [songsInCatalogue]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (!cancelled) {
        void loadMoodSongs(currentMoodConfig);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentMoodConfig, loadMoodSongs]);

  const handlePlaySong = (song: Song) => {
    if (currentSong?.id === song.id) {
      togglePlay();
    } else {
      playSong(song);
      toast.success(`Playing ${song.title}`, {
        description: `Now tuned to ${currentMoodConfig.label} mood`,
      });
    }
  };

  const handleAddSongToQueue = (song: Song) => {
    addToQueue(song, {
      isManual: true,
      explanation: {
        reason: `Matched ${currentMoodConfig.label} mood vibe`,
        matchType: "mood",
        matchedValue: currentMoodConfig.label,
      },
    });
    setAddedIds((prev) => new Set(prev).add(String(song.id)));
    toast.success(`Added "${song.title}" to Queue`, {
      description: `Tagged under ${currentMoodConfig.label}`,
    });
  };

  const handleAddAllToQueue = () => {
    if (moodTracks.length === 0) return;
    let count = 0;
    for (const song of moodTracks) {
      if (!addedIds.has(String(song.id))) {
        addToQueue(song, {
          isManual: true,
          explanation: {
            reason: `From ${currentMoodConfig.label} Listening Studio`,
            matchType: "mood",
            matchedValue: currentMoodConfig.label,
          },
        });
        count++;
      }
    }
    setAddedIds(new Set(moodTracks.map((s) => String(s.id))));
    toast.success(`Added ${count} songs to Queue`, {
      description: `Ready for your ${currentMoodConfig.label} listening session`,
    });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-black/40 backdrop-blur-2xl">
      {/* 1. Header with Mood Studio Branding */}
      <div className="flex items-center justify-between border-b border-cyan-500/15 p-4">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-300">
            <Compass className="size-4 animate-spin-slow" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-wider uppercase text-tx-heading flex items-center gap-1.5">
              Listening Mood Studio
              <span className="text-[9px] font-mono font-bold text-cyan-400 bg-cyan-500/15 px-1.5 py-0.2 rounded">
                LIVE
              </span>
            </h3>
            <p className="text-[10px] text-cyan-200/60">
              Curated atmospheres built from real catalogue songs
            </p>
          </div>
        </div>

        {moodTracks.length > 0 && (
          <button
            type="button"
            onClick={handleAddAllToQueue}
            className="flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-950/40 px-3 py-1 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-tx-hover transition shadow-[0_0_10px_rgba(6,182,212,0.15)]"
          >
            <ListPlus className="size-3.5" />
            <span className="hidden sm:inline">Add All to Queue</span>
          </button>
        )}
      </div>

      {/* 2. Horizontal Mood Selector Badges */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-cyan-500/10 p-3 no-scrollbar shrink-0">
        {LISTENING_MOODS.map((mood) => {
          const isSelected = mood.id === selectedMoodId;
          const IconComponent = mood.icon;

          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => setSelectedMoodId(mood.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition border",
                isSelected
                  ? cn(
                      "bg-gradient-to-r text-tx-primary shadow-lg",
                      mood.bgGradient,
                      mood.borderColor,
                      "shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    )
                  : "border-cyan-500/15 bg-black/30 text-cyan-200/60 hover:border-cyan-500/30 hover:text-cyan-100"
              )}
            >
              <IconComponent className={cn("size-3.5", isSelected ? mood.accentColor : "text-cyan-400/60")} />
              <span>{mood.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Mood Atmosphere Banner */}
      <div
        className={cn(
          "flex items-center justify-between border-b px-4 py-2.5 transition bg-gradient-to-r",
          currentMoodConfig.bgGradient,
          currentMoodConfig.borderColor
        )}
      >
        <p className="text-xs text-tx-primary font-medium truncate">
          {currentMoodConfig.tagline}
        </p>
        <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0 ml-2">
          {moodTracks.length} {moodTracks.length === 1 ? "track" : "tracks"}
        </span>
      </div>

      {/* 4. Mood Tracks List / Empty State / Loading State */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-48 space-y-3 text-cyan-300">
            <Loader2 className="size-6 animate-spin" />
            <p className="text-xs text-cyan-200/70 font-medium">
              Discovering tracks tuned to {currentMoodConfig.label}...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center h-48 space-y-3 text-center p-4">
            <p className="text-xs text-red-300">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadMoodSongs(currentMoodConfig)}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:text-tx-hover"
            >
              <RefreshCw className="size-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : moodTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 space-y-3 text-center p-6 rounded-2xl border border-dashed border-cyan-500/20 bg-cyan-950/10">
            <Radio className="size-8 text-cyan-400/40" />
            <div>
              <p className="text-xs font-semibold text-tx-primary">
                No songs tagged for {currentMoodConfig.label} yet
              </p>
              <p className="text-[11px] text-cyan-200/50 mt-1 max-w-xs">
                TuneX continuously updates mood classifications. Select another mood or explore the main catalogue.
              </p>
            </div>
          </div>
        ) : (
          moodTracks.map((song) => {
            const isCurrentPlaying = currentSong?.id === song.id;
            const isAdded = addedIds.has(String(song.id));

            return (
              <div
                key={song.id}
                className={cn(
                  "group flex items-center justify-between gap-3 p-2 rounded-xl border transition",
                  isCurrentPlaying
                    ? "border-cyan-400/50 bg-cyan-500/15 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                    : "border-cyan-500/10 bg-cyan-950/20 hover:border-cyan-400/30 hover:bg-cyan-900/30"
                )}
              >
                {/* Artwork & Play overlay */}
                <div className="relative size-11 rounded-lg overflow-hidden shrink-0 border border-cyan-500/20">
                  <SafeImage
                    src={song.image || "/covers/default.png"}
                    alt={song.title}
                    fill
                    className="object-cover"
                    sizes="44px"
                  />
                  <button
                    type="button"
                    onClick={() => handlePlaySong(song)}
                    aria-label={`Play ${song.title}`}
                    className="absolute inset-0 bg-black/60 grid place-items-center opacity-0 group-hover:opacity-100 transition"
                  >
                    {isCurrentPlaying && isPlaying ? (
                      <Pause className="size-4 text-cyan-300" />
                    ) : (
                      <Play className="size-4 text-cyan-300 fill-current" />
                    )}
                  </button>
                  {isCurrentPlaying && (
                    <div className="absolute top-1 right-1 size-2 rounded-full bg-cyan-400 animate-ping" />
                  )}
                </div>

                {/* Song Info */}
                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "text-xs font-semibold truncate",
                      isCurrentPlaying ? "text-cyan-200 font-bold" : "text-tx-primary"
                    )}
                  >
                    {song.title}
                  </p>
                  <p className="text-[10px] text-cyan-200/60 truncate">
                    {song.artist}
                    {song.genre ? ` · ${song.genre}` : ""}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => handlePlaySong(song)}
                        className="grid size-8 place-items-center rounded-lg text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                      >
                        {isCurrentPlaying && isPlaying ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      {isCurrentPlaying && isPlaying ? "Pause" : "Play Now"}
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => handleAddSongToQueue(song)}
                        disabled={isAdded}
                        className={cn(
                          "grid size-8 place-items-center rounded-lg transition",
                          isAdded
                            ? "text-emerald-400 bg-emerald-950/40"
                            : "text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover"
                        )}
                      >
                        {isAdded ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      {isAdded ? "Added to queue" : "Add to queue"}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default MoodStudioPanel;
