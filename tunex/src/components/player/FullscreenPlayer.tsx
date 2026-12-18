"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  Disc,
  ListMusic,
  Mic2,
  Waves,
  Info,
  ChevronRight,
  ChevronLeft,
  Compass,
  BarChart2,
  Palette,
  Film,
  Heart,
  Share2,
  Maximize2,
} from "lucide-react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { usePlayerStore, type Song } from "@/lib/playerStore";
import { useGlobalKeys } from "@/lib/hooks/useGlobalKeys";
import { useBrowserFullscreen } from "@/lib/hooks/useBrowserFullscreen";
import { useSongDownloader, type DownloadChoice } from "@/lib/hooks/useSongDownloader";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { parseLrc, getActiveLineIndex } from "@/lib/lyrics/parseLrc";
import { useSongTheme, themeToCssVariables } from "@/lib/theme/hooks";
import * as audioEngine from "@/lib/audioEngine";
import { notifyPlaybackTimelineUpdate } from "@/lib/playback/timeline";
import { cn } from "@/lib/utils";

import { PlayerBackdrop } from "./FullscreenPlayer/PlayerBackdrop";
import { TopBar, type PlayerViewMode } from "./FullscreenPlayer/TopBar";
import { AudioView } from "./FullscreenPlayer/AudioView";
import { VideoView } from "./FullscreenPlayer/VideoView";
import { CenterControls } from "./FullscreenPlayer/CenterControls";
import { BottomControls } from "./FullscreenPlayer/BottomControls";
import { LyricsView } from "./FullscreenPlayer/LyricsView";
import { QueuePanel } from "./FullscreenPlayer/QueuePanel";
import { VisualizerView } from "./FullscreenPlayer/VisualizerView";
import { SongDetailsPanel } from "./FullscreenPlayer/SongDetailsPanel";
import { CinemaModeView } from "./FullscreenPlayer/CinemaModeView";
import { AudioSettingsDrawer } from "./FullscreenPlayer/AudioSettingsDrawer";
import { ShortcutsPanel } from "./FullscreenPlayer/ShortcutsPanel";
import { LiveLyricsStudio } from "./LiveLyricsStudio";
import { MoodStudioPanel } from "./FullscreenPlayer/MoodStudioPanel";
import { InsightsPanel } from "./FullscreenPlayer/InsightsPanel";
import { PlayerCustomizationPanel } from "./FullscreenPlayer/PlayerCustomizationPanel";
import { useOptionalConnectControls } from "@/components/connect/ConnectProvider";
import { useConnectStore } from "@/lib/connect/connectStore";
import type { RightPanelTabType } from "./FullscreenPlayer/CenterControls";

type LyricsLine = { time: number; text: string };

type FullscreenPlayerProps = {
  audioRef: RefObject<HTMLAudioElement | null>;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onVideoNodeChange?: (el: HTMLVideoElement | null) => void;
  analyser?: RefObject<AnalyserNode | null>;
  currentTime: number;
  duration: number;
  videoTime?: number;
  videoDuration?: number;
  isLiked: boolean | ((songId: string | number) => boolean);
  onToggleLike:
    | (() => void | boolean | Promise<boolean> | Promise<void>)
    | ((songId: string | number) => void | boolean | Promise<boolean> | Promise<void>);
  onSeek?: (time: number) => void;
  isBuffering?: boolean;
  hasError?: boolean;
};

