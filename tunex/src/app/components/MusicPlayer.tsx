"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import SafeImage from "@/components/ui/SafeImage";
import { usePathname } from "next/navigation";
import {
  Heart,
  ListMusic,
  Maximize2,
  Minimize2,
  Mic2,
  MoreVertical,
  Pause,
  Play,
  Repeat2,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  Volume1,
  VolumeX,
  Download,
  Radio,
  Music2,
  Cast,
  Share2,
  Waves,
  Sliders,
  SlidersHorizontal,
  Keyboard,
  Info,
  Film,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useAuth, useUser } from "@clerk/nextjs";
import { toast } from "sonner";

import * as audioEngine from "@/lib/audioEngine";
import { usePlayerStore, type Song } from "@/lib/playerStore";
import {
  notifyPlaybackTimelineUpdate,
  pauseActivePreviewAudio,
  registerPlaybackMediaElements,
} from "@/lib/playback/timeline";
import {
  registerMediaSessionHandlers,
  syncMediaSessionMetadata,
  syncMediaSessionPlaybackState,
  syncMediaSessionPosition,
} from "@/lib/playback/mediaSession";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { FullscreenPlayer } from "@/components/player/FullscreenPlayer";
import { QueuePanel } from "@/components/player/FullscreenPlayer/QueuePanel";
import { LyricsPanel } from "@/components/player/LyricsPanel";
import { SonicCanvasModal } from "@/components/player/SonicCanvas";
import { PlaybackSettingsModal } from "@/components/player/PlaybackSettingsModal";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";
import { useOptionalConnectControls } from "@/components/connect/ConnectProvider";
import { useConnectStore } from "@/lib/connect/connectStore";
import { ShareModal } from "@/components/shared/ShareModal";
import { SleepTimer } from "@/components/player/SleepTimer";
import { AudioVisualizer } from "@/components/shared/AudioVisualizer";
import { diagnoseAudioError, logDiagnostic } from "@/lib/diagnostics";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

import { usePlayerRealtimeSync } from "@/lib/hooks/usePlayerRealtimeSync";
import { usePlayerConfig } from "@/lib/hooks/usePlayerConfig";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { useSleepTimer } from "@/lib/hooks/useSleepTimer";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import { recordPlayEvent } from "@/lib/services/analytics";
import { formatDuration, cn } from "@/lib/utils";

const MAX_VOLUME = 100;

const EQ_PRESETS: Record<
  "flat" | "bass_boost" | "pop" | "rock",
  { low: number; mid: number; high: number }
