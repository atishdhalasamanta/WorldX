"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { usePlayerStore, type Song } from "@/lib/playerStore";
import { getRegisteredMediaElements } from "@/lib/playback/timeline";
import * as audioEngine from "@/lib/audioEngine";
import { castSenderManager, getConfiguredCastReceiverAppId } from "@/lib/connect/castSender";
import { attachAirPlayListeners, openAirPlayPicker } from "@/lib/connect/airplay";
import {
  apiAuthorizeCastPlayback,
  apiDisconnectSession,
  apiFetchDevices,
  apiRegisterBrowserDevice,
  apiRevokeDevice,
  apiSendConnectCommand,
  apiTransferToDevice,
  getOrCreateClientDeviceId,
  useConnectStore,
} from "@/lib/connect/connectStore";
import type { ConnectCommandPayload, ConnectTransferStatePayload } from "@/lib/connect/types";

interface ConnectControlsContextValue {
  refreshDevices: () => Promise<void>;
  transferToDevice: (targetDeviceId: string) => Promise<void>;
  transferToThisDevice: () => Promise<void>;
  sendCommand: (payload: ConnectCommandPayload) => Promise<void>;
  connectGoogleCast: () => Promise<void>;
  disconnectRemote: () => Promise<void>;
  revokeDevice: (deviceId: string) => Promise<void>;
  openAirPlay: () => void;
}

const ConnectControlsContext = createContext<ConnectControlsContextValue | null>(null);

export function useConnectControls(): ConnectControlsContextValue {
  const ctx = useContext(ConnectControlsContext);
  if (!ctx) {
    throw new Error("useConnectControls must be used within ConnectProvider");
  }
  return ctx;
}

export function useOptionalConnectControls(): ConnectControlsContextValue | null {
  return useContext(ConnectControlsContext);
}

function detectBrowserDescriptor() {
  if (typeof navigator === "undefined") {
    return { deviceName: "TuneX Web", deviceType: "desktop" as const, platform: "Web", browser: "Browser" };
  }
  const ua = navigator.userAgent || "";
  const isMobile = /iPhone|Android.*Mobile|Windows Phone/i.test(ua);
  const isTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua);
  const deviceType = isMobile ? ("mobile" as const) : isTablet ? ("tablet" as const) : ("desktop" as const);
  const platform = /Windows/i.test(ua)
    ? "Windows"
    : /Macintosh/i.test(ua)
      ? "macOS"
      : /iPhone|iPad/i.test(ua)
        ? "iOS"
        : /Android/i.test(ua)
          ? "Android"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Web";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
      ? "Chrome"
      : /Safari/i.test(ua)
        ? "Safari"
        : /Firefox/i.test(ua)
          ? "Firefox"
          : "Browser";

  const label = isMobile ? `Mobile (${platform})` : isTablet ? `Tablet (${platform})` : `${platform} · ${browser}`;
  return { deviceName: label, deviceType, platform, browser };
}

function captureLocalTransferState(): ConnectTransferStatePayload {
  const player = usePlayerStore.getState();
  const media = getRegisteredMediaElements();
  const activeEl = player.playerMode === "video" ? media.videoEl : media.audioEl;
  const livePos =
    activeEl && Number.isFinite(activeEl.currentTime) && activeEl.currentTime > 0
      ? activeEl.currentTime
      : player.currentTime || 0;

  return {
    currentSongId: player.currentSong?.id ?? null,
    queueSongIds: player.songs.map((s) => s.id),
    playbackPosition: livePos,
    isPlaying: player.isPlaying,
    volume: player.volume,
    isMuted: player.isMuted,
    isShuffle: player.isShuffle,
    repeatMode: player.repeatMode,
    playbackMode: player.playerMode,
  };
}

function pauseLocalMediaImmediately() {
  try {
    audioEngine.pause();
  } catch {}
  const { audioEl, videoEl } = getRegisteredMediaElements();
  try {
    audioEl?.pause();
  } catch {}
  try {
    videoEl?.pause();
  } catch {}
}

