"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ListMusic,
  LogOut,
  Mic2,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { Logo } from "@/components/shared/Logo";
import { AudioVisualizer } from "@/components/player/AudioVisualizer";
import { KaraokeLyricsStage } from "@/components/player/KaraokeLyricsStage";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import { useLyricsPreferences } from "@/lib/lyrics/preferences";
import { cn, formatDuration } from "@/lib/utils";
import type { ConnectSongDTO } from "@/lib/connect/types";
import type { RepeatMode } from "@/lib/playerStore";

export interface TvPlaybackStageProps {
  deviceName: string;
  accountName?: string | null;
  currentSong: ConnectSongDTO | null;
  queueSongs: ConnectSongDTO[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  audioRef?: React.RefObject<HTMLAudioElement | null>;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (timeSec: number) => void;
  onToggleMute: () => void;
  onSelectQueueSong?: (songId: string) => void;
  onDisconnect?: () => void;
}

export function TvPlaybackStage({
  deviceName,
  accountName,
  currentSong,
  queueSongs,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffle,
  repeatMode,
  audioRef,
  onTogglePlay,
  onNext,
  onPrevious,
  onSeek,
  onToggleMute,
  onSelectQueueSong,
  onDisconnect,
}: TvPlaybackStageProps) {
  const [showLyrics, setShowLyrics] = useState(true);
  const [showQueue, setShowQueue] = useState(false);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

  const safeDuration = Math.max(duration || currentSong?.duration || 0, 0);
  const clampedTime = Math.min(Math.max(0, currentTime), safeDuration || currentTime);
  const remaining = Math.max(0, safeDuration - clampedTime);
  const progressPct = safeDuration > 0 ? Math.min(100, (clampedTime / safeDuration) * 100) : 0;

  const { timingOffset } = useLyricsPreferences(currentSong?.id);
  const { lines: karaokeLines, plainLines, syncMode: karaokeSyncMode } = useWordSyncedLyrics({
    songId: currentSong?.id ?? "",
    originalLyrics: currentSong?.lyrics ?? undefined,
    romanizedLyrics: currentSong?.romanizedLyrics ?? undefined,
    version: "original",
    targetLanguage: "original",
    enabled: Boolean(currentSong?.id),
  });

  const currentIdx = useMemo(() => {
    if (!currentSong) return -1;
    return queueSongs.findIndex((s) => s.id === currentSong.id);
  }, [queueSongs, currentSong]);

  const previousSong = currentIdx > 0 ? queueSongs[currentIdx - 1] : null;
  const nextSong =
    currentIdx >= 0 && currentIdx < queueSongs.length - 1 ? queueSongs[currentIdx + 1] : null;

  // TV remote-control / D-pad keyboard navigation & media keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "MediaPlayPause":
        case " ":
          e.preventDefault();
          onTogglePlay();
          break;
        case "MediaTrackNext":
          e.preventDefault();
          onNext();
          break;
        case "MediaTrackPrevious":
          e.preventDefault();
          onPrevious();
          break;
        case "ArrowLeft":
          if (document.activeElement?.tagName !== "BUTTON") {
            e.preventDefault();
            onSeek(Math.max(0, clampedTime - 10));
          }
          break;
        case "ArrowRight":
          if (document.activeElement?.tagName !== "BUTTON") {
            e.preventDefault();
            onSeek(Math.min(safeDuration || clampedTime + 10, clampedTime + 10));
          }
          break;
        case "l":
        case "L":
          setShowLyrics((v) => !v);
          break;
        case "q":
        case "Q":
          setShowQueue((v) => !v);
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onTogglePlay, onNext, onPrevious, onSeek, clampedTime, safeDuration]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#060913] text-[#F8FAFC] flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16">
      {/* Ambient TV Glow Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {currentSong?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentSong.image}
            alt=""
            className="absolute inset-0 size-full object-cover opacity-20 blur-[90px] scale-110"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-[#060913]/90 via-[#0B1024]/85 to-[#060913]/95" />
        <div className="absolute -top-32 -left-32 size-[32rem] rounded-full bg-[#6366F1]/20 blur-[140px]" />
        <div className="absolute -bottom-32 -right-32 size-[32rem] rounded-full bg-[#06B6D4]/20 blur-[140px]" />
      </div>

      {/* Top TV Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-500/25 bg-[#0D1426]/80 px-4 py-2 backdrop-blur-xl shadow-[0_0_30px_rgba(6,182,212,0.15)]">
            <Logo variant="icon" size={26} glow alt="TuneX TV" />
            <span className="font-display text-lg font-black tracking-widest text-white">TUNEX</span>
            <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
              TV CONNECT
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#263451] bg-[#0D1426]/70 px-3.5 py-1.5 text-xs text-slate-300">
            <Tv className="size-3.5 text-cyan-400" />
            <span className="font-semibold text-white">{deviceName}</span>
            {accountName && (
              <>
                <span className="text-slate-500">•</span>
                <span className="text-cyan-300">{accountName}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLyrics((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
              showLyrics
                ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                : "border-[#263451] bg-[#0D1426]/80 text-slate-300 hover:border-cyan-400/40"
            )}
          >
            <Mic2 className="size-4" />
            Lyrics
          </button>
          <button
            type="button"
            onClick={() => setShowQueue((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
              showQueue
                ? "border-indigo-400/50 bg-indigo-500/20 text-indigo-200"
                : "border-[#263451] bg-[#0D1426]/80 text-slate-300 hover:border-indigo-400/40"
            )}
          >
            <ListMusic className="size-4" />
            Queue ({queueSongs.length})
          </button>
          {onDisconnect && (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <LogOut className="size-4" />
              Disconnect
            </button>
          )}
        </div>
      </header>

      {/* Main TV Stage */}
      <main className="relative z-10 my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-center">
        {/* Left: Artwork + Track Metadata + Visualizer */}
        <div
          className={cn(
            "flex flex-col items-center lg:items-start gap-6",
            showLyrics || showQueue ? "lg:col-span-5" : "lg:col-span-12 lg:items-center lg:text-center"
          )}
        >
          <div className="relative size-60 sm:size-72 xl:size-88 2xl:size-[26rem] rounded-3xl overflow-hidden border border-cyan-500/25 bg-[#0D1426] shadow-[0_24px_80px_rgba(0,0,0,0.8),0_0_50px_rgba(99,102,241,0.22)]">
            {currentSong?.image ? (
              <SafeImage
                src={currentSong.image}
                alt={currentSong.title}
                fill
                sizes="(min-width: 1280px) 416px, 288px"
                className="object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center bg-gradient-to-br from-[#111A32] to-[#080B16]">
                <Music2 className="size-24 text-cyan-400/40" />
              </div>
            )}
          </div>

