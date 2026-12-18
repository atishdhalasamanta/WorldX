"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import SafeImage from "@/components/ui/SafeImage";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Mic2,
  Waves,
  Search,
  X,
  Languages,
  Loader2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Repeat2,
  Shuffle,
  Clock,
  Compass,
  ArrowDownCircle,
  HelpCircle,
  Film,
  Music2,
  AlertCircle,
  Columns2,
  Palette,
} from "lucide-react";
import { toast } from "sonner";

import { cn, formatDuration } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { useBrowserFullscreen } from "@/lib/hooks/useBrowserFullscreen";
import {
  cleanPlainLyrics,
  parseLrcDetailed,
} from "@/lib/lyrics/parseLrc";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import {
  KaraokeLyricsStage,
  KaraokeSyncBadge,
} from "@/components/player/KaraokeLyricsStage";
import { formatLanguageDisplay } from "@/lib/lyrics/languages";
import { useLanguageCatalog } from "@/lib/lyrics/useLanguageCatalog";
import { useLyricsTranslation } from "@/lib/lyrics/useLyricsTranslation";
import { LanguageSelector } from "@/components/player/LanguageSelector";
import {
  useLyricsPreferences,
  type LyricsFontSize,
  type LyricsBackgroundTheme,
} from "@/lib/lyrics/preferences";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type LiveLyricsStudioProps = {
  song: Song;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onClose: () => void;
  audioRef?: RefObject<HTMLAudioElement | null>;
  onSwitchToVisualizer?: () => void;
  onSelectViewMode?: (mode: "audio" | "video" | "lyrics" | "visualizer") => void;
  isLiked?: boolean;
  onToggleLike?: () => void;
  inlineMode?: boolean; // if used inside a panel rather than fixed viewport
};

