"use client";

import {
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import SafeImage from "@/components/ui/SafeImage";
import { motion } from "framer-motion";
import {
  Maximize2,
  Minimize2,
  PictureInPicture2,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  ChevronUp,
  Heart,
  Share2,
  ListMusic,
  Mic2,
  Gauge,
  AlertCircle,
  Music2,
} from "lucide-react";
import { useTouchGestures } from "@/lib/hooks/useTouchGestures";
import { isYouTubeUrl, getYouTubeId, getYouTubeEmbedUrl } from "@/lib/video/youtube";
import type { Song } from "@/lib/playerStore";
import { toast } from "sonner";
import { useWordSyncedLyrics } from "@/lib/lyrics/useWordSyncedLyrics";
import { useLyricsPreferences } from "@/lib/lyrics/preferences";
import { KaraokeSubtitleOverlay } from "@/components/player/KaraokeLyricsStage";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";

type VideoStageProps = {
  song: Song;
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  visible: boolean;
  videoRef?: RefObject<HTMLVideoElement | null>;
  playbackSpeed?: number;
  onPlaybackSpeedChange?: (speed: number) => void;
  onDoubleClick?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onTogglePlay?: () => void;
  onFavorite?: () => void;
  onShare?: () => void;
  onToggleQueue?: () => void;
  onToggleLyrics?: () => void;
  onSwitchToAudio?: () => void;
  onVideoEnded?: () => void;
  onVideoError?: () => void;
  onVideoTimeUpdate?: (time: number) => void;
  onVideoLoadedMetadata?: (duration: number) => void;
  _isMuted?: boolean;
  _volume?: number;
  currentTime?: number;
  showLyricsOverlay?: boolean;
  lyrics?: string | null;
  lyricsType?: "lrc" | "plain" | null;
};

export function VideoStage({
  song,
  audioRef,
  isPlaying,
  visible,
  videoRef: externalVideoRef,
  playbackSpeed = 1,
  onPlaybackSpeedChange,
  onDoubleClick,
  onPrevious,
  onNext,
  onTogglePlay,
  onFavorite,
  onShare,
  onToggleQueue,
  onToggleLyrics,
  onSwitchToAudio,
  onVideoEnded,
  onVideoError,
  onVideoTimeUpdate,
  onVideoLoadedMetadata,
  _isMuted = false,
  _volume = 100,
  currentTime = 0,
  showLyricsOverlay = false,
  lyrics = null,
  lyricsType: _lyricsType = null,
}: VideoStageProps) {
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const videoRef = externalVideoRef || internalVideoRef;
  const [theaterMode, setTheaterMode] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  const videoUrl = song.videoUrl || "";
  const isYoutube = isYouTubeUrl(videoUrl);
  const youtubeId = isYoutube ? getYouTubeId(videoUrl) : null;
  const youtubeEmbedUrl = youtubeId ? getYouTubeEmbedUrl(videoUrl) : null;

  // Resolve real-time word-by-word karaoke lyrics for video overlay
  const { timingOffset } = useLyricsPreferences(song.id);
  const { lines: karaokeLines, syncMode: karaokeSyncMode } = useWordSyncedLyrics({
    songId: song.id,
    originalLyrics: lyrics ?? song.lyrics,
    version: "original",
    targetLanguage: "original",
  });

  const handleVideoLoadStart = () => {
    setIsVideoLoading(true);
    setVideoError(false);
  };

  const handleVideoCanPlay = () => {
    setIsVideoLoading(false);
  };

  const handleVideoError = () => {
    setIsVideoLoading(false);
    setVideoError(true);
    onVideoError?.();
    toast.error("Video unavailable", {
      description: "You can continue listening in Audio mode.",
    });
  };

  const handleVideoEnded = () => {
    onVideoEnded?.();
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (video && onVideoTimeUpdate) {
      onVideoTimeUpdate(video.currentTime);
    }
  };

  const handleVideoLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && onVideoLoadedMetadata) {
      onVideoLoadedMetadata(video.duration);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !visible || isYoutube) return;

    video.playsInline = true;
    video.preload = "auto";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, isYoutube]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && visible && !isYoutube) {
      video.playbackRate = playbackSpeed;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackSpeed, visible, isYoutube]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !visible || isYoutube) return;

    if (isPlaying) {
      video.play().catch(() => {
        // Play may be blocked by browser; ignore
      });
    } else {
      video.pause();
    }
  }, [isPlaying, visible, videoRef, isYoutube]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const resetHideTimer = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setControlsVisible(false), 3000);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const handlePiP = async () => {
    const video = videoRef.current;
    if (!video || isYoutube) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP not supported
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const handleFullscreen = async () => {
    const video = videoRef.current;
    if (!video || isYoutube) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await video.requestFullscreen();
      }
    } catch {
      onDoubleClick?.();
    }
  };

  const handleDoubleClick = () => {
    if (theaterMode) {
      setTheaterMode(false);
    } else {
      handleFullscreen();
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || isYoutube) return;

    const handleVideoKeyDown = (e: KeyboardEvent) => {
      if (isYoutube) return;
      switch (e.key) {
        case " ":
          e.preventDefault();
          onTogglePlay?.();
          break;
        case "ArrowLeft":
          if (audioRef.current) {
            audioRef.current.currentTime = Math.max(
              0,
              audioRef.current.currentTime - 10
            );
          }
          break;
        case "ArrowRight":
          if (audioRef.current) {
            audioRef.current.currentTime = Math.min(
              audioRef.current.duration || 0,
              audioRef.current.currentTime + 10
            );
          }
          break;
        case "m":
        case "M":
          if (videoRef.current) {
            videoRef.current.muted = !videoRef.current.muted;
          }
          break;
        case "f":
        case "F":
          handleFullscreen();
          break;
        case "p":
        case "P":
          handlePiP();
          break;
        case "t":
        case "T":
          setTheaterMode((v) => !v);
          break;
        default:
          break;
      }
    };

    video.addEventListener("keydown", handleVideoKeyDown);
    return () => video.removeEventListener("keydown", handleVideoKeyDown);
  }, [videoRef, isYoutube, onTogglePlay, handleFullscreen, handlePiP, audioRef]);

  useTouchGestures({
    onSwipeLeft: onPrevious,
    onSwipeRight: onNext,
    onDoubleTap: onTogglePlay,
    threshold: 40,
    velocityThreshold: 0.3,
  });

  if (!visible || !song.hasVideo || !song.videoUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-[32px] border border-violet-400/25 bg-[#150525] shadow-[0_30px_120px_rgba(124, 56, 237,0.25)]"
      >
        <SafeImage
          src={song.image}
          alt={song.title}
          fill
          priority
          sizes="(max-width:640px) 88vw, 420px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="grid size-16 place-items-center rounded-full bg-black/60 text-tx-primary backdrop-blur-xl">
            <Music2 className="size-8" />
          </div>
        </div>
      </motion.div>
    );
  }

  if (isYoutube && youtubeEmbedUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={`group relative mx-auto overflow-hidden rounded-[24px] border border-violet-500/20 bg-black shadow-2xl ${
          theaterMode
            ? "w-full max-w-5xl aspect-video"
            : "w-full max-w-3xl aspect-video"
        }`}
      >
        {isVideoLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black">
            <div className="grid size-12 place-items-center rounded-full bg-violet-950/30">
              <div className="size-3 animate-spin rounded-full border-2 border-violet-500/20 border-t-transparent" />
            </div>
          </div>
        )}

        <iframe
          src={youtubeEmbedUrl}
          title={song.title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
          onLoad={() => setIsVideoLoading(false)}
          onError={() => {
            setVideoError(true);
            onVideoError?.();
            toast.error("Video unavailable", {
              description: "You can continue listening in Audio mode.",
            });
          }}
        />

        {/* Karaoke Word-Synced Overlay for YouTube */}
        {showLyricsOverlay && karaokeSyncMode !== "plain" && karaokeLines.length > 0 && (
          <div className="absolute bottom-24 left-0 right-0 px-6 flex justify-center pointer-events-none">
            <div className="w-full max-w-2xl">
              <KaraokeSubtitleOverlay
                lines={karaokeLines}
                syncMode={karaokeSyncMode}
                currentTime={currentTime}
                timingOffsetSec={timingOffset}
                showNextLine
              />
            </div>
          </div>
        )}

        <div
          className={`absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="flex items-center gap-2">
            {onTogglePlay && (
              <button
                type="button"
                onClick={onTogglePlay}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronUp className="size-4" />
                )}
              </button>
            )}
            {onPrevious && (
              <button
                type="button"
                onClick={onPrevious}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Previous"
              >
                <ChevronsLeft className="size-5" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Next"
              >
                <ChevronsRight className="size-5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onToggleLyrics && (
              <button
                type="button"
                onClick={onToggleLyrics}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Lyrics"
              >
                <Mic2 className="size-4" />
              </button>
            )}
            {onToggleQueue && (
              <button
                type="button"
                onClick={onToggleQueue}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Queue"
              >
                <ListMusic className="size-4" />
              </button>
            )}
            {onFavorite && (
              <button
                type="button"
                onClick={onFavorite}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Favorite"
              >
                <Heart className="size-4" />
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={onShare}
                className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
                aria-label="Share"
              >
                <Share2 className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setTheaterMode((v) => !v)}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Theater mode"
            >
              {theaterMode ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      onDoubleClick={handleDoubleClick}
      className={`group relative mx-auto overflow-hidden rounded-[24px] border border-violet-500/20 bg-black shadow-2xl ${
        theaterMode
          ? "w-full max-w-5xl aspect-video"
          : "w-full max-w-3xl aspect-video"
      }`}
      tabIndex={0}
    >
      {isVideoLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black">
          <div className="grid size-12 place-items-center rounded-full bg-violet-950/30">
            <div className="size-3 animate-spin rounded-full border-2 border-violet-500/20 border-t-transparent" />
          </div>
        </div>
      )}

      {videoError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
          <div className="grid size-14 place-items-center rounded-full bg-violet-950/40 text-violet-300">
            <AlertCircle className="size-7" />
          </div>
          <p className="text-sm font-semibold text-tx-primary">
            Video unavailable
          </p>
          <p className="text-xs text-violet-300/70">
            You can continue listening in Audio mode.
          </p>
          {onSwitchToAudio && (
            <button
              type="button"
              onClick={onSwitchToAudio}
              className="mt-2 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-tx-primary transition hover:bg-violet-600"
            >
              Switch to Audio
            </button>
          )}
        </div>
      )}

      <video
        ref={videoRef}
        src={song.videoUrl}
        poster={song.videoThumbnail || song.image}
        className="h-full w-full object-contain bg-black"
        playsInline
        muted
        onLoadStart={handleVideoLoadStart}
        onCanPlay={handleVideoCanPlay}
        onLoadedMetadata={handleVideoLoadedMetadata}
        onTimeUpdate={handleVideoTimeUpdate}
        onSeeked={() => {
          const video = videoRef.current;
          const audio = audioRef.current;
          if (video && audio && visible) {
            const drift = Math.abs(video.currentTime - audio.currentTime);
            if (drift > 0.3) {
              audio.currentTime = video.currentTime;
            }
          }
        }}
        onEnded={handleVideoEnded}
        onError={handleVideoError}
      />

      {/* Karaoke Word-Synced Overlay */}
      {showLyricsOverlay && karaokeSyncMode !== "plain" && karaokeLines.length > 0 && (
        <div className="absolute bottom-24 left-0 right-0 px-6 flex justify-center pointer-events-none">
          <div className="w-full max-w-2xl">
            <KaraokeSubtitleOverlay
              lines={karaokeLines}
              syncMode={karaokeSyncMode}
              currentTime={currentTime}
              timingOffsetSec={timingOffset}
              showNextLine
            />
          </div>
        </div>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="flex items-center gap-2">
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronUp className="size-4" />
              )}
            </button>
          )}
          {onPrevious && (
            <button
              type="button"
              onClick={onPrevious}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Previous"
            >
              <ChevronsLeft className="size-5" />
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Next"
            >
              <ChevronsRight className="size-5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSpeedMenu((v) => !v)}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Playback speed"
            >
              <Gauge className="size-4" />
            </button>
            {showSpeedMenu && (
              <div className="absolute bottom-full right-0 mb-2 w-32 rounded-xl border border-violet-500/20 bg-[#111A32]/95 py-1 shadow-xl backdrop-blur-xl">
                {SPEED_OPTIONS.map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => {
                      onPlaybackSpeedChange?.(speed);
                      setShowSpeedMenu(false);
                    }}
                    className={`block w-full px-4 py-2 text-left text-sm ${
                      playbackSpeed === speed
                        ? "text-violet-400"
                        : "text-violet-200/90 hover:bg-violet-950/40"
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            )}
          </div>

          {onToggleLyrics && (
            <button
              type="button"
              onClick={onToggleLyrics}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Lyrics"
            >
              <Mic2 className="size-4" />
            </button>
          )}

          {onToggleQueue && (
            <button
              type="button"
              onClick={onToggleQueue}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Queue"
            >
              <ListMusic className="size-4" />
            </button>
          )}

          {onFavorite && (
            <button
              type="button"
              onClick={onFavorite}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Favorite"
            >
              <Heart className="size-4" />
            </button>
          )}

          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Share"
            >
              <Share2 className="size-4" />
            </button>
          )}

          <ConnectDeviceButton className="size-9 rounded-full bg-black/50 backdrop-blur" />

          <button
            type="button"
            onClick={() => setTheaterMode((v) => !v)}
            className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
            aria-label="Theater mode"
          >
            {theaterMode ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </button>
          {document.pictureInPictureEnabled !== false && (
            <button
              type="button"
              onClick={handlePiP}
              className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
              aria-label="Picture in picture"
            >
              <PictureInPicture2 className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleFullscreen}
            className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur transition hover:bg-[#0f021a]/20"
            aria-label="Fullscreen video"
          >
            {isFullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </button>
        </div>
      </div>

      <div
        className="absolute inset-x-0 top-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {onPrevious && (
          <button
            type="button"
            onClick={onPrevious}
            className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur"
            aria-label="Previous"
          >
            <ChevronsLeft className="size-5" />
          </button>
        )}
        {onTogglePlay && (
          <button
            type="button"
            onClick={onTogglePlay}
            className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <ChevronDown className="size-5" />
            ) : (
              <ChevronUp className="size-5" />
            )}
          </button>
        )}
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            className="grid size-9 place-items-center rounded-full bg-black/50 text-tx-primary backdrop-blur"
            aria-label="Next"
          >
            <ChevronsRight className="size-5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}