          <div className="w-full max-w-xl space-y-2 text-center lg:text-left">
            <h1 className="font-display font-black tracking-tight text-white text-[clamp(1.75rem,3vw,3.25rem)] leading-tight line-clamp-2">
              {currentSong?.title || "Ready to Stream"}
            </h1>
            <p className="text-[clamp(1rem,1.6vw,1.5rem)] font-semibold text-cyan-300 truncate">
              {currentSong?.artist || "Select a track from your phone or desktop"}
            </p>
            {currentSong?.album && (
              <p className="text-sm sm:text-base text-slate-400 truncate">
                Album: <span className="text-slate-200">{currentSong.album}</span>
              </p>
            )}
          </div>

          {/* Audio Visualizer */}
          <div className="w-full max-w-xl rounded-2xl border border-[#263451] bg-[#0D1426]/60 p-3 backdrop-blur-xl">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-cyan-300/70">
              <span className="inline-flex items-center gap-1.5">
                <Waves className="size-3.5 text-cyan-400" />
                Audio Spectrum
              </span>
              <span>{isPlaying ? "LIVE" : "PAUSED"}</span>
            </div>
            <AudioVisualizer
              audioRef={audioRef}
              isPlaying={isPlaying}
              style="bars"
              barCount={36}
              height={54}
              className="w-full bg-transparent border-0 p-0"
            />
          </div>
        </div>