export function LiveLyricsStudio({
  song,
  currentTime,
  duration,
  isPlaying,
  onTogglePlay,
  onSeek,
  onNext,
  onPrevious,
  onClose,
  audioRef,
  onSwitchToVisualizer,
  onSelectViewMode,
  isLiked = false,
  onToggleLike,
  inlineMode = false,
}: LiveLyricsStudioProps) {
  const reduceMotion = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const userScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Store bindings
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);

  const videoInfo = useMemo(
    () =>
      resolveSongVideoInfo(
        song as Partial<Song> & Record<string, unknown>,
        videoSources,
        selectedVideoQuality
      ),
    [song, videoSources, selectedVideoQuality]
  );

  const switchToMode = useCallback(
    (mode: "audio" | "video" | "lyrics" | "visualizer") => {
      if (onSelectViewMode) {
        onSelectViewMode(mode);
        return;
      }
      const store = usePlayerStore.getState();
      store.setActiveFullscreenMode(mode);
      if (mode === "video") {
        store.setPlayerMode(videoInfo.hasVideo && !videoInfo.isYouTube ? "video" : "audio");
      } else {
        store.setPlayerMode("audio");
      }
      if (!inlineMode) {
        onClose();
        store.openFullScreen();
      }
    },
    [onSelectViewMode, videoInfo.hasVideo, videoInfo.isYouTube, inlineMode, onClose]
  );

  // Browser fullscreen API integration
  const { isNativeFullscreen, enter: enterBrowserFullscreen, exit: exitBrowserFullscreen } =
    useBrowserFullscreen();

  // User persistent preferences
  const {
    fontSize,
    setFontSize,
    autoScroll,
    setAutoScroll,
    glowEnabled,
    backgroundTheme,
    setBackgroundTheme,
    dualLanguage,
    setDualLanguage,
    timingOffset,
    adjustOffset,
    resetTimingOffset,
  } = useLyricsPreferences(song.id);

  // Local state
  const [userIsScrolling, setUserIsScrolling] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVersion, setSelectedVersion] = useState<"original" | "romanized" | "translation">("original");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [showOffsetControls, setShowOffsetControls] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [forcedDisplayFormat, _setForcedDisplayFormat] = useState<"auto" | "synced" | "plain">("auto");
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const dualOriginalScrollRef = useRef<HTMLDivElement>(null);

  const { languages: languageCatalog } = useLanguageCatalog();

  const {
    status: translationState,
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
    enabled: selectedVersion === "translation",
    onSuccess: ({ displayLabel }) => {
      toast.success(`Lyrics translated to ${displayLabel}`);
    },
    onError: (msg) => {
      toast.error(msg);
    },
  });

  // Determine active lyrics source text — NEVER fall back to original lyrics as a fake translation
  const rawLyrics = useMemo(() => {
    if (selectedVersion === "original") return song.lyrics?.trim() || "";
    if (selectedVersion === "romanized") return song.romanizedLyrics?.trim() || "";
    return translatedLyrics?.trim() || "";
  }, [selectedVersion, song.lyrics, song.romanizedLyrics, translatedLyrics]);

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
    version: selectedVersion,
    targetLanguage,
    enabled: true,
  });

  // Original synced lyrics for Dual-Language Side-by-Side view
  const {
    lines: originalKaraokeLines,
    plainLines: originalPlainLines,
    syncMode: originalSyncMode,
  } = useWordSyncedLyrics({
    songId: String(song.id),
    originalLyrics: song.lyrics,
    version: "original",
    targetLanguage: "original",
    enabled: Boolean(selectedVersion === "translation" && dualLanguage && song.lyrics),
  });

  const jumpLyricLine = useCallback(
    (direction: -1 | 1) => {
      if (!karaokeLines || karaokeLines.length === 0) return;
      const adjustedMs = (currentTime + timingOffset) * 1000;
      let activeIdx = karaokeLines.findIndex(
        (l) => adjustedMs >= l.startTimeMs && adjustedMs <= l.endTimeMs
      );
      if (activeIdx === -1) {
        activeIdx = karaokeLines.findIndex((l) => l.startTimeMs > adjustedMs);
        if (activeIdx === -1) activeIdx = karaokeLines.length - 1;
        else if (direction === -1) activeIdx = Math.max(0, activeIdx - 1);
      }
      const nextIdx = Math.max(0, Math.min(karaokeLines.length - 1, activeIdx + direction));
      const targetLine = karaokeLines[nextIdx];
      if (targetLine) {
        onSeek(Math.max(0, targetLine.startTimeMs / 1000 - timingOffset));
      }
    },
    [karaokeLines, currentTime, timingOffset, onSeek]
  );

  // Parse lyrics safely with the enhanced LRC parser
  const parsedLyricsResult = useMemo(() => {
    return parseLrcDetailed(rawLyrics, { offsetSeconds: timingOffset });
  }, [rawLyrics, timingOffset]);

  const hasLrc = syncMode !== "plain" || (parsedLyricsResult.hasTimestamps && parsedLyricsResult.lines.length > 0);
  const isLrcMode = forcedDisplayFormat === "auto"
    ? hasLrc
    : forcedDisplayFormat === "synced" && hasLrc;

  const plainLines = karaokePlainLines.length > 0 ? karaokePlainLines : cleanPlainLyrics(rawLyrics);
  const hasAnyLyrics = karaokeLines.length > 0 || plainLines.length > 0;
  const effectiveSyncMode = isLrcMode ? syncMode : "plain";

  // Update buffer bar
  useEffect(() => {
    const audio = audioRef?.current;
    if (!audio) return;

    const onProgress = () => {
      try {
        const d = audio.duration;
        if (!Number.isFinite(d) || d <= 0) return;
        const b = audio.buffered;
        if (b && b.length > 0) {
          const end = b.end(b.length - 1);
          setBufferedPercent(Math.min(100, (end / d) * 100));
        }
      } catch {
        // ignore
      }
    };

    onProgress();
    audio.addEventListener("progress", onProgress);
    audio.addEventListener("timeupdate", onProgress);
    return () => {
      audio.removeEventListener("progress", onProgress);
      audio.removeEventListener("timeupdate", onProgress);
    };
  }, [audioRef]);

  // Auto-scroll is handled inside KaraokeLyricsStage; track manual scrolling here
  const handleScroll = useCallback(() => {
    setUserIsScrolling(true);
    if (userScrollTimeoutRef.current) clearTimeout(userScrollTimeoutRef.current);
    userScrollTimeoutRef.current = setTimeout(() => {
      setUserIsScrolling(false);
    }, 3500);
  }, []);

  const resumeAutoScroll = useCallback(() => {
    setUserIsScrolling(false);
    if (userScrollTimeoutRef.current) clearTimeout(userScrollTimeoutRef.current);

    const container = scrollContainerRef.current;
    const activeEl =
      container?.querySelector<HTMLElement>(`[data-karaoke-word="active"]`) ||
      container?.querySelector<HTMLElement>(`[data-lyric-line]`);
    if (container && activeEl) {
      const target =
        activeEl.offsetTop -
        container.clientHeight / 2 +
        activeEl.clientHeight / 2;
      container.scrollTo({
        top: Math.max(0, target),
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  }, [reduceMotion]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if typing inside input
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        onTogglePlay();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        onSeek(Math.max(0, currentTime - (e.shiftKey ? 10 : 5)));
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        onSeek(Math.min(duration || 0, currentTime + (e.shiftKey ? 10 : 5)));
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (isNativeFullscreen) {
          void exitBrowserFullscreen();
        } else {
          void enterBrowserFullscreen(null);
        }
      } else if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "j" || e.key === "J") {
        adjustOffset(-0.25);
        toast.info(`Timing offset: ${(timingOffset - 0.25).toFixed(2)}s`);
      } else if (e.key === "l" || e.key === "L") {
        adjustOffset(0.25);
        toast.info(`Timing offset: ${(timingOffset + 0.25).toFixed(2)}s`);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    onTogglePlay,
    onSeek,
    currentTime,
    duration,
    onClose,
    isNativeFullscreen,
    enterBrowserFullscreen,
    exitBrowserFullscreen,
    adjustOffset,
    timingOffset,
  ]);

  return (
    <TooltipProvider delayDuration={150}>
      <div
        className={cn(
          "flex flex-col overflow-hidden bg-[#020006] text-cyan-50 font-sans select-none",
          inlineMode ? "relative h-full w-full" : "fixed inset-0 z-[200]"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="TuneX Live Lyrics Studio"
      >
        {/* Dynamic Futuristic Neon Ambient Backdrop (Customizable Theme) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {backgroundTheme === "album-blur" && song.image ? (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-30 scale-125 transition-transform duration-1000 ease-out"
              style={{
                backgroundImage: `url(${song.image})`,
                filter: "blur(90px) saturate(220%) brightness(0.6)",
              }}
            />
          ) : null}

          {backgroundTheme === "cyber-cyan" && (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.28),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(99,102,241,0.22),transparent_60%),#050914]" />
          )}

          {backgroundTheme === "electric-indigo" && (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.32),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(139,92,246,0.24),transparent_60%),#070818]" />
          )}

          {backgroundTheme === "midnight" && (
            <div className="absolute inset-0 bg-gradient-to-b from-[#080b16] via-[#0b1020] to-[#04060d]" />
          )}

          {backgroundTheme === "minimal" && (
            <div className="absolute inset-0 bg-[#060811]" />
          )}

          {backgroundTheme === "album-blur" && (
            <>
              <div className="absolute -top-[20%] -left-[10%] size-[600px] rounded-full bg-gradient-to-br from-indigo-600/30 to-purple-900/10 blur-[130px]" />
              <div className="absolute top-[30%] -right-[15%] size-[700px] rounded-full bg-gradient-to-bl from-cyan-500/25 to-blue-800/10 blur-[140px]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.06)_0%,rgba(2,0,6,0.85)_80%)]" />
            </>
          )}
        </div>

        {/* ================================================================= */}
        {/* TOP BAR: STUDIO HEADER & ADVANCED CONTROLS                         */}
        {/* ================================================================= */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-cyan-500/15 bg-black/60 px-4 py-3 backdrop-blur-2xl sm:px-6">
          {/* Left: Branding & Song Details */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Live Lyrics Studio (Esc)"
              className="grid size-10 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-950/30 text-cyan-200/80 hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-tx-hover transition shadow-[0_0_15px_rgba(6,182,212,0.15)]"
            >
              <ChevronDown className="size-5" />
            </button>

            {/* Song artwork & titles */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative size-10 rounded-xl overflow-hidden border border-cyan-400/30 shadow-[0_0_12px_rgba(6,182,212,0.3)] shrink-0">
                <SafeImage
                  src={song.image || "/covers/default.png"}
                  alt={song.title}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-violet-600/40 to-cyan-600/40 border border-cyan-400/30 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-cyan-200 uppercase shadow-[0_0_8px_rgba(6,182,212,0.25)]">
                    <Sparkles className="size-2.5 text-cyan-300" />
                    LIVE STUDIO
                  </span>
                  {hasAnyLyrics && (
                    <KaraokeSyncBadge syncMode={effectiveSyncMode} isAligning={isWordSyncLoading} />
                  )}
                </div>
                <h2 className="truncate text-sm sm:text-base font-bold text-tx-heading tracking-tight drop-shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                  {song.title}
                </h2>
                <p className="truncate text-xs text-cyan-200/70 font-medium">
                  {song.artist}
                </p>
              </div>
            </div>
          </div>

          {/* Center: Search & Version Selector (Desktop & Tablet) */}
          <div className="hidden md:flex items-center gap-2 max-w-md flex-1 px-4">
            {/* Lyrics Search Input */}
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-cyan-400/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lyrics..."
                className="w-full h-8 pl-8 pr-7 rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-xs text-cyan-100 placeholder:text-cyan-400/40 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/40 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cyan-300/50 hover:text-tx-hover"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {/* Language / Version Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-cyan-950/40 p-1 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedVersion("original")}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold transition",
                  selectedVersion === "original"
                    ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-tx-primary border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]"
                    : "text-cyan-200/50 hover:text-tx-hover"
                )}
              >
                Original
              </button>

              {song.romanizedLyrics && (
                <button
                  type="button"
                  onClick={() => setSelectedVersion("romanized")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-semibold transition",
                    selectedVersion === "romanized"
                      ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-tx-primary border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]"
                      : "text-cyan-200/50 hover:text-tx-hover"
                  )}
                >
                  Romanized
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedVersion("translation")}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition",
                  selectedVersion === "translation"
                    ? "bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-tx-primary border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]"
                    : "text-cyan-200/50 hover:text-tx-hover"
                )}
              >
                <Languages className="size-3" />
                <span>Translate</span>
              </button>
            </div>
          </div>

          {/* Right: Studio Customization Tools */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Quick Mode Switcher when standalone (or Video shortcut) */}
            {!inlineMode ? (
              <div
                role="tablist"
                aria-label="Fullscreen mode switcher"
                className="hidden lg:flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-black/50 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={false}
                  onClick={() => switchToMode("audio")}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200/70 hover:text-white transition"
                >
                  <Music2 className="size-3" />
                  <span>Audio</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={false}
                  onClick={() => switchToMode("video")}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200/70 hover:text-white transition"
                >
                  <Film className="size-3" />
                  <span>Video</span>
                  {videoInfo.hasVideo && <span className="size-1.5 rounded-full bg-cyan-400" />}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="true"
                  className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-500/30 to-indigo-500/35 border border-cyan-400/50 px-2 py-1 text-[11px] font-semibold text-white"
                >
                  <Mic2 className="size-3" />
                  <span>Lyrics</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={false}
                  onClick={() => switchToMode("visualizer")}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-200/70 hover:text-white transition"
                >
                  <Waves className="size-3" />
                  <span>Visualizer</span>
                </button>
              </div>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => switchToMode("video")}
                    aria-label="Switch to Video Mode"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-cyan-500/25 bg-cyan-950/35 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50 hover:bg-cyan-500/20 hover:text-white transition"
                  >
                    <Film className="size-3.5 text-cyan-400" />
                    <span className="hidden xl:inline">Video</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Switch to Video Mode</TooltipContent>
              </Tooltip>
            )}

            {/* Previous / Next Lyric Line Navigation */}
            {isLrcMode && (
              <div className="hidden sm:flex items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 p-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => jumpLyricLine(-1)}
                      className="grid size-7 place-items-center rounded-lg text-cyan-200/80 hover:bg-cyan-500/20 hover:text-white transition"
                      aria-label="Previous lyric line"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Previous Lyric Line</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => jumpLyricLine(1)}
                      className="grid size-7 place-items-center rounded-lg text-cyan-200/80 hover:bg-cyan-500/20 hover:text-white transition"
                      aria-label="Next lyric line"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Next Lyric Line</TooltipContent>
                </Tooltip>
              </div>
            )}

            {/* Background Theme Cycle Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    const order: LyricsBackgroundTheme[] = [
                      "album-blur",
                      "midnight",
                      "cyber-cyan",
                      "electric-indigo",
                      "minimal",
                    ];
                    const next = order[(order.indexOf(backgroundTheme) + 1) % order.length];
                    setBackgroundTheme(next);
                    toast.info(`Lyrics backdrop: ${next.replace("-", " ")}`);
                  }}
                  className="grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/80 hover:border-cyan-400/50 hover:text-white transition"
                  aria-label="Cycle lyrics background theme"
                >
                  <Palette className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Background Theme ({backgroundTheme})</TooltipContent>
            </Tooltip>

            {/* Text Size Switcher */}
            <div className="flex items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 p-1">
              {(["sm", "md", "lg", "xl"] as LyricsFontSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontSize(size)}
                  className={cn(
                    "px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition",
                    fontSize === size
                      ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_6px_rgba(6,182,212,0.3)]"
                      : "text-cyan-300/45 hover:text-cyan-100"
                  )}
                  title={`Text size ${size.toUpperCase()}`}
                >
                  {size}
                </button>
              ))}
            </div>

            {/* Timing Offset Control Toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setShowOffsetControls((v) => !v)}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-mono font-bold transition",
                    timingOffset !== 0 || showOffsetControls
                      ? "border-magenta-400/50 bg-fuchsia-950/40 text-fuchsia-300 shadow-[0_0_12px_rgba(217,70,239,0.3)]"
                      : "border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:text-tx-hover hover:border-cyan-400/40"
                  )}
                  aria-label="Lyrics timing sync offset"
                >
                  <Clock className="size-3 text-cyan-300" />
                  <span className="hidden sm:inline">
                    {timingOffset >= 0 ? `+${timingOffset.toFixed(2)}s` : `${timingOffset.toFixed(2)}s`}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Adjust Lyrics Sync Offset (J / L)</TooltipContent>
            </Tooltip>

            {/* Auto-scroll toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setAutoScroll(!autoScroll)}
                  className={cn(
                    "grid size-9 place-items-center rounded-xl border transition",
                    autoScroll
                      ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.25)]"
                      : "border-cyan-500/15 bg-cyan-950/20 text-cyan-400/40 hover:text-tx-hover"
                  )}
                  aria-label={autoScroll ? "Disable auto-scroll" : "Enable auto-scroll"}
                >
                  <Compass className={cn("size-4", autoScroll && "animate-spin-slow")} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {autoScroll ? "Auto-scroll: Enabled" : "Auto-scroll: Locked"}
              </TooltipContent>
            </Tooltip>

            {/* Native Fullscreen API button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    if (isNativeFullscreen) {
                      void exitBrowserFullscreen();
                    } else {
                      void enterBrowserFullscreen(null);
                    }
                  }}
                  className="grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover transition"
                  aria-label={isNativeFullscreen ? "Exit browser fullscreen (F)" : "Enter browser fullscreen (F)"}
                >
                  {isNativeFullscreen ? (
                    <Minimize2 className="size-4" />
                  ) : (
                    <Maximize2 className="size-4" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {isNativeFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
              </TooltipContent>
            </Tooltip>

            {/* Help / Shortcuts */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setShowShortcutsHelp((v) => !v)}
                  className="grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:border-cyan-400/40 hover:text-tx-hover transition"
                  aria-label="Studio shortcuts"
                >
                  <HelpCircle className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Shortcuts & Tips</TooltipContent>
            </Tooltip>
          </div>
        </header>

        {/* Mobile Version Switcher (below md) */}
        <div className="relative z-20 flex md:hidden items-center justify-between gap-2 border-b border-cyan-500/15 bg-black/50 px-4 py-2 backdrop-blur-xl">
          <div className="flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-cyan-950/40 p-0.5">
            <button
              type="button"
              onClick={() => setSelectedVersion("original")}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition",
                selectedVersion === "original"
                  ? "bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-tx-primary border border-cyan-400/40"
                  : "text-cyan-200/50 hover:text-tx-hover"
              )}
            >
              Original
            </button>
            {song.romanizedLyrics && (
              <button
                type="button"
                onClick={() => setSelectedVersion("romanized")}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition",
                  selectedVersion === "romanized"
                    ? "bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-tx-primary border border-cyan-400/40"
                    : "text-cyan-200/50 hover:text-tx-hover"
                )}
              >
                Romanized
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedVersion("translation")}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition",
                selectedVersion === "translation"
                  ? "bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-tx-primary border border-cyan-400/40"
                  : "text-cyan-200/50 hover:text-tx-hover"
              )}
            >
              <Languages className="size-3" />
              <span>Translate</span>
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* POPUP SUB-BARS: TIMING OFFSET & TRANSLATION SETTINGS              */}
        {/* ================================================================= */}
        <AnimatePresence>
          {showOffsetControls && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="relative z-20 border-b border-fuchsia-500/20 bg-black/80 px-6 py-2.5 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-fuchsia-400" />
                <span className="font-bold text-fuchsia-200">Lyrics Timing Offset:</span>
                <span className="font-mono text-cyan-300 font-extrabold text-sm px-2 py-0.5 rounded bg-cyan-950/50 border border-cyan-500/30">
                  {timingOffset >= 0 ? `+${timingOffset.toFixed(2)}s` : `${timingOffset.toFixed(2)}s`}
                </span>
                <span className="text-[11px] text-fuchsia-300/60 hidden md:inline">
                  (Adjust if lyrics appear too early or late)
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustOffset(-0.5)}
                  className="px-2.5 py-1 rounded-lg border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 font-mono hover:bg-cyan-500/20 transition"
                >
                  -0.5s
                </button>
                <button
                  type="button"
                  onClick={() => adjustOffset(-0.1)}
                  className="px-2.5 py-1 rounded-lg border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 font-mono hover:bg-cyan-500/20 transition"
                >
                  -0.1s
                </button>
                <button
                  type="button"
                  onClick={resetTimingOffset}
                  disabled={timingOffset === 0}
                  className="flex items-center gap-1 px-3 py-1 rounded-lg border border-fuchsia-500/30 bg-fuchsia-950/40 text-fuchsia-200 font-semibold hover:bg-fuchsia-500/20 disabled:opacity-40 transition"
                >
                  <RotateCcw className="size-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustOffset(0.1)}
                  className="px-2.5 py-1 rounded-lg border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 font-mono hover:bg-cyan-500/20 transition"
                >
                  +0.1s
                </button>
                <button
                  type="button"
                  onClick={() => adjustOffset(0.5)}
                  className="px-2.5 py-1 rounded-lg border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 font-mono hover:bg-cyan-500/20 transition"
                >
                  +0.5s
                </button>
                <button
                  type="button"
                  onClick={() => setShowOffsetControls(false)}
                  className="ml-2 text-cyan-300/50 hover:text-tx-hover p-1"
                >
                  <X className="size-4" />
                </button>
              </div>
            </motion.div>
          )}

          {selectedVersion === "translation" && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="relative z-20 border-b border-cyan-500/20 bg-black/80 px-6 py-2.5 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <Languages className="size-4 text-cyan-400 shrink-0" />
                <span className="font-bold text-cyan-200">Language:</span>
                <LanguageSelector
                  value={targetLanguage}
                  onValueChange={setTargetLanguage}
                  variant="fullscreen"
                  disabled={translationState === "loading"}
                />

                {translationState === "loading" && (
                  <span className="flex items-center gap-1.5 text-cyan-300 font-medium ml-2">
                    <Loader2 className="size-3.5 animate-spin text-cyan-400" />
                    <span>{translationStatusMessage || "Translating lyrics..."}</span>
                  </span>
                )}
                {translationState === "success" && (
                  <span className="flex items-center gap-1.5 text-emerald-400 font-medium ml-2">
                    Ready in {formatLanguageDisplay(targetLanguage, languageCatalog)}
                  </span>
                )}
                {translationState === "error" && (
                  <div className="flex items-center gap-2 ml-2">
                    <span className="text-rose-400 font-medium">
                      {translationError || "Translation service error"}
                    </span>
                    <button
                      type="button"
                      onClick={handleRetryTranslation}
                      className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-[11px] font-bold text-rose-200 hover:bg-rose-900 transition"
                    >
                      <RotateCcw className="size-3" /> Retry
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDualLanguage(!dualLanguage)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition",
                    dualLanguage
                      ? "border-cyan-400/60 bg-cyan-500/25 text-white"
                      : "border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/15"
                  )}
                >
                  <Columns2 className="size-3.5" />
                  <span>{dualLanguage ? "Side-by-Side On" : "Side-by-Side"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedVersion("original")}
                  className="px-3 py-1 rounded-lg border border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/15"
                >
                  Return to Original
                </button>
              </div>
            </motion.div>
          )}

          {showShortcutsHelp && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="relative z-20 border-b border-cyan-500/20 bg-black/90 px-6 py-3 backdrop-blur-2xl text-xs text-cyan-200/80"
            >
              <div className="flex items-center justify-between pb-1 font-bold text-tx-primary">
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <HelpCircle className="size-4" /> Live Lyrics Studio Shortcuts
                </span>
                <button
                  type="button"
                  onClick={() => setShowShortcutsHelp(false)}
                  className="text-cyan-300/60 hover:text-tx-hover"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px]">
                <div><kbd className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-tx-primary font-mono">Space</kbd> Play / Pause</div>
                <div><kbd className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-tx-primary font-mono">← / →</kbd> Seek ±5 seconds</div>
                <div><kbd className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-tx-primary font-mono">J / L</kbd> Timing Offset ±0.25s</div>
                <div><kbd className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-tx-primary font-mono">F / Esc</kbd> Fullscreen / Exit</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* MAIN STAGE: KARAOKE / LYRICS PRESENTATION                          */}
        {/* ================================================================= */}
        <main className="relative z-10 flex-1 overflow-hidden flex flex-col justify-center items-center">
          {/* Floating Auto-Scroll Resume Badge */}
          <AnimatePresence>
            {userIsScrolling && isLrcMode && (
              <motion.button
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                type="button"
                onClick={resumeAutoScroll}
                className="absolute top-4 z-30 flex items-center gap-2 rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-950/90 to-violet-950/90 px-4 py-2 text-xs font-bold text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.4)] backdrop-blur-xl hover:scale-105 transition cursor-pointer"
              >
                <ArrowDownCircle className="size-4 text-cyan-400 animate-bounce" />
                <span>Auto-scroll paused • Tap to resume</span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* TRANSLATION LOADING / ERROR STATES */}
          {selectedVersion === "translation" && song.lyrics?.trim() && translationState === "loading" ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-12 text-center max-w-md">
              <div className="grid size-16 place-items-center rounded-3xl border border-cyan-400/30 bg-indigo-950/40 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.25)]">
                <Loader2 className="size-8 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-tx-heading">
                  Translating into {formatLanguageDisplay(targetLanguage, languageCatalog)}
                </h3>
                <p className="text-xs text-cyan-200/75">
                  {translationStatusMessage || "Preserving timestamps and lyrical emotion..."}
                </p>
              </div>
              <div className="w-56 h-1.5 rounded-full bg-cyan-950/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-300"
                  style={{ width: `${translationProgress}%` }}
                />
              </div>
            </div>
          ) : selectedVersion === "translation" && song.lyrics?.trim() && translationState === "error" ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-12 text-center max-w-md">
              <div className="grid size-16 place-items-center rounded-3xl border border-rose-500/35 bg-rose-950/40 text-rose-400">
                <AlertCircle className="size-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-rose-200">Translation Unavailable</h3>
                <p className="text-xs text-rose-300/80">
                  {translationError || "Could not translate these lyrics right now."}
                </p>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRetryTranslation}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-900/70 transition"
                >
                  <RotateCcw className="size-3.5" /> Retry
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedVersion("original")}
                  className="rounded-xl border border-cyan-400/35 bg-cyan-950/50 px-4 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/20 transition"
                >
                  Return to Original
                </button>
              </div>
            </div>
          ) : !hasAnyLyrics ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 px-6 py-12 text-center max-w-md">
              <div className="relative grid size-20 place-items-center rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-cyan-950/50 via-black to-violet-950/40 text-cyan-400 shadow-[0_0_40px_rgba(6,182,212,0.25)]">
                <Mic2 className="size-9" />
                <div className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-cyan-400/80 animate-ping" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold tracking-tight text-tx-heading drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                  Lyrics Unavailable
                </h3>
                <p className="text-xs text-cyan-200/70 leading-relaxed">
                  Synchronized lyrics haven&apos;t been added for &ldquo;{song.title}&rdquo; yet.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full justify-center">
                <button
                  type="button"
                  onClick={() => {
                    toast.info("Checking for updated lyrics...");
                    // Reload or refresh state
                    window.location.reload();
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-950/40 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:text-tx-hover transition w-full sm:w-auto"
                >
                  <RotateCcw className="size-3.5 text-cyan-400" />
                  <span>Check Again</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchToMode("video")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 to-indigo-500/25 px-4 py-2.5 text-xs font-semibold text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)] hover:brightness-110 transition w-full sm:w-auto"
                >
                  <Film className="size-3.5 text-cyan-300" />
                  <span>Switch to Video</span>
                </button>

                {onSwitchToVisualizer && (
                  <button
                    type="button"
                    onClick={onSwitchToVisualizer}
                    className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-gradient-to-r from-violet-600/25 to-cyan-600/25 px-4 py-2.5 text-xs font-semibold text-tx-primary shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:scale-102 transition w-full sm:w-auto"
                  >
                    <Waves className="size-3.5 text-cyan-300" />
                    <span>Switch to Visualizer</span>
                  </button>
                )}
              </div>
            </div>
          ) : selectedVersion === "translation" && dualLanguage && translationState === "success" ? (
            /* DUAL-LANGUAGE SIDE-BY-SIDE STAGE */
            <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full gap-4 px-4 sm:px-8 overflow-hidden">
              <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-indigo-500/20 bg-black/25">
                <div className="px-4 py-2 border-b border-indigo-500/15 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Original Lyrics
                </div>
                <div
                  ref={dualOriginalScrollRef}
                  className="flex-1 overflow-y-auto px-4 sm:px-6 scrollbar-hidden select-none"
                >
                  <KaraokeLyricsStage
                    lines={originalKaraokeLines}
                    plainLines={originalPlainLines}
                    syncMode={originalSyncMode}
                    currentTime={currentTime}
                    timingOffsetSec={timingOffset}
                    fontSize={fontSize === "xl" ? "lg" : fontSize}
                    autoScroll={autoScroll}
                    glowEnabled={glowEnabled}
                    manualScroll={userIsScrolling}
                    searchQuery={searchQuery}
                    scrollRef={dualOriginalScrollRef}
                    onSeek={onSeek}
                  />
                </div>
              </div>
              <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-cyan-500/25 bg-black/25">
                <div className="px-4 py-2 border-b border-cyan-500/15 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  {formatLanguageDisplay(targetLanguage, languageCatalog)} Translation
                </div>
                <div
                  ref={scrollContainerRef}
                  onScroll={handleScroll}
                  className="flex-1 overflow-y-auto px-4 sm:px-6 scrollbar-hidden select-none"
                >
                  <KaraokeLyricsStage
                    lines={karaokeLines}
                    plainLines={plainLines}
                    syncMode={effectiveSyncMode}
                    currentTime={currentTime}
                    timingOffsetSec={timingOffset}
                    fontSize={fontSize === "xl" ? "lg" : fontSize}
                    autoScroll={autoScroll}
                    glowEnabled={glowEnabled}
                    manualScroll={userIsScrolling}
                    searchQuery={searchQuery}
                    scrollRef={scrollContainerRef}
                    onSeek={onSeek}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* LYRICS SCROLL CONTAINER */
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="relative w-full h-full overflow-y-auto px-6 sm:px-12 md:px-20 scrollbar-hidden select-none"
              style={{
                maskImage:
                  "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
              }}
            >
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
                searchQuery={searchQuery}
                scrollRef={scrollContainerRef}
                onSeek={onSeek}
              />
            </div>
          )}
        </main>

        {/* ================================================================= */}
        {/* BOTTOM STUDIO CONTROL DECK: TIMELINE & MINIMAL CONTROLS           */}
        {/* ================================================================= */}
        <footer className="relative z-20 shrink-0 border-t border-cyan-500/15 bg-black/80 px-4 py-3 backdrop-blur-2xl sm:px-8">
          <div className="max-w-5xl mx-auto space-y-2">
            {/* Playback Seek Bar with buffer indication */}
            <div className="flex items-center gap-3">
              <span className="min-w-[40px] text-right text-xs font-mono font-semibold text-cyan-300/80">
                {formatDuration(currentTime)}
              </span>

              <div className="relative flex-1 group py-1">
                {/* Visual buffer bar underneath */}
                <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1.5 rounded-full bg-cyan-950/60 overflow-hidden pointer-events-none">
                  <div
                    className="h-full bg-cyan-500/20 transition-all duration-300"
                    style={{ width: `${bufferedPercent}%` }}
                  />
                </div>

                <Slider
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={[Math.min(currentTime, duration || 0)]}
                  onValueChange={(vals) => {
                    const target = vals[0];
                    if (target !== undefined) onSeek(target);
                  }}
                  className="relative z-10 cursor-pointer"
                />
              </div>

              <span className="min-w-[40px] text-left text-xs font-mono font-semibold text-cyan-400/60">
                {formatDuration(duration)}
              </span>
            </div>

            {/* Playback Transport Controls */}
            <div className="flex items-center justify-between gap-4">
              {/* Left: Like & Media Status */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={onToggleLike}
                    aria-label={isLiked ? "Unlike song" : "Like song"}
                    className={cn(
                      "grid size-9 place-items-center rounded-xl border transition",
                      isLiked
                        ? "border-pink-500/40 bg-pink-500/15 text-pink-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]"
                        : "border-cyan-500/15 bg-cyan-950/20 text-cyan-300/60 hover:text-tx-hover"
                    )}
                  >
                    <span className="text-base">♥</span>
                  </button>
                )}

                <div className="hidden sm:flex items-center gap-2 truncate">
                  <span className="text-xs font-bold text-tx-primary truncate max-w-[150px] lg:max-w-[200px]">
                    {song.title}
                  </span>
                  <span className="text-cyan-400/40">•</span>
                  <span className="text-xs text-cyan-300/60 truncate max-w-[120px]">
                    {song.artist}
                  </span>
                </div>
              </div>

              {/* Center: Main Transport Buttons */}
              <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl transition",
                    isShuffle
                      ? "text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                      : "text-cyan-400/40 hover:text-tx-hover"
                  )}
                  aria-label={isShuffle ? "Shuffle On" : "Shuffle Off"}
                >
                  <Shuffle className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={onPrevious}
                  aria-label="Previous track"
                  className="grid size-9 place-items-center rounded-xl text-cyan-100 hover:bg-cyan-500/15 hover:text-tx-hover transition"
                >
                  <SkipBack className="size-5 fill-current" />
                </button>

                {/* Primary Play/Pause Glowing Button */}
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? "Pause playback" : "Start playback"}
                  className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 text-tx-active shadow-[0_0_25px_rgba(6,182,212,0.5)] hover:scale-105 active:scale-95 transition"
                >
                  {isPlaying ? (
                    <Pause className="size-6 fill-current" />
                  ) : (
                    <Play className="size-6 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next track"
                  className="grid size-9 place-items-center rounded-xl text-cyan-100 hover:bg-cyan-500/15 hover:text-tx-hover transition"
                >
                  <SkipForward className="size-5 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeatMode}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl transition",
                    repeatMode !== "off"
                      ? "text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                      : "text-cyan-400/40 hover:text-tx-hover"
                  )}
                  aria-label={`Repeat mode: ${repeatMode}`}
                >
                  <Repeat2 className="size-4" />
                </button>
              </div>

              {/* Right: Volume & Speed Controls */}
              <div className="flex items-center justify-end gap-3 min-w-0 flex-1">
                {/* Playback speed selector */}
                <button
                  type="button"
                  onClick={() => {
                    const speeds = [0.75, 1, 1.25, 1.5, 2];
                    const idx = speeds.indexOf(playbackSpeed);
                    const next = speeds[(idx + 1) % speeds.length];
                    setPlaybackSpeed(next);
                    toast.info(`Playback speed: ${next}x`);
                  }}
                  className="hidden sm:inline-block px-2 py-1 rounded-lg border border-cyan-500/20 bg-cyan-950/30 text-[11px] font-mono font-bold text-cyan-200 hover:text-tx-hover hover:border-cyan-400/40 transition"
                  title="Playback speed"
                >
                  {playbackSpeed}x
                </button>

                {/* Volume slider */}
                <div className="hidden md:flex items-center gap-2 w-28">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    className="text-cyan-300/70 hover:text-tx-hover"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="size-4" />
                    ) : (
                      <Volume2 className="size-4" />
                    )}
                  </button>
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[isMuted ? 0 : volume]}
                    onValueChange={(vals) => setVolume(vals[0] ?? 100)}
                    className="w-20"
                  />
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}

export default LiveLyricsStudio;
