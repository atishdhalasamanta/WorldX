"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  AlertCircle,
  Film,
  Gauge,
  Loader2,
  Maximize2,
  Minimize2,
  Mic2,
  Music2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  VideoOff,
  Volume1,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type { Song } from "@/lib/playerStore";
import { usePlayerStore } from "@/lib/playerStore";
import { safePlay } from "@/lib/media";
import * as audioEngine from "@/lib/audioEngine";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { PlayerSlider } from "@/components/player/PlayerSlider";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import { useLyricsPreferences } from "@/lib/lyrics/preferences";
import { KaraokeSubtitleOverlay } from "@/components/player/KaraokeLyricsStage";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";
import { cn } from "@/lib/utils";

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export type VideoViewProps = {
  song: Song;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onVideoNodeChange?: (el: HTMLVideoElement | null) => void;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  buffered?: number;
  onTogglePlay?: () => void;
  onSeek?: (time: number) => void;
  onSeekEnd?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onError: () => void;
  onLoadingChange: (loading: boolean) => void;
  error: boolean;
  loading: boolean;
  onRetry?: () => void;
  volume?: number;
  isMuted?: boolean;
  onVolumeChange?: (volume: number) => void;
  onToggleMute?: () => void;
  playbackSpeed?: number;
  onPlaybackSpeedChange?: (speed: number) => void;
  onSwitchToAudio?: () => void;
  onSwitchToLyrics?: () => void;
  onSwitchToVisualizer?: () => void;
  onExitFullscreenPlayer?: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  canNext?: boolean;
  canPrevious?: boolean;
  variant?: "standard" | "cinema" | "compact";
  className?: string;
};