        {/* Right: Synchronized Karaoke Lyrics OR Queue */}
        {(showLyrics || showQueue) && (
          <div className="lg:col-span-7 flex flex-col gap-4 h-[42vh] lg:h-[54vh] rounded-3xl border border-[#263451] bg-[#0D1426]/65 p-6 backdrop-blur-2xl shadow-2xl overflow-hidden">
            {showQueue ? (
              <div className="flex h-full flex-col">
                <div className="mb-4 flex items-center justify-between border-b border-[#263451] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">Up Next Queue</h2>
                    <p className="text-xs text-slate-400">
                      {queueSongs.length} {queueSongs.length === 1 ? "track" : "tracks"} synced
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {previousSong && (
                      <span className="rounded-lg border border-[#263451] bg-[#111A32] px-2.5 py-1 text-slate-300">
                        Prev: {previousSong.title}
                      </span>
                    )}
                    {nextSong && (
                      <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-200">
                        Next: {nextSong.title}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {queueSongs.length === 0 ? (
                    <div className="grid h-full place-items-center text-sm text-slate-400">
                      Queue is empty. Add tracks from your phone or desktop.
                    </div>
                  ) : (
                    queueSongs.map((item, idx) => {
                      const isCurrent = item.id === currentSong?.id;
                      return (
                        <button
                          key={`${item.id}-${idx}`}
                          type="button"
                          onClick={() => onSelectQueueSong?.(item.id)}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                            isCurrent
                              ? "border-cyan-400/60 bg-cyan-500/15"
                              : "border-[#263451]/70 bg-[#111A32]/50 hover:border-indigo-400/40"
                          )}
                        >
                          <span className="w-6 text-center font-mono text-xs text-slate-400">
                            {isCurrent ? "▶" : idx + 1}
                          </span>
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-[#263451]">
                            {item.image ? (
                              <SafeImage src={item.image} alt={item.title} fill sizes="44px" className="object-cover" />
                            ) : (
                              <div className="grid size-full place-items-center bg-[#17213B]">
                                <Music2 className="size-4 text-cyan-400/60" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={cn("truncate text-sm font-semibold", isCurrent ? "text-cyan-200" : "text-white")}>
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-slate-400">{item.artist}</p>
                          </div>
                          {item.duration ? (
                            <span className="font-mono text-xs text-slate-400">
                              {formatDuration(item.duration)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                <div className="mb-3 flex items-center justify-between border-b border-[#263451] pb-3">
                  <span className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
                    Synchronized Lyrics
                  </span>
                  {nextSong && (
                    <span className="text-xs text-slate-300 truncate max-w-[60%]">
                      Up Next: <span className="text-cyan-200 font-semibold">{nextSong.title}</span> — {nextSong.artist}
                    </span>
                  )}
                </div>
                <div ref={lyricsContainerRef} className="flex-1 overflow-y-auto pr-2">
                  {currentSong && (karaokeLines.length > 0 || plainLines.length > 0) ? (
                    <KaraokeLyricsStage
                      lines={karaokeLines}
                      plainLines={plainLines}
                      syncMode={karaokeSyncMode}
                      currentTime={clampedTime}
                      timingOffsetSec={timingOffset}
                      fontSize="xl"
                      scrollRef={lyricsContainerRef}
                      onSeek={onSeek}
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-center">
                      <div className="space-y-2">
                        <Mic2 className="mx-auto size-10 text-indigo-400/40" />
                        <p className="text-base font-semibold text-slate-300">
                          {currentSong ? "Instrumental / Lyrics unavailable for this track" : "Waiting for playback"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom TV Transport & Progress */}
      <footer className="relative z-10 space-y-4">
        <div className="flex items-center gap-4">
          <span className="w-14 text-right font-mono text-sm tabular-nums text-cyan-200">
            {formatDuration(clampedTime)}
          </span>
          <div
            role="slider"
            aria-label="TV playback progress"
            aria-valuemin={0}
            aria-valuemax={safeDuration || 100}
            aria-valuenow={Math.round(clampedTime)}
            tabIndex={0}
            onClick={(e) => {
              if (!safeDuration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              onSeek(ratio * safeDuration);
            }}
            className="relative h-2.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-[#17213B]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6366F1] via-[#38BDF8] to-[#06B6D4] transition-[width] duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="w-16 font-mono text-sm tabular-nums text-slate-300">
            -{formatDuration(remaining)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className={cn("inline-flex items-center gap-1.5", isShuffle && "text-cyan-300 font-semibold")}>
              <Shuffle className="size-4" />
              {isShuffle ? "Shuffle On" : "Shuffle Off"}
            </span>
            <span className={cn("inline-flex items-center gap-1.5", repeatMode !== "off" && "text-cyan-300 font-semibold")}>
              {repeatMode === "one" ? <Repeat1 className="size-4" /> : <Repeat className="size-4" />}
              Repeat: {repeatMode.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous track"
              className="grid size-12 place-items-center rounded-full border border-[#263451] bg-[#0D1426]/80 text-white hover:border-cyan-400/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <SkipBack className="size-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-[#06B6D4] to-[#6366F1] text-slate-950 shadow-[0_0_35px_rgba(6,182,212,0.45)] hover:scale-105 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isPlaying ? <Pause className="size-7 fill-current" /> : <Play className="ml-0.5 size-7 fill-current" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="grid size-12 place-items-center rounded-full border border-[#263451] bg-[#0D1426]/80 text-white hover:border-cyan-400/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <SkipForward className="size-5 fill-current" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? "Unmute" : "Mute"}
              className="inline-flex items-center gap-2 rounded-xl border border-[#263451] bg-[#0D1426]/80 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="size-4 text-rose-400" />
              ) : (
                <Volume2 className="size-4 text-cyan-400" />
              )}
              <span className="font-mono">{isMuted ? 0 : volume}%</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
