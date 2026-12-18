"use client";

import React, {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useReducedMotion } from "framer-motion";
import { Music2, Sparkles, Type, Radio } from "lucide-react";

import { cn } from "@/lib/utils";
import { getActiveKaraokePosition } from "@/lib/lyrics/parseLrc";
import type {
  ActiveKaraokePosition,
  KaraokeLine,
  LyricsSyncMode,
  LyricWord,
} from "@/lib/lyrics/types";
import type { LyricsFontSize } from "@/lib/lyrics/preferences";
import { subscribePlaybackTimeline } from "@/lib/playback/timeline";

function highlightSearchText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const regex = new RegExp(
    `(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
    "gi"
  );
  const parts = text.split(regex);
  return parts
    .filter((p) => p !== undefined && p !== "")
    .map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="rounded bg-cyan-400/30 text-cyan-100 px-0.5">
          {part}
        </mark>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
}

/**
 * High-performance hook subscribing directly to the active media element's 60fps clock.
 * Only triggers React state updates when the active line or active word index changes;
 * continuous intra-word sweep progress (0..100%) is applied directly to the DOM CSS var
 * `--kw-p` to eliminate 60fps React re-renders.
 */
const IDLE_KARAOKE_POSITION: ActiveKaraokePosition = {
  lineIndex: -1,
  wordIndex: -1,
  wordProgress: 0,
  isInstrumentalGap: false,
};

export function useKaraokeSync(params: {
  lines: KaraokeLine[];
  syncMode: LyricsSyncMode;
  timingOffsetSec?: number;
  containerRef?: RefObject<HTMLElement | null>;
  fallbackTimeSec?: number;
}): ActiveKaraokePosition {
  const { lines, syncMode, timingOffsetSec = 0, containerRef, fallbackTimeSec = 0 } = params;

  const linesRef = useRef(lines);
  const offsetMsRef = useRef(Math.round(timingOffsetSec * 1000));
  const lastDiscreteRef = useRef<{
    lineIndex: number;
    wordIndex: number;
    isInstrumentalGap: boolean;
  }>({ lineIndex: -1, wordIndex: -1, isInstrumentalGap: false });
  const activeWordElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  useEffect(() => {
    offsetMsRef.current = Math.round(timingOffsetSec * 1000);
  }, [timingOffsetSec]);

  const [position, setPosition] = useState<ActiveKaraokePosition>(() =>
    getActiveKaraokePosition(
      lines,
      Math.max(0, fallbackTimeSec * 1000),
      Math.round(timingOffsetSec * 1000)
    )
  );

  useEffect(() => {
    if (syncMode === "plain" || lines.length === 0) {
      lastDiscreteRef.current = {
        lineIndex: -1,
        wordIndex: -1,
        isInstrumentalGap: false,
      };
      if (activeWordElRef.current) {
        activeWordElRef.current.style.removeProperty("--kw-p");
        activeWordElRef.current = null;
      }
      return;
    }

    const applyUpdate = (timeMs: number) => {
      const next = getActiveKaraokePosition(
        linesRef.current,
        timeMs,
        offsetMsRef.current
      );

      // Update continuous CSS gradient progress on the active word element without re-rendering React
      const container = containerRef?.current;
      if (container && next.lineIndex >= 0 && next.wordIndex >= 0) {
        const selector = `[data-k-word="${next.lineIndex}-${next.wordIndex}"]`;
        let el = activeWordElRef.current;
        if (!el || el.getAttribute("data-k-word") !== `${next.lineIndex}-${next.wordIndex}`) {
          if (el) el.style.removeProperty("--kw-p");
          el = container.querySelector<HTMLElement>(selector);
          activeWordElRef.current = el;
        }
        if (el) {
          el.style.setProperty("--kw-p", `${(next.wordProgress * 100).toFixed(1)}%`);
        }
      } else if (activeWordElRef.current) {
        activeWordElRef.current.style.removeProperty("--kw-p");
        activeWordElRef.current = null;
      }

      const prev = lastDiscreteRef.current;
      if (
        prev.lineIndex !== next.lineIndex ||
        prev.wordIndex !== next.wordIndex ||
        prev.isInstrumentalGap !== next.isInstrumentalGap
      ) {
        lastDiscreteRef.current = {
          lineIndex: next.lineIndex,
          wordIndex: next.wordIndex,
          isInstrumentalGap: next.isInstrumentalGap,
        };
        setPosition(next);
      }
    };

    const unsubscribe = subscribePlaybackTimeline(applyUpdate);
    const rafId = requestAnimationFrame(() => {
      applyUpdate(Math.max(0, fallbackTimeSec * 1000));
    });
    return () => {
      cancelAnimationFrame(rafId);
      unsubscribe();
      if (activeWordElRef.current) {
        activeWordElRef.current.style.removeProperty("--kw-p");
        activeWordElRef.current = null;
      }
    };
    // Re-subscribe cleanly when lines, syncMode, or explicit offset changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, syncMode, timingOffsetSec, containerRef]);

  return syncMode === "plain" || lines.length === 0 ? IDLE_KARAOKE_POSITION : position;
}

export function KaraokeSyncBadge({
  syncMode,
  isAligning = false,
  className,
}: {
  syncMode: LyricsSyncMode;
  isAligning?: boolean;
  className?: string;
}) {
  if (isAligning && syncMode !== "word") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-200",
          className
        )}
      >
        <span className="size-1.5 rounded-full bg-cyan-400 animate-ping" />
        <span>Aligning Words…</span>
      </span>
    );
  }

  if (syncMode === "word") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 to-indigo-500/25 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.25)]",
          className
        )}
      >
        <Sparkles className="size-2.5 text-cyan-300" />
        <span>Word-Sync</span>
      </span>
    );
  }

  if (syncMode === "line") {
    return (
      <span
        title="Word-level timestamps unavailable — displaying line-synchronized fallback"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200",
          className
        )}
      >
        <Radio className="size-2.5 text-amber-300" />
        <span>Line-Sync Fallback</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-slate-500/30 bg-slate-800/40 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-300/80",
        className
      )}
    >
      <Type className="size-2.5 text-slate-400" />
      <span>Plain • Unsynced</span>
    </span>
  );
}

interface KaraokeLineRowProps {
  line: KaraokeLine;
  isActiveLine: boolean;
  isPastLine: boolean;
  activeWordIndex: number;
  syncMode: LyricsSyncMode;
  fontSize: LyricsFontSize;
  glowEnabled: boolean;
  searchQuery: string;
  compact?: boolean;
  onSeek: (timeSeconds: number) => void;
}

const KaraokeLineRow = memo(function KaraokeLineRow({
  line,
  isActiveLine,
  isPastLine,
  activeWordIndex,
  syncMode,
  fontSize,
  glowEnabled,
  searchQuery,
  compact = false,
  onSeek,
}: KaraokeLineRowProps) {
  const sizeClasses = useMemo(() => {
    if (compact) {
      switch (fontSize) {
        case "sm":
          return isActiveLine ? "text-base sm:text-lg font-extrabold" : "text-sm sm:text-base font-medium";
        case "lg":
          return isActiveLine ? "text-xl sm:text-2xl font-extrabold" : "text-base sm:text-lg font-semibold";
        case "xl":
          return isActiveLine ? "text-2xl sm:text-3xl font-black" : "text-lg sm:text-xl font-semibold";
        case "md":
        default:
          return isActiveLine ? "text-lg sm:text-xl font-extrabold" : "text-sm sm:text-base font-semibold";
      }
    }

    switch (fontSize) {
      case "sm":
        return isActiveLine
          ? "text-xl sm:text-2xl font-extrabold py-2.5"
          : "text-base sm:text-lg font-medium py-1.5";
      case "md":
        return isActiveLine
          ? "text-2xl sm:text-3xl font-extrabold py-3"
          : "text-lg sm:text-xl font-semibold py-2";
      case "xl":
        return isActiveLine
          ? "text-3xl sm:text-5xl font-black py-4"
          : "text-xl sm:text-3xl font-semibold py-3";
      case "lg":
      default:
        return isActiveLine
          ? "text-2xl sm:text-4xl font-black py-3.5"
          : "text-lg sm:text-2xl font-semibold py-2";
    }
  }, [fontSize, isActiveLine, compact]);

  const hasWords = syncMode === "word" && line.words && line.words.length > 0;

  return (
    <div
      data-lyric-line={line.lineIndex}
      data-line={line.lineIndex}
      data-lyric-index={line.lineIndex}
      role="button"
      tabIndex={0}
      onClick={() => onSeek(line.startTimeMs / 1000)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSeek(line.startTimeMs / 1000);
        }
      }}
      className={cn(
        "group relative block w-full text-balance rounded-2xl px-3 sm:px-4 cursor-pointer transition-all duration-300 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
        sizeClasses,
        isActiveLine
          ? "bg-gradient-to-r from-cyan-950/35 via-indigo-950/25 to-cyan-950/20 border border-cyan-400/20 shadow-[0_0_28px_rgba(6,182,212,0.12)]"
          : isPastLine
            ? "text-cyan-100/35 hover:text-cyan-100/75 hover:bg-white/[0.02]"
            : "text-cyan-100/55 hover:text-cyan-100/90 hover:bg-white/[0.02]"
      )}
    >
      {hasWords ? (
        <span className="inline-flex flex-wrap items-baseline justify-center gap-x-[0.32em] gap-y-1 leading-[1.45]">
          {line.words.map((word: LyricWord) => {
            const isWordActive = isActiveLine && word.wordIndex === activeWordIndex;
            const isWordSung =
              isPastLine ||
              (isActiveLine && activeWordIndex >= 0 && word.wordIndex < activeWordIndex);

            return (
              <span
                key={`${line.lineIndex}-${word.wordIndex}`}
                data-k-word={`${line.lineIndex}-${word.wordIndex}`}
                data-karaoke-word={isWordActive ? "active" : isWordSung ? "sung" : "upcoming"}
                onClick={(e) => {
                  e.stopPropagation();
                  onSeek(word.startTimeMs / 1000);
                }}
                className={cn(
                  "inline-block rounded-md px-0.5 transition-[transform,color,filter,opacity] duration-150 ease-out cursor-pointer",
                  isWordActive &&
                    cn(
                      "karaoke-word-active scale-[1.07] font-black",
                      glowEnabled && "karaoke-word-glow"
                    ),
                  !isWordActive && isWordSung && isActiveLine && "text-cyan-100/95",
                  !isWordActive && !isWordSung && isActiveLine && "text-slate-300/60 hover:text-cyan-100/90",
                  !isActiveLine && isPastLine && "text-cyan-100/35 group-hover:text-cyan-100/75",
                  !isActiveLine && !isPastLine && "text-cyan-100/55 group-hover:text-cyan-100/90"
                )}
              >
                {searchQuery ? highlightSearchText(word.text, searchQuery) : word.text}
              </span>
            );
          })}
        </span>
      ) : (
        /* Honest Line-Sync Fallback Rendering (no fabricated word highlights) */
        <span
          className={cn(
            "inline-block leading-[1.45] transition-all duration-300",
            isActiveLine
              ? "bg-gradient-to-r from-cyan-300 via-white to-indigo-300 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(6,182,212,0.55)]"
              : ""
          )}
        >
          {searchQuery ? highlightSearchText(line.text, searchQuery) : line.text}
        </span>
      )}
    </div>
  );
});

export interface KaraokeLyricsStageProps {
  lines: KaraokeLine[];
  plainLines: string[];
  syncMode: LyricsSyncMode;
  currentTime: number;
  timingOffsetSec?: number;
  fontSize?: LyricsFontSize;
  autoScroll?: boolean;
  glowEnabled?: boolean;
  manualScroll?: boolean;
  searchQuery?: string;
  compact?: boolean;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onSeek: (timeSeconds: number) => void;
  className?: string;
}

export function KaraokeLyricsStage({
  lines,
  plainLines,
  syncMode,
  currentTime,
  timingOffsetSec = 0,
  fontSize = "lg",
  autoScroll = true,
  glowEnabled = true,
  manualScroll = false,
  searchQuery = "",
  compact = false,
  scrollRef: externalScrollRef,
  onSeek,
  className,
}: KaraokeLyricsStageProps) {
  const reduceMotion = useReducedMotion();
  const internalScrollRef = useRef<HTMLDivElement>(null);
  const stageRef = externalScrollRef || internalScrollRef;

  const { lineIndex, wordIndex, isInstrumentalGap } = useKaraokeSync({
    lines,
    syncMode,
    timingOffsetSec,
    containerRef: stageRef,
    fallbackTimeSec: currentTime,
  });

  const filteredLines = useMemo(() => {
    if (!searchQuery.trim()) return lines;
    const q = searchQuery.toLowerCase().trim();
    return lines.filter((l) => l.text.toLowerCase().includes(q));
  }, [lines, searchQuery]);

  const filteredPlain = useMemo(() => {
    if (!searchQuery.trim()) return plainLines;
    const q = searchQuery.toLowerCase().trim();
    return plainLines.filter((l) => l.toLowerCase().includes(q));
  }, [plainLines, searchQuery]);

  // Smooth auto-scroll centering the currently active word (or active line)
  useEffect(() => {
    if (syncMode === "plain" || manualScroll || !autoScroll || lineIndex < 0) return;
    const container = stageRef.current;
    if (!container) return;

    const frame = requestAnimationFrame(() => {
      const targetEl =
        (wordIndex >= 0
          ? container.querySelector<HTMLElement>(
              `[data-k-word="${lineIndex}-${wordIndex}"]`
            )
          : null) ||
        container.querySelector<HTMLElement>(`[data-lyric-line="${lineIndex}"]`);

      if (!targetEl) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const relativeTop = targetRect.top - containerRect.top + container.scrollTop;
      const desiredTop = relativeTop - container.clientHeight / 2 + targetRect.height / 2;

      // Avoid tiny micro-scrolls within the same centered band
      if (Math.abs(container.scrollTop - desiredTop) < 16) return;

      container.scrollTo({
        top: Math.max(0, desiredTop),
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [lineIndex, wordIndex, syncMode, manualScroll, autoScroll, stageRef, reduceMotion]);

  if (syncMode === "plain") {
    return (
      <div className={cn("space-y-3 py-6 text-center max-w-2xl mx-auto", className)}>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-950/35 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-200/75 mb-3">
          <Type className="size-3 text-cyan-400" />
          <span>Unsynchronized Plain Lyrics</span>
        </div>

        {filteredPlain.map((line, idx) =>
          !line.trim() ? (
            <div key={idx} className="h-3" />
          ) : (
            <p
              key={idx}
              className={cn(
                "leading-relaxed text-cyan-100/80 hover:text-white transition px-2",
                fontSize === "sm"
                  ? "text-xs sm:text-sm"
                  : fontSize === "xl"
                    ? "text-xl sm:text-2xl"
                    : fontSize === "lg"
                      ? "text-base sm:text-xl"
                      : "text-sm sm:text-base"
              )}
            >
              {searchQuery ? highlightSearchText(line, searchQuery) : line}
            </p>
          )
        )}
      </div>
    );
  }

  if (filteredLines.length === 0 && searchQuery) {
    return (
      <div className="flex h-44 flex-col items-center justify-center text-center">
        <Music2 className="size-8 text-cyan-400/50 mb-2" />
        <p className="text-xs font-bold text-cyan-200">No matching lyrics found</p>
        <p className="text-[11px] text-cyan-300/50">Try another search keyword</p>
      </div>
    );
  }

  return (
    <div
      ref={!externalScrollRef ? internalScrollRef : undefined}
      className={cn(
        "space-y-4 sm:space-y-6 text-center mx-auto",
        compact ? "py-[16vh] max-w-xl" : "py-[32vh] max-w-4xl",
        className
      )}
    >
      {syncMode === "line" && (
        <div className="mb-4 flex justify-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-950/35 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200/90">
            <Radio className="size-3 text-amber-300" />
            <span>Line-Synchronized Fallback • Word Timings Unavailable</span>
          </div>
        </div>
      )}

      {isInstrumentalGap && (
        <div className="sticky top-2 z-20 mx-auto inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-[#070d1d]/90 px-3.5 py-1 text-[11px] font-bold tracking-wider text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.3)] backdrop-blur-md">
          <span className="size-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 animate-pulse" />
          <span>♪ Instrumental Break</span>
        </div>
      )}

      {filteredLines.map((line) => {
        const isActiveLine = line.lineIndex === lineIndex;
        const isPastLine = lineIndex >= 0 && line.lineIndex < lineIndex;

        return (
          <KaraokeLineRow
            key={line.id}
            line={line}
            isActiveLine={isActiveLine}
            isPastLine={isPastLine}
            activeWordIndex={isActiveLine ? wordIndex : -1}
            syncMode={syncMode}
            fontSize={fontSize}
            glowEnabled={glowEnabled}
            searchQuery={searchQuery}
            compact={compact}
            onSeek={onSeek}
          />
        );
      })}
    </div>
  );
}

/**
 * Compact 1-2 line Karaoke Subtitle Overlay for Video Mode & Cinema Mode.
 * Uses the same shared 60fps playback timeline and zero-rerender word sweep.
 */
export function KaraokeSubtitleOverlay({
  lines,
  syncMode,
  currentTime,
  timingOffsetSec = 0,
  onSeek,
  showNextLine = true,
  className,
}: {
  lines: KaraokeLine[];
  syncMode: LyricsSyncMode;
  currentTime: number;
  timingOffsetSec?: number;
  onSeek?: (timeSeconds: number) => void;
  showNextLine?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { lineIndex, wordIndex, isInstrumentalGap } = useKaraokeSync({
    lines,
    syncMode,
    timingOffsetSec,
    containerRef,
    fallbackTimeSec: currentTime,
  });

  if (syncMode === "plain" || lines.length === 0) return null;

  const activeLine = lineIndex >= 0 ? lines[lineIndex] : null;
  const nextLine =
    showNextLine && lineIndex + 1 < lines.length
      ? lines[lineIndex + 1]
      : lineIndex < 0
        ? lines[0]
        : null;

  if (!activeLine && !nextLine) return null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-2xl border border-cyan-400/20 bg-[#050814]/80 px-4 py-2.5 text-center shadow-[0_12px_40px_rgba(0,0,0,0.75),0_0_24px_rgba(6,182,212,0.16)] backdrop-blur-xl",
        className
      )}
    >
      {isInstrumentalGap ? (
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
          <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
          <span>♪ Instrumental</span>
        </div>
      ) : activeLine ? (
        syncMode === "word" && activeLine.words.length > 0 ? (
          <div className="flex flex-wrap items-baseline justify-center gap-x-[0.3em] gap-y-0.5 text-base sm:text-xl font-extrabold leading-snug">
            {activeLine.words.map((w) => {
              const isWordActive = w.wordIndex === wordIndex;
              const isWordSung = wordIndex >= 0 && w.wordIndex < wordIndex;
              return (
                <button
                  key={`${activeLine.lineIndex}-${w.wordIndex}`}
                  type="button"
                  data-k-word={`${activeLine.lineIndex}-${w.wordIndex}`}
                  onClick={() => onSeek?.(w.startTimeMs / 1000)}
                  className={cn(
                    "inline-block transition-transform duration-150 cursor-pointer focus:outline-none",
                    isWordActive && "karaoke-word-active karaoke-word-glow scale-[1.06] font-black",
                    !isWordActive && isWordSung && "text-cyan-100",
                    !isWordActive && !isWordSung && "text-slate-300/65 hover:text-cyan-100"
                  )}
                >
                  {w.text}
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onSeek?.(activeLine.startTimeMs / 1000)}
            className="text-base sm:text-xl font-extrabold bg-gradient-to-r from-cyan-300 via-white to-indigo-300 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(6,182,212,0.5)] cursor-pointer"
          >
            {activeLine.text}
          </button>
        )
      ) : null}

      {nextLine && (
        <p className="text-xs sm:text-sm font-medium text-cyan-100/45 line-clamp-1">
          {nextLine.text}
        </p>
      )}
    </div>
  );
}
