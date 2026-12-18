"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  ChevronDown,
  ChevronUp,
  Download,
  Music2,
  Languages,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Maximize2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Clock,
} from "lucide-react";

import { cleanPlainLyrics } from "@/lib/lyrics/parseLrc";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import {
  KaraokeLyricsStage,
  KaraokeSyncBadge,
} from "@/components/player/KaraokeLyricsStage";
import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { formatLanguageDisplay } from "@/lib/lyrics/languages";
import { useLanguageCatalog } from "@/lib/lyrics/useLanguageCatalog";
import { useLyricsTranslation } from "@/lib/lyrics/useLyricsTranslation";
import { LanguageSelector } from "@/components/player/LanguageSelector";
import {
  useLyricsPreferences,
  type LyricsFontSize,
} from "@/lib/lyrics/preferences";
import { formatDuration } from "@/lib/utils";

type LyricsVersion = "original" | "romanized" | "translation";

export type LyricsPanelProps = {
  song: Song;
  currentTime: number;
  isOpen: boolean;
  onClose: () => void;
  variant?: "sidebar" | "drawer" | "sheet" | "fullscreen";
  onSeek?: (time: number) => void;
  onOpenFullscreenStudio?: () => void;
};

export function LyricsPanel({
  song,
  currentTime,
  isOpen,
  onClose,
  variant = "sidebar",
  onSeek,
  onOpenFullscreenStudio,
}: LyricsPanelProps) {
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Player state from store
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const duration = usePlayerStore((s) => s.duration);
  const openFullScreen = usePlayerStore((s) => s.openFullScreen);
  const setActiveFullscreenMode = usePlayerStore((s) => s.setActiveFullscreenMode);

  // User persistent preferences
  const {
    fontSize,
    setFontSize,
    autoScroll,
    glowEnabled,
    timingOffset,
    adjustOffset,
    resetTimingOffset,
  } = useLyricsPreferences(song.id);

  // Local state
  const [searchQuery, setSearchQuery] = useState("");
  const [manualScroll, setManualScroll] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<LyricsVersion>("original");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [showOffsetControls, setShowOffsetControls] = useState(false);

  const { languages: languageCatalog } = useLanguageCatalog();

  const {
    status: translationState,
    translatedLyrics,
    progress: translationProgress,
    statusMessage: translationStatusMessage,
    error: translationError,
    retry: handleRetry,
  } = useLyricsTranslation({
    songId: String(song.id),
    originalLyrics: song.lyrics,
    songLanguageHint: song.language,
    targetLanguage,
    enabled: selectedVersion === "translation",
    onSuccess: ({ displayLabel }) => {
      toast({
        title: "Translation Ready",
        description: `Lyrics translated to ${displayLabel}`,
      });
    },
    onError: (errMsg) => {
      toast({
        title: "Translation Failed",
        description: errMsg,
        variant: "destructive",
      });
    },
  });

  // Active raw text based on selected version — NEVER fall back to original lyrics as a fake translation
  const rawLyrics = useMemo(() => {
    if (selectedVersion === "original") return song.lyrics?.trim() || "";
    if (selectedVersion === "romanized") return song.romanizedLyrics?.trim() || "";
    return translatedLyrics?.trim() || "";
  }, [selectedVersion, song.lyrics, song.romanizedLyrics, translatedLyrics]);

  // Word-by-word karaoke sync resolution (non-blocking, cached, supports translations)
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
    enabled: isOpen,
  });

  const plainLines = karaokePlainLines.length > 0 ? karaokePlainLines : cleanPlainLyrics(rawLyrics);
  const hasAnyLyrics = karaokeLines.length > 0 || plainLines.length > 0;

  // Handle manual scroll pause
  const handleScroll = useCallback(() => {
    setManualScroll(true);
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => setManualScroll(false), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Auto-scroll effect above handles keeping active line centered

  const handleDownloadLyrics = useCallback(async () => {
    const text = rawLyrics;
    if (!text) return;
    try {
      const blob = new Blob([text], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${song.title} - ${song.artist}${selectedVersion !== "original" ? ` (${selectedVersion})` : ""}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Lyrics downloaded", description: "Saved as text file." });
    } catch {
      toast({
        title: "Download failed",
        description: "Could not download lyrics.",
        variant: "destructive",
      });
    }
  }, [rawLyrics, song.title, song.artist, selectedVersion, toast]);

  const handleLaunchFullscreenStudio = useCallback(() => {
    if (onOpenFullscreenStudio) {
      onOpenFullscreenStudio();
    } else {
      setActiveFullscreenMode("lyrics");
      openFullScreen();
    }
  }, [onOpenFullscreenStudio, setActiveFullscreenMode, openFullScreen]);

  if (!isOpen) return null;

  const versionOptions: { value: LyricsVersion; label: string; available: boolean }[] = [
    { value: "original", label: "Original", available: Boolean(song.lyrics?.trim()) },
    { value: "romanized", label: "Romanized", available: Boolean(song.romanizedLyrics?.trim()) },
    { value: "translation", label: "Translation", available: Boolean(song.lyrics?.trim()) },
  ];

  const panelClasses =
    variant === "sidebar"
      ? "fixed bottom-2 right-2 top-2 z-[75] hidden lg:flex lg:w-[420px] xl:w-[460px] shrink-0 flex-col rounded-[28px] border border-cyan-500/25 bg-[#030108]/96 backdrop-blur-2xl shadow-[0_20px_60px_rgba(6,182,212,0.25)] overflow-hidden"
      : variant === "drawer"
        ? "fixed inset-y-0 right-0 z-[120] flex w-full max-w-md flex-col border-l border-cyan-500/25 bg-[#030108]/98 backdrop-blur-2xl overflow-hidden"
        : variant === "fullscreen"
          ? "relative z-10 flex w-full max-w-2xl flex-col rounded-3xl border border-cyan-500/25 bg-[#030108]/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
          : "fixed inset-x-0 bottom-0 z-[120] flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-cyan-500/25 bg-[#030108]/98 backdrop-blur-2xl lg:hidden overflow-hidden";

  return (
    <AnimatePresence>
      <motion.aside
        initial={variant === "sheet" ? { y: "100%" } : { x: "100%", opacity: 0 }}
        animate={variant === "sheet" ? { y: 0 } : { x: 0, opacity: 1 }}
        exit={variant === "sheet" ? { y: "100%" } : { x: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
        className={panelClasses}
        role="region"
        aria-label="TuneX Live Lyrics Studio Panel"
      >
        {/* Dynamic Neon Ambient Glow Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-24 -left-24 size-64 rounded-full bg-violet-600/15 blur-[90px]" />
          <div className="absolute -bottom-24 -right-24 size-64 rounded-full bg-cyan-500/15 blur-[90px]" />
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* PANEL HEADER                                                      */}
        {/* ----------------------------------------------------------------- */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-b border-cyan-500/15 bg-black/40 px-5 py-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-r from-cyan-400 to-fuchsia-400" />
            </span>
            <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300">
              Live Lyrics Studio
            </p>
            {hasAnyLyrics && (
              <KaraokeSyncBadge syncMode={syncMode} isAligning={isWordSyncLoading} />
            )}
          </div>

          <div className="flex items-center gap-1">
            {/* Open Dedicated Full-Screen Karaoke Studio */}
            <button
              type="button"
              onClick={handleLaunchFullscreenStudio}
              className="grid size-8 place-items-center rounded-xl text-cyan-300/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label="Open Full-Screen Lyrics Studio"
              title="Full-Screen Karaoke Studio"
            >
              <Maximize2 className="size-4" />
            </button>

            {hasAnyLyrics && (
              <button
                type="button"
                onClick={handleDownloadLyrics}
                className="grid size-8 place-items-center rounded-xl text-cyan-300/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
                aria-label="Download lyrics"
                title="Download Lyrics"
              >
                <Download className="size-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="grid size-8 place-items-center rounded-xl text-cyan-300/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label={expanded ? "Collapse lyrics" : "Expand lyrics"}
            >
              {expanded ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronUp className="size-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-xl text-cyan-300/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              aria-label="Close lyrics panel"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* MINI TRACK PLAYER & PLAYBACK PROGRESS                             */}
        {/* ----------------------------------------------------------------- */}
        <div className="relative z-10 border-b border-cyan-500/15 bg-cyan-950/20 px-5 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {/* Song artwork */}
            <div className="relative size-11 rounded-xl overflow-hidden border border-cyan-400/30 shadow-[0_0_12px_rgba(6,182,212,0.25)] shrink-0">
              <SafeImage
                src={song.image || "/covers/default.png"}
                alt={song.title}
                fill
                sizes="44px"
                className="object-cover"
              />
            </div>

            {/* Title & Artist */}
            <div className="min-w-0 flex-1">
              <h3 className="font-display truncate text-xs sm:text-sm font-bold text-tx-heading drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
                {song.title}
              </h3>
              <p className="font-sans truncate text-[11px] text-cyan-200/70 font-medium">
                {song.artist}
              </p>
            </div>

            {/* Mini Transport Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={playPrevious}
                aria-label="Previous track"
                className="grid size-7 place-items-center rounded-lg text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              >
                <SkipBack className="size-3.5 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-fuchsia-500 text-tx-active shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition"
              >
                {isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={playNext}
                aria-label="Next track"
                className="grid size-7 place-items-center rounded-lg text-cyan-200/70 hover:bg-cyan-500/20 hover:text-tx-hover transition"
              >
                <SkipForward className="size-3.5 fill-current" />
              </button>
            </div>
          </div>

          {/* Interactive Playback Progress Slider */}
          <div className="flex items-center gap-2 mt-2.5">
            <span className="text-[10px] font-mono text-numeric font-medium text-cyan-300/80 min-w-[32px] text-right">
              {formatDuration(currentTime)}
            </span>
            <div className="flex-1">
              <Slider
                min={0}
                max={duration || 0}
                step={0.1}
                value={[Math.min(currentTime, duration || 0)]}
                onValueChange={(vals) => {
                  const target = vals[0];
                  if (target !== undefined && onSeek) onSeek(target);
                }}
                className="h-1 cursor-pointer"
              />
            </div>
            <span className="text-[10px] font-mono text-numeric font-medium text-cyan-400/50 min-w-[32px]">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* ADVANCED TOOLS BAR                                                */}
        {/* ----------------------------------------------------------------- */}
        {expanded && (
          <div className="relative z-10 border-b border-cyan-500/15 bg-black/40 px-5 py-2.5 space-y-2.5 backdrop-blur-md">
            {/* Search Input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-cyan-400/60" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search within lyrics..."
                className="w-full h-8 pl-8 pr-8 rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-xs text-cyan-100 placeholder:text-cyan-400/40 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition"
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

            {/* Quick Actions Bar: Version Selector, Font Sizes & Timing Offset */}
            <div className="flex items-center justify-between gap-2">
              {/* Version dropdown */}
              <div className="flex items-center gap-1.5 min-w-0">
                <Languages className="size-3.5 text-cyan-400/70 shrink-0" />
                <Select
                  value={selectedVersion}
                  onValueChange={(v) => setSelectedVersion(v as LyricsVersion)}
                >
                  <SelectTrigger className="h-7 w-[130px] border border-cyan-500/25 bg-cyan-950/40 text-[11px] font-semibold text-cyan-100">
                    <SelectValue placeholder="Version" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#05020c] border-cyan-500/30 text-cyan-100">
                    {versionOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} disabled={!opt.available}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Text Size Switches */}
              <div className="flex items-center gap-1">
                {(["sm", "md", "lg"] as LyricsFontSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition ${
                      fontSize === sz
                        ? "bg-cyan-500/30 text-tx-primary border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.25)]"
                        : "text-cyan-400/50 hover:text-tx-hover"
                    }`}
                  >
                    {sz}
                  </button>
                ))}

                {/* Timing offset button */}
                <button
                  type="button"
                  onClick={() => setShowOffsetControls(!showOffsetControls)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                    timingOffset !== 0 || showOffsetControls
                      ? "bg-fuchsia-950/50 text-fuchsia-300 border border-fuchsia-500/40 shadow-[0_0_8px_rgba(217,70,239,0.3)]"
                      : "text-cyan-400/60 hover:text-cyan-100"
                  }`}
                  title="Timing Offset"
                >
                  <Clock className="size-3" />
                  <span>{timingOffset >= 0 ? `+${timingOffset.toFixed(1)}s` : `${timingOffset.toFixed(1)}s`}</span>
                </button>
              </div>
            </div>

            {/* Timing Offset Slider popup */}
            {showOffsetControls && (
              <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-cyan-950/40 border border-fuchsia-500/30 text-[11px]">
                <div className="flex items-center gap-1.5 font-mono text-fuchsia-300 font-bold">
                  <span>Offset: {timingOffset >= 0 ? `+${timingOffset.toFixed(2)}s` : `${timingOffset.toFixed(2)}s`}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustOffset(-0.25)}
                    className="px-2 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-200"
                  >
                    -0.25s
                  </button>
                  <button
                    type="button"
                    onClick={resetTimingOffset}
                    disabled={timingOffset === 0}
                    className="px-2 py-0.5 rounded bg-fuchsia-950/40 border border-fuchsia-500/30 text-fuchsia-200 disabled:opacity-40"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustOffset(0.25)}
                    className="px-2 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-200"
                  >
                    +0.25s
                  </button>
                </div>
              </div>
            )}

            {/* Translation controls when translation selected */}
            {selectedVersion === "translation" && (
              <div className="flex flex-col gap-2 pt-1 border-t border-cyan-500/15">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <LanguageSelector
                      value={targetLanguage}
                      onValueChange={setTargetLanguage}
                      variant="compact"
                      disabled={translationState === "loading"}
                      className="w-full"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedVersion("original")}
                    className="text-[10px] text-cyan-400/70 hover:text-tx-hover px-2 py-1 rounded-lg border border-cyan-500/20 hover:bg-cyan-950/40 shrink-0 transition"
                  >
                    Original
                  </button>
                </div>

                {/* Status / Feedback row */}
                <div className="flex flex-col gap-1.5 min-h-[22px] text-[11px] px-0.5">
                  {translationState === "loading" && (
                    <div className="space-y-1">
                      <span className="flex items-center gap-1.5 text-cyan-300 font-medium">
                        <Loader2 className="size-3 animate-spin text-cyan-400" />
                        <span className="truncate">{translationStatusMessage || "Translating lyrics..."}</span>
                      </span>
                      <div className="h-1 w-full rounded-full bg-cyan-950/60 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-300"
                          style={{ width: `${translationProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {translationState === "success" && (
                    <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      <span className="truncate">
                        Translated to {formatLanguageDisplay(targetLanguage, languageCatalog)}
                      </span>
                    </div>
                  )}

                  {translationState === "error" && (
                    <div className="flex items-center justify-between w-full gap-2">
                      <div className="flex items-center gap-1.5 text-rose-400 truncate">
                        <AlertCircle className="size-3.5 shrink-0" />
                        <span className="truncate">{translationError || "Translation service error"}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-bold text-rose-200 hover:bg-rose-900/60 shrink-0 transition"
                      >
                        <RefreshCw className="size-2.5" /> Retry
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* LYRICS CONTENT LIST                                               */}
        {/* ----------------------------------------------------------------- */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="relative z-10 flex-1 overflow-y-auto px-5 py-6 scrollbar-hidden select-none"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 6%, black 92%, transparent 100%)",
          }}
        >
          {selectedVersion === "translation" && song.lyrics?.trim() && translationState === "loading" ? (
            <div className="flex h-60 flex-col items-center justify-center text-center px-6 gap-4">
              <div className="grid size-12 place-items-center rounded-2xl border border-cyan-500/30 bg-indigo-950/40 text-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.2)]">
                <Loader2 className="size-6 animate-spin" />
              </div>
              <div className="space-y-1 max-w-xs">
                <p className="text-sm font-bold text-tx-primary">
                  Translating into {formatLanguageDisplay(targetLanguage, languageCatalog)}
                </p>
                <p className="text-xs text-cyan-200/70">
                  {translationStatusMessage || "Preserving timestamps and lyrical meaning..."}
                </p>
              </div>
              <div className="w-48 h-1.5 rounded-full bg-cyan-950/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-300"
                  style={{ width: `${translationProgress}%` }}
                />
              </div>
            </div>
          ) : selectedVersion === "translation" && song.lyrics?.trim() && translationState === "error" ? (
            <div className="flex h-60 flex-col items-center justify-center text-center px-6 gap-3">
              <div className="grid size-12 place-items-center rounded-2xl border border-rose-500/30 bg-rose-950/40 text-rose-400">
                <AlertCircle className="size-6" />
              </div>
              <div className="space-y-1 max-w-xs">
                <p className="text-sm font-bold text-rose-200">Translation unavailable</p>
                <p className="text-xs text-rose-300/75">
                  {translationError || "Could not translate lyrics right now."}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 text-xs font-semibold text-rose-100 hover:bg-rose-900/60 transition"
                >
                  <RefreshCw className="size-3" /> Retry
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedVersion("original")}
                  className="px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 transition"
                >
                  View Original
                </button>
              </div>
            </div>
          ) : !hasAnyLyrics ? (
            <div className="flex h-56 flex-col items-center justify-center text-center px-4">
              <div className="grid size-12 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-950/30 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                <Music2 className="size-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-tx-primary">
                No lyrics available
              </p>
              <p className="mt-1 text-xs text-cyan-200/60 max-w-xs">
                Synchronized lyrics haven&apos;t been added for &ldquo;{song.title}&rdquo; yet.
              </p>
              <div className="flex items-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    toast({ title: "Rechecking lyrics..." });
                    window.location.reload();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-xs font-semibold text-cyan-200 hover:text-tx-hover transition"
                >
                  <RefreshCw className="size-3" />
                  <span>Check Again</span>
                </button>
              </div>
            </div>
          ) : (
            <KaraokeLyricsStage
              lines={karaokeLines}
              plainLines={plainLines}
              syncMode={syncMode}
              currentTime={currentTime}
              timingOffsetSec={timingOffset}
              fontSize={fontSize}
              autoScroll={autoScroll}
              glowEnabled={glowEnabled}
              manualScroll={manualScroll}
              searchQuery={searchQuery}
              compact
              scrollRef={scrollRef}
              onSeek={(t) => onSeek?.(t)}
            />
          )}
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}

export function useLyricsVariant(): "sidebar" | "drawer" | "sheet" {
  const [variant, setVariant] = useState<"sidebar" | "drawer" | "sheet">(
    "sidebar"
  );

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w >= 1024) setVariant("sidebar");
      else if (w >= 768) setVariant("drawer");
      else setVariant("sheet");
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return variant;
}

export default LyricsPanel;
