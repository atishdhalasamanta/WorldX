"use client";

import { useState, useMemo, type RefObject } from "react";
import {
  Mic2,
  Waves,
  Maximize2,
  Minimize2,
  Globe,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { LanguageSelector } from "@/components/player/LanguageSelector";
import { cleanPlainLyrics, parseLrcDetailed } from "@/lib/lyrics/parseLrc";
import { formatLanguageDisplay } from "@/lib/lyrics/languages";
import { useLanguageCatalog } from "@/lib/lyrics/useLanguageCatalog";
import { useLyricsTranslation } from "@/lib/lyrics/useLyricsTranslation";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import { useLyricsPreferences } from "@/lib/lyrics/preferences";
import {
  KaraokeLyricsStage,
  KaraokeSyncBadge,
} from "@/components/player/KaraokeLyricsStage";

type LyricsViewProps = {
  song: Song;
  isLrc: boolean;
  lrcLines: { time: number; text: string }[];
  plainLines: string[];
  activeIndex: number;
  currentTime?: number;
  onSeek: (time: number) => void;
  scrollRef: RefObject<HTMLDivElement | null>;
  onClose?: () => void;
  onSwitchToVisualizer?: () => void;
  userIsScrolling?: boolean;
  minimized?: boolean;
  onToggleMinimize?: () => void;
  onExpandToStudio?: () => void;
  isAdmin?: boolean;
};

type LyricsVersion = "original" | "romanized" | "translation";

export function LyricsView({
  song,
  isLrc: _initialIsLrc,
  lrcLines: _initialLrcLines,
  plainLines: _initialPlainLines,
  activeIndex: _initialActiveIndex,
  currentTime = 0,
  onSeek,
  scrollRef,
  onClose: _onClose,
  onSwitchToVisualizer,
  userIsScrolling = false,
  minimized = false,
  onToggleMinimize,
  onExpandToStudio,
  isAdmin = false,
}: LyricsViewProps) {
  // Version and language states
  const [version, setVersion] = useState<LyricsVersion>("original");
  const [targetLanguage, setTargetLanguage] = useState<string>("en");
  const { languages: languageCatalog } = useLanguageCatalog();
  const { fontSize, autoScroll, glowEnabled, timingOffset } = useLyricsPreferences(song.id);

  const {
    status: translationStatus,
    translatedLyrics,
    progress: translationProgress,
    statusMessage: translationStatusMessage,
    error: translationError,
    retry: handleRetryTranslation,
  } = useLyricsTranslation({
    songId: String(song.id),
    originalLyrics: song.lyrics,
    songLanguageHint: song.language,
    targetLanguage,
    enabled: version === "translation",
    onSuccess: ({ displayLabel }) => {
      toast.success("Translation ready", {
        description: `Translated to ${displayLabel}`,
      });
    },
    onError: (errFinal) => {
      toast.error("Translation failed", { description: errFinal });
    },
  });

  const translationLoading = version === "translation" && translationStatus === "loading";

  const {
    lines: karaokeLines,
    plainLines: karaokePlainLines,
    syncMode,
    isLoading: isWordSyncLoading,
  } = useWordSyncedLyrics({
    songId: String(song.id),
    originalLyrics: song.lyrics,
    romanizedLyrics: song.romanizedLyrics,
    translatedLyrics,
    version,
    targetLanguage,
    enabled: true,
  });

  // Active raw text based on selected version — NEVER fall back to original lyrics as a fake translation
  const activeRawText = useMemo(() => {
    if (version === "romanized") return song.romanizedLyrics?.trim() || "";
    if (version === "translation") return translatedLyrics?.trim() || "";
    return song.lyrics?.trim() || "";
  }, [version, song.lyrics, song.romanizedLyrics, translatedLyrics]);

  const parsedLyrics = useMemo(() => parseLrcDetailed(activeRawText), [activeRawText]);
  const hasLrc = syncMode !== "plain" || (parsedLyrics.hasTimestamps && parsedLyrics.lines.length > 0);
  const plainLines = karaokePlainLines.length > 0 ? karaokePlainLines : cleanPlainLyrics(activeRawText);

  const [userFormatOverride, setUserFormatOverride] = useState<{ songId: string; format: "synced" | "plain" } | null>(null);
  const displayFormat = (userFormatOverride && userFormatOverride.songId === song.id)
    ? userFormatOverride.format
    : (hasLrc ? "synced" : "plain");

  const effectiveSyncMode = displayFormat === "plain" ? "plain" : syncMode;
  const hasAnyLyrics = karaokeLines.length > 0 || plainLines.length > 0;
  const hasOriginalLyrics = Boolean(song.lyrics?.trim());

  // Empty State: Missing Original Lyrics
  if (!hasOriginalLyrics && !hasAnyLyrics && !translationLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <div className="relative grid size-16 place-items-center rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/40 via-black to-violet-950/30 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.15)]">
          <Mic2 className="size-7" />
          <div className="absolute -top-1 -right-1 size-3 rounded-full bg-cyan-400/80 animate-ping" />
        </div>

        <div className="space-y-1.5 max-w-sm">
          <h3 className="text-lg font-bold tracking-tight text-tx-heading">
            Lyrics Unavailable
          </h3>
          <p className="text-xs text-cyan-200/60 leading-relaxed">
            Synchronized lyrics haven&apos;t been added for &ldquo;{song.title}&rdquo; yet.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2 pt-2">
          {onSwitchToVisualizer && (
            <button
              type="button"
              onClick={onSwitchToVisualizer}
              className="flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/25 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.2)]"
            >
              <Waves className="size-3.5 text-cyan-400" />
              <span>Switch to Visualizer</span>
            </button>
          )}

          {isAdmin && (
            <p className="text-[10px] text-cyan-300/40 border-t border-cyan-500/10 pt-3 mt-1">
              Admin note: You can upload synced LRC files in Admin → Edit Song.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Lyrics Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/15 px-4 py-3 bg-black/40 backdrop-blur-xl">
        {/* Left: Mode / Version switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {/* Version Pills: Original | Romanized | Translation */}
          <div className="flex items-center gap-1 rounded-full border border-cyan-500/20 bg-cyan-950/30 p-0.5">
            <button
              type="button"
              onClick={() => setVersion("original")}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition",
                version === "original"
                  ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400/40"
                  : "text-cyan-200/50 hover:text-cyan-100"
              )}
            >
              Original
            </button>

            {Boolean(song.romanizedLyrics?.trim()) && (
              <button
                type="button"
                onClick={() => setVersion("romanized")}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition",
                  version === "romanized"
                    ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400/40"
                    : "text-cyan-200/50 hover:text-cyan-100"
                )}
              >
                Romanized
              </button>
            )}

            <button
              type="button"
              onClick={() => setVersion("translation")}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition",
                version === "translation"
                  ? "bg-violet-500/30 text-violet-200 border border-violet-400/40"
                  : "text-cyan-200/50 hover:text-cyan-100"
              )}
            >
              <Globe className="size-3 text-violet-400" />
              <span>Translate</span>
            </button>
          </div>

          {/* Sync / Plain toggle */}
          {hasLrc && (
            <div className="flex items-center gap-1 rounded-full border border-cyan-500/20 bg-cyan-950/30 p-0.5 ml-1">
              <button
                type="button"
                onClick={() => setUserFormatOverride({ songId: song.id, format: "synced" })}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition",
                  displayFormat === "synced"
                    ? "bg-cyan-500/30 text-cyan-200"
                    : "text-cyan-200/50 hover:text-cyan-100"
                )}
              >
                <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span>Synced</span>
              </button>
              <button
                type="button"
                onClick={() => setUserFormatOverride({ songId: song.id, format: "plain" })}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition",
                  displayFormat === "plain"
                    ? "bg-cyan-500/30 text-cyan-200"
                    : "text-cyan-200/50 hover:text-cyan-100"
                )}
              >
                Plain
              </button>
            </div>
          )}
        </div>

        {/* Right: Sync Badge, Language Selector (when in translation mode) & Paneling tools */}
        <div className="flex items-center gap-1.5">
          {hasAnyLyrics && (
            <KaraokeSyncBadge syncMode={effectiveSyncMode} isAligning={isWordSyncLoading} />
          )}
          {version === "translation" && (
            <LanguageSelector
              value={targetLanguage}
              onValueChange={(code) => setTargetLanguage(code)}
              variant="compact"
            />
          )}

          {onSwitchToVisualizer && (
            <button
              type="button"
              onClick={onSwitchToVisualizer}
              className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-200/60 hover:text-tx-hover transition"
              title="Switch to Audio Visualizer"
            >
              <Waves className="size-3 text-cyan-400" />
              <span className="hidden sm:inline">Visualizer</span>
            </button>
          )}

          {onExpandToStudio && (
            <button
              type="button"
              onClick={onExpandToStudio}
              aria-label="Open Live Lyrics Studio"
              title="Open Live Lyrics Studio"
              className="grid size-7 place-items-center rounded-full text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
            >
              <Maximize2 className="size-3.5" />
            </button>
          )}

          {onToggleMinimize && (
            <button
              type="button"
              onClick={onToggleMinimize}
              aria-label={minimized ? "Expand lyrics" : "Minimize lyrics"}
              className="grid size-7 place-items-center rounded-full text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition"
            >
              {minimized ? (
                <Maximize2 className="size-3.5" />
              ) : (
                <Minimize2 className="size-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Translation Error Banner with Retry */}
      {version === "translation" && translationError && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/30 bg-rose-950/40 px-4 py-2 text-xs text-rose-200">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="size-3.5 text-rose-400 shrink-0" />
            <span className="truncate">{translationError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRetryTranslation}
              className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-300 hover:text-rose-100 cursor-pointer"
            >
              <RefreshCw className="size-3" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => setVersion("original")}
              className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 hover:text-cyan-100 cursor-pointer"
            >
              Original
            </button>
          </div>
        </div>
      )}

      {/* Translation Loading State */}
      {version === "translation" && translationLoading && (
        <div className="border-b border-cyan-500/20 bg-indigo-950/25 px-4 py-2 space-y-1.5">
          <div className="flex items-center justify-center gap-2 text-xs text-cyan-300">
            <Loader2 className="size-3.5 animate-spin text-cyan-400" />
            <span>
              {translationStatusMessage ||
                `Translating lyrics into ${formatLanguageDisplay(targetLanguage, languageCatalog)}...`}
            </span>
          </div>
          <div className="mx-auto max-w-xs h-1 rounded-full bg-cyan-950/70 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-300"
              style={{ width: `${translationProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Lyrics Scroll Container */}
      <div
        ref={scrollRef}
        className={cn(
          "relative flex-1 overflow-y-auto px-6 py-8 scrollbar-hidden select-none",
          minimized ? "max-h-[30vh]" : "h-full"
        )}
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 8%, black 90%, transparent 100%)",
        }}
      >
        {version === "translation" && translationLoading ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="size-7 animate-spin text-cyan-400" />
            <p className="text-sm font-semibold text-cyan-100">
              Translating into {formatLanguageDisplay(targetLanguage, languageCatalog)}
            </p>
            <p className="text-xs text-cyan-300/70">
              {translationStatusMessage || "Preserving timestamps and lyrical meaning..."}
            </p>
          </div>
        ) : version === "translation" && translationError ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center px-4">
            <AlertCircle className="size-7 text-rose-400" />
            <p className="text-sm font-semibold text-rose-200">Translation unavailable</p>
            <p className="text-xs text-rose-300/75 max-w-sm">{translationError}</p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleRetryTranslation}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-900/60 transition"
              >
                <RefreshCw className="size-3" /> Retry
              </button>
              <button
                type="button"
                onClick={() => setVersion("original")}
                className="rounded-xl border border-cyan-500/30 bg-cyan-950/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 transition"
              >
                View Original
              </button>
            </div>
          </div>
        ) : (
          <KaraokeLyricsStage
            lines={karaokeLines}
            plainLines={plainLines}
            syncMode={effectiveSyncMode}
            currentTime={currentTime}
            timingOffsetSec={timingOffset}
            fontSize={fontSize}
            autoScroll={autoScroll}
            glowEnabled={glowEnabled}
            manualScroll={userIsScrolling}
            compact
            scrollRef={scrollRef}
            onSeek={onSeek}
          />
        )}
      </div>
    </div>
  );
}

export default LyricsView;