export function FullscreenPlayer({
  audioRef,
  videoRef,
  onVideoNodeChange,
  analyser,
  currentTime,
  duration,
  videoTime,
  videoDuration,
  isLiked,
  onToggleLike,
  onSeek,
  isBuffering = false,
  hasError = false,
}: FullscreenPlayerProps) {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const lyricsScrollRef = useRef<HTMLDivElement>(null);
  const [lyricsUserScroll, setLyricsUserScroll] = useState(false);
  const [lyricsMinimized, setLyricsMinimized] = useState(false);
  const lyricsScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onSeekRef = useRef(onSeek);
  useEffect(() => {
    onSeekRef.current = onSeek;
  }, [onSeek]);

  // ---- store bindings -----------------------------------------------------
  const isFullScreen = usePlayerStore((s) => s.isFullScreen);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const closeFullScreen = usePlayerStore((s) => s.closeFullScreen);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);

  const connectControls = useOptionalConnectControls();
  const isControllingRemote = useConnectStore((s) => s.isControllingRemote);

  const handleFsTogglePlay = useCallback(() => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "toggle" });
      return;
    }
    togglePlay();
  }, [isControllingRemote, connectControls, togglePlay]);

  const handleFsNext = useCallback(() => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "next" });
      return;
    }
    playNext();
  }, [isControllingRemote, connectControls, playNext]);

  const handleFsPrevious = useCallback(() => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "previous" });
      return;
    }
    playPrevious();
  }, [isControllingRemote, connectControls, playPrevious]);

  const handleFsToggleShuffle = useCallback(() => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "shuffle", isShuffle: !isShuffle });
      return;
    }
    toggleShuffle();
  }, [isControllingRemote, connectControls, isShuffle, toggleShuffle]);

  const handleFsCycleRepeat = useCallback(() => {
    if (isControllingRemote && connectControls) {
      const next = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
      void connectControls.sendCommand({ command: "repeat", repeatMode: next });
      return;
    }
    cycleRepeatMode();
  }, [isControllingRemote, connectControls, repeatMode, cycleRepeatMode]);

  const handleFsVolume = useCallback(
    (v: number) => {
      if (isControllingRemote && connectControls) {
        void connectControls.sendCommand({ command: "volume", volume: v });
        return;
      }
      setVolume(v);
    },
    [isControllingRemote, connectControls, setVolume]
  );

  const handleFsToggleMute = useCallback(() => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "mute", isMuted: !isMuted });
      return;
    }
    toggleMute();
  }, [isControllingRemote, connectControls, isMuted, toggleMute]);
  const playerMode = usePlayerStore((s) => s.playerMode);
  const setPlayerMode = usePlayerStore((s) => s.setPlayerMode);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const songs = usePlayerStore((s) => s.songs);
  const activeFullscreenMode = usePlayerStore((s) => s.activeFullscreenMode);
  const setActiveFullscreenMode = usePlayerStore((s) => s.setActiveFullscreenMode);
  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);
  const sleepTimerEnabled = usePlayerStore((s) => s.sleepTimerEnabled);
  const sleepTimerRemaining = usePlayerStore((s) => s.sleepTimerRemaining);

  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const theme = useSongTheme(currentSong);
  const themeCss = themeToCssVariables(theme);

  // ---- local state --------------------------------------------------------
  const viewMode: PlayerViewMode = activeFullscreenMode || "audio";
  const [isCinemaMode, setIsCinemaMode] = useState(false);
  const [isVideoExpanded, setIsVideoExpanded] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [videoErrorSongId, setVideoErrorSongId] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [seekPreviewState, setSeekPreviewState] = useState<{ songId: string; value: number } | null>(null);
  const [buffered, setBuffered] = useState(0);

  const currentSongId = currentSong?.id ? String(currentSong.id) : null;
  const videoError = Boolean(currentSongId && videoErrorSongId === currentSongId);
  const setVideoError = useCallback(
    (err: boolean) => {
      setVideoErrorSongId(err && currentSongId ? currentSongId : null);
    },
    [currentSongId]
  );

  const seekPreview =
    seekPreviewState && currentSongId && seekPreviewState.songId === currentSongId
      ? seekPreviewState.value
      : null;
  const setSeekPreview = useCallback(
    (value: number | null) => {
      if (value === null || !currentSongId) {
        setSeekPreviewState(null);
      } else {
        setSeekPreviewState({ songId: currentSongId, value });
      }
    },
    [currentSongId]
  );

  // Right Zone Tab: lyrics | queue | moods | insights | visualizer | details | customization
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTabType>("lyrics");
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);

  // Mobile navigation tab (tracks which fullscreen viewMode it was chosen under so external mode switches apply cleanly)
  type MobileTabId =
    | "player"
    | "video"
    | "lyrics"
    | "queue"
    | "moods"
    | "insights"
    | "visualizer"
    | "details"
    | "customization";
  const [mobileTabState, setMobileTabState] = useState<{
    forViewMode: PlayerViewMode;
    tab: MobileTabId;
  } | null>(null);

  const defaultMobileTabForMode: MobileTabId =
    viewMode === "video"
      ? "video"
      : viewMode === "lyrics"
        ? "lyrics"
        : viewMode === "visualizer"
          ? "visualizer"
          : "player";

  const mobileTab: MobileTabId =
    mobileTabState && mobileTabState.forViewMode === viewMode
      ? mobileTabState.tab
      : defaultMobileTabForMode;

  const setMobileTab = useCallback(
    (tab: MobileTabId, targetMode?: PlayerViewMode) => {
      setMobileTabState({ forViewMode: targetMode ?? viewMode, tab });
    },
    [viewMode]
  );

  const { isNativeFullscreen, enter, exit } = useBrowserFullscreen();
  const downloader = useSongDownloader();

  const videoInfo = useMemo(
    () =>
      resolveSongVideoInfo(
        currentSong as (Partial<Song> & Record<string, unknown>) | null,
        videoSources,
        selectedVideoQuality
      ),
    [currentSong, videoSources, selectedVideoQuality]
  );

  // Keep playerMode synchronized with active song & viewMode ONLY while fullscreen is open
  useEffect(() => {
    if (!isFullScreen || !currentSong) return;
    const shouldUseDirectVideo =
      viewMode === "video" && videoInfo.hasVideo && !videoInfo.isYouTube && !videoError;
    const targetPlayerMode = shouldUseDirectVideo ? "video" : "audio";
    if (playerMode !== targetPlayerMode) {
      setPlayerMode(targetPlayerMode);
      notifyPlaybackTimelineUpdate();
    }
  }, [isFullScreen, currentSong, viewMode, videoInfo.hasVideo, videoInfo.isYouTube, videoError, playerMode, setPlayerMode]);

  /*
   * Buffer progress from the audio element for the seek bar.
   */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const update = () => {
      try {
        const total = audio.duration;
        if (!Number.isFinite(total) || total <= 0) {
          setBuffered(0);
          return;
        }
        const ranges = audio.buffered;
        if (!ranges || ranges.length === 0) {
          setBuffered(0);
          return;
        }
        const end = ranges.end(ranges.length - 1);
        setBuffered(Math.max(0, Math.min(1, end / total)));
      } catch {
        setBuffered(0);
      }
    };

    update();
    audio.addEventListener("progress", update);
    audio.addEventListener("loadedmetadata", update);
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("canplay", update);
    audio.addEventListener("error", update);

    return () => {
      audio.removeEventListener("progress", update);
      audio.removeEventListener("loadedmetadata", update);
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("canplay", update);
      audio.removeEventListener("error", update);
    };
  }, [audioRef, currentSong?.id]);

  // ---- lyrics parsing -----------------------------------------------------
  const isLrc = currentSong?.lyricsType === "lrc";
  const lyricsText = currentSong?.lyrics?.trim() ?? "";

  const parsedLrc = useMemo<LyricsLine[]>(() => {
    if (!isLrc || !lyricsText) return [];
    return parseLrc(lyricsText);
  }, [isLrc, lyricsText]);

  const plainLyrics = useMemo<string[]>(() => {
    if (isLrc || !lyricsText) return [];
    return lyricsText
      .split(/\r?\n/)
      .map((l) => l.trim());
  }, [isLrc, lyricsText]);

  const activeLyricIndex = useMemo(() => {
    if (!isLrc) return -1;
    return getActiveLineIndex(parsedLrc, currentTime);
  }, [isLrc, parsedLrc, currentTime]);

  // Track manual scrolling on the lyrics container so autoscroll doesn't fight the user.
  useEffect(() => {
    const container = lyricsScrollRef.current;
    if (!container) return;

    const onScroll = () => {
      setLyricsUserScroll(true);
      if (lyricsScrollTimer.current) clearTimeout(lyricsScrollTimer.current);
      lyricsScrollTimer.current = setTimeout(() => setLyricsUserScroll(false), 3500);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", onScroll);
      if (lyricsScrollTimer.current) clearTimeout(lyricsScrollTimer.current);
    };
  }, []);

  // ---- media mode switching ----------------------------------------------
  const hasVideo = videoInfo.hasVideo;
  const hasDirectVideo = videoInfo.hasVideo && !videoInfo.isYouTube;

  const handleViewModeChange = useCallback(
    (mode: PlayerViewMode) => {
      if (mode === "video" && !hasVideo) {
        toast.info("No music video is available for this track");
        return;
      }
      setActiveFullscreenMode(mode);
      if (mode === "video") {
        setMobileTab("video", mode);
        setPlayerMode(hasDirectVideo && !videoError ? "video" : "audio");
      } else {
        if (mode === "lyrics") setMobileTab("lyrics", mode);
        else if (mode === "visualizer") setMobileTab("visualizer", mode);
        else setMobileTab("player", mode);
        setPlayerMode("audio");
      }
      notifyPlaybackTimelineUpdate();
    },
    [hasVideo, hasDirectVideo, videoError, setPlayerMode, setActiveFullscreenMode, setMobileTab]
  );

  // ---- seek handling ------------------------------------------------------
  const isDirectVideoActive = viewMode === "video" && hasDirectVideo && !videoError;
  const effectiveDuration = isDirectVideoActive
    ? videoDuration && videoDuration > 0
      ? videoDuration
      : duration
    : duration;
  const effectiveTime = isDirectVideoActive ? videoTime ?? currentTime : currentTime;

  const handleSeek = useCallback(
    (value: number) => {
      if (onSeekRef.current) {
        onSeekRef.current(value);
      } else {
        const audioEl = audioRef.current;
        if (audioEl) {
          try {
            audioEl.currentTime = value;
          } catch {
            // ignore
          }
        }
        usePlayerStore.getState().setCurrentTime(value);
      }
      setSeekPreview(value);
      notifyPlaybackTimelineUpdate();
    },
    [audioRef, setSeekPreview]
  );

  // ---- actions ------------------------------------------------------------
  const handleShare = useCallback(async () => {
    if (!currentSong) return;
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareData = {
      title: `${currentSong.title} • ${currentSong.artist}`,
      text: `Listen to "${currentSong.title}" by ${currentSong.artist} on TuneX`,
      url: shareUrl,
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl || shareData.text);
        toast.success("Link copied to clipboard");
      } else {
        toast.info("Sharing not supported on this device");
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      toast.error("Could not share link");
    }
  }, [currentSong]);


  const handleDownload = useCallback(
    async (kind: DownloadChoice) => {
      if (!currentSong) return;
      await downloader.download(
        {
          audio: currentSong.audio,
          video: currentSong.videoUrl,
          title: currentSong.title,
          artist: currentSong.artist,
        },
        kind
      );
    },
    [currentSong, downloader]
  );

  const handleLike = useCallback(() => {
    if (typeof onToggleLike !== "function") return;
    if (onToggleLike.length > 0) {
      (onToggleLike as (id: string | number) => void)(currentSong?.id ?? "");
    } else {
      (onToggleLike as () => void)();
    }
  }, [onToggleLike, currentSong?.id]);

  const likedState =
    typeof isLiked === "function" && currentSong
      ? isLiked(currentSong.id)
      : Boolean(isLiked);

  const handleToggleBrowserFullscreen = useCallback(async () => {
    if (isNativeFullscreen) {
      await exit();
    } else {
      await enter(containerRef.current);
    }
  }, [enter, exit, isNativeFullscreen]);

  /*
   * Leaving fullscreen closes sub-panels first, cinema mode next, then closes player.
   */
  const handleClose = useCallback(async () => {
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return;
    }
    if (isShortcutsOpen) {
      setIsShortcutsOpen(false);
      return;
    }
    if (isCinemaMode) {
      setIsCinemaMode(false);
      return;
    }
    if (isDirectVideoActive && videoRef?.current) {
      const videoTimeSec = videoRef.current.currentTime;
      if (Number.isFinite(videoTimeSec) && videoTimeSec > 0) {
        usePlayerStore.getState().setCurrentTime(videoTimeSec);
        notifyPlaybackTimelineUpdate(videoTimeSec);
      }
    }
    closeFullScreen();
    if (isNativeFullscreen) {
      await exit().catch(() => {});
    }
  }, [closeFullScreen, exit, isCinemaMode, isDirectVideoActive, isNativeFullscreen, isSettingsOpen, isShortcutsOpen, videoRef]);

  const seekBy = useCallback(
    (delta: number) => {
      const el = isDirectVideoActive ? videoRef?.current : audioRef.current;
      if (!el) return;
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      handleSeek(
        Math.max(0, Math.min(dur || Infinity, (el.currentTime || 0) + delta))
      );
    },
    [audioRef, handleSeek, isDirectVideoActive, videoRef]
  );

  const changeVolume = useCallback(
    (delta: number) => {
      const next = Math.max(0, Math.min(100, (isMuted ? 0 : volume) + delta));
      setVolume(next);
    },
    [isMuted, setVolume, volume]
  );

  // ---- keyboard shortcuts -------------------------------------------------
  const keyMap = useMemo(
    () => ({
      " ": () => togglePlay(),
      Space: () => togglePlay(),
      ArrowLeft: () => seekBy(-5),
      ArrowRight: () => seekBy(5),
      ArrowUp: () => changeVolume(5),
      ArrowDown: () => changeVolume(-5),
      m: () => toggleMute(),
      f: () => void handleToggleBrowserFullscreen(),
      c: () => setIsCinemaMode((prev) => !prev),
      l: () => {
        setRightPanelTab("lyrics");
        setMobileTab("lyrics");
      },
      q: () => {
        setRightPanelTab("queue");
        setMobileTab("queue");
      },
      w: () => {
        setRightPanelTab("visualizer");
        setMobileTab("visualizer");
      },
      i: () => {
        setRightPanelTab("details");
        setMobileTab("details");
      },
      s: () => setIsSettingsOpen((prev) => !prev),
      h: () => setIsShortcutsOpen((prev) => !prev),
      n: () => playNext(),
      p: () => playPrevious(),
      Escape: () => {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
          return;
        }
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
          return;
        }
        if (isCinemaMode) {
          setIsCinemaMode(false);
          return;
        }
        handleClose();
      },
    }),
    [
      togglePlay,
      seekBy,
      changeVolume,
      toggleMute,
      handleToggleBrowserFullscreen,
      playNext,
      playPrevious,
      isSettingsOpen,
      isShortcutsOpen,
      isCinemaMode,
      handleClose,
      setMobileTab,
    ]
  );

  useGlobalKeys(keyMap, isFullScreen);

  // Sync playback speed to audio engine
  useEffect(() => {
    if (!currentSong) return;
    audioEngine.setPlaybackRate(playbackSpeed);
    notifyPlaybackTimelineUpdate();
  }, [currentSong, playbackSpeed]);

  if (!isFullScreen || !currentSong) return null;

  const hasLyrics = Boolean(lyricsText);
  const canVideo = hasVideo;
  const progressLabel = `${Math.floor(currentTime / 60)}:${String(
    Math.floor(currentTime % 60)
  ).padStart(2, "0")}`;

  const playbackStatus = isPlaying
    ? `Playing · ${progressLabel}`
    : currentSong
      ? "Paused"
      : "Idle";

  return (
    <TooltipProvider delayDuration={200}>
      <motion.div
        ref={containerRef}
        key="tunex-fullscreen-2.0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        className="fixed inset-0 z-[200] flex flex-col overflow-hidden bg-[#020006] text-cyan-50 font-sans"
        style={themeCss as React.CSSProperties}
        role="dialog"
        aria-modal="true"
        aria-label="TuneX Fullscreen Music Player 2.0"
      >
        {/* Dynamic Responsive Ambient Lighting & Subtle Particles */}
        <PlayerBackdrop song={currentSong} analyser={analyser} />

        {/* Immersive Cinema Mode Overlay */}
        <AnimatePresence>
          {isCinemaMode ? (
            <motion.div
              key="cinema-mode"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: reduceMotion ? 0 : 0.3 }}
              className="absolute inset-0 z-40"
            >
              <CinemaModeView
                song={currentSong}
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                canVideo={canVideo}
                hasLyrics={hasLyrics}
                audioRef={audioRef}
                videoRef={videoRef}
                onVideoNodeChange={onVideoNodeChange}
                analyser={analyser}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
                onNext={playNext}
                onPrevious={playPrevious}
                onExitCinema={() => setIsCinemaMode(false)}
                onClosePlayer={() => void handleClose()}
                volume={volume}
                isMuted={isMuted}
                onVolumeChange={setVolume}
                onToggleMute={toggleMute}
                playbackSpeed={playbackSpeed}
                onPlaybackSpeedChange={setPlaybackSpeed}
                isLiked={likedState}
                onToggleLike={handleLike}
                currentTime={seekPreview ?? effectiveTime}
                duration={effectiveDuration}
                buffered={buffered}
                onSeek={handleSeek}
                onSeekEnd={() => setSeekPreview(null)}
                videoError={videoError}
                videoLoading={videoLoading}
                onVideoError={() => {
                  setVideoError(true);
                  setPlayerMode("audio");
                  toast.warning("Video stream unavailable — continuing in audio mode");
                }}
                onVideoLoadingChange={setVideoLoading}
                onRetryVideo={() => setVideoError(false)}
                canNext={songs.length > 1}
                canPrevious={songs.length > 1}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Compact Futuristic Top Bar */}
        <TopBar
          onClose={() => void handleClose()}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          canVideo={canVideo}
          hasLyrics={hasLyrics}
          song={currentSong}
          playbackStatus={playbackStatus}
          isCinemaMode={isCinemaMode}
          onToggleCinema={() => setIsCinemaMode((prev) => !prev)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenCustomization={() => setRightPanelTab("customization")}
          isNativeFullscreen={isNativeFullscreen}
          onToggleNativeFullscreen={() => void handleToggleBrowserFullscreen()}
        />

        {/* ================================================================= */}
        {/* Desktop Composition (lg and up)                                   */}
        {/* ================================================================= */}
        {viewMode === "lyrics" && currentSong ? (
          <div className="relative z-10 hidden lg:flex min-h-0 flex-1 overflow-hidden">
            <LiveLyricsStudio
              song={currentSong}
              currentTime={seekPreview ?? effectiveTime}
              duration={effectiveDuration}
              isPlaying={isPlaying}
              onTogglePlay={togglePlay}
              onSeek={handleSeek}
              onNext={playNext}
              onPrevious={playPrevious}
              onClose={() => handleViewModeChange("audio")}
              audioRef={audioRef}
              onSwitchToVisualizer={() => handleViewModeChange("visualizer")}
              onSelectViewMode={handleViewModeChange}
              isLiked={likedState}
              onToggleLike={handleLike}
              inlineMode
            />
          </div>
        ) : viewMode === "visualizer" && currentSong ? (
          <div className="relative z-10 hidden lg:flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-hidden">
              <VisualizerView
                song={currentSong}
                audioRef={audioRef}
                analyser={analyser}
                isPlaying={isPlaying}
              />
            </div>
            <BottomControls
              song={currentSong}
              isPlaying={isPlaying}
              isShuffle={isShuffle}
              repeatMode={repeatMode}
              onToggleShuffle={handleFsToggleShuffle}
              onTogglePlay={handleFsTogglePlay}
              onNext={handleFsNext}
              onPrevious={handleFsPrevious}
              onCycleRepeat={handleFsCycleRepeat}
              currentTime={seekPreview ?? effectiveTime}
              duration={effectiveDuration}
              buffered={buffered}
              onSeek={handleSeek}
              onSeekEnd={() => setSeekPreview(null)}
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={handleFsVolume}
              onToggleMute={handleFsToggleMute}
              onToggleFullscreen={() => void handleToggleBrowserFullscreen()}
              isNativeFullscreen={isNativeFullscreen}
              onOpenQueue={() => {
                setRightPanelTab("queue");
                handleViewModeChange("audio");
              }}
              queueOpen={false}
              onOpenSleepTimer={() => setIsSettingsOpen(true)}
              sleepActive={sleepTimerEnabled}
              sleepRemaining={sleepTimerRemaining}
              playbackSpeed={playbackSpeed}
              onPlaybackSpeedChange={setPlaybackSpeed}
              canNext={songs.length > 1}
              canPrevious={songs.length > 1}
            />
          </div>
        ) : (
          <main className="relative z-10 hidden lg:flex min-h-0 flex-1 overflow-hidden">
          {viewMode === "video" ? (
            /* Video Mode Main Stage (renders VideoView only when Desktop & !isCinemaMode) */
            <div className="flex-1 min-w-0 flex flex-col items-center justify-center p-6 xl:p-8 border-r border-cyan-500/10 overflow-y-auto scrollbar-hidden">
              <div className="w-full max-w-5xl space-y-4">
                {!isCinemaMode && isDesktop ? (
                  <VideoView
                    song={currentSong}
                    videoRef={videoRef}
                    onVideoNodeChange={onVideoNodeChange}
                    isPlaying={isPlaying}
                    currentTime={seekPreview ?? effectiveTime}
                    duration={effectiveDuration}
                    buffered={buffered}
                    onTogglePlay={handleFsTogglePlay}
                    onSeek={handleSeek}
                    onSeekEnd={() => setSeekPreview(null)}
                    onNext={handleFsNext}
                    onPrevious={handleFsPrevious}
                    onError={() => {
                      setVideoError(true);
                      setPlayerMode("audio");
                      toast.warning("Video stream unavailable — continuing in audio mode");
                    }}
                    onLoadingChange={setVideoLoading}
                    error={videoError}
                    loading={videoLoading}
                    onRetry={() => setVideoError(false)}
                    volume={volume}
                    isMuted={isMuted}
                    onVolumeChange={handleFsVolume}
                    onToggleMute={handleFsToggleMute}
                    playbackSpeed={playbackSpeed}
                    onPlaybackSpeedChange={setPlaybackSpeed}
                    onSwitchToAudio={() => handleViewModeChange("audio")}
                    onSwitchToLyrics={() => handleViewModeChange("lyrics")}
                    onSwitchToVisualizer={() => handleViewModeChange("visualizer")}
                    onExitFullscreenPlayer={() => void handleClose()}
                    isExpanded={isVideoExpanded}
                    onToggleExpand={() => setIsVideoExpanded((v) => !v)}
                    canNext={songs.length > 1}
                    canPrevious={songs.length > 1}
                  />
                ) : null}

                {/* Video Track Metadata & Quick Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/15 bg-black/40 px-4 py-3 backdrop-blur-xl">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-tx-heading">
                      {currentSong.title}
                    </h2>
                    <p className="truncate text-xs text-cyan-200/70">
                      {currentSong.artist}
                      {currentSong.album ? ` · ${currentSong.album}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLike}
                      aria-label={likedState ? "Unlike song" : "Like song"}
                      className={cn(
                        "grid size-9 place-items-center rounded-xl border transition",
                        likedState
                          ? "border-rose-500/50 bg-rose-500/20 text-rose-400"
                          : "border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:text-white"
                      )}
                    >
                      <Heart className={cn("size-4", likedState && "fill-current")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare()}
                      aria-label="Share song"
                      className="grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:text-white transition"
                    >
                      <Share2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCinemaMode(true)}
                      aria-label="Enter Cinema Mode"
                      className="flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-cyan-950/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50 hover:text-white transition"
                    >
                      <Maximize2 className="size-3.5" />
                      <span>Cinema</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVideoExpanded(false);
                        setRightPanelCollapsed(false);
                        setRightPanelTab("details");
                      }}
                      aria-label="Track details"
                      className="grid size-9 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70 hover:text-white transition"
                    >
                      <Info className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Zone 1: Left Showcase & Artwork Zone (32% width) */}
              <div className="w-[32%] min-w-0 flex flex-col items-center justify-center p-8 border-r border-cyan-500/10">
                <AudioView
                  song={currentSong}
                  audioError={hasError}
                  isBuffering={isBuffering}
                  isPlaying={isPlaying}
                  size="lg"
                  isLiked={likedState}
                  onToggleLike={handleLike}
                  onOpenCinema={() => setIsCinemaMode(true)}
                  onShare={() => void handleShare()}
                  onDownload={() => void handleDownload("audio")}
                  onOpenDetails={() => setRightPanelTab("details")}
                />
              </div>

              {/* Zone 2: Center Futuristic Studio Control Deck (36% width or flex-1) */}
              <div className="flex-1 min-w-0 flex flex-col items-center justify-center border-r border-cyan-500/10">
                <CenterControls
                  song={currentSong}
                  audioRef={audioRef}
                  analyser={analyser}
                  isPlaying={isPlaying}
                  isShuffle={isShuffle}
                  repeatMode={repeatMode}
                  onToggleShuffle={handleFsToggleShuffle}
                  onTogglePlay={handleFsTogglePlay}
                  onNext={handleFsNext}
                  onPrevious={handleFsPrevious}
                  onCycleRepeat={handleFsCycleRepeat}
                  currentTime={seekPreview ?? effectiveTime}
                  duration={effectiveDuration}
                  buffered={buffered}
                  onSeek={handleSeek}
                  onSeekEnd={() => setSeekPreview(null)}
                  volume={volume}
                  isMuted={isMuted}
                  onVolumeChange={handleFsVolume}
                  onToggleMute={handleFsToggleMute}
                  playbackSpeed={playbackSpeed}
                  onPlaybackSpeedChange={setPlaybackSpeed}
                  onOpenSettings={() => setIsSettingsOpen(true)}
                  onOpenCinema={() => setIsCinemaMode(true)}
                  rightPanelTab={rightPanelTab}
                  onSelectRightTab={setRightPanelTab}
                  canNext={songs.length > 1}
                  canPrevious={songs.length > 1}
                />
              </div>
            </>
          )}

          {/* Zone 3: Right Multi-Panel Workspace (32% width, collapsible) */}
          {!(viewMode === "video" && isVideoExpanded) && (
          <div
            className={cn(
              "flex flex-col transition-all duration-300 overflow-hidden bg-black/25 backdrop-blur-xl",
              rightPanelCollapsed ? "w-14" : "w-[32%] min-w-0"
            )}
          >
            {/* Right Panel Header */}
            <div className="flex items-center justify-between border-b border-cyan-500/15 p-2.5">
              {!rightPanelCollapsed && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-cyan-500/20 bg-cyan-950/30 p-1">
                  <button
                    type="button"
                    onClick={() => setRightPanelTab("lyrics")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "lyrics"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <Mic2 className="size-3.5" />
                    <span>Lyrics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("queue")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "queue"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <ListMusic className="size-3.5" />
                    <span>Queue</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("moods")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "moods"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <Compass className="size-3.5" />
                    <span>Moods</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("insights")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "insights"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <BarChart2 className="size-3.5" />
                    <span>Insights</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("visualizer")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "visualizer"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <Waves className="size-3.5" />
                    <span>Visualizer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("details")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "details"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <Info className="size-3.5" />
                    <span>Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelTab("customization")}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition",
                      rightPanelTab === "customization"
                        ? "bg-cyan-500/25 text-tx-primary border border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "text-cyan-200/50 hover:text-tx-hover"
                    )}
                  >
                    <Palette className="size-3.5" />
                    <span>Style</span>
                  </button>
                </div>
              )}

              {/* Collapse / Expand Toggle Button */}
              <button
                type="button"
                onClick={() => setRightPanelCollapsed(!rightPanelCollapsed)}
                className="grid size-8 place-items-center rounded-xl text-cyan-200/60 hover:bg-cyan-500/15 hover:text-tx-hover transition ml-auto"
                aria-label={rightPanelCollapsed ? "Expand workspace panel" : "Collapse workspace panel"}
                title={rightPanelCollapsed ? "Expand workspace panel" : "Collapse workspace panel"}
              >
                {rightPanelCollapsed ? (
                  <ChevronLeft className="size-4" />
                ) : (
                  <ChevronRight className="size-4" />
                )}
              </button>
            </div>

            {/* Right Panel Body */}
            {!rightPanelCollapsed && (
              <div className="flex-1 overflow-hidden">
                {rightPanelTab === "lyrics" && (
                  <LyricsView
                    song={currentSong}
                    isLrc={isLrc}
                    lrcLines={parsedLrc}
                    plainLines={plainLyrics}
                    activeIndex={activeLyricIndex}
                    currentTime={seekPreview ?? effectiveTime}
                    onSeek={handleSeek}
                    scrollRef={lyricsScrollRef}
                    onSwitchToVisualizer={() => setRightPanelTab("visualizer")}
                    userIsScrolling={lyricsUserScroll}
                    minimized={lyricsMinimized}
                    onToggleMinimize={() => setLyricsMinimized((v) => !v)}
                    onExpandToStudio={() => handleViewModeChange("lyrics")}
                  />
                )}

                {rightPanelTab === "queue" && <QueuePanel />}

                {rightPanelTab === "moods" && <MoodStudioPanel />}

                {rightPanelTab === "insights" && (
                  <InsightsPanel
                    currentTime={effectiveTime}
                    duration={effectiveDuration}
                  />
                )}

                {rightPanelTab === "visualizer" && (
                  <VisualizerView
                    song={currentSong}
                    audioRef={audioRef}
                    analyser={analyser}
                    isPlaying={isPlaying}
                  />
                )}

                {rightPanelTab === "details" && (
                  <SongDetailsPanel song={currentSong} />
                )}

                {rightPanelTab === "customization" && (
                  <PlayerCustomizationPanel />
                )}
              </div>
            )}
          </div>
          )}
        </main>
        )}

        {/* ================================================================= */}
        {/* Mobile Responsive Layout (Screens below lg)                        */}
        {/* ================================================================= */}
        <div className="lg:hidden flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Mobile Segmented Navigation */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-cyan-500/15 bg-black/50 p-2">
            <button
              type="button"
              onClick={() => {
                setMobileTab("player");
                if (viewMode === "video") handleViewModeChange("audio");
              }}
              className={cn(
                "flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition",
                mobileTab === "player"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Disc className="size-3.5" />
              <span>Player</span>
            </button>

            <button
              type="button"
              disabled={!canVideo}
              title={canVideo ? "Video Mode" : "No video available for this track"}
              onClick={() => {
                if (!canVideo) return;
                setMobileTab("video");
                handleViewModeChange("video");
              }}
              className={cn(
                "flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition",
                !canVideo && "opacity-40 cursor-not-allowed",
                mobileTab === "video"
                  ? "bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-cyan-200 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Film className="size-3.5" />
              <span>Video</span>
              {canVideo && <span className="size-1.5 rounded-full bg-cyan-400" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("lyrics")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition",
                mobileTab === "lyrics"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Mic2 className="size-3.5" />
              <span>Lyrics</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("queue")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition",
                mobileTab === "queue"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <ListMusic className="size-3.5" />
              <span>Queue</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("moods")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-semibold transition",
                mobileTab === "moods"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Compass className="size-3.5" />
              <span>Moods</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("insights")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-semibold transition",
                mobileTab === "insights"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <BarChart2 className="size-3.5" />
              <span>Insights</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("visualizer")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-semibold transition",
                mobileTab === "visualizer"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Waves className="size-3.5" />
              <span>Visualizer</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileTab("customization")}
              className={cn(
                "flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-semibold transition",
                mobileTab === "customization"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "text-cyan-200/50"
              )}
            >
              <Palette className="size-3.5" />
              <span>Style</span>
            </button>
          </div>

          {/* Mobile Content Panes */}
          <div className="flex-1 overflow-y-auto scrollbar-hidden">
            {mobileTab === "player" && (
              <div className="flex flex-col items-center justify-between p-6 min-h-full">
                <AudioView
                  song={currentSong}
                  audioError={hasError}
                  isBuffering={isBuffering}
                  isPlaying={isPlaying}
                  size="sm"
                  isLiked={likedState}
                  onToggleLike={handleLike}
                  onOpenCinema={() => setIsCinemaMode(true)}
                  onShare={() => void handleShare()}
                  onDownload={() => void handleDownload("audio")}
                  onOpenDetails={() => setMobileTab("details")}
                />

                <div className="w-full mt-6">
                  <CenterControls
                    song={currentSong}
                    audioRef={audioRef}
                    analyser={analyser}
                    isPlaying={isPlaying}
                    isShuffle={isShuffle}
                    repeatMode={repeatMode}
                    onToggleShuffle={handleFsToggleShuffle}
                    onTogglePlay={handleFsTogglePlay}
                    onNext={handleFsNext}
                    onPrevious={handleFsPrevious}
                    onCycleRepeat={handleFsCycleRepeat}
                    currentTime={seekPreview ?? effectiveTime}
                    duration={effectiveDuration}
                    buffered={buffered}
                    onSeek={handleSeek}
                    onSeekEnd={() => setSeekPreview(null)}
                    volume={volume}
                    isMuted={isMuted}
                    onVolumeChange={handleFsVolume}
                    onToggleMute={handleFsToggleMute}
                    playbackSpeed={playbackSpeed}
                    onPlaybackSpeedChange={setPlaybackSpeed}
                    onOpenSettings={() => setIsSettingsOpen(true)}
                    onOpenCinema={() => setIsCinemaMode(true)}
                    rightPanelTab={rightPanelTab}
                    onSelectRightTab={(tab) => {
                      setRightPanelTab(tab);
                      setMobileTab(tab);
                    }}
                    canNext={songs.length > 1}
                    canPrevious={songs.length > 1}
                  />
                </div>
              </div>
            )}

            {mobileTab === "video" && (
              <div className="flex flex-col justify-between gap-4 p-4 sm:p-6 min-h-full">
                {!isCinemaMode && !isDesktop ? (
                  <VideoView
                    song={currentSong}
                    videoRef={videoRef}
                    onVideoNodeChange={onVideoNodeChange}
                    isPlaying={isPlaying}
                    currentTime={seekPreview ?? effectiveTime}
                    duration={effectiveDuration}
                    buffered={buffered}
                    onTogglePlay={handleFsTogglePlay}
                    onSeek={handleSeek}
                    onSeekEnd={() => setSeekPreview(null)}
                    onNext={handleFsNext}
                    onPrevious={handleFsPrevious}
                    onError={() => {
                      setVideoError(true);
                      setPlayerMode("audio");
                      toast.warning("Video stream unavailable — continuing in audio mode");
                    }}
                    onLoadingChange={setVideoLoading}
                    error={videoError}
                    loading={videoLoading}
                    onRetry={() => setVideoError(false)}
                    volume={volume}
                    isMuted={isMuted}
                    onVolumeChange={handleFsVolume}
                    onToggleMute={handleFsToggleMute}
                    playbackSpeed={playbackSpeed}
                    onPlaybackSpeedChange={setPlaybackSpeed}
                    onSwitchToAudio={() => handleViewModeChange("audio")}
                    onSwitchToLyrics={() => handleViewModeChange("lyrics")}
                    onSwitchToVisualizer={() => handleViewModeChange("visualizer")}
                    onExitFullscreenPlayer={() => void handleClose()}
                    canNext={songs.length > 1}
                    canPrevious={songs.length > 1}
                    variant="compact"
                  />
                ) : null}

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-500/15 bg-black/45 p-3.5 backdrop-blur-xl">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-tx-heading">{currentSong.title}</h2>
                    <p className="truncate text-xs text-cyan-200/70">{currentSong.artist}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleLike}
                      aria-label={likedState ? "Unlike song" : "Like song"}
                      className={cn(
                        "grid size-8 place-items-center rounded-xl border transition",
                        likedState
                          ? "border-rose-500/50 bg-rose-500/20 text-rose-400"
                          : "border-cyan-500/20 bg-cyan-950/30 text-cyan-200/70"
                      )}
                    >
                      <Heart className={cn("size-4", likedState && "fill-current")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCinemaMode(true)}
                      aria-label="Cinema Mode"
                      className="grid size-8 place-items-center rounded-xl border border-cyan-500/20 bg-cyan-950/30 text-cyan-200/80"
                    >
                      <Maximize2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mobileTab === "lyrics" && currentSong && (
              <div className="h-full">
                <LiveLyricsStudio
                  song={currentSong}
                  currentTime={seekPreview ?? effectiveTime}
                  duration={effectiveDuration}
                  isPlaying={isPlaying}
                  onTogglePlay={togglePlay}
                  onSeek={handleSeek}
                  onNext={playNext}
                  onPrevious={playPrevious}
                  onClose={() => setMobileTab("player")}
                  audioRef={audioRef}
                  onSwitchToVisualizer={() => setMobileTab("visualizer")}
                  onSelectViewMode={handleViewModeChange}
                  isLiked={likedState}
                  onToggleLike={handleLike}
                  inlineMode
                />
              </div>
            )}

            {mobileTab === "queue" && (
              <div className="h-full">
                <QueuePanel />
              </div>
            )}

            {mobileTab === "visualizer" && (
              <div className="h-full">
                <VisualizerView
                  song={currentSong}
                  audioRef={audioRef}
                  analyser={analyser}
                  isPlaying={isPlaying}
                />
              </div>
            )}

            {mobileTab === "moods" && (
              <div className="h-full">
                <MoodStudioPanel />
              </div>
            )}

            {mobileTab === "insights" && (
              <div className="h-full">
                <InsightsPanel
                  currentTime={effectiveTime}
                  duration={effectiveDuration}
                />
              </div>
            )}

            {mobileTab === "customization" && (
              <div className="h-full">
                <PlayerCustomizationPanel />
              </div>
            )}

            {mobileTab === "details" && (
              <div className="h-full">
                <SongDetailsPanel song={currentSong} />
              </div>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* Slide-over Audio & Playback Settings Drawer                       */}
        {/* ================================================================= */}
        <AudioSettingsDrawer
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          song={currentSong}
        />

        {/* Keyboard Shortcuts Modal */}
        {isShortcutsOpen && (
          <ShortcutsPanel onClose={() => setIsShortcutsOpen(false)} />
        )}
      </motion.div>
    </TooltipProvider>
  );
}

export default FullscreenPlayer;