export function ConnectProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const clientDeviceIdRef = useRef<string | null>(null);
  const lastRemoteSongIdRef = useRef<string | null>(null);

  const isControllingRemote = useConnectStore((s) => s.isControllingRemote);
  const remoteReceiverKind = useConnectStore((s) => s.remoteReceiverKind);

  const refreshDevices = useCallback(async () => {
    if (!isSignedIn) return;
    const clientDeviceId = clientDeviceIdRef.current || getOrCreateClientDeviceId();
    clientDeviceIdRef.current = clientDeviceId;
    useConnectStore.getState().setLoadingDevices(true);
    try {
      const data = await apiFetchDevices(clientDeviceId);
      const store = useConnectStore.getState();
      store.setDevices(data.devices);
      store.setActiveSession(data.activeSession);
      const me = data.devices.find((d) => d.isCurrentBrowser);
      if (me) store.setCurrentBrowserDeviceId(me.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to refresh devices.";
      useConnectStore.getState().setConnectionError(message);
    } finally {
      useConnectStore.getState().setLoadingDevices(false);
    }
  }, [isSignedIn]);

  // Register current browser device and initialize Cast SDK once authenticated
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    const clientDeviceId = getOrCreateClientDeviceId();
    clientDeviceIdRef.current = clientDeviceId;

    const desc = detectBrowserDescriptor();
    void apiRegisterBrowserDevice({
      deviceName: desc.deviceName,
      deviceType: desc.deviceType,
      clientDeviceId,
      platform: desc.platform,
      browser: desc.browser,
    }).then((device) => {
      if (cancelled || !device) return;
      useConnectStore.getState().setCurrentBrowserDeviceId(device.id);
      void refreshDevices();
    });

    if (getConfiguredCastReceiverAppId()) {
      void castSenderManager.ensureInitialized();
    }

    const unsubCastState = castSenderManager.subscribeState((castState) => {
      useConnectStore.getState().setCastState(castState);
    });

    const unsubCastPlayer = castSenderManager.subscribePlayer((snap) => {
      const store = useConnectStore.getState();
      store.setCastMediaSnapshot({
        position: snap.currentTime,
        duration: snap.duration,
        isPlaying: !snap.isPaused && snap.playerState !== "IDLE",
        volume: Math.round(snap.volumeLevel * 100),
        isMuted: snap.isMuted,
      });
      if (store.remoteReceiverKind === "google_cast" && snap.isConnected) {
        pauseLocalMediaImmediately();
        const player = usePlayerStore.getState();
        player.setCurrentTime(snap.currentTime);
        if (snap.duration > 0) player.setDuration(snap.duration);
        player.setIsPlaying(!snap.isPaused && snap.playerState === "PLAYING");
      }
    });

    const unsubCastMessages = castSenderManager.subscribeMessages((msg) => {
      if (msg.type === "TUNEX_MEDIA_ENDED") {
        // Advance queue cleanly on sender & reload next track onto Cast receiver
        usePlayerStore.getState().playNext();
      }
    });

    return () => {
      cancelled = true;
      unsubCastState();
      unsubCastPlayer();
      unsubCastMessages();
    };
  }, [isLoaded, isSignedIn, refreshDevices]);

  // Attach AirPlay capability listeners to active audio/video element
  const currentSongId = usePlayerStore((s) => s.currentSong?.id ?? null);
  const playerMode = usePlayerStore((s) => s.playerMode);
  useEffect(() => {
    const { audioEl, videoEl } = getRegisteredMediaElements();
    const targetEl = playerMode === "video" && videoEl ? videoEl : audioEl;
    return attachAirPlayListeners(targetEl, (airplayState) => {
      useConnectStore.getState().setAirPlayState(airplayState);
    });
  }, [currentSongId, playerMode]);

  // Poll active Connect playback session while modal is open or controlling a remote Web Receiver
  const isModalOpen = useConnectStore((s) => s.isModalOpen);
  useEffect(() => {
    if (!isSignedIn) return;
    if (!isModalOpen && !isControllingRemote) return;

    const intervalMs = isControllingRemote ? 2000 : 4000;
    const timer = window.setInterval(() => {
      void refreshDevices();
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isSignedIn, isModalOpen, isControllingRemote, refreshDevices]);

  // Keep local player display synced with remote Web Receiver session without playing audio locally
  const activeSession = useConnectStore((s) => s.activeSession);
  useEffect(() => {
    if (!isControllingRemote || remoteReceiverKind !== "web_receiver" || !activeSession) return;
    pauseLocalMediaImmediately();

    const player = usePlayerStore.getState();
    player.setCurrentTime(activeSession.playbackPosition);
    if (activeSession.currentSong?.duration) {
      player.setDuration(activeSession.currentSong.duration);
    }
    player.setIsPlaying(activeSession.isPlaying);
    player.setIsShuffle(activeSession.isShuffle);
    player.setRepeatMode(activeSession.repeatMode);
    player.setVolume(activeSession.volume);
    player.setIsMuted(activeSession.isMuted);

    if (
      activeSession.currentSong &&
      player.currentSong?.id !== activeSession.currentSong.id
    ) {
      const songDto = activeSession.currentSong;
      const mappedSong: Song = {
        id: songDto.id,
        title: songDto.title,
        artist: songDto.artist,
        album: songDto.album ?? undefined,
        image: songDto.image,
        audio: player.currentSong?.audio || "",
        duration: songDto.duration ?? undefined,
        lyrics: songDto.lyrics ?? undefined,
        lyricsType: songDto.lyricsType ?? undefined,
        hasLyrics: songDto.hasLyrics,
        romanizedLyrics: songDto.romanizedLyrics ?? undefined,
        hasVideo: songDto.hasVideo,
        videoUrl: songDto.videoUrl ?? undefined,
      };
      player.setCurrentSong(mappedSong);
    }
  }, [isControllingRemote, remoteReceiverKind, activeSession]);

  // Whenever currentSong changes while Google Cast is connected, load the new track on Cast
  const playerSong = usePlayerStore((s) => s.currentSong);
  useEffect(() => {
    if (remoteReceiverKind !== "google_cast" || !playerSong) return;
    if (lastRemoteSongIdRef.current === playerSong.id) return;
    lastRemoteSongIdRef.current = playerSong.id;

    const player = usePlayerStore.getState();
    const session = castSenderManager.getSession();
    if (!session) return;

    void apiAuthorizeCastPlayback({
      castSessionId: session.getSessionId(),
      deviceName: session.getCastDevice()?.friendlyName || "Google Cast",
      currentSongId: playerSong.id,
      queueSongIds: player.songs.map((s) => s.id),
      playbackPosition: player.currentTime || 0,
      isPlaying: true,
      volume: player.volume,
      isMuted: player.isMuted,
      isShuffle: player.isShuffle,
      repeatMode: player.repeatMode,
      playbackMode: player.playerMode,
    })
      .then((res) => {
        if (!res) return;
        useConnectStore.getState().setActiveSession(res.session);
        return castSenderManager.loadTrack(res.song, {
          currentTime: res.session.playbackPosition,
          autoplay: true,
          queue: res.session.queueSongs,
          isShuffle: res.session.isShuffle,
          repeatMode: res.session.repeatMode,
        });
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : "Failed to load track on Cast device.";
        useConnectStore.getState().setConnectionError(message);
      });
  }, [remoteReceiverKind, playerSong]);

  const transferToDevice = useCallback(
    async (targetDeviceId: string) => {
      const store = useConnectStore.getState();
      store.setConnectingDeviceId(targetDeviceId);
      store.setConnectionError(null);
      try {
        // If Google Cast was active, close Cast before switching to another receiver
        if (store.castState.connected) {
          castSenderManager.endSession(true);
        }

        const transferState =
          store.isControllingRemote && store.activeSession
            ? {
                currentSongId: store.activeSession.currentSongId,
                queueSongIds: store.activeSession.queueSongIds,
                playbackPosition: store.activeSession.playbackPosition,
                isPlaying: store.activeSession.isPlaying,
                volume: store.activeSession.volume,
                isMuted: store.activeSession.isMuted,
                isShuffle: store.activeSession.isShuffle,
                repeatMode: store.activeSession.repeatMode,
                playbackMode: store.activeSession.playbackMode,
              }
            : captureLocalTransferState();

        pauseLocalMediaImmediately();
        const session = await apiTransferToDevice({
          targetDeviceId,
          controllerDeviceId: store.currentBrowserDeviceId,
          transferState,
        });
        store.setActiveSession(session);
        await refreshDevices();
        toast.success(`Playing on ${session?.activeDevice?.deviceName || "selected device"}`);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to transfer playback.";
        store.setConnectionError(message);
        toast.error(message);
      } finally {
        useConnectStore.getState().setConnectingDeviceId(null);
      }
    },
    [refreshDevices]
  );

  const transferToThisDevice = useCallback(async () => {
    const store = useConnectStore.getState();
    const session = store.activeSession;
    const browserDeviceId = store.currentBrowserDeviceId;
    store.setConnectionError(null);

    try {
      const resumePos =
        store.remoteReceiverKind === "google_cast"
          ? store.castPlaybackPosition
          : session?.playbackPosition ?? usePlayerStore.getState().currentTime ?? 0;
      const resumeSongId = session?.currentSongId ?? usePlayerStore.getState().currentSong?.id ?? null;
      const resumePlaying =
        store.remoteReceiverKind === "google_cast"
          ? store.castIsPlaying
          : Boolean(session?.isPlaying);

      if (store.castState.connected) {
        castSenderManager.endSession(true);
      }

      if (browserDeviceId) {
        await apiTransferToDevice({
          targetDeviceId: browserDeviceId,
          controllerDeviceId: browserDeviceId,
          transferState: {
            currentSongId: resumeSongId,
            queueSongIds: session?.queueSongIds ?? usePlayerStore.getState().songs.map((s) => s.id),
            playbackPosition: resumePos,
            isPlaying: resumePlaying,
            volume: session?.volume ?? usePlayerStore.getState().volume,
            isMuted: session?.isMuted ?? usePlayerStore.getState().isMuted,
            isShuffle: session?.isShuffle ?? usePlayerStore.getState().isShuffle,
            repeatMode: session?.repeatMode ?? usePlayerStore.getState().repeatMode,
            playbackMode: session?.playbackMode ?? usePlayerStore.getState().playerMode,
          },
        }).catch(() => {});
      } else {
        await apiDisconnectSession().catch(() => {});
      }

      store.setActiveSession(null);

      // Hydrate local player state and seek to exact transferred position without restarting
      if (resumeSongId) {
        const authRes = await fetch("/api/playback/authorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            songId: resumeSongId,
            collectionIds: session?.queueSongIds?.length ? session.queueSongIds : undefined,
          }),
        });
        if (authRes.ok) {
          const authJson = (await authRes.json()) as {
            success: boolean;
            data?: { song: Song; collection: Song[] };
          };
          if (authJson.success && authJson.data) {
            const player = usePlayerStore.getState();
            const collection = authJson.data.collection.length
              ? authJson.data.collection
              : [authJson.data.song];
            const startIdx = Math.max(
              0,
              collection.findIndex((s) => s.id === authJson.data!.song.id)
            );
            player.playCollection(collection, startIdx);
            player.setIsShuffle(session?.isShuffle ?? player.isShuffle);
            player.setRepeatMode(session?.repeatMode ?? player.repeatMode);
            player.setIsPlaying(resumePlaying);

            window.setTimeout(() => {
              const { audioEl } = getRegisteredMediaElements();
              if (audioEl && resumePos > 0) {
                const applySeek = () => {
                  try {
                    audioEl.currentTime = resumePos;
                  } catch {}
                  usePlayerStore.getState().setCurrentTime(resumePos);
                };
                if (audioEl.readyState >= 1) applySeek();
                else audioEl.addEventListener("loadedmetadata", applySeek, { once: true });
              }
            }, 60);
          }
        }
      }

      await refreshDevices();
      toast.success("Playback transferred to this device");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not transfer playback to this device.";
      store.setConnectionError(message);
      toast.error(message);
    }
  }, [refreshDevices]);

  const sendCommand = useCallback(async (payload: ConnectCommandPayload) => {
    const store = useConnectStore.getState();

    if (store.remoteReceiverKind === "google_cast") {
      switch (payload.command) {
        case "play":
        case "pause":
        case "toggle":
          castSenderManager.togglePlayPause();
          break;
        case "seek":
          if (typeof payload.position === "number") castSenderManager.seek(payload.position);
          break;
        case "volume":
          if (typeof payload.volume === "number") castSenderManager.setVolume(payload.volume);
          break;
        case "mute":
          castSenderManager.toggleMute();
          break;
        case "next":
          usePlayerStore.getState().playNext();
          break;
        case "previous":
          usePlayerStore.getState().playPrevious();
          break;
        case "shuffle":
          usePlayerStore.getState().toggleShuffle();
          break;
        case "repeat":
          usePlayerStore.getState().cycleRepeatMode();
          break;
      }
      return;
    }

    try {
      const session = await apiSendConnectCommand(payload);
      if (session) {
        useConnectStore.getState().setActiveSession(session);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Remote command failed.";
      useConnectStore.getState().setConnectionError(message);
      toast.error(message);
    }
  }, []);

  const connectGoogleCast = useCallback(async () => {
    const store = useConnectStore.getState();
    store.setConnectionError(null);

    if (!getConfiguredCastReceiverAppId()) {
      const msg =
        "Google Cast is not configured yet. Register your TuneX Web Receiver in Google Cast Developer Console and set NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID.";
      store.setConnectionError(msg);
      toast.error(msg);
      return;
    }

    const castSession = await castSenderManager.requestSession();
    if (!castSession) {
      const castErr = castSenderManager.getState().error;
      if (castErr) store.setConnectionError(castErr);
      return;
    }

    const player = usePlayerStore.getState();
    const localState = captureLocalTransferState();
    pauseLocalMediaImmediately();

    if (!localState.currentSongId) {
      toast.success(`Connected to ${castSession.getCastDevice()?.friendlyName || "Google Cast"}`);
      return;
    }

    try {
      const auth = await apiAuthorizeCastPlayback({
        castSessionId: castSession.getSessionId(),
        deviceName: castSession.getCastDevice()?.friendlyName || "Google Cast",
        currentSongId: localState.currentSongId,
        queueSongIds: localState.queueSongIds,
        playbackPosition: localState.playbackPosition,
        isPlaying: true,
        volume: localState.volume,
        isMuted: localState.isMuted,
        isShuffle: localState.isShuffle,
        repeatMode: localState.repeatMode,
        playbackMode: player.playerMode,
      });

      if (auth) {
        lastRemoteSongIdRef.current = auth.song.id;
        store.setActiveSession(auth.session);
        const loaded = await castSenderManager.loadTrack(auth.song, {
          currentTime: localState.playbackPosition,
          autoplay: true,
          queue: auth.session.queueSongs,
          isShuffle: localState.isShuffle,
          repeatMode: localState.repeatMode,
        });
        if (loaded) {
          toast.success(`Casting to ${castSession.getCastDevice()?.friendlyName || "TV"}`);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start Google Cast playback.";
      store.setConnectionError(message);
      toast.error(message);
    }
  }, []);

  const disconnectRemote = useCallback(async () => {
    const store = useConnectStore.getState();
    try {
      if (store.castState.connected) {
        castSenderManager.endSession(true);
      }
      await apiDisconnectSession().catch(() => {});
      store.setActiveSession(null);
      await refreshDevices();
      toast.success("Disconnected from remote device");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to disconnect.";
      toast.error(message);
    }
  }, [refreshDevices]);

  const revokeDevice = useCallback(
    async (deviceId: string) => {
      try {
        await apiRevokeDevice(deviceId);
        await refreshDevices();
        toast.success("Device removed");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to remove device");
      }
    },
    [refreshDevices]
  );

  const openAirPlay = useCallback(() => {
    const { audioEl, videoEl } = getRegisteredMediaElements();
    const player = usePlayerStore.getState();
    const targetEl = player.playerMode === "video" && videoEl ? videoEl : audioEl;
    const res = openAirPlayPicker(targetEl);
    if (!res.opened && res.message) {
      useConnectStore.getState().setConnectionError(res.message);
      toast.info(res.message);
    }
  }, []);

  const value = useMemo<ConnectControlsContextValue>(
    () => ({
      refreshDevices,
      transferToDevice,
      transferToThisDevice,
      sendCommand,
      connectGoogleCast,
      disconnectRemote,
      revokeDevice,
      openAirPlay,
    }),
    [
      refreshDevices,
      transferToDevice,
      transferToThisDevice,
      sendCommand,
      connectGoogleCast,
      disconnectRemote,
      revokeDevice,
      openAirPlay,
    ]
  );

  return (
    <ConnectControlsContext.Provider value={value}>
      {children}
    </ConnectControlsContext.Provider>
  );
}