> = {
  flat: { low: 0, mid: 0, high: 0 },
  bass_boost: { low: 8, mid: 2, high: -1 },
  pop: { low: -1, mid: 3, high: 4 },
  rock: { low: 5, mid: 2, high: 4 },
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const expectedAudioSrcRef = useRef<string | null>(null);
  const persistedTimeRef = useRef<number | null>(
    (() => {
      const t = usePlayerStore.getState().currentTime;
      return Number.isFinite(t) && t > 0 ? t : null;
    })()
  );
  const pendingAudioSeekRef = useRef<number | null>(null);
  const prevPlayerModeRef = useRef<"audio" | "video">("audio");
  const prevSongIdRef = useRef<string | null>(null);
  const isChangingTrackRef = useRef(false);

  const sessionIdRef = useRef<string>("sess_client");
  useEffect(() => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      sessionIdRef.current = crypto.randomUUID();
    } else {
      sessionIdRef.current = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }
  }, []);

  const playbackTrackingRef = useRef<{
    songId: string | null;
    startedLogged: boolean;
    progress30Logged: boolean;
    durationSeconds: number;
  }>({
    songId: null,
    startedLogged: false,
    progress30Logged: false,
    durationSeconds: 0,
  });

  const [showShareModal, setShowShareModal] = useState(false);

  // ---- Volume & Audio Output ----------------------------------------------
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const storeSetVolume = usePlayerStore((state) => state.setVolume);
  const storeToggleMute = usePlayerStore((state) => state.toggleMute);

  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    audioEngine.applyAudioOutputState(volume, isMuted);
    audioEngine.applyVolumeToMediaElement(videoRef.current);
  }, [volume, isMuted]);

  // ---- Analyser -----------------------------------------------------------
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  useEffect(() => {
    return audioEngine.onAudioEngineChange(() => {
      analyserNodeRef.current = audioEngine.getAnalyserNode();
    });
  }, []);

  // ---- Crossfade Dual-Deck ------------------------------------------------
  const crossfadeAudioRef = useRef<HTMLAudioElement | null>(null);
  const crossfadeCheckIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const crossfadeRampIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const crossfadeTriggeredRef = useRef(false);

  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);
  const crossfadeDuration = usePlayerStore((s) => s.crossfadeDuration);
  const isCrossfading = usePlayerStore((s) => s.isCrossfading);

  // ---- Player Store Bindings ----------------------------------------------
  const { isSignedIn, isLoaded: isAuthLoaded } = useAuth();
  const songs = usePlayerStore((state) => state.songs);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isShuffle = usePlayerStore((state) => state.isShuffle);
  const repeatMode = usePlayerStore((state) => state.repeatMode);
  const playerMode = usePlayerStore((state) => state.playerMode);
  const activeFullscreenMode = usePlayerStore((state) => state.activeFullscreenMode);
  const videoSources = usePlayerStore((state) => state.videoSources);
  const selectedVideoQuality = usePlayerStore((state) => state.selectedVideoQuality);
  const playbackSpeed = usePlayerStore((state) => state.playbackSpeed);
  const showLyrics = usePlayerStore((state) => state.showLyrics);
  const isFullScreen = usePlayerStore((state) => state.isFullScreen);
  const eqPreset = usePlayerStore((state) => state.eqPreset);
  const sleepTimerEnabled = usePlayerStore((state) => state.sleepTimerEnabled);
  const sleepTimerMode = usePlayerStore((state) => state.sleepTimerMode);
  const handleSleepTimerExpiry = usePlayerStore((state) => state.handleSleepTimerExpiry);

  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const playNext = usePlayerStore((state) => state.playNext);
  const playPrevious = usePlayerStore((state) => state.playPrevious);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((state) => state.cycleRepeatMode);
  const toggleLyrics = usePlayerStore((state) => state.toggleLyrics);
  const setShowLyrics = usePlayerStore((state) => state.setShowLyrics);
  const openFullScreen = usePlayerStore((state) => state.openFullScreen);
  const closeFullScreen = usePlayerStore((state) => state.closeFullScreen);
  const addToQueueNext = usePlayerStore((state) => state.addToQueueNext);

  const connectControls = useOptionalConnectControls();
  const isControllingRemote = useConnectStore((state) => state.isControllingRemote);
  const remoteDeviceName = useConnectStore((state) => state.remoteDeviceName);
  const remoteCurrentTime = usePlayerStore((state) => state.currentTime);
  const remoteDuration = usePlayerStore((state) => state.duration);

  const [isBuffering, setIsBuffering] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => {
    const t = usePlayerStore.getState().currentTime;
    return Number.isFinite(t) && t > 0 ? t : 0;
  });
  const [duration, setDuration] = useState(0);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const handleEndedRef = useRef<() => void>(() => {});

  const [videoNode, setVideoNode] = useState<HTMLVideoElement | null>(null);
  const [videoMountCount, setVideoMountCount] = useState(0);

  const handleVideoNodeChange = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    setVideoNode(el);
    if (el) {
      setVideoMountCount((c) => c + 1);
    }
  }, []);

  // Keep playback speed synchronized with both audioEngine and mounted video element
  useEffect(() => {
    audioEngine.setPlaybackRate(playbackSpeed);
    audioEngine.applyPlaybackRateToMediaElement(videoRef.current, playbackSpeed);
    notifyPlaybackTimelineUpdate();
  }, [playbackSpeed, videoMountCount]);

  // Synchronize audio & video element references with shared playback timeline
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      const resolved = audioEngine.setAudioElement(audio);
      if (resolved && resolved !== audio) {
        audioRef.current = resolved;
      }
      audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);
    }
    registerPlaybackMediaElements(audioRef.current, videoNode || videoRef.current);
    notifyPlaybackTimelineUpdate();
  }, [currentSong?.id, playerMode, isFullScreen, activeFullscreenMode, videoNode]);

  // Sync Media Session metadata & playback state
  useEffect(() => {
    syncMediaSessionMetadata(currentSong);
    syncMediaSessionPlaybackState(isPlaying, Boolean(currentSong));
  }, [currentSong, isPlaying]);

  useEffect(() => {
    if (!currentSong || duration <= 0) return;
    syncMediaSessionPosition(duration, currentTime, playbackSpeed);
  }, [currentSong, duration, currentTime, playbackSpeed]);

  const cancelCrossfade = useCallback(() => {
    if (crossfadeRampIntervalRef.current) {
      clearInterval(crossfadeRampIntervalRef.current);
      crossfadeRampIntervalRef.current = null;
    }
    if (crossfadeAudioRef.current) {
      try {
        crossfadeAudioRef.current.pause();
        crossfadeAudioRef.current.currentTime = 0;
        crossfadeAudioRef.current.volume = 0;
      } catch {}
    }
    crossfadeTriggeredRef.current = false;
    usePlayerStore.getState().setIsCrossfading(false);
    audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);
    if (audioRef.current) {
      audioRef.current.volume = isMutedRef.current ? 0 : volumeRef.current / 100;
    }
  }, []);

  // Unified track loading and audio/video synchronization lifecycle management
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isAuthLoaded || !isSignedIn || isControllingRemote) {
      audioEngine.pause();
      if (!isControllingRemote) {
        audioEngine.loadSource("");
      }
      try {
        audio.pause();
      } catch {}
      if (videoRef.current) {
        try {
          videoRef.current.pause();
        } catch {}
      }
      return;
    }

    const currentId = currentSong?.id ? String(currentSong.id) : null;
    const isSameSong = Boolean(currentId && prevSongIdRef.current === currentId);
    const prevMode = prevPlayerModeRef.current;
    prevSongIdRef.current = currentId;
    prevPlayerModeRef.current = playerMode;

    if (isPlaying) {
      pauseActivePreviewAudio();
    }

    const videoInfo = resolveSongVideoInfo(
      currentSong as (Partial<Song> & Record<string, unknown>) | null,
      videoSources,
      selectedVideoQuality
    );
    const canUseDirectVideo = Boolean(videoInfo.hasVideo && !videoInfo.isYouTube);

    if (playerMode === "video" && canUseDirectVideo) {
      cancelCrossfade();
      // Switching Audio -> Video on the same track: capture audio timestamp before pausing audio
      let syncTime = usePlayerStore.getState().currentTime || 0;
      if (isSameSong && prevMode === "audio" && Number.isFinite(audio.currentTime) && audio.currentTime > 0) {
        syncTime = audio.currentTime;
      }

      // Pause audio engine & element to strictly prevent duplicate audio
      audioEngine.pause();
      try {
        audio.pause();
      } catch {}

      const video = videoRef.current;
      if (video) {
        audioEngine.applyVolumeToMediaElement(video);
        audioEngine.applyPlaybackRateToMediaElement(video, playbackSpeed);

        if (isSameSong && prevMode === "audio" && syncTime > 0) {
          const applyVideoSync = () => {
            try {
              const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : syncTime;
              const target = Math.max(0, Math.min(syncTime, dur));
              if (Math.abs(video.currentTime - target) > 0.35) {
                video.currentTime = target;
              }
            } catch {}
          };
          if (video.readyState >= 1) {
            applyVideoSync();
          } else {
            video.addEventListener("loadedmetadata", applyVideoSync, { once: true });
          }
        }

        if (isPlaying) {
          video.play().catch((err) => {
            if (err?.name !== "NotAllowedError" && err?.name !== "AbortError") {
              console.error("[MusicPlayer] Video playback failed:", err);
            }
          });
        } else {
          try {
            video.pause();
          } catch {}
        }
      }
      return;
    }

    // Audio mode (or fallback when song has no direct video / uses YouTube with studio audio)
    if (isSameSong && prevMode === "video") {
      const videoTimeCandidate =
        videoRef.current && Number.isFinite(videoRef.current.currentTime) && videoRef.current.currentTime > 0
          ? videoRef.current.currentTime
          : usePlayerStore.getState().currentTime;
      if (Number.isFinite(videoTimeCandidate) && videoTimeCandidate > 0) {
        pendingAudioSeekRef.current = videoTimeCandidate;
      }
    }

    if (videoRef.current && (!canUseDirectVideo || playerMode === "audio")) {
      try {
        videoRef.current.pause();
      } catch {}
    }

    if (!currentSong?.audio) {
      audioEngine.loadSource("");
      if (!canUseDirectVideo) {
        setIsPlaying(false);
      }
      return;
    }

    // Check if this source needs to be loaded into the engine
    const currentLoaded = audioEngine.getLoadedSource();
    const needsSourceLoad = !currentLoaded || currentLoaded !== currentSong.audio;

    if (needsSourceLoad) {
      isChangingTrackRef.current = true;
      cancelCrossfade();
      audioEngine.setAudioElement(audio);
      audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);
      audioEngine.loadSource(currentSong.audio);
    } else if (pendingAudioSeekRef.current !== null && isSameSong && prevMode === "video") {
      // Same audio already loaded: seek directly to video's timestamp without restarting
      const target = pendingAudioSeekRef.current;
      pendingAudioSeekRef.current = null;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : target;
      const clamped = Math.max(0, Math.min(target, dur));
      try {
        audio.currentTime = clamped;
      } catch {}
      setCurrentTime(clamped);
      usePlayerStore.getState().setCurrentTime(clamped);
    }

    if (isPlaying) {
      audioEngine.setAudioElement(audio);
      audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);

      audioEngine
        .play()
        .then(() => {
          isChangingTrackRef.current = false;
          setAudioFailed(false);
        })
        .catch((err) => {
          isChangingTrackRef.current = false;
          if (err?.name === "NotAllowedError") {
            console.warn("[MusicPlayer] Autoplay blocked by browser policy. Interaction needed.");
            setIsPlaying(false);
            toast.info("Your track is ready — press Play to listen.");
            return;
          }
          console.warn("[MusicPlayer] audioEngine.play() error, attempting direct play fallback:", err);
          audio
            .play()
            .then(() => {
              setAudioFailed(false);
            })
            .catch((playErr) => {
              if (playErr?.name === "NotAllowedError") {
                console.warn("[MusicPlayer] Direct play blocked by browser policy.");
                setIsPlaying(false);
                toast.info("Your track is ready — press Play to listen.");
                return;
              }
              console.error("[MusicPlayer] Playback failed:", playErr);
              setAudioFailed(true);
              setIsPlaying(false);
            });
        });
    } else {
      isChangingTrackRef.current = false;
      audioEngine.pause();
      try {
        audio.pause();
      } catch {}
    }
  }, [
    isAuthLoaded,
    isSignedIn,
    isControllingRemote,
    isPlaying,
    currentSong,
    playerMode,
    videoMountCount,
    videoSources,
    selectedVideoQuality,
    playbackSpeed,
    setIsPlaying,
    cancelCrossfade,
  ]);

  useEffect(() => {
    if (playbackTrackingRef.current.songId !== currentSong?.id) {
      playbackTrackingRef.current = {
        songId: currentSong?.id || null,
        startedLogged: false,
        progress30Logged: false,
        durationSeconds: 0,
      };
    }
  }, [currentSong?.id]);

  useEffect(() => {
    if (eqPreset in EQ_PRESETS) {
      audioEngine.applyEqPreset(EQ_PRESETS[eqPreset as keyof typeof EQ_PRESETS]);
    }
  }, [eqPreset]);

  usePlayerRealtimeSync();
  useSleepTimer();

  const { user } = useUser();
  const userId = user?.id;
  const { isLiked, toggleLike } = useLikedSongs();
  const { isFeatureEnabled } = usePlayerConfig();
  const pathname = usePathname();

  // ---- Local UI State -----------------------------------------------------
  const isMiniMode = usePlayerStore((state) => state.isMiniPlayer);
  const setIsMiniMode = usePlayerStore((state) => state.setIsMiniPlayer);

  useEffect(() => {
    const video = videoNode;
    if (!video) return;

    const handleDuration = () => {
      if (video.duration && Number.isFinite(video.duration)) {
        setVideoDuration(video.duration);
        if (usePlayerStore.getState().playerMode === "video") {
          setDuration(video.duration);
          usePlayerStore.getState().setDuration(video.duration);
        }
      }
    };

    const handleVideoTimeUpdate = () => {
      if (usePlayerStore.getState().playerMode !== "video") return;
      const t = video.currentTime;
      setVideoTime(t);
      setCurrentTime(t);
      usePlayerStore.getState().setCurrentTime(t);
      playbackTrackingRef.current.durationSeconds = t;

      const songId = usePlayerStore.getState().currentSong?.id;
      if (songId) {
        if (t >= 5 && !playbackTrackingRef.current.startedLogged) {
          playbackTrackingRef.current.startedLogged = true;
          recordPlayEvent({
            songId,
            userId: userId || null,
            sessionId: sessionIdRef.current,
            eventType: "play_start",
            playbackDurationSeconds: t,
          }).catch(() => {});
        }
        if (t >= 30 && !playbackTrackingRef.current.progress30Logged) {
          playbackTrackingRef.current.progress30Logged = true;
          recordPlayEvent({
            songId,
            userId: userId || null,
            sessionId: sessionIdRef.current,
            eventType: "progress_30s",
            playbackDurationSeconds: t,
          }).catch(() => {});
        }
      }
    };

    const handleVideoWaiting = () => {
      if (usePlayerStore.getState().playerMode === "video") setIsBuffering(true);
    };
    const handleVideoReady = () => {
      if (usePlayerStore.getState().playerMode === "video") setIsBuffering(false);
    };
    const handleVideoPlay = () => {
      if (usePlayerStore.getState().playerMode === "video") {
        setIsBuffering(false);
        setIsPlaying(true);
        notifyPlaybackTimelineUpdate(video.currentTime);
      }
    };
    const handleVideoPause = () => {
      if (usePlayerStore.getState().playerMode !== "video") return;
      setIsPlaying(false);
      notifyPlaybackTimelineUpdate(video.currentTime);
    };
    const handleVideoTimelineSync = () => {
      notifyPlaybackTimelineUpdate(video.currentTime);
    };
    const handleVideoEnded = () => {
      if (usePlayerStore.getState().playerMode !== "video") return;
      handleEndedRef.current();
    };

    handleDuration();
    video.addEventListener("durationchange", handleDuration);
    video.addEventListener("loadedmetadata", handleDuration);
    video.addEventListener("timeupdate", handleVideoTimeUpdate);
    video.addEventListener("waiting", handleVideoWaiting);
    video.addEventListener("stalled", handleVideoWaiting);
    video.addEventListener("playing", handleVideoReady);
    video.addEventListener("canplay", handleVideoReady);
    video.addEventListener("play", handleVideoPlay);
    video.addEventListener("pause", handleVideoPause);
    video.addEventListener("seeked", handleVideoTimelineSync);
    video.addEventListener("ratechange", handleVideoTimelineSync);
    video.addEventListener("ended", handleVideoEnded);

    return () => {
      video.removeEventListener("durationchange", handleDuration);
      video.removeEventListener("loadedmetadata", handleDuration);
      video.removeEventListener("timeupdate", handleVideoTimeUpdate);
      video.removeEventListener("waiting", handleVideoWaiting);
      video.removeEventListener("stalled", handleVideoWaiting);
      video.removeEventListener("playing", handleVideoReady);
      video.removeEventListener("canplay", handleVideoReady);
      video.removeEventListener("play", handleVideoPlay);
      video.removeEventListener("pause", handleVideoPause);
      video.removeEventListener("seeked", handleVideoTimelineSync);
      video.removeEventListener("ratechange", handleVideoTimelineSync);
      video.removeEventListener("ended", handleVideoEnded);
    };
  }, [videoNode, currentSong?.id, userId, setIsPlaying]);

  const [showQueue, setShowQueue] = useState(false);

  const [downloadStatus, setDownloadStatus] = useState<{
    status: "idle" | "downloading" | "completed" | "failed";
    progress: number;
    error?: string;
  }>({ status: "idle", progress: 0 });

  const currentVideoInfo = resolveSongVideoInfo(
    currentSong as (Partial<Song> & Record<string, unknown>) | null,
    videoSources,
    selectedVideoQuality
  );
  const hasVideoForCurrent = Boolean(currentSong && currentVideoInfo.hasVideo);

  const genuineAudioQuality = getGenuineAudioQuality(
    currentSong?.audio,
    (currentSong as Record<string, unknown> | null | undefined)?.metadata as Record<string, unknown> | undefined
  );

  // ---- Mobile Gestures ----------------------------------------------------
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  // ---- Download -----------------------------------------------------------
  const handleDownload = useCallback(async () => {
    if (!isFeatureEnabled("download")) {
      toast.error("Downloads are currently unavailable");
      return;
    }
    if (!currentSong?.audio) return;
    if (!userId) {
      toast.error("Sign in to download");
      return;
    }

    setDownloadStatus({ status: "downloading", progress: 0 });
    try {
      const res = await fetch(
        `/api/downloads/authorize?song_id=${encodeURIComponent(currentSong.id)}&download_type=audio`
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const errorMsg = data.error || "Download not allowed";
        setDownloadStatus({ status: "failed", progress: 0, error: errorMsg });
        toast.error(errorMsg);
        return;
      }

      const { url, file_name } = await res.json();
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Download failed: ${response.status}`);

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = file_name || `${currentSong.title} - ${currentSong.artist}.mp3`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(blobUrl);

      setDownloadStatus({ status: "completed", progress: 100 });
      toast.success("Download complete", { description: currentSong.title });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unable to download this song";
      console.error("TuneX download failed:", error);
      setDownloadStatus({ status: "failed", progress: 0, error: errorMsg });
      toast.error(errorMsg);
    } finally {
      setTimeout(() => setDownloadStatus({ status: "idle", progress: 0 }), 3000);
    }
  }, [currentSong, isFeatureEnabled, userId]);

  // ---- Audio Engine Initializer -------------------------------------------
  const initializeAudioEngine = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    const resolved = audioEngine.setAudioElement(audio);
    if (resolved && resolved !== audio) {
      audioRef.current = resolved;
    }

    await audioEngine.ensureInitialized();

    const finalAudio = audioEngine.getAudioElement();
    if (finalAudio && finalAudio !== audioRef.current) {
      audioRef.current = finalAudio;
    }

    audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);
    audioEngine.applyVolumeToMediaElement(videoRef.current);
  }, []);

  const stopCrossfadeCheck = useCallback(() => {
    if (crossfadeCheckIntervalRef.current) {
      clearInterval(crossfadeCheckIntervalRef.current);
      crossfadeCheckIntervalRef.current = null;
    }
    cancelCrossfade();
  }, [cancelCrossfade]);

  const startCrossfadeCheck = useCallback(() => {
    if (crossfadeCheckIntervalRef.current) return;

    crossfadeCheckIntervalRef.current = setInterval(() => {
      const audio = audioRef.current;
      if (!audio || !isPlaying || !Number.isFinite(audio.duration) || audio.duration <= 0) {
        return;
      }

      const remaining = audio.duration - audio.currentTime;
      const state = usePlayerStore.getState();
      const activeSong = state.currentSong;
      const currentSongs = state.songs;

      if (!activeSong || currentSongs.length <= 1) return;

      const currentIndex = currentSongs.findIndex((song) => song.id === activeSong.id);
      if (currentIndex < 0) return;

      let nextSong: Song | null = null;
      if (state.repeatMode === "one") {
        return;
      } else if (state.isShuffle) {
        const pool = currentSongs.filter((s) => s.id !== activeSong.id);
        if (pool.length) nextSong = pool[Math.floor(Math.random() * pool.length)];
      } else if (currentIndex < currentSongs.length - 1) {
        nextSong = currentSongs[currentIndex + 1];
      } else if (state.repeatMode === "all") {
        nextSong = currentSongs[0];
      }

      if (!nextSong?.audio) return;

      if (remaining <= crossfadeDuration && !crossfadeTriggeredRef.current) {
        crossfadeTriggeredRef.current = true;
        usePlayerStore.getState().setIsCrossfading(true);

        const deckB = crossfadeAudioRef.current;
        if (!deckB) return;

        deckB.src = nextSong.audio;
        deckB.currentTime = 0;
        deckB.volume = 0;
        deckB.play().catch(() => {});

        const stepMs = 50;
        const totalSteps = (crossfadeDuration * 1000) / stepMs;
        let step = 0;

        crossfadeRampIntervalRef.current = setInterval(() => {
          step++;
          const progress = Math.min(1, step / totalSteps);
          const masterVolume = isMutedRef.current ? 0 : volumeRef.current / 100;

          if (audioRef.current) {
            audioRef.current.volume = Math.max(0, (1 - progress) * masterVolume);
          }
          if (deckB) {
            deckB.volume = Math.min(masterVolume, progress * masterVolume);
          }

          if (step >= totalSteps) {
            if (crossfadeRampIntervalRef.current) {
              clearInterval(crossfadeRampIntervalRef.current);
              crossfadeRampIntervalRef.current = null;
            }
          }
        }, stepMs);
      }
    }, 250);
  }, [crossfadeDuration, isPlaying]);

  useEffect(() => {
    if (crossfadeEnabled && isPlaying && !isCrossfading) {
      startCrossfadeCheck();
    } else if (!crossfadeEnabled || !isPlaying) {
      stopCrossfadeCheck();
    }
    return () => {
      if (crossfadeCheckIntervalRef.current) {
        clearInterval(crossfadeCheckIntervalRef.current);
        crossfadeCheckIntervalRef.current = null;
      }
    };
  }, [crossfadeEnabled, isPlaying, isCrossfading, startCrossfadeCheck, stopCrossfadeCheck]);

  // ---- Playback Event Handlers --------------------------------------------
  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;

    const dbDuration = currentSong?.duration;
    let resolvedDuration = audio.duration;
    if (!Number.isFinite(resolvedDuration) || resolvedDuration <= 0) {
      resolvedDuration = Number.isFinite(Number(dbDuration)) ? Number(dbDuration) : 0;
    }

    setDuration(resolvedDuration);
    usePlayerStore.getState().setDuration(resolvedDuration);

    if (pendingAudioSeekRef.current !== null && pendingAudioSeekRef.current > 0) {
      const safeTime = Math.max(
        0,
        Math.min(pendingAudioSeekRef.current, resolvedDuration || pendingAudioSeekRef.current)
      );
      setCurrentTime(safeTime);
      try {
        audio.currentTime = safeTime;
      } catch {}
      pendingAudioSeekRef.current = null;
    } else if (persistedTimeRef.current !== null && persistedTimeRef.current > 0) {
      const safeTime = Math.max(0, Math.min(persistedTimeRef.current, resolvedDuration || 0));
      setCurrentTime(safeTime);
      audio.currentTime = safeTime;
      persistedTimeRef.current = null;
    } else {
      setCurrentTime(audio.currentTime);
    }
  };

  const handleSeek = (value: number) => {
    if (isControllingRemote && connectControls) {
      setCurrentTime(value);
      usePlayerStore.getState().setCurrentTime(value);
      void connectControls.sendCommand({ command: "seek", position: value });
      return;
    }

    if (crossfadeTriggeredRef.current) cancelCrossfade();

    if (videoRef.current) {
      const v = videoRef.current;
      const vDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : value;
      const safeVideoVal = Math.max(0, Math.min(value, vDur));
      try {
        v.currentTime = safeVideoVal;
      } catch {}
      setVideoTime(safeVideoVal);
    }
    if (audioRef.current) {
      const a = audioRef.current;
      const aDur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : value;
      const safeAudioVal = Math.max(0, Math.min(value, aDur));
      try {
        a.currentTime = safeAudioVal;
      } catch {}
      audioEngine.seek(safeAudioVal);
    }
    setCurrentTime(value);
    usePlayerStore.getState().setCurrentTime(value);
    notifyPlaybackTimelineUpdate(value);
  };

  const handleVolumeChange = (value: number) => {
    const safeVolume = Math.max(0, Math.min(MAX_VOLUME, value));
    storeSetVolume(safeVolume);
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "volume", volume: safeVolume });
      return;
    }
    if (videoRef.current) audioEngine.applyVolumeToMediaElement(videoRef.current);
  };

  const toggleMute = () => {
    const nextMuted = !isMutedRef.current;
    storeToggleMute();
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "mute", isMuted: nextMuted });
      return;
    }
    if (videoRef.current) audioEngine.applyVolumeToMediaElement(videoRef.current);
  };

  const handleToggleShuffle = () => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "shuffle", isShuffle: !isShuffle });
      return;
    }
    toggleShuffle();
  };

  const handleCycleRepeatMode = () => {
    if (isControllingRemote && connectControls) {
      const next = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
      void connectControls.sendCommand({ command: "repeat", repeatMode: next });
      return;
    }
    cycleRepeatMode();
  };

  const handleTogglePlay = async () => {
    if (!isAuthLoaded || !isSignedIn) return;
    if (!currentSong) return;

    if (isControllingRemote && connectControls) {
      await connectControls.sendCommand({ command: "toggle" });
      return;
    }

    const videoInfo = resolveSongVideoInfo(
      currentSong as Partial<Song> & Record<string, unknown>,
      videoSources,
      selectedVideoQuality
    );
    const hasDirectVideo = Boolean(videoInfo.hasVideo && !videoInfo.isYouTube);

    if (!currentSong.audio && !videoInfo.hasVideo) {
      toast.error("No audio or video available for this song");
      return;
    }

    if (playerMode === "video" && hasDirectVideo && videoRef.current) {
      const video = videoRef.current;
      if (isPlaying) {
        try {
          video.pause();
        } catch {}
        setIsPlaying(false);
      } else {
        audioEngine.pause();
        try {
          audioRef.current?.pause();
        } catch {}
        audioEngine.applyVolumeToMediaElement(video);
        try {
          await video.play();
          setIsPlaying(true);
        } catch (err) {
          console.warn("[MusicPlayer] Direct video play failed on toggle:", err);
          togglePlay();
        }
      }
      return;
    }

    if (playerMode === "audio" && currentSong.audio) {
      const audio = audioRef.current;
      if (!audio) return;

      if (isPlaying) {
        audioEngine.pause();
        try {
          audio.pause();
        } catch {}
        setIsPlaying(false);
      } else {
        // Unlock AudioContext directly within the user click gesture
        const ctx = audioEngine.getAudioContext();
        if (ctx && ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }
        await initializeAudioEngine();
        audioEngine.applyAudioOutputState(volumeRef.current, isMutedRef.current);
        const currentLoaded = audioEngine.getLoadedSource();
        if (!currentLoaded || currentLoaded !== currentSong.audio) {
          audioEngine.loadSource(currentSong.audio);
        }
        try {
          await audioEngine.play();
          setIsPlaying(true);
          setAudioFailed(false);
        } catch (err: unknown) {
          const errorName = (err as { name?: string })?.name;
          if (errorName === "NotAllowedError") {
            toast.error("Click anywhere on the page to allow audio playback.");
            return;
          }
          console.warn("[MusicPlayer] audioEngine.play() failed on toggle, trying audio.play():", err);
          audio
            .play()
            .then(() => {
              setIsPlaying(true);
              setAudioFailed(false);
            })
            .catch((playErr) => {
              console.error("[MusicPlayer] Direct play also failed:", playErr);
              toast.error("Unable to play audio. Please check your connection and try again.");
              setAudioFailed(true);
              setIsPlaying(false);
            });
        }
      }
    } else {
      togglePlay();
    }
  };

  const handlePrevious = () => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "previous" });
      return;
    }
    cancelCrossfade();
    const activeMedia = playerMode === "video" ? videoRef.current : audioRef.current;
    if (activeMedia && activeMedia.currentTime > 3) {
      activeMedia.currentTime = 0;
      setCurrentTime(0);
      setVideoTime(0);
      return;
    }
    playPrevious();
  };

  const handleNext = () => {
    if (isControllingRemote && connectControls) {
      void connectControls.sendCommand({ command: "next" });
      return;
    }
    cancelCrossfade();
    if (
      currentSong?.id &&
      playbackTrackingRef.current.startedLogged &&
      !playbackTrackingRef.current.progress30Logged
    ) {
      recordPlayEvent({
        songId: currentSong.id,
        userId: userId || null,
        sessionId: sessionIdRef.current,
        eventType: "skipped",
        playbackDurationSeconds: audioRef.current?.currentTime || 0,
      }).catch(() => {});
    }
    playNext();
  };

  const handleEnded = () => {
    const audio = audioRef.current;
    const video = videoRef.current;
    const activeMedia = playerMode === "video" && video ? video : audio;
    if (currentSong?.id) {
      recordPlayEvent({
        songId: currentSong.id,
        userId: userId || null,
        sessionId: sessionIdRef.current,
        eventType: "completed",
        playbackDurationSeconds: activeMedia?.currentTime || playbackTrackingRef.current.durationSeconds,
      }).catch(() => {});
    }

    stopCrossfadeCheck();

    if (sleepTimerEnabled && sleepTimerMode === "end_of_track") {
      setIsPlaying(false);
      setCurrentTime(0);
      setVideoTime(0);
      if (audio) audio.currentTime = 0;
      if (video) video.currentTime = 0;
      handleSleepTimerExpiry();
      toast("🌙 Sleep Timer finished", {
        description: "Playback paused at the end of the song.",
      });
      return;
    }

    if (
      playerMode === "audio" &&
      crossfadeEnabled &&
      crossfadeAudioRef.current &&
      !crossfadeAudioRef.current.paused
    ) {
      const handoverTime = Number.isFinite(crossfadeAudioRef.current.currentTime)
        ? crossfadeAudioRef.current.currentTime
        : 0;
      try {
        crossfadeAudioRef.current.pause();
        crossfadeAudioRef.current.currentTime = 0;
        crossfadeAudioRef.current.volume = 0;
        crossfadeAudioRef.current.removeAttribute("src");
      } catch {}
      crossfadeTriggeredRef.current = false;
      usePlayerStore.getState().setIsCrossfading(false);
      pendingAudioSeekRef.current = handoverTime;
      playNext();
      return;
    }

    if (repeatMode === "one") {
      if (playerMode === "video" && video) {
        video.currentTime = 0;
        video.play().catch(() => {});
      } else if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      return;
    }

    playNext();
  };

  useEffect(() => {
    handleEndedRef.current = handleEnded;
  });

  // ---- Global Keyboard Shortcuts with Input Safeguard ---------------------
  const keyboardStateRef = useRef({
    currentSong,
    currentTime,
    duration,
    isFullScreen,
    handleTogglePlay,
    handleSeek,
    handleVolumeChange,
    toggleMute,
    closeFullScreen,
    openFullScreen,
    toggleLyrics,
    handleNext,
    handlePrevious,
    toggleShuffle,
    cycleRepeatMode,
    toggleQueue: () => setShowQueue((v) => !v),
    openSearch: () => {
      window.dispatchEvent(new CustomEvent("open-search-palette"));
    },
  });

  useEffect(() => {
    keyboardStateRef.current = {
      currentSong,
      currentTime,
      duration,
      isFullScreen,
      handleTogglePlay,
      handleSeek,
      handleVolumeChange,
      toggleMute,
      closeFullScreen,
      openFullScreen,
      toggleLyrics,
      handleNext,
      handlePrevious,
      toggleShuffle,
      cycleRepeatMode,
      toggleQueue: () => setShowQueue((v) => !v),
      openSearch: () => {
        window.dispatchEvent(new CustomEvent("open-search-palette"));
      },
    };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (
        document.activeElement?.getAttribute("contenteditable") === "true" ||
        activeTag === "input" ||
        activeTag === "textarea" ||
        activeTag === "select" ||
        target?.isContentEditable === true
      ) {
        return;
      }

      const state = keyboardStateRef.current;

      // Global navigation shortcut for search (works even before song selection)
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        state.openSearch();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        state.openSearch();
        return;
      }

      // Queue toggle works anytime
      if (event.key === "q" || event.key === "Q") {
        event.preventDefault();
        state.toggleQueue();
        return;
      }

      if (!state.currentSong) return;

      switch (event.key) {
        case " ":
          event.preventDefault();
          void state.handleTogglePlay();
          break;
        case "ArrowLeft":
          event.preventDefault();
          state.handleSeek(Math.max(0, state.currentTime - 5));
          break;
        case "ArrowRight":
          event.preventDefault();
          state.handleSeek(Math.min(state.duration || 0, state.currentTime + 5));
          break;
        case "ArrowUp":
          event.preventDefault();
          state.handleVolumeChange(Math.min(MAX_VOLUME, volumeRef.current + 5));
          break;
        case "ArrowDown":
          event.preventDefault();
          state.handleVolumeChange(Math.max(0, volumeRef.current - 5));
          break;
        case "m":
        case "M":
          event.preventDefault();
          state.toggleMute();
          break;
        case "f":
        case "F":
          event.preventDefault();
          if (state.isFullScreen) {
            state.closeFullScreen();
          } else {
            state.openFullScreen();
          }
          break;
        case "l":
        case "L":
          event.preventDefault();
          state.toggleLyrics();
          break;
        case "n":
        case "N":
          event.preventDefault();
          state.handleNext();
          break;
        case "p":
        case "P":
          event.preventDefault();
          state.handlePrevious();
          break;
        case "r":
        case "R":
          event.preventDefault();
          state.cycleRepeatMode();
          break;
        case "s":
        case "S":
          event.preventDefault();
          state.toggleShuffle();
          break;
        case "?":
          event.preventDefault();
          usePlayerStore.getState().setIsKeyboardShortcutsOpen(true);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Register browser Media Session API handlers
  useEffect(() => {
    return registerMediaSessionHandlers({
      onPlay: () => {
        const state = keyboardStateRef.current;
        if (state.currentSong && !usePlayerStore.getState().isPlaying) {
          void state.handleTogglePlay();
        }
      },
      onPause: () => {
        const state = keyboardStateRef.current;
        if (state.currentSong && usePlayerStore.getState().isPlaying) {
          void state.handleTogglePlay();
        }
      },
      onPreviousTrack: () => {
        keyboardStateRef.current.handlePrevious();
      },
      onNextTrack: () => {
        keyboardStateRef.current.handleNext();
      },
      onSeekTo: (timeSec) => {
        keyboardStateRef.current.handleSeek(timeSec);
      },
      onSeekBackward: (offsetSec = 10) => {
        const state = keyboardStateRef.current;
        state.handleSeek(Math.max(0, state.currentTime - offsetSec));
      },
      onSeekForward: (offsetSec = 10) => {
        const state = keyboardStateRef.current;
        state.handleSeek(Math.min(state.duration || Infinity, state.currentTime + offsetSec));
      },
      onStop: () => {
        audioEngine.pause();
        usePlayerStore.getState().setIsPlaying(false);
      },
    });
  }, []);

  return (
    <TooltipProvider delayDuration={150}>
      <>
        {/* Primary Audio Element */}
        <audio
          ref={audioRef}
          crossOrigin="anonymous"
          preload="auto"
          onLoadStart={() => {
            const audio = audioRef.current;
            if (audio) expectedAudioSrcRef.current = audio.currentSrc || audio.src || null;
            persistedTimeRef.current = null;
            setCurrentTime(0);
            setDuration(0);
            setAudioFailed(false);
            setIsBuffering(true);
            crossfadeTriggeredRef.current = false;
          }}
          onTimeUpdate={() => {
            if (usePlayerStore.getState().playerMode !== "audio") return;
            const audio = audioRef.current;
            if (audio) {
              const currentT = audio.currentTime;
              setCurrentTime(currentT);
              usePlayerStore.getState().setCurrentTime(currentT);
              playbackTrackingRef.current.durationSeconds = currentT;

              if (currentSong?.id) {
                if (currentT >= 5 && !playbackTrackingRef.current.startedLogged) {
                  playbackTrackingRef.current.startedLogged = true;
                  recordPlayEvent({
                    songId: currentSong.id,
                    userId: userId || null,
                    sessionId: sessionIdRef.current,
                    eventType: "play_start",
                    playbackDurationSeconds: currentT,
                  }).catch(() => {});
                }

                if (currentT >= 30 && !playbackTrackingRef.current.progress30Logged) {
                  playbackTrackingRef.current.progress30Logged = true;
                  recordPlayEvent({
                    songId: currentSong.id,
                    userId: userId || null,
                    sessionId: sessionIdRef.current,
                    eventType: "progress_30s",
                    playbackDurationSeconds: currentT,
                  }).catch(() => {});
                }
              }
            }
          }}
          onLoadedMetadata={handleLoadedMetadata}
          onDurationChange={handleLoadedMetadata}
          onWaiting={() => setIsBuffering(true)}
          onStalled={() => setIsBuffering(true)}
          onPlaying={() => {
            isChangingTrackRef.current = false;
            setIsBuffering(false);
            setAudioFailed(false);
          }}
          onCanPlay={() => {
            setIsBuffering(false);
            setAudioFailed(false);
          }}
          onEnded={handleEnded}
          onPlay={() => {
            if (usePlayerStore.getState().playerMode !== "audio") return;
            isChangingTrackRef.current = false;
            setIsBuffering(false);
            setIsPlaying(true);
            notifyPlaybackTimelineUpdate();
          }}
          onPause={() => {
            if (isChangingTrackRef.current) return;
            if (usePlayerStore.getState().playerMode !== "audio") return;
            setIsPlaying(false);
            notifyPlaybackTimelineUpdate();
          }}
          onSeeked={() => notifyPlaybackTimelineUpdate()}
          onRateChange={() => notifyPlaybackTimelineUpdate()}
          onError={() => {
            const audio = audioRef.current;
            const diagnostic = diagnoseAudioError(
              audio?.error,
              currentSong ? { id: currentSong.id, title: currentSong.title, audioUrl: currentSong.audio } : undefined
            );
            logDiagnostic(diagnostic);
            setAudioFailed(true);
            setIsBuffering(false);
            setIsPlaying(false);
            toast.error(diagnostic.userFacingMessage, {
              description: diagnostic.actionSuggestion,
              action: diagnostic.recoverable
                ? {
                    label: "Retry",
                    onClick: () => {
                      if (audio) {
                        setAudioFailed(false);
                        setIsBuffering(true);
                        audio.load();
                        audio.play().catch(() => {});
                      }
                    },
                  }
                : undefined,
            });
          }}
        />

        {/* Dual-Deck Secondary Audio Element for Crossfade */}
        <audio
          ref={crossfadeAudioRef}
          id="tunex-deck-b"
          crossOrigin="anonymous"
          preload="none"
          aria-hidden="true"
          className="hidden"
        />

        {/* Fullscreen Player Interface */}
        <FullscreenPlayer
          audioRef={audioRef}
          videoRef={videoRef}
          onVideoNodeChange={handleVideoNodeChange}
          analyser={analyserNodeRef}
          currentTime={currentTime}
          duration={duration}
          videoTime={videoTime}
          videoDuration={videoDuration}
          isLiked={isLiked}
          onToggleLike={toggleLike}
          onSeek={handleSeek}
          isBuffering={isBuffering}
          hasError={audioFailed}
        />

        {/* Connected Modals */}
        <SonicCanvasModal />
        <PlaybackSettingsModal />

        {/* Up Next Queue Sheet (Unified Authoritative Queue) */}
        <Sheet open={showQueue} onOpenChange={setShowQueue}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-md p-0 border-l border-[#263451] bg-[#0B1020]/98 text-cyan-50 shadow-2xl backdrop-blur-3xl z-[110]"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Playback Queue</SheetTitle>
              <SheetDescription>Up next and playing session history</SheetDescription>
            </SheetHeader>
            <QueuePanel onClose={() => setShowQueue(false)} />
          </SheetContent>
        </Sheet>

        {/* Mini-Player Lyrics Panel */}
        {showLyrics && currentSong && isFeatureEnabled("lyrics") && !isFullScreen && (
          <LyricsPanel
            song={currentSong}
            currentTime={currentTime}
            isOpen={showLyrics}
            onClose={() => setShowLyrics(false)}
            onSeek={handleSeek}
            onOpenFullscreenStudio={() => {
              setShowLyrics(false);
              usePlayerStore.getState().setActiveFullscreenMode("lyrics");
              openFullScreen();
            }}
          />
        )}

        {/* ================================================================= */}
        {/* ADAPTIVE MINI-PLAYER / EXPANDED BOTTOM DOCK                       */}
        {/* ================================================================= */}
        {isMiniMode ? (
          <div
            className={cn(
              "fixed z-40 transition-all duration-300 ease-in-out right-4 bottom-20 md:bottom-6",
              "w-72 sm:w-80 rounded-2xl border border-[#263451] bg-[#0D1426]/95 p-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.8),0_0_20px_rgba(6,182,212,0.15)] backdrop-blur-2xl flex items-center justify-between gap-2.5"
            )}
          >
            <div
              className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
              onClick={() => currentSong && openFullScreen()}
            >
              <div className="relative size-10 shrink-0 overflow-hidden rounded-xl border border-[#263451] bg-[#17213B]">
                <PlayerArtwork song={currentSong} size={40} alt={currentSong?.title ?? "Mini Player"} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#F8FAFC]">{currentSong?.title ?? "TuneX"}</p>
                <p className="truncate text-[10px] text-[#8291AA]">{currentSong?.artist ?? "Select track"}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => void handleTogglePlay()}
                disabled={!currentSong}
                className="text-[#06B6D4] hover:bg-cyan-500/10"
              >
                {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={handleNext}
                disabled={!currentSong}
                className="text-[#B8C4D9] hover:text-white"
              >
                <SkipForward className="size-4 fill-current" />
              </Button>
              <ConnectDeviceButton className="size-7 rounded-lg" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setIsMiniMode(false)}
                    className="text-[#8291AA] hover:text-[#06B6D4]"
                    aria-label="Expand player to dock"
                  >
                    <Maximize2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Dock Player</TooltipContent>
              </Tooltip>
            </div>
          </div>
        ) : (
        <div
          className={cn(
            "fixed z-40 transition-[left,bottom] duration-300 ease-in-out right-0 left-0",
            Boolean(pathname?.startsWith("/playlists") || pathname?.startsWith("/create-playlist") || pathname?.startsWith("/playlist-studio"))
              ? "bottom-0 md:left-0"
              : "bottom-[calc(58px+env(safe-area-inset-bottom))] md:bottom-0 md:left-[var(--sidebar-width,16rem)]",
            "border-t border-[#263451] bg-[#111A32]/95",
            "shadow-[0_-15px_60px_rgba(0,0,0,0.7)] backdrop-blur-3xl"
          )}
        >
          {/* Subtle Cyber Glowing Top Accent Border */}
          <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#06B6D4]/50 to-transparent" />

          {/* --------------------------------------------------------------- */}
          {/* 1. DESKTOP DOCK (lg:grid)                                       */}
          {/* --------------------------------------------------------------- */}
          <div
            className="hidden lg:grid h-[84px] w-full items-center gap-4 px-4 xl:px-6"
            style={{ gridTemplateColumns: "1fr 1.6fr 1fr" }}
          >
            {/* Left: Song Info & Like */}
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentSong) openFullScreen();
                }}
                disabled={!currentSong}
                aria-label="Open fullscreen player"
                className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-[#263451] bg-[#17213B] shadow-[0_0_15px_rgba(99,102,241,0.2)] hover:scale-105 transition-transform"
              >
                <PlayerArtwork
                  song={currentSong}
                  size={48}
                  alt={currentSong?.title ?? "Now Playing"}
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {isPlaying && currentSong && (
                    <span className="relative flex size-2 shrink-0">
                      <span className="absolute inset-0 rounded-full bg-cyan-400 animate-ping" />
                      <span className="relative size-2 rounded-full bg-cyan-500" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => currentSong && openFullScreen()}
                    disabled={!currentSong}
                    className="min-w-0 text-left hover:underline"
                  >
                    <h3 className="truncate text-sm font-bold text-slate-100 hover:text-cyan-300 transition">
                      {currentSong?.title ?? "TuneX Music"}
                    </h3>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-violet-300/70 font-sans">
                  <p className="truncate">{currentSong?.artist ?? "Select a track to play"}</p>
                  {currentSong?.album && (
                    <>
                      <span className="text-cyan-500/40">•</span>
                      <p className="truncate text-[11px] text-violet-300/50">
                        {currentSong.album}
                      </p>
                    </>
                  )}
                  {currentSong && (
                    <Badge
                      variant="outline"
                      className={cn(
                        "ml-1 text-[9px] px-1.5 py-0 h-4 font-mono font-bold tracking-wider",
                        genuineAudioQuality.colorClass
                      )}
                    >
                      {genuineAudioQuality.badge}
                    </Badge>
                  )}
                  {isCrossfading && (
                    <Badge
                      variant="outline"
                      className="ml-1 text-[8px] px-1.5 py-0 h-4 border-cyan-400/50 bg-cyan-500/20 text-cyan-200 animate-pulse"
                    >
                      CROSSFADING
                    </Badge>
                  )}
                </div>
              </div>

              {currentSong && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => toggleLike(currentSong.id)}
                      className="text-violet-300/70 hover:text-rose-400"
                      aria-label={isLiked(currentSong.id) ? "Unlike" : "Like"}
                    >
                      <Heart
                        className={cn(
                          "size-4 transition-transform active:scale-125",
                          isLiked(currentSong.id) && "fill-rose-500 text-rose-500"
                        )}
                      />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {isLiked(currentSong.id) ? "In Liked Songs" : "Add to Liked Songs"}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            {/* Center: Playback Controls & Progress Bar */}
            <div className="flex flex-col items-center justify-center">
              {/* Primary Buttons */}
              <div className="flex items-center gap-3">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={handleToggleShuffle}
                      disabled={!currentSong}
                      aria-keyshortcuts="s"
                      className={cn(
                        "transition",
                        isShuffle
                          ? "text-cyan-300 bg-cyan-500/15 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                          : "text-violet-300/60 hover:text-cyan-200"
                      )}
                      aria-label={`Shuffle: ${isShuffle ? "On" : "Off"} (S)`}
                    >
                      <Shuffle className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Shuffle ({isShuffle ? "On" : "Off"})</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={handlePrevious}
                      disabled={!currentSong}
                      aria-keyshortcuts="p"
                      className="text-slate-200 hover:text-white hover:bg-cyan-500/10"
                      aria-label="Previous track (P)"
                    >
                      <SkipBack className="size-5 fill-current" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Previous (P)</TooltipContent>
                </Tooltip>

                {/* Hero Play/Pause Button */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => {
                        if (audioFailed && audioRef.current) {
                          setAudioFailed(false);
                          setIsBuffering(true);
                          audioRef.current.load();
                          void handleTogglePlay();
                          return;
                        }
                        void handleTogglePlay();
                      }}
                      disabled={!currentSong}
                      aria-keyshortcuts="Space"
                      className={cn(
                        "relative grid size-11 place-items-center rounded-full bg-gradient-to-br from-cyan-400 via-cyan-500 to-violet-600 text-slate-950 shadow-[0_0_25px_rgba(6,182,212,0.45)] hover:scale-106 active:scale-95 transition-all disabled:opacity-40",
                        audioFailed && "from-rose-400 via-rose-500 to-amber-500"
                      )}
                      aria-label={
                        audioFailed
                          ? "Retry playback"
                          : isPlaying
                            ? "Pause (Space)"
                            : "Play (Space)"
                      }
                    >
                      {isBuffering && isPlaying ? (
                        <Loader2 className="size-5 animate-spin" />
                      ) : audioFailed ? (
                        <RotateCcw className="size-5" />
                      ) : isPlaying ? (
                        <Pause className="size-5 fill-current" />
                      ) : (
                        <Play className="size-5 fill-current ml-0.5" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {audioFailed
                      ? "Playback error — Click to Retry"
                      : isBuffering && isPlaying
                        ? "Buffering..."
                        : isPlaying
                          ? "Pause (Space)"
                          : "Play (Space)"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={handleNext}
                      disabled={!currentSong}
                      aria-keyshortcuts="n"
                      className="text-slate-200 hover:text-white hover:bg-cyan-500/10"
                      aria-label="Next track (N)"
                    >
                      <SkipForward className="size-5 fill-current" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Next (N)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={handleCycleRepeatMode}
                      disabled={!currentSong}
                      aria-keyshortcuts="r"
                      className={cn(
                        "relative transition",
                        repeatMode !== "off"
                          ? "text-cyan-300 bg-cyan-500/15 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                          : "text-violet-300/60 hover:text-cyan-200"
                      )}
                      aria-label={`Repeat: ${repeatMode} (R)`}
                    >
                      <Repeat2 className="size-4" />
                      {repeatMode === "one" && (
                        <span className="absolute -bottom-1 -right-1 grid size-3.5 place-items-center rounded-full bg-violet-600 text-[8px] font-black text-white">
                          1
                        </span>
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    Repeat: {repeatMode.toUpperCase()}
                  </TooltipContent>
                </Tooltip>
              </div>

              {/* Seek Progress Bar */}
              <div className="mt-1.5 flex w-full max-w-md items-center gap-2">
                <span className="w-9 text-right font-mono text-[10px] text-violet-300/70 tabular-nums">
                  {formatTime(isControllingRemote ? remoteCurrentTime : currentTime)}
                </span>
                <div className="flex-1 py-1">
                  <Slider
                    value={[
                      Math.min(
                        isControllingRemote ? remoteCurrentTime : currentTime,
                        (isControllingRemote ? remoteDuration : duration) || 0
                      ),
                    ]}
                    min={0}
                    max={(isControllingRemote ? remoteDuration : duration) > 0 ? (isControllingRemote ? remoteDuration : duration) : 0.1}
                    step={0.1}
                    disabled={!currentSong || (isControllingRemote ? remoteDuration : duration) === 0}
                    onValueChange={(val) => handleSeek(val[0] ?? 0)}
                    aria-label="Seek track position"
                    className="cursor-pointer"
                  />
                </div>
                <span className="w-9 font-mono text-[10px] text-violet-300/70 tabular-nums">
                  {formatDuration(isControllingRemote ? remoteDuration : duration)}
                </span>
              </div>
            </div>

            {/* Right: Quick Tools, Volume & Options */}
            <div className="flex min-w-0 items-center justify-end gap-2">
              {/* Video Mode Toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => {
                      if (!currentSong || !hasVideoForCurrent) return;
                      usePlayerStore.getState().setActiveFullscreenMode("video");
                      usePlayerStore
                        .getState()
                        .setPlayerMode(!currentVideoInfo.isYouTube ? "video" : "audio");
                      openFullScreen();
                    }}
                    disabled={!currentSong || !hasVideoForCurrent}
                    className={cn(
                      "relative transition disabled:opacity-35",
                      isFullScreen && activeFullscreenMode === "video"
                        ? "text-cyan-300 bg-cyan-500/20 border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                        : "text-violet-300/70 hover:text-cyan-300"
                    )}
                    aria-label={hasVideoForCurrent ? "Open Video Mode" : "No video available"}
                  >
                    <Film className="size-4" />
                    {hasVideoForCurrent && (
                      <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.9)]" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {hasVideoForCurrent ? "Video Mode" : "No video available for this track"}
                </TooltipContent>
              </Tooltip>

              {/* Lyrics Toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => toggleLyrics()}
                    disabled={!currentSong}
                    aria-keyshortcuts="l"
                    className={cn(
                      "transition",
                      showLyrics
                        ? "text-cyan-300 bg-cyan-500/20 border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                        : "text-violet-300/70 hover:text-white"
                    )}
                    aria-label="Toggle Lyrics (L)"
                  >
                    <Mic2 className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Lyrics (L)</TooltipContent>
              </Tooltip>

              {/* Up Next Queue Toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setShowQueue((v) => !v)}
                    aria-keyshortcuts="q"
                    className={cn(
                      "relative transition",
                      showQueue
                        ? "text-cyan-300 bg-cyan-500/20 border border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                        : "text-violet-300/70 hover:text-white"
                    )}
                    aria-label="Up Next Queue (Q)"
                  >
                    <ListMusic className="size-4" />
                    {songs.length > 0 && (
                      <span className="absolute -top-1 -right-1 grid size-3.5 place-items-center rounded-full bg-cyan-500 text-[8px] font-bold text-black">
                        {songs.length}
                      </span>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Up Next Queue (Q)</TooltipContent>
              </Tooltip>

              {/* Connected Device Controls */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <ConnectDeviceButton
                      className="size-8 rounded-xl"
                      showLabel={Boolean(isControllingRemote && remoteDeviceName)}
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {isControllingRemote && remoteDeviceName
                    ? `Playing on ${remoteDeviceName}`
                    : "Connect to Device"}
                </TooltipContent>
              </Tooltip>

              {/* Live Reactive Audio Visualizer (Desktop 2xl+) */}
              <div className="hidden 2xl:block shrink-0">
                <AudioVisualizer barCount={10} height={28} className="w-16 h-7 px-1 py-0.5 bg-[#0D1426]/60 border-[#263451]" />
              </div>

              {/* Volume Slider Stage */}
              <div className="flex items-center gap-1.5 pl-1 pr-1 py-1 rounded-xl bg-black/30 border border-cyan-500/15">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-keyshortcuts="m"
                      className="grid size-7 place-items-center rounded-lg text-violet-200/80 hover:bg-cyan-500/15 hover:text-white transition"
                      aria-label={isMuted || volume === 0 ? "Unmute (M)" : "Mute (M)"}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="size-3.5 text-rose-400" />
                      ) : volume < 45 ? (
                        <Volume1 className="size-3.5 text-cyan-300" />
                      ) : (
                        <Volume2 className="size-3.5 text-cyan-400" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {isMuted || volume === 0 ? "Unmute (M)" : `Mute (M) · ${volume}%`}
                  </TooltipContent>
                </Tooltip>

                <div className="w-16 xl:w-20">
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(val) => handleVolumeChange(val[0] ?? 0)}
                    aria-label="Volume slider"
                    className="cursor-pointer"
                  />
                </div>
                <span className="w-6 text-right font-mono text-[9px] text-cyan-300/60 tabular-nums">
                  {isMuted ? 0 : volume}%
                </span>
              </div>

              {/* Audio Lab Equalizer */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => usePlayerStore.getState().openAudioLab()}
                    className="text-cyan-300 hover:bg-cyan-500/15 hover:text-cyan-100"
                    aria-label="Audio Lab Equalizer"
                  >
                    <SlidersHorizontal className="size-4 text-cyan-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">10-Band Audio Lab EQ</TooltipContent>
              </Tooltip>

              {/* Playback Settings Modal */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => usePlayerStore.getState().setIsPlaybackSettingsOpen(true)}
                    className="text-violet-300/70 hover:text-white"
                    aria-label="Playback Settings"
                  >
                    <Sliders className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Playback & Transitions</TooltipContent>
              </Tooltip>

              {/* Sleep Timer */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <SleepTimer variant="icon" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top">Sleep Timer</TooltipContent>
              </Tooltip>

              {/* Mini Player Toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setIsMiniMode(true)}
                    disabled={!currentSong}
                    className="text-violet-300/70 hover:text-[#06B6D4]"
                    aria-label="Switch to Mini Player"
                  >
                    <Minimize2 className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Mini Player</TooltipContent>
              </Tooltip>

              {/* Fullscreen Button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={openFullScreen}
                    disabled={!currentSong}
                    aria-keyshortcuts="f"
                    className="text-violet-300/70 hover:text-white"
                    aria-label="Open Fullscreen (F)"
                  >
                    <Maximize2 className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Fullscreen (F)</TooltipContent>
              </Tooltip>

              {/* More Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-violet-300/70 hover:text-white"
                    aria-label="More actions"
                  >
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-[#070114]/95 border-cyan-500/25 text-slate-100 backdrop-blur-2xl w-52">
                  <DropdownMenuLabel className="text-xs text-cyan-300/70">Song Options</DropdownMenuLabel>
                  {currentSong && (
                    <>
                      <DropdownMenuItem onClick={() => { usePlayerStore.getState().addToQueue(currentSong, { isManual: true }); toast.success("Added to queue"); }}>
                        <ListMusic className="size-3.5 mr-2 text-cyan-400" />
                        Add to Queue
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { addToQueueNext(currentSong); toast.success("Added to play next"); }}>
                        <SkipForward className="size-3.5 mr-2 text-cyan-400" />
                        Play Next
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { usePlayerStore.getState().startTuneXFlow(currentSong, { startPlayback: false }); toast.success(`Started radio from ${currentSong.title}`); }}>
                        <Radio className="size-3.5 mr-2 text-cyan-400" />
                        Start Song Radio
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setShowShareModal(true)}>
                        <Share2 className="size-3.5 mr-2 text-purple-400" />
                        Share Song
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void handleDownload()} disabled={downloadStatus.status === "downloading"}>
                        <Download className="size-3.5 mr-2 text-emerald-400" />
                        {downloadStatus.status === "downloading" ? "Downloading..." : "Download"}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => usePlayerStore.getState().openSongCredits(currentSong)}>
                        <Info className="size-3.5 mr-2 text-cyan-400" />
                        Song Credits & Contributors
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator className="bg-cyan-500/15" />
                  <DropdownMenuItem onClick={() => useConnectStore.getState().openModal()}>
                    <Cast className="size-3.5 mr-2 text-blue-400" />
                    Connect to Device
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => usePlayerStore.getState().setIsPlaybackSettingsOpen(true)}>
                    <Sliders className="size-3.5 mr-2 text-cyan-400" />
                    Sleep Timer & Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => usePlayerStore.getState().openSonicCanvas()}>
                    <Waves className="size-3.5 mr-2 text-cyan-400" />
                    Sonic Canvas Visualizer
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => usePlayerStore.getState().setIsKeyboardShortcutsOpen(true)}>
                    <Keyboard className="size-3.5 mr-2 text-amber-400" />
                    Keyboard Shortcuts
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* 2. TABLET DOCK (md:grid lg:hidden)                              */}
          {/* --------------------------------------------------------------- */}
          <div
            className="hidden md:grid lg:hidden h-[84px] w-full items-center gap-3 px-3"
            style={{ gridTemplateColumns: "1fr 1.6fr 1fr" }}
          >
            {/* Left */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => currentSong && openFullScreen()}
                disabled={!currentSong}
                className="relative size-10 shrink-0 overflow-hidden rounded-xl border border-cyan-500/25 bg-[#080216]"
              >
                <PlayerArtwork song={currentSong} size={40} alt={currentSong?.title ?? "Now Playing"} />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-100">{currentSong?.title ?? "TuneX"}</p>
                <p className="truncate text-[10px] text-violet-300/60">{currentSong?.artist ?? "Select track"}</p>
              </div>
            </div>

            {/* Center */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon-xs" onClick={handleToggleShuffle} disabled={!currentSong} className={isShuffle ? "text-cyan-300" : "text-violet-300/60"}>
                  <Shuffle className="size-3.5" />
                </Button>
                <Button variant="ghost" size="icon-xs" onClick={handlePrevious} disabled={!currentSong} className="text-slate-200">
                  <SkipBack className="size-4 fill-current" />
                </Button>
                <button
                  type="button"
                  onClick={() => void handleTogglePlay()}
                  disabled={!currentSong}
                  className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-600 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                >
                  {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
                </button>
                <Button variant="ghost" size="icon-xs" onClick={handleNext} disabled={!currentSong} className="text-slate-200">
                  <SkipForward className="size-4 fill-current" />
                </Button>
                <Button variant="ghost" size="icon-xs" onClick={handleCycleRepeatMode} disabled={!currentSong} className={repeatMode !== "off" ? "text-cyan-300" : "text-violet-300/60"}>
                  <Repeat2 className="size-3.5" />
                </Button>
              </div>

              <div className="mt-1 flex w-full max-w-xs items-center gap-1.5">
                <span className="text-[9px] font-mono text-violet-300/70">{formatTime(isControllingRemote ? remoteCurrentTime : currentTime)}</span>
                <Slider
                  value={[Math.min(isControllingRemote ? remoteCurrentTime : currentTime, (isControllingRemote ? remoteDuration : duration) || 0)]}
                  min={0}
                  max={(isControllingRemote ? remoteDuration : duration) > 0 ? (isControllingRemote ? remoteDuration : duration) : 0.1}
                  step={0.1}
                  disabled={!currentSong || (isControllingRemote ? remoteDuration : duration) === 0}
                  onValueChange={(val) => handleSeek(val[0] ?? 0)}
                  className="cursor-pointer"
                />
                <span className="text-[9px] font-mono text-violet-300/70">{formatDuration(isControllingRemote ? remoteDuration : duration)}</span>
              </div>
            </div>

            {/* Right */}
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  if (!currentSong || !hasVideoForCurrent) return;
                  usePlayerStore.getState().setActiveFullscreenMode("video");
                  usePlayerStore
                    .getState()
                    .setPlayerMode(!currentVideoInfo.isYouTube ? "video" : "audio");
                  openFullScreen();
                }}
                disabled={!currentSong || !hasVideoForCurrent}
                className={cn(
                  "disabled:opacity-35",
                  isFullScreen && activeFullscreenMode === "video"
                    ? "text-cyan-300"
                    : "text-violet-300/70"
                )}
                aria-label={hasVideoForCurrent ? "Open Video Mode" : "No video available"}
              >
                <Film className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon-xs" onClick={() => toggleLyrics()} className={showLyrics ? "text-cyan-300" : "text-violet-300/70"}>
                <Mic2 className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon-xs" onClick={() => setShowQueue((v) => !v)} className="text-violet-300/70">
                <ListMusic className="size-3.5" />
              </Button>

              {/* Volume Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon-xs" className="text-violet-300/70">
                    {isMuted || volume === 0 ? <VolumeX className="size-3.5 text-rose-400" /> : <Volume2 className="size-3.5 text-cyan-400" />}
                  </Button>
                </PopoverTrigger>
                <PopoverContent side="top" className="w-48 p-3 bg-[#111A32]/95 border-cyan-500/30 text-cyan-50">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span>Volume</span>
                    <span className="font-mono text-cyan-300">{isMuted ? 0 : volume}%</span>
                  </div>
                  <Slider value={[isMuted ? 0 : volume]} min={0} max={100} step={1} onValueChange={(v) => handleVolumeChange(v[0] ?? 0)} />
                </PopoverContent>
              </Popover>

              <SleepTimer variant="icon" />

              <ConnectDeviceButton className="size-7 rounded-lg" />

              <Button variant="ghost" size="icon-xs" onClick={openFullScreen} className="text-violet-300/70">
                <Maximize2 className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* 3. MOBILE DOCK (md:hidden)                                      */}
          {/* --------------------------------------------------------------- */}
          <div
            className="md:hidden flex flex-col px-3 pt-2 pb-1 transition-transform"
            style={{ transform: `translateX(${swipeOffset}px)` }}
            onTouchStart={(e) => {
              const touch = e.touches[0];
              if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
            }}
            onTouchMove={(e) => {
              if (!touchStartRef.current) return;
              const currentX = e.touches[0]?.clientX ?? 0;
              const deltaX = currentX - touchStartRef.current.x;
              if (Math.abs(deltaX) > 10) setSwipeOffset(deltaX * 0.4);
            }}
            onTouchEnd={() => {
              if (touchStartRef.current) {
                if (swipeOffset < -60) handleNext();
                else if (swipeOffset > 60) handlePrevious();
              }
              setSwipeOffset(0);
              touchStartRef.current = null;
            }}
          >
            {/* Row 1: Artwork + Title + Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => currentSong && openFullScreen()}
                className="relative size-10 shrink-0 overflow-hidden rounded-xl border border-cyan-500/25 bg-[#111A32]"
              >
                <PlayerArtwork song={currentSong} size={40} alt={currentSong?.title ?? "Now Playing"} />
              </button>

              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => currentSong && openFullScreen()}
              >
                <p className="truncate text-xs font-bold text-slate-100">{currentSong?.title ?? "TuneX Music"}</p>
                <p className="truncate text-[10px] text-violet-300/60">{currentSong?.artist ?? "Tap to open"}</p>
              </div>

              {currentSong && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => toggleLike(currentSong.id)}
                  className="text-violet-300/70"
                >
                  <Heart className={cn("size-4", isLiked(currentSong.id) && "fill-rose-500 text-rose-500")} />
                </Button>
              )}

              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                disabled={!currentSong}
                className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-600 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)]"
              >
                {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
              </button>

              <Button
                variant="ghost"
                size="icon-xs"
                onClick={handleNext}
                disabled={!currentSong}
                className="text-slate-200"
              >
                <SkipForward className="size-4 fill-current" />
              </Button>
            </div>

            {/* Row 2: Seeking Progress Bar */}
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-violet-300/70 tabular-nums">{formatTime(isControllingRemote ? remoteCurrentTime : currentTime)}</span>
              <Slider
                value={[Math.min(isControllingRemote ? remoteCurrentTime : currentTime, (isControllingRemote ? remoteDuration : duration) || 0)]}
                min={0}
                max={(isControllingRemote ? remoteDuration : duration) > 0 ? (isControllingRemote ? remoteDuration : duration) : 0.1}
                step={0.1}
                disabled={!currentSong || (isControllingRemote ? remoteDuration : duration) === 0}
                onValueChange={(val) => handleSeek(val[0] ?? 0)}
                className="cursor-pointer"
              />
              <span className="text-[9px] font-mono text-violet-300/70 tabular-nums">{formatDuration(isControllingRemote ? remoteDuration : duration)}</span>
            </div>

            {/* Row 3: Quick Action Bar */}
            <div className="mt-1 flex items-center justify-around border-t border-cyan-500/10 pt-1">
              <button
                type="button"
                onClick={() => setShowQueue(true)}
                className="flex items-center gap-1 text-[11px] font-medium text-cyan-200/70 hover:text-white"
              >
                <ListMusic className="size-3.5" />
                <span>Queue</span>
                {songs.length > 0 && <span className="text-[9px] text-cyan-400">({songs.length})</span>}
              </button>

              <button
                type="button"
                disabled={!currentSong || !hasVideoForCurrent}
                onClick={() => {
                  if (!currentSong || !hasVideoForCurrent) return;
                  usePlayerStore.getState().setActiveFullscreenMode("video");
                  usePlayerStore
                    .getState()
                    .setPlayerMode(!currentVideoInfo.isYouTube ? "video" : "audio");
                  openFullScreen();
                }}
                className={cn(
                  "flex items-center gap-1 text-[11px] font-medium disabled:opacity-35",
                  isFullScreen && activeFullscreenMode === "video"
                    ? "text-cyan-300"
                    : "text-cyan-200/70 hover:text-white"
                )}
              >
                <Film className="size-3.5" />
                <span>Video</span>
              </button>

              <button
                type="button"
                onClick={() => toggleLyrics()}
                className={cn(
                  "flex items-center gap-1 text-[11px] font-medium",
                  showLyrics ? "text-cyan-300" : "text-cyan-200/70 hover:text-white"
                )}
              >
                <Mic2 className="size-3.5" />
                <span>Lyrics</span>
              </button>

              <ConnectDeviceButton
                className="px-2 py-0.5 rounded-lg"
                iconClassName="size-3.5"
                showLabel
              />

              <button
                type="button"
                onClick={() => usePlayerStore.getState().setIsPlaybackSettingsOpen(true)}
                className="flex items-center gap-1 text-[11px] font-medium text-cyan-200/70 hover:text-white"
              >
                <Sliders className="size-3.5" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={openFullScreen}
                className="flex items-center gap-1 text-[11px] font-medium text-cyan-200/70 hover:text-white"
              >
                <Maximize2 className="size-3.5" />
                <span>Expand</span>
              </button>
            </div>
          </div>
        </div>
        )}

        {/* Share Modal */}
        {currentSong && (
          <ShareModal
            isOpen={showShareModal}
            onClose={() => setShowShareModal(false)}
            type="song"
            id={currentSong.id}
            title={currentSong.title}
            subtitle={currentSong.artist}
            imageUrl={currentSong.image}
          />
        )}
      </>
    </TooltipProvider>
  );
}

function PlayerArtwork({
  song,
  size = 48,
  alt,
  className,
}: {
  song: Song | null | undefined;
  size?: number;
  alt: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = song?.image || "";
  const hasError = !song || !src || failedSrc === src;

  if (hasError) {
    return (
      <div className={cn("grid h-full w-full place-items-center bg-[#17152e] text-cyan-400/60", className)}>
        <Music2 className="size-5" />
      </div>
    );
  }

  return (
    <SafeImage
      src={src}
      alt={alt}
      fill
      sizes={`${size}px`}
      className="object-cover"
      onError={() => setFailedSrc(src)}
    />
  );
}
