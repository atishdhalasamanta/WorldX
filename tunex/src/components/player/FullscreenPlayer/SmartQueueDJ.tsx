"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Sparkles,
  Play,
  Plus,
  X,
  ListPlus,
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { Song, RecommendationExplanation } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface SuggestedTrack {
  song: Song;
  explanation: RecommendationExplanation;
}

export function SmartQueueDJ() {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const queueEntries = usePlayerStore((s) => s.queueEntries);
  const songsInCatalogue = usePlayerStore((s) => s.songs);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const addToQueueNext = usePlayerStore((s) => s.addToQueueNext);
  const playSong = usePlayerStore((s) => s.playSong);
  const [suggestions, setSuggestions] = useState<SuggestedTrack[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());

  // Existing queue IDs to avoid duplicate recommendations
  const queuedSongIds = useMemo(() => {
    const ids = new Set<string>();
    if (currentSong?.id) ids.add(String(currentSong.id));
    for (const q of queueEntries) {
      if (q.songId) ids.add(String(q.songId));
    }
    return ids;
  }, [currentSong, queueEntries]);

  // Fetch contextual recommendations based on current track's metadata
  const fetchSmartSuggestions = useCallback(async () => {
    if (!currentSong) return;
    await Promise.resolve();
    setIsLoading(true);

    try {
      const excludeList = Array.from(queuedSongIds).concat(Array.from(rejectedIds));
      const params = new URLSearchParams();
      if (currentSong.genre) params.set("genre", currentSong.genre);
      if (currentSong.artist) params.set("artist", currentSong.artist);
      if (currentSong.album) params.set("album", currentSong.album);
      if (excludeList.length > 0) params.set("exclude", excludeList.slice(0, 30).join(","));
      params.set("limit", "10");

      let candidateSongs: Song[] = [];

      // 1. Query /api/player/continue
      const res = await fetch(`/api/player/continue?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.songs)) {
          candidateSongs = json.songs;
        }
      }

      // 2. Query /api/player/tunex-flow if needed
      if (candidateSongs.length < 5) {
        try {
          const flowRes = await fetch("/api/player/tunex-flow", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "song",
              id: currentSong.id,
              limit: 8,
              excludeIds: excludeList,
            }),
          });
          if (flowRes.ok) {
            const flowJson = await flowRes.json();
            if (flowJson.success && Array.isArray(flowJson.data?.songs)) {
              candidateSongs = [...candidateSongs, ...flowJson.data.songs];
            }
          }
        } catch {
          // ignore fallback error
        }
      }

      // 3. Fallback to in-memory catalogue matching artist, genre, or mood
      if (candidateSongs.length < 4) {
        const localMatches = songsInCatalogue.filter((s) => {
          if (!s || !s.id || !s.audio) return false;
          const id = String(s.id);
          if (excludeList.includes(id)) return false;
          return (
            (currentSong.genre && s.genre?.toLowerCase() === currentSong.genre.toLowerCase()) ||
            (currentSong.artist && s.artist?.toLowerCase() === currentSong.artist.toLowerCase()) ||
            (currentSong.mood && s.mood?.toLowerCase() === currentSong.mood.toLowerCase())
          );
        });
        candidateSongs = [...candidateSongs, ...localMatches];
      }

      // Filter and annotate with explanations
      const uniqueMap = new Map<string, SuggestedTrack>();

      for (const s of candidateSongs) {
        if (!s || !s.id || !s.audio) continue;
        const id = String(s.id);
        if (queuedSongIds.has(id) || rejectedIds.has(id) || uniqueMap.has(id)) continue;

        let explanation: RecommendationExplanation;

        if (currentSong.artist && s.artist?.toLowerCase() === currentSong.artist.toLowerCase()) {
          explanation = {
            reason: `More by ${s.artist}`,
            matchType: "artist",
            matchedValue: s.artist,
          };
        } else if (currentSong.genre && s.genre?.toLowerCase() === currentSong.genre.toLowerCase()) {
          explanation = {
            reason: `Matches ${s.genre} genre`,
            matchType: "genre",
            matchedValue: s.genre,
          };
        } else if (currentSong.language && s.language === currentSong.language) {
          explanation = {
            reason: `Same ${s.language} language`,
            matchType: "language",
            matchedValue: s.language,
          };
        } else if (currentSong.mood && s.mood === currentSong.mood) {
          explanation = {
            reason: `Similar ${s.mood} mood`,
            matchType: "mood",
            matchedValue: s.mood,
          };
        } else {
          explanation = {
            reason: "Popular in TuneX catalogue",
            matchType: "trending",
          };
        }

        uniqueMap.set(id, { song: s, explanation });
        if (uniqueMap.size >= 6) break;
      }

      setSuggestions(Array.from(uniqueMap.values()));
    } catch (err) {
      console.warn("[SmartQueueDJ] Failed to fetch smart suggestions:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentSong, queuedSongIds, rejectedIds, songsInCatalogue]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (!cancelled) {
        void fetchSmartSuggestions();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchSmartSuggestions]);

  const handleAccept = (item: SuggestedTrack) => {
    addToQueue(item.song, {
      isManual: false,
      explanation: item.explanation,
    });
    setSuggestions((prev) => prev.filter((s) => s.song.id !== item.song.id));
    toast.success(`Queued "${item.song.title}"`, {
      description: item.explanation.reason,
    });
  };

  const handleAcceptNext = (item: SuggestedTrack) => {
    addToQueueNext(item.song, {
      isManual: true,
      explanation: item.explanation,
    });
    setSuggestions((prev) => prev.filter((s) => s.song.id !== item.song.id));
    toast.success(`Playing Next: "${item.song.title}"`, {
      description: item.explanation.reason,
    });
  };

  const handleReject = (item: SuggestedTrack) => {
    setRejectedIds((prev) => new Set(prev).add(String(item.song.id)));
    setSuggestions((prev) => prev.filter((s) => s.song.id !== item.song.id));
    toast.info(`Dismissed suggestion`, {
      description: `TuneX DJ won't recommend "${item.song.title}" again in this session`,
    });
  };

  const handleAcceptAll = () => {
    let count = 0;
    for (const item of suggestions) {
      addToQueue(item.song, {
        isManual: false,
        explanation: item.explanation,
      });
      count++;
    }
    setSuggestions([]);
    toast.success(`Added ${count} songs to Queue`, {
      description: `Continuity flow uninterrupted`,
    });
  };

  if (!currentSong) return null;

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-cyan-950/25 via-black/40 to-black/60 p-3.5 backdrop-blur-xl space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-xl bg-gradient-to-tr from-cyan-500/30 to-violet-500/30 border border-cyan-400/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Sparkles className="size-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-tx-heading flex items-center gap-1.5">
              Smart Queue DJ
              <span className="text-[9px] font-mono text-cyan-400 bg-cyan-500/15 px-1 rounded">
                CONTINUE
              </span>
            </h4>
            <p className="text-[10px] text-cyan-200/60">
              Continuity suggestions matching &quot;{currentSong.title}&quot;
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {suggestions.length > 0 && (
            <button
              type="button"
              onClick={handleAcceptAll}
              className="flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-950/40 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 hover:border-cyan-400 hover:text-tx-hover transition"
            >
              <ListPlus className="size-3" />
              <span>Add All</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void fetchSmartSuggestions()}
            disabled={isLoading}
            className="grid size-7 place-items-center rounded-lg text-cyan-200/60 hover:text-tx-hover hover:bg-cyan-500/15 transition"
            title="Refresh recommendations"
          >
            <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Body List */}
      {isLoading && suggestions.length === 0 ? (
        <div className="flex items-center justify-center py-6 text-cyan-300 gap-2 text-xs">
          <Loader2 className="size-4 animate-spin" />
          <span>DJ is analyzing listening continuity...</span>
        </div>
      ) : suggestions.length === 0 ? (
        <div className="text-center py-4 px-2 rounded-xl border border-dashed border-cyan-500/15 bg-cyan-950/10">
          <p className="text-[11px] text-cyan-200/70 font-medium">
            No further continuity recommendations for this track right now.
          </p>
          <button
            type="button"
            onClick={() => {
              setRejectedIds(new Set());
              void fetchSmartSuggestions();
            }}
            className="mt-2 text-[10px] font-semibold text-cyan-400 hover:underline"
          >
            Reset dismissed suggestions
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {suggestions.map((item) => (
            <div
              key={item.song.id}
              className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-cyan-500/15 bg-black/40 hover:border-cyan-400/30 transition group"
            >
              {/* Cover Art */}
              <div className="relative size-10 rounded-lg overflow-hidden shrink-0 border border-cyan-500/20">
                <SafeImage
                  src={item.song.image || "/covers/default.png"}
                  alt={item.song.title}
                  fill
                  className="object-cover"
                  sizes="40px"
                />
                <button
                  type="button"
                  onClick={() => playSong(item.song)}
                  className="absolute inset-0 bg-black/60 grid place-items-center opacity-0 group-hover:opacity-100 transition"
                  title="Preview"
                >
                  <Play className="size-3.5 text-cyan-300 fill-current" />
                </button>
              </div>

              {/* Title & Explanation */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-tx-metadata truncate">
                  {item.song.title}
                </p>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="text-cyan-200/60 truncate">{item.song.artist}</span>
                  <span className="text-cyan-500/40">·</span>
                  <span className="text-cyan-300/80 font-medium truncate">
                    {item.explanation.reason}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Play Next, Add to Queue, Reject */}
              <div className="flex items-center gap-1 shrink-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => handleAcceptNext(item)}
                      className="grid size-7 place-items-center rounded-lg text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                    >
                      <ArrowRight className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Play Next</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => handleAccept(item)}
                      className="grid size-7 place-items-center rounded-lg text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Add to Queue</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => handleReject(item)}
                      className="grid size-7 place-items-center rounded-lg text-red-400/60 hover:bg-red-500/20 hover:text-red-300 transition"
                    >
                      <X className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Dismiss Suggestion</TooltipContent>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SmartQueueDJ;