type WebkitVideoElement = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
};

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenContainer = HTMLDivElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function VideoView({
  song,
  videoRef: _videoRef,
  onVideoNodeChange,
  isPlaying,
  currentTime = 0,
  duration = 0,
  buffered = 0,
  onTogglePlay,
  onSeek,
  onSeekEnd,
  onNext,
  onPrevious,
  onError,
  onLoadingChange,
  error,
  loading,
  onRetry,
  volume = 100,
  isMuted = false,
  onVolumeChange,
  onToggleMute,
  playbackSpeed = 1,
  onPlaybackSpeedChange,
  onSwitchToAudio,
  onSwitchToLyrics,
  onSwitchToVisualizer,
  onExitFullscreenPlayer,
  isExpanded = false,
  onToggleExpand,
  canNext = true,
  canPrevious = true,
  variant = "standard",
  className,
}: VideoViewProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const iframeReadyRef = useRef(false);
  const lastYtSyncTimeRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(currentTime);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);
  const setSelectedVideoQuality = usePlayerStore((s) => s.setSelectedVideoQuality);

  const [controlsAutoHidden, setControlsAutoHidden] = useState(false);
  const [showKaraokeOverlay, setShowKaraokeOverlay] = useState(true);
  const { timingOffset } = useLyricsPreferences(song.id);
  const { lines: karaokeLines, syncMode: karaokeSyncMode } = useWordSyncedLyrics({
    songId: song.id,
    originalLyrics: song.lyrics,
    version: "original",
    targetLanguage: "original",
  });
  const [isVideoFullscreen, setIsVideoFullscreen] = useState(false);
  const [fullscreenPortalContainer, setFullscreenPortalContainer] = useState<HTMLElement | null>(null);
  const [isPiPActive, setIsPiPActive] = useState(false);
  const controlsVisible = !isPlaying || !controlsAutoHidden;

  const browserPiPSupported = useSyncExternalStore(
    () => () => {},
    () => typeof document !== "undefined" && Boolean(document.pictureInPictureEnabled),
    () => false
  );

  const videoInfo = useMemo(
    () =>
      resolveSongVideoInfo(
        song as Partial<Song> & Record<string, unknown>,
        videoSources,
        selectedVideoQuality
      ),
    [song, videoSources, selectedVideoQuality]
  );

  const { hasVideo, videoUrl: effectiveUrl, isYouTube, youtubeId, embedUrl, thumbnailUrl, sources } =
    videoInfo;
  const pipSupported = browserPiPSupported && !isYouTube;

  // Track native fullscreen changes for the dedicated video container
  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleFsChange = () => {
      const doc = document as FullscreenDoc;
      const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
      const isOurs = Boolean(fsEl && containerRef.current && fsEl === containerRef.current);
      setIsVideoFullscreen(isOurs);
      setFullscreenPortalContainer(isOurs ? containerRef.current : null);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  // Notify parent whenever the direct <video> element mounts or unmounts
  const setCombinedVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      localVideoRef.current = node;
      onVideoNodeChange?.(node);
    },
    [onVideoNodeChange]
  );

  // Track PiP events on the video element
  useEffect(() => {
    const el = localVideoRef.current;
    if (!el) return;
    const onEnterPiP = () => setIsPiPActive(true);
    const onLeavePiP = () => setIsPiPActive(false);
    el.addEventListener("enterpictureinpicture", onEnterPiP);
    el.addEventListener("leavepictureinpicture", onLeavePiP);
    return () => {
      el.removeEventListener("enterpictureinpicture", onEnterPiP);
      el.removeEventListener("leavepictureinpicture", onLeavePiP);
    };
  }, [effectiveUrl]);

  // Reset loading state when video source changes
  useEffect(() => {
    iframeReadyRef.current = false;
    if (hasVideo && !error) {
      onLoadingChange(true);
    } else {
      onLoadingChange(false);
    }
  }, [song.id, youtubeId, effectiveUrl, hasVideo, error, onLoadingChange]);

  // Auto-hide controls while playing
  const showControlsTemporarily = useCallback(() => {
    setControlsAutoHidden(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (isPlaying) {
      hideTimerRef.current = setTimeout(() => {
        setControlsAutoHidden(true);
      }, 3200);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (isPlaying) {
      hideTimerRef.current = setTimeout(() => {
        setControlsAutoHidden(true);
      }, 3200);
    }
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying]);

  // Direct HTML5 <video> event listeners
  useEffect(() => {
    const el = localVideoRef.current;
    if (isYouTube || !hasVideo || !el || !effectiveUrl) return;

    const onLoaded = () => onLoadingChange(false);
    const onWaiting = () => onLoadingChange(true);
    const onPlaying = () => onLoadingChange(false);
    const onErr = () => {
      onError();
      onLoadingChange(false);
    };

    el.addEventListener("loadeddata", onLoaded);
    el.addEventListener("canplay", onLoaded);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("error", onErr);

    if (el.readyState >= 2) {
      onLoadingChange(false);
    }

    return () => {
      el.removeEventListener("loadeddata", onLoaded);
      el.removeEventListener("canplay", onLoaded);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("error", onErr);
    };
  }, [song.id, effectiveUrl, onError, onLoadingChange, isYouTube, hasVideo]);

  // Sync direct <video> source, volume, mute, playback speed, and play/pause
  useEffect(() => {
    const el = localVideoRef.current;
    if (isYouTube || !hasVideo || !el || error || !effectiveUrl) return;

    const normalizedCurrentSrc = el.getAttribute("src") || "";
    const shouldUpdateSrc = normalizedCurrentSrc !== effectiveUrl;
    const storeTime = usePlayerStore.getState().currentTime || 0;
    const targetSyncTime = shouldUpdateSrc && storeTime > 0 ? storeTime : el.currentTime;

    if (shouldUpdateSrc) {
      el.src = effectiveUrl;
      el.load();
    }

    audioEngine.applyVolumeToMediaElement(el);
    try {
      el.playbackRate = playbackSpeed;
    } catch {
      // ignore unsupported rate
    }

    const applySeekAfterLoad = () => {
      if (targetSyncTime > 0 && Number.isFinite(targetSyncTime)) {
        try {
          const maxDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : targetSyncTime;
          const clamped = Math.min(targetSyncTime, maxDur);
          if (Math.abs(el.currentTime - clamped) > 0.35) {
            el.currentTime = clamped;
          }
        } catch {
          // ignore
        }
      }
      if (isPlaying && el.paused) {
        void safePlay(el).catch(() => {});
      }
    };

    if (shouldUpdateSrc) {
      if (el.readyState >= 1) {
        applySeekAfterLoad();
      } else {
        el.addEventListener("loadedmetadata", applySeekAfterLoad, { once: true });
      }
    }

    return () => {
      el.removeEventListener("loadedmetadata", applySeekAfterLoad);
    };
  }, [
    isPlaying,
    error,
    song.id,
    effectiveUrl,
    isYouTube,
    hasVideo,
    volume,
    isMuted,
    playbackSpeed,
  ]);

  // Sync volume & mute to <video> whenever volume/isMuted changes
  useEffect(() => {
    const el = localVideoRef.current;
    if (isYouTube || !el) return;
    audioEngine.applyVolumeToMediaElement(el);
  }, [volume, isMuted, isYouTube]);

  // Sync playback speed to <video>
  useEffect(() => {
    const el = localVideoRef.current;
    if (isYouTube || !el) return;
    try {
      el.playbackRate = playbackSpeed;
    } catch {
      // ignore
    }
  }, [playbackSpeed, isYouTube]);

  // YouTube iframe message listener
  useEffect(() => {
    if (!isYouTube) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data.event === "onReady") {
          iframeReadyRef.current = true;
          onLoadingChange(false);
          if (currentTimeRef.current > 1) {
            iframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ event: "command", func: "seekTo", args: [currentTimeRef.current, true] }),
              "*"
            );
            lastYtSyncTimeRef.current = currentTimeRef.current;
          }
        } else if (data.event === "onStateChange") {
          if (data.info === 1) {
            onLoadingChange(false);
          }
        } else if (data.event === "onError") {
          onError();
          onLoadingChange(false);
        }
      } catch {
        // ignore non-JSON messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isYouTube, onError, onLoadingChange]);

  // YouTube play/pause, mute (to prevent duplicate audio when audio stream is playing), speed
  useEffect(() => {
    if (!isYouTube || !iframeReadyRef.current || !iframeRef.current || !embedUrl) return;

    const iframe = iframeRef.current;
    try {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: isPlaying ? "playVideo" : "pauseVideo" }),
        "*"
      );
      if (song.audio) {
        // Studio audio stream is active; mute YouTube embed to prevent duplicate audio
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "mute" }),
          "*"
        );
      } else {
        iframe.contentWindow?.postMessage(
          JSON.stringify({
            event: "command",
            func: isMuted || volume === 0 ? "mute" : "unMute",
          }),
          "*"
        );
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "setVolume", args: [volume] }),
          "*"
        );
      }
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "setPlaybackRate", args: [playbackSpeed] }),
        "*"
      );
    } catch {
      // ignore cross-origin errors
    }
  }, [isYouTube, embedUrl, isPlaying, song.audio, isMuted, volume, playbackSpeed]);

  // Keep YouTube video iframe aligned when user seeks along the shared timeline
  useEffect(() => {
    if (!isYouTube || !iframeReadyRef.current || !iframeRef.current || !embedUrl) return;
    const prev = lastYtSyncTimeRef.current;
    lastYtSyncTimeRef.current = currentTime;
    if (Math.abs(currentTime - prev) > 2.2) {
      try {
        iframeRef.current.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "seekTo", args: [currentTime, true] }),
          "*"
        );
      } catch {
        // ignore cross-origin errors
      }
    }
  }, [isYouTube, embedUrl, currentTime]);

  const handleTogglePiP = useCallback(async () => {
    const el = localVideoRef.current;
    if (!el || isYouTube || !hasVideo) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await el.requestPictureInPicture();
      } else {
        toast.info("Picture-in-Picture is not supported in this browser");
      }
    } catch {
      toast.error("Could not toggle Picture-in-Picture");
    }
  }, [isYouTube, hasVideo]);

  const handleToggleVideoFullscreen = useCallback(async () => {
    const container = containerRef.current as FullscreenContainer | null;
    const videoEl = localVideoRef.current as WebkitVideoElement | null;
    if (!container) return;

    const doc = document as FullscreenDoc;
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (container.webkitRequestFullscreen) {
        await container.webkitRequestFullscreen();
      } else if (videoEl?.webkitEnterFullscreen) {
        videoEl.webkitEnterFullscreen();
      }
    } catch {
      if (videoEl?.webkitEnterFullscreen) {
        try {
          videoEl.webkitEnterFullscreen();
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const handleQualitySelect = useCallback(
    (quality: string) => {
      const el = localVideoRef.current;
      const currentPos = el?.currentTime ?? currentTime;
      setSelectedVideoQuality(quality);
      if (el && Number.isFinite(currentPos) && currentPos > 0) {
        const restore = () => {
          try {
            el.currentTime = currentPos;
          } catch {
            // ignore
          }
        };
        el.addEventListener("loadedmetadata", restore, { once: true });
      }
      toast.success(`Video quality: ${quality.toUpperCase()}`);
    },
    [currentTime, setSelectedVideoQuality]
  );

  const safeDuration = duration > 0 ? duration : song.videoDuration || song.duration || 0;
  const hasDuration = safeDuration > 0;
  const safeVolume = isMuted ? 0 : volume;
  const showDirectVideo = !isYouTube && hasVideo && Boolean(effectiveUrl) && !error;

  const containerMaxWidth =
    variant === "cinema"
      ? "max-w-6xl"
      : variant === "compact"
        ? "max-w-full"
        : isExpanded
          ? "max-w-6xl"
          : "max-w-4xl";

  return (
    <div className={cn("relative w-full mx-auto", containerMaxWidth, className)}>
      {/* Ambient Indigo + Cyan Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-cyan-500/20 via-indigo-500/15 to-violet-500/15 blur-2xl"
      />

      <div
        ref={containerRef}
        onMouseMove={showControlsTemporarily}
        onTouchStart={showControlsTemporarily}
        className={cn(
          "group relative mx-auto w-full overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#050814] shadow-[0_30px_120px_rgba(0,0,0,0.75),0_0_40px_rgba(6,182,212,0.12)]",
          isVideoFullscreen && "rounded-none border-0 flex items-center justify-center bg-black"
        )}
      >
        <div
          className={cn(
            "relative w-full overflow-hidden",
            isVideoFullscreen ? "h-full w-full flex items-center justify-center" : "aspect-video"
          )}
        >
          {/* 1. Video Unavailable State (no video attached to song) */}
          {!hasVideo ? (
            <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden bg-gradient-to-br from-[#060919] via-[#0b1128] to-[#05060f] p-6 text-center">
              {thumbnailUrl ? (
                <SafeImage
                  src={thumbnailUrl}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 800px"
                  className="object-cover opacity-15 blur-2xl scale-110 pointer-events-none"
                />
              ) : null}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.12)_0%,rgba(99,102,241,0.08)_45%,rgba(3,5,14,0.92)_100%)]" />

              <div className="relative z-10 flex flex-col items-center gap-4 max-w-md">
                <div className="relative grid size-16 sm:size-20 place-items-center rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/20 via-[#0d152d] to-indigo-500/25 text-cyan-300 shadow-[0_0_35px_rgba(6,182,212,0.22)]">
                  <VideoOff className="size-8 sm:size-9" />
                  <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full border border-indigo-400/50 bg-[#0b1024] text-indigo-300">
                    <Music2 className="size-3.5" />
                  </span>
                </div>

                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    <Film className="size-3" />
                    Video Unavailable
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-100">
                    No Music Video for This Track
                  </h3>
                  <p className="text-xs sm:text-sm text-cyan-100/65 leading-relaxed">
                    &ldquo;{song.title}&rdquo; by {song.artist} is an audio-only release. Your studio audio continues playing uninterrupted.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {onSwitchToAudio && (
                    <button
                      type="button"
                      onClick={onSwitchToAudio}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.35)] hover:brightness-110 transition"
                    >
                      <Music2 className="size-3.5" />
                      <span>Return to Audio</span>
                    </button>
                  )}
                  {onSwitchToVisualizer && (
                    <button
                      type="button"
                      onClick={onSwitchToVisualizer}
                      className="flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20 transition"
                    >
                      <Waves className="size-3.5 text-cyan-400" />
                      <span>Visualizer</span>
                    </button>
                  )}
                  {onSwitchToLyrics && (
                    <button
                      type="button"
                      onClick={onSwitchToLyrics}
                      className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-950/40 px-3.5 py-2 text-xs font-semibold text-indigo-200 hover:border-indigo-400/60 hover:bg-indigo-500/20 transition"
                    >
                      <Mic2 className="size-3.5 text-indigo-400" />
                      <span>Lyrics</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : error ? (
            /* 2. Video Stream Error State */
            <div className="flex h-full w-full flex-col items-center justify-center gap-3.5 bg-gradient-to-br from-[#090d1e] to-black p-6 text-center">
              <div className="grid size-14 place-items-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
                <AlertCircle className="size-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-slate-100">
                  Unable to load this video
                </p>
                <p className="max-w-sm text-xs text-cyan-100/60">
                  The video stream could not be loaded right now. Audio playback remains available.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 transition"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Retry Video</span>
                  </button>
                )}
                {onSwitchToAudio && (
                  <button
                    type="button"
                    onClick={onSwitchToAudio}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition"
                  >
                    <Music2 className="size-3.5" />
                    <span>Switch to Audio</span>
                  </button>
                )}
              </div>
            </div>
          ) : showDirectVideo ? (
            /* 3. Direct HTML5 Video Player (Supabase / Cloudinary / MP4 / WebM) */
            <video
              ref={setCombinedVideoRef}
              src={effectiveUrl}
              poster={thumbnailUrl || undefined}
              className="h-full w-full object-contain bg-black cursor-pointer"
              playsInline
              controls={false}
              preload="auto"
              onClick={() => {
                showControlsTemporarily();
                onTogglePlay?.();
              }}
              onDoubleClick={() => void handleToggleVideoFullscreen()}
            />
          ) : isYouTube && embedUrl ? (
            /* 4. YouTube Embedded Video Player */
            <iframe
              ref={iframeRef}
              src={embedUrl}
              title={song.title}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => {
                iframeReadyRef.current = true;
                onLoadingChange(false);
              }}
            />
          ) : null}

          {/* Loading Spinner Overlay */}
          {hasVideo && loading && !error ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[2px]">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="size-10 animate-spin text-cyan-400" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-200/80">
                  Loading Video
                </span>
              </div>
            </div>
          ) : null}

          {/* Real-Time Word-by-Word Karaoke Overlay */}
          {hasVideo &&
            !error &&
            showKaraokeOverlay &&
            karaokeSyncMode !== "plain" &&
            karaokeLines.length > 0 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "pointer-events-none absolute inset-x-3 sm:inset-x-8 z-20 flex justify-center transition-all duration-300",
                  controlsVisible ? "bottom-24 sm:bottom-28" : "bottom-5 sm:bottom-7"
                )}
              >
                <div className="pointer-events-auto w-full max-w-2xl">
                  <KaraokeSubtitleOverlay
                    lines={karaokeLines}
                    syncMode={karaokeSyncMode}
                    currentTime={currentTime}
                    timingOffsetSec={timingOffset}
                    onSeek={onSeek}
                    showNextLine
                  />
                </div>
              </div>
            )}

          {/* Top Floating Video Bar (Quality, Expand, Video Fullscreen, Exit Fullscreen) */}
          {hasVideo && !error && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/40 to-transparent px-3 py-2.5 sm:px-4 sm:py-3 transition-opacity duration-300",
                controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-200 backdrop-blur-md">
                  <Sparkles className="size-3 text-cyan-400" />
                  <span>Video Mode</span>
                </span>
                <span className="hidden sm:inline truncate text-xs font-semibold text-slate-100/90 max-w-[240px]">
                  {song.title}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {karaokeSyncMode !== "plain" && karaokeLines.length > 0 && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setShowKaraokeOverlay((prev) => !prev)}
                        aria-label={showKaraokeOverlay ? "Hide karaoke captions" : "Show karaoke captions"}
                        className={cn(
                          "flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md transition",
                          showKaraokeOverlay
                            ? "border-cyan-400/50 bg-cyan-500/25 text-cyan-100"
                            : "border-cyan-500/25 bg-black/60 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-100"
                        )}
                      >
                        <Mic2 className="size-3" />
                        <span className="hidden sm:inline">Karaoke</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {showKaraokeOverlay ? "Hide karaoke overlay" : "Show karaoke overlay"}
                    </TooltipContent>
                  </Tooltip>
                )}
                {sources.length > 1 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="rounded-lg border border-cyan-500/30 bg-black/60 px-2 py-1 text-[10px] font-mono font-bold uppercase text-cyan-200 hover:border-cyan-400/60 transition backdrop-blur-md"
                        aria-label="Video quality"
                      >
                        {selectedVideoQuality === "auto" ? "AUTO" : selectedVideoQuality}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      container={fullscreenPortalContainer}
                      className="bg-[#0d1426]/95 border-cyan-500/30 text-cyan-50 backdrop-blur-2xl min-w-[110px] z-[260]"
                    >
                      <DropdownMenuItem
                        onClick={() => handleQualitySelect("auto")}
                        className={cn(
                          "font-mono text-xs cursor-pointer",
                          selectedVideoQuality === "auto" && "text-cyan-300 font-bold bg-cyan-500/15"
                        )}
                      >
                        Auto
                      </DropdownMenuItem>
                      {sources.map((src) => (
                        <DropdownMenuItem
                          key={src.id}
                          onClick={() => handleQualitySelect(src.quality)}
                          className={cn(
                            "font-mono text-xs cursor-pointer",
                            selectedVideoQuality === src.quality &&
                              "text-cyan-300 font-bold bg-cyan-500/15"
                          )}
                        >
                          {src.quality}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}

                {onToggleExpand && !isVideoFullscreen && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={onToggleExpand}
                        aria-label={isExpanded ? "Standard video view" : "Expanded video view"}
                        className="hidden lg:grid size-8 place-items-center rounded-xl border border-cyan-500/25 bg-black/60 text-cyan-200 hover:border-cyan-400/60 hover:text-white transition backdrop-blur-md"
                      >
                        {isExpanded ? (
                          <Minimize2 className="size-3.5" />
                        ) : (
                          <Maximize2 className="size-3.5" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isExpanded ? "Show Side Panel" : "Expand Video Stage"}
                    </TooltipContent>
                  </Tooltip>
                )}

                {onExitFullscreenPlayer && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => {
                          if (isVideoFullscreen) {
                            void handleToggleVideoFullscreen();
                          } else {
                            onExitFullscreenPlayer();
                          }
                        }}
                        aria-label="Exit fullscreen"
                        className="flex items-center gap-1 rounded-xl border border-indigo-400/30 bg-black/60 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 transition backdrop-blur-md"
                      >
                        <X className="size-3.5" />
                        <span className="hidden sm:inline">
                          {isVideoFullscreen ? "Exit Video FS" : "Exit"}
                        </span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isVideoFullscreen ? "Exit Video Fullscreen" : "Exit Fullscreen"}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>
          )}

          {/* Bottom Interactive Video Controls Deck (for Direct Video; YouTube provides native controls + sync bar) */}
          {hasVideo && !error && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 pb-2.5 pt-8 sm:px-4 sm:pb-3.5 transition-opacity duration-300",
                controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            >
              {/* Seek Bar */}
              {onSeek && (
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="w-10 text-right font-mono text-[10px] sm:text-[11px] font-semibold tabular-nums text-cyan-200/85">
                    {formatTime(currentTime)}
                  </span>
                  <PlayerSlider
                    label="Video seek"
                    min={0}
                    max={hasDuration ? safeDuration : 1}
                    step={hasDuration ? Math.min(0.5, safeDuration / 300) : 0.5}
                    value={Math.min(currentTime, safeDuration || currentTime)}
                    onChange={onSeek}
                    onCommit={onSeekEnd}
                    disabled={!hasDuration}
                    buffered={buffered}
                    valueText={`${formatTime(currentTime)} of ${formatTime(safeDuration)}`}
                    className="flex-1"
                  />
                  <span className="w-10 font-mono text-[10px] sm:text-[11px] font-semibold tabular-nums text-cyan-200/65">
                    {formatTime(safeDuration)}
                  </span>
                </div>
              )}

              {/* Control Buttons Row */}
              <div className="flex items-center justify-between gap-2">
                {/* Left: Transport + Volume */}
                <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                  {onPrevious && (
                    <button
                      type="button"
                      onClick={onPrevious}
                      disabled={!canPrevious}
                      aria-label="Previous track"
                      className={cn(
                        "grid size-8 sm:size-9 place-items-center rounded-xl text-cyan-100/85 hover:bg-cyan-500/20 hover:text-white transition",
                        !canPrevious && "opacity-35 cursor-not-allowed"
                      )}
                    >
                      <SkipBack className="size-4 fill-current" />
                    </button>
                  )}

                  {onTogglePlay && (
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      aria-label={isPlaying ? "Pause video" : "Play video"}
                      className="grid size-9 sm:size-10 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.45)] hover:scale-105 active:scale-95 transition"
                    >
                      {isPlaying ? (
                        <Pause className="size-4 sm:size-4.5 fill-current" />
                      ) : (
                        <Play className="size-4 sm:size-4.5 fill-current ml-0.5" />
                      )}
                    </button>
                  )}

                  {onNext && (
                    <button
                      type="button"
                      onClick={onNext}
                      disabled={!canNext}
                      aria-label="Next track"
                      className={cn(
                        "grid size-8 sm:size-9 place-items-center rounded-xl text-cyan-100/85 hover:bg-cyan-500/20 hover:text-white transition",
                        !canNext && "opacity-35 cursor-not-allowed"
                      )}
                    >
                      <SkipForward className="size-4 fill-current" />
                    </button>
                  )}

                  {/* Mute & Volume */}
                  <div className="flex items-center gap-1.5 pl-1">
                    {onToggleMute && (
                      <button
                        type="button"
                        onClick={onToggleMute}
                        aria-label={isMuted || safeVolume === 0 ? "Unmute" : "Mute"}
                        className="grid size-8 place-items-center rounded-xl text-cyan-200/85 hover:bg-cyan-500/20 hover:text-white transition"
                      >
                        {isMuted || safeVolume === 0 ? (
                          <VolumeX className="size-4 text-rose-400" />
                        ) : safeVolume < 45 ? (
                          <Volume1 className="size-4 text-cyan-300" />
                        ) : (
                          <Volume2 className="size-4 text-cyan-400" />
                        )}
                      </button>
                    )}

                    {onVolumeChange && (
                      <div className="hidden sm:flex items-center gap-1.5 w-20 md:w-24">
                        <Slider
                          value={[safeVolume]}
                          min={0}
                          max={100}
                          step={1}
                          onValueChange={(vals) => onVolumeChange(vals[0] ?? 0)}
                          aria-label="Video volume"
                          className="cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Speed, PiP, Video Fullscreen, Exit Fullscreen */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {onPlaybackSpeedChange && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Playback speed: ${playbackSpeed}x`}
                          className="flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-black/60 px-2 py-1.5 font-mono text-[11px] font-bold text-cyan-200 hover:border-cyan-400/50 hover:text-white transition backdrop-blur-md"
                        >
                          <Gauge className="size-3.5 text-indigo-400" />
                          <span>{playbackSpeed}x</span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        side="top"
                        align="end"
                        container={fullscreenPortalContainer}
                        className="bg-[#0d1426]/95 border-cyan-500/30 text-cyan-50 backdrop-blur-2xl w-32 z-[260]"
                      >
                        {SPEED_OPTIONS.map((speed) => (
                          <DropdownMenuItem
                            key={speed}
                            onClick={() => {
                              onPlaybackSpeedChange(speed);
                              audioEngine.setPlaybackRate(speed);
                            }}
                            className={cn(
                              "font-mono text-xs cursor-pointer",
                              playbackSpeed === speed &&
                                "bg-cyan-500/20 text-cyan-300 font-bold"
                            )}
                          >
                            {speed === 1 ? "1.0x (Normal)" : `${speed}x`}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}

                  {pipSupported && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => void handleTogglePiP()}
                          aria-label={isPiPActive ? "Exit Picture-in-Picture" : "Picture-in-Picture"}
                          className={cn(
                            "grid size-8 sm:size-9 place-items-center rounded-xl border transition backdrop-blur-md",
                            isPiPActive
                              ? "border-cyan-400/60 bg-cyan-500/25 text-cyan-200"
                              : "border-cyan-500/20 bg-black/50 text-cyan-200/80 hover:border-cyan-400/50 hover:text-white"
                          )}
                        >
                          <PictureInPicture2 className="size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {isPiPActive ? "Exit Picture-in-Picture" : "Picture-in-Picture"}
                      </TooltipContent>
                    </Tooltip>
                  )}

                  <ConnectDeviceButton className="size-8 sm:size-9 rounded-xl border border-cyan-500/20 bg-black/50 backdrop-blur-md" />

                  {!isYouTube && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => void handleToggleVideoFullscreen()}
                          aria-label={
                            isVideoFullscreen ? "Exit video fullscreen" : "Video fullscreen"
                          }
                          className={cn(
                            "grid size-8 sm:size-9 place-items-center rounded-xl border transition backdrop-blur-md",
                            isVideoFullscreen
                              ? "border-indigo-400/60 bg-indigo-500/25 text-indigo-200"
                              : "border-cyan-500/20 bg-black/50 text-cyan-200/80 hover:border-cyan-400/50 hover:text-white"
                          )}
                        >
                          {isVideoFullscreen ? (
                            <Minimize2 className="size-4" />
                          ) : (
                            <Maximize2 className="size-4" />
                          )}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {isVideoFullscreen ? "Exit Video Fullscreen" : "Video Fullscreen"}
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Mobile Volume Slider below video when controls are shown (hidden on sm+) */}
      {hasVideo && !error && onVolumeChange && (
        <div className="sm:hidden mt-3 flex items-center gap-2.5 rounded-2xl border border-cyan-500/20 bg-[#0d1426]/80 px-3 py-2 backdrop-blur-xl">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted || safeVolume === 0 ? "Unmute" : "Mute"}
            className="text-cyan-300"
          >
            {isMuted || safeVolume === 0 ? (
              <VolumeX className="size-4 text-rose-400" />
            ) : (
              <Volume2 className="size-4 text-cyan-400" />
            )}
          </button>
          <Slider
            value={[safeVolume]}
            min={0}
            max={100}
            step={1}
            onValueChange={(vals) => onVolumeChange(vals[0] ?? 0)}
            aria-label="Mobile video volume"
            className="flex-1"
          />
          <span className="w-8 text-right font-mono text-[11px] text-cyan-200/75 tabular-nums">
            {safeVolume}%
          </span>
        </div>
      )}
    </div>
  );
}

export default VideoView;
