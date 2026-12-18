"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import {
  BarChart2,
  Clock,
  Music2,
  TrendingUp,
  Disc,
  Flame,
  CheckCircle2,
  History as HistoryIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { getGenuineAudioQuality } from "@/lib/audio-quality";

type InsightsPanelProps = {
  currentTime: number;
  duration: number;
};

interface HistoryRecord {
  id: string;
  song_id: string;
  played_at: string;
  songs?: Song;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0s";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function InsightsPanel({ currentTime, duration }: InsightsPanelProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const sessionHistory = usePlayerStore((s) => s.listeningSessionHistory);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);

  // Live session timer (seconds actively playing)
  const [sessionDuration, setSessionDuration] = useState(0);
  // Session tracks played (recorded if song played for >= 15 seconds)
  const [sessionTrackCount, setSessionTrackCount] = useState(0);
  const playedSongsTracker = useRef<Set<string>>(new Set());
  const songProgressSeconds = useRef(0);

  // Historical records from /api/user/history
  const [remoteHistory, setRemoteHistory] = useState<HistoryRecord[]>([]);
  const [_isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Session duration timer ticking while isPlaying
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setSessionDuration((prev) => prev + 1);
      songProgressSeconds.current += 1;

      // When current song has been played for 15+ seconds, count as a legitimate play
      if (currentSong?.id && songProgressSeconds.current >= 15) {
        const id = String(currentSong.id);
        if (!playedSongsTracker.current.has(id)) {
          playedSongsTracker.current.add(id);
          setSessionTrackCount((prev) => prev + 1);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentSong?.id]);

  // Reset song progress counter when song changes
  useEffect(() => {
    songProgressSeconds.current = 0;
  }, [currentSong?.id]);

  // Fetch recent history from /api/user/history
  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      setIsLoadingHistory(true);
      try {
        const res = await fetch("/api/user/history?limit=10");
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.success && Array.isArray(json.data?.data)) {
            setRemoteHistory(json.data.data);
          }
        }
      } catch {
        // ignore history fetch error
      } finally {
        if (!cancelled) setIsLoadingHistory(false);
      }
    }

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute top artists and genres from combined history
  const { topArtists, topGenres } = useMemo(() => {
    const artistCounts = new Map<string, number>();
    const genreCounts = new Map<string, number>();

    // From session history
    for (const item of sessionHistory) {
      if (item.song?.artist) {
        artistCounts.set(item.song.artist, (artistCounts.get(item.song.artist) || 0) + 1);
      }
      if (item.song?.genre) {
        genreCounts.set(item.song.genre, (genreCounts.get(item.song.genre) || 0) + 1);
      }
    }

    // From recently played in store
    for (const s of recentlyPlayed) {
      if (s.artist) artistCounts.set(s.artist, (artistCounts.get(s.artist) || 0) + 1);
      if (s.genre) genreCounts.set(s.genre, (genreCounts.get(s.genre) || 0) + 1);
    }

    // From remote history
    for (const h of remoteHistory) {
      const s = h.songs;
      if (s?.artist) artistCounts.set(s.artist, (artistCounts.get(s.artist) || 0) + 1);
      if (s?.genre) genreCounts.set(s.genre, (genreCounts.get(s.genre) || 0) + 1);
    }

    const sortedArtists = Array.from(artistCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const sortedGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { topArtists: sortedArtists, topGenres: sortedGenres };
  }, [sessionHistory, recentlyPlayed, remoteHistory]);

  const progressPercent = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;
  const timeRemaining = duration > 0 ? Math.max(0, duration - currentTime) : 0;
  const quality = currentSong ? getGenuineAudioQuality(currentSong.audio, currentSong) : null;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-black/40 backdrop-blur-2xl p-4 space-y-4">
      {/* 1. Header */}
      <div className="flex items-center gap-2 border-b border-cyan-500/15 pb-3">
        <div className="grid size-8 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-300">
          <BarChart2 className="size-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-wider uppercase text-tx-heading flex items-center gap-1.5">
            Personal Listening Insights
            <span className="text-[9px] font-mono font-bold text-cyan-400 bg-cyan-500/15 px-1.5 py-0.2 rounded">
              REAL-TIME
            </span>
          </h3>
          <p className="text-[10px] text-cyan-200/60">
            Metrics calculated from verified playback events
          </p>
        </div>
      </div>

      {/* 2. Current Session Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-950/30 p-3 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
          <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Clock className="size-3.5" />
            <span>Session Time</span>
          </div>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-tx-primary">
            {formatDuration(sessionDuration)}
          </p>
          <p className="text-[10px] text-cyan-200/50 mt-0.5">Active listening</p>
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-violet-950/30 p-3 shadow-[0_0_15px_rgba(139,92,246,0.1)]">
          <div className="flex items-center gap-1.5 text-violet-400 text-xs font-semibold uppercase tracking-wider">
            <Music2 className="size-3.5" />
            <span>Tracks Played</span>
          </div>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-tx-heading">
            {sessionTrackCount}
          </p>
          <p className="text-[10px] text-violet-200/50 mt-0.5">&ge; 15s verified plays</p>
        </div>
      </div>

      {/* 3. Current Track Real-time Telemetry */}
      {currentSong && (
        <div className="rounded-2xl border border-cyan-500/20 bg-black/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Disc className="size-3.5" /> Track Telemetry
            </span>
            {quality && (
              <span className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-full border", quality.colorClass)}>
                {quality.badge}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-200/70">Completion</span>
              <span className="text-tx-primary font-bold">{progressPercent}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-200/50">
              <span>Remaining: {formatDuration(timeRemaining)}</span>
              <span>Total: {formatDuration(duration)}</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. Top Artists & Genres */}
      <div className="space-y-3">
        {topArtists.length > 0 && (
          <div className="rounded-2xl border border-cyan-500/15 bg-black/40 p-3 space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <TrendingUp className="size-3.5" /> Top Artists This Session
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {topArtists.map(([artist, count]) => (
                <div
                  key={artist}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-500/20 bg-cyan-950/40 px-2.5 py-1 text-xs text-tx-primary"
                >
                  <span className="font-semibold">{artist}</span>
                  <span className="text-[10px] font-mono text-cyan-400 font-bold bg-cyan-500/20 px-1 rounded">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {topGenres.length > 0 && (
          <div className="rounded-2xl border border-cyan-500/15 bg-black/40 p-3 space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
              <Flame className="size-3.5" /> Frequent Genres
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {topGenres.map(([genre, count]) => (
                <div
                  key={genre}
                  className="flex items-center gap-1.5 rounded-xl border border-violet-500/20 bg-violet-950/40 px-2.5 py-1 text-xs text-tx-metadata"
                >
                  <span className="font-semibold">{genre}</span>
                  <span className="text-[10px] font-mono text-violet-400 font-bold bg-violet-500/20 px-1 rounded">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. Verified Listening History */}
      <div className="rounded-2xl border border-cyan-500/15 bg-black/40 p-3 space-y-2.5 flex-1">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
          <HistoryIcon className="size-3.5" /> Verified History
        </h4>

        {sessionHistory.length === 0 && remoteHistory.length === 0 ? (
          <p className="text-xs text-cyan-200/50 py-3 text-center">
            Play tracks for &ge; 15s to accumulate listening insights.
          </p>
        ) : (
          <div className="space-y-1.5">
            {sessionHistory.slice(-4).reverse().map((item, idx) => (
              <div
                key={`${item.songId}-${idx}`}
                className="flex items-center justify-between text-xs p-1.5 rounded-lg border border-cyan-500/10 bg-cyan-950/20"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="size-3.5 text-cyan-400 shrink-0" />
                  <span className="font-semibold text-tx-primary truncate">{item.song.title}</span>
                </div>
                <span className="text-[10px] text-cyan-200/50 font-mono shrink-0">
                  {item.song.artist}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default InsightsPanel;
