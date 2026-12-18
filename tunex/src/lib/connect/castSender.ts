"use client";

import type { CastAvailabilityState, ConnectSongDTO } from "@/lib/connect/types";

export const TUNEX_CAST_NAMESPACE = "urn:x-cast:com.tunex.connect";
const CAST_SENDER_SDK_URL =
  "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";

interface CastPlayerSnapshot {
  isConnected: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  volumeLevel: number;
  isMuted: boolean;
  playerState: string;
  deviceName: string | null;
}

type CastGlobal = {
  framework: {
    CastContext: {
      getInstance: () => CastContextInstance;
    };
    CastContextEventType: {
      CAST_STATE_CHANGED: string;
      SESSION_STATE_CHANGED: string;
    };
    CastState: {
      NO_DEVICES_AVAILABLE: string;
      NOT_CONNECTED: string;
      CONNECTING: string;
      CONNECTED: string;
    };
    SessionState: {
      NO_SESSION: string;
      SESSION_STARTING: string;
      SESSION_STARTED: string;
      SESSION_START_FAILED: string;
      SESSION_ENDING: string;
      SESSION_ENDED: string;
      SESSION_RESUMED: string;
    };
    RemotePlayer: new () => RemotePlayerInstance;
    RemotePlayerController: new (player: RemotePlayerInstance) => RemotePlayerControllerInstance;
    RemotePlayerEventType: {
      IS_CONNECTED_CHANGED: string;
      IS_PAUSED_CHANGED: string;
      CURRENT_TIME_CHANGED: string;
      DURATION_CHANGED: string;
      VOLUME_LEVEL_CHANGED: string;
      IS_MUTED_CHANGED: string;
      PLAYER_STATE_CHANGED: string;
    };
  };
};

type ChromeCastGlobal = {
  cast: {
    AutoJoinPolicy: {
      ORIGIN_SCOPED: string;
    };
    Image: new (url: string) => unknown;
    media: {
      MediaInfo: new (contentId: string, contentType: string) => {
        metadata: unknown;
        customData: unknown;
        streamType: string;
      };
      MusicTrackMediaMetadata: new () => {
        title?: string;
        artist?: string;
        albumName?: string;
        images?: unknown[];
      };
      LoadRequest: new (mediaInfo: unknown) => {
        autoplay: boolean;
        currentTime: number;
      };
      StreamType: {
        BUFFERED: string;
      };
    };
  };
};

interface CastContextInstance {
  setOptions: (options: { receiverApplicationId: string; autoJoinPolicy: string }) => void;
  addEventListener: (event: string, listener: (e: unknown) => void) => void;
  removeEventListener: (event: string, listener: (e: unknown) => void) => void;
  getCastState: () => string;
  getCurrentSession: () => CastSessionInstance | null;
  requestSession: () => Promise<void>;
  endCurrentSession: (stopCasting: boolean) => void;
}

interface CastSessionInstance {
  getSessionId: () => string;
  getCastDevice: () => { friendlyName?: string; modelName?: string };
  loadMedia: (request: unknown) => Promise<void>;
  sendMessage: (namespace: string, message: unknown) => Promise<void>;
  addMessageListener: (namespace: string, listener: (ns: string, msg: string) => void) => void;
  endSession: (stopCasting: boolean) => void;
}

interface RemotePlayerInstance {
  isConnected: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  volumeLevel: number;
  isMuted: boolean;
  playerState: string;
  displayName?: string;
}

interface RemotePlayerControllerInstance {
  addEventListener: (event: string, listener: () => void) => void;
  removeEventListener: (event: string, listener: () => void) => void;
  playOrPause: () => void;
  seek: () => void;
  setVolumeLevel: () => void;
  muteOrUnmute: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    __onGCastApiAvailable?: (isAvailable: boolean) => void;
    cast?: CastGlobal;
    chrome?: ChromeCastGlobal;
  }
}

export function getConfiguredCastReceiverAppId(): string | null {
  const id = process.env.NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID?.trim();
  return id ? id : null;
}

function mapCastError(err: unknown): string {
  if (typeof err === "string") {
    if (err === "cancel") return "Cast selection was cancelled.";
    if (err === "timeout") return "Timed out connecting to the Cast device.";
    if (err === "receiver_unavailable") return "No compatible Cast receiver is available on this network.";
    if (err === "session_error") return "Cast session failed to start.";
    return `Google Cast error: ${err}`;
  }
  if (err && typeof err === "object") {
    const rec = err as { code?: string; description?: string; message?: string };
    if (rec.code === "cancel") return "Cast selection was cancelled.";
    return rec.description || rec.message || rec.code || "Unable to connect to Google Cast.";
  }
  return "Unable to connect to Google Cast.";
}

class TuneXCastSenderManager {
  private initialized = false;
  private loadingPromise: Promise<boolean> | null = null;
  private remotePlayer: RemotePlayerInstance | null = null;
  private remoteController: RemotePlayerControllerInstance | null = null;
  private stateListeners = new Set<(state: CastAvailabilityState) => void>();
  private playerListeners = new Set<(snapshot: CastPlayerSnapshot) => void>();
  private messageListeners = new Set<(payload: Record<string, unknown>) => void>();

  private state: CastAvailabilityState = {
    sdkLoaded: false,
    configured: Boolean(getConfiguredCastReceiverAppId()),
    available: false,
    connected: false,
    connecting: false,
    deviceName: null,
    sessionState: "NO_SESSION",
    error: null,
  };

  getState(): CastAvailabilityState {
    return this.state;
  }

  subscribeState(listener: (state: CastAvailabilityState) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  subscribePlayer(listener: (snapshot: CastPlayerSnapshot) => void): () => void {
    this.playerListeners.add(listener);
    return () => {
      this.playerListeners.delete(listener);
    };
  }

  subscribeMessages(listener: (payload: Record<string, unknown>) => void): () => void {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  private emitState(patch: Partial<CastAvailabilityState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.stateListeners) {
      listener(this.state);
    }
  }

  private emitPlayerSnapshot() {
    if (!this.remotePlayer) return;
    const session = this.getSession();
    const snap: CastPlayerSnapshot = {
      isConnected: this.remotePlayer.isConnected,
      isPaused: this.remotePlayer.isPaused,
      currentTime: Number(this.remotePlayer.currentTime) || 0,
      duration: Number(this.remotePlayer.duration) || 0,
      volumeLevel: typeof this.remotePlayer.volumeLevel === "number" ? this.remotePlayer.volumeLevel : 1,
      isMuted: Boolean(this.remotePlayer.isMuted),
      playerState: String(this.remotePlayer.playerState || "IDLE"),
      deviceName: session?.getCastDevice()?.friendlyName ?? this.remotePlayer.displayName ?? null,
    };
    for (const listener of this.playerListeners) {
      listener(snap);
    }
  }

  async ensureInitialized(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    const appId = getConfiguredCastReceiverAppId();
    if (!appId) {
      this.emitState({
        configured: false,
        sdkLoaded: false,
        available: false,
        error:
          "Google Cast Receiver App ID is not configured. Set NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID after registering in the Google Cast Developer Console.",
      });
      return false;
    }

    this.emitState({ configured: true });

    if (this.initialized) return true;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = new Promise<boolean>((resolve) => {
      const setupFramework = () => {
        try {
          if (!window.cast?.framework || !window.chrome?.cast) {
            this.emitState({ sdkLoaded: false, available: false });
            resolve(false);
            return;
          }

          const castFramework = window.cast.framework;
          const context = castFramework.CastContext.getInstance();
          context.setOptions({
            receiverApplicationId: appId,
            autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
          });

          this.remotePlayer = new castFramework.RemotePlayer();
          this.remoteController = new castFramework.RemotePlayerController(this.remotePlayer);

          const syncCastState = () => {
            const castState = context.getCastState();
            const session = context.getCurrentSession();
            const CastState = castFramework.CastState;
            this.emitState({
              sdkLoaded: true,
              available: castState !== CastState.NO_DEVICES_AVAILABLE,
              connected: castState === CastState.CONNECTED,
              connecting: castState === CastState.CONNECTING,
              deviceName: session?.getCastDevice()?.friendlyName ?? null,
            });
            if (session) {
              this.attachSessionMessageListener(session);
            }
          };

          context.addEventListener(castFramework.CastContextEventType.CAST_STATE_CHANGED, syncCastState);
          context.addEventListener(
            castFramework.CastContextEventType.SESSION_STATE_CHANGED,
            (event: unknown) => {
              const sessionState = String(
                (event as { sessionState?: string })?.sessionState || "NO_SESSION"
              );
              const session = context.getCurrentSession();
              this.emitState({
                sessionState,
                connected:
                  sessionState === castFramework.SessionState.SESSION_STARTED ||
                  sessionState === castFramework.SessionState.SESSION_RESUMED,
                connecting: sessionState === castFramework.SessionState.SESSION_STARTING,
                deviceName: session?.getCastDevice()?.friendlyName ?? null,
              });
              if (session) {
                this.attachSessionMessageListener(session);
              }
              this.emitPlayerSnapshot();
            }
          );

          const RP = castFramework.RemotePlayerEventType;
          const playerEvents = [
            RP.IS_CONNECTED_CHANGED,
            RP.IS_PAUSED_CHANGED,
            RP.CURRENT_TIME_CHANGED,
            RP.DURATION_CHANGED,
            RP.VOLUME_LEVEL_CHANGED,
            RP.IS_MUTED_CHANGED,
            RP.PLAYER_STATE_CHANGED,
          ];
          for (const evt of playerEvents) {
            this.remoteController.addEventListener(evt, () => this.emitPlayerSnapshot());
          }

          this.initialized = true;
          syncCastState();
          resolve(true);
        } catch (err) {
          this.emitState({
            sdkLoaded: false,
            error: mapCastError(err),
          });
          resolve(false);
        }
      };

      if (window.cast?.framework && window.chrome?.cast) {
        setupFramework();
        return;
      }

      window.__onGCastApiAvailable = (isAvailable: boolean) => {
        if (isAvailable) {
          setupFramework();
        } else {
          this.emitState({
            sdkLoaded: false,
            available: false,
          });
          resolve(false);
        }
      };

      const existingScript = document.querySelector(`script[src="${CAST_SENDER_SDK_URL}"]`);
      if (!existingScript) {
        const script = document.createElement("script");
        script.src = CAST_SENDER_SDK_URL;
        script.async = true;
        script.onerror = () => {
          this.emitState({
            sdkLoaded: false,
            available: false,
            error: "Unable to load Google Cast Web Sender SDK.",
          });
          resolve(false);
        };
        document.head.appendChild(script);
      }

      window.setTimeout(() => {
        if (!this.initialized) {
          resolve(false);
        }
      }, 6000);
    });

    return this.loadingPromise;
  }

  private attachSessionMessageListener(session: CastSessionInstance) {
    try {
      session.addMessageListener(TUNEX_CAST_NAMESPACE, (_ns, raw) => {
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          for (const listener of this.messageListeners) {
            listener(parsed);
          }
        } catch {
          // ignore malformed message
        }
      });
    } catch {
      // already attached or unsupported
    }
  }

  getSession(): CastSessionInstance | null {
    try {
      return window.cast?.framework?.CastContext.getInstance().getCurrentSession() ?? null;
    } catch {
      return null;
    }
  }

  async requestSession(): Promise<CastSessionInstance | null> {
    const ok = await this.ensureInitialized();
    if (!ok || !window.cast?.framework) {
      return null;
    }
    try {
      this.emitState({ connecting: true, error: null });
      const context = window.cast.framework.CastContext.getInstance();
      await context.requestSession();
      const session = context.getCurrentSession();
      this.emitState({
        connecting: false,
        connected: Boolean(session),
        deviceName: session?.getCastDevice()?.friendlyName ?? null,
        error: null,
      });
      if (session) {
        this.attachSessionMessageListener(session);
      }
      return session;
    } catch (err) {
      const message = mapCastError(err);
      this.emitState({ connecting: false, error: message });
      return null;
    }
  }

  async loadTrack(
    song: ConnectSongDTO,
    options: {
      currentTime: number;
      autoplay: boolean;
      queue?: ConnectSongDTO[];
      isShuffle?: boolean;
      repeatMode?: string;
    }
  ): Promise<boolean> {
    const session = this.getSession();
    if (!session || !window.chrome?.cast) return false;

    const mediaSrc = song.streamUrl || "";
    if (!mediaSrc) return false;
    const absoluteUrl = mediaSrc.startsWith("http")
      ? mediaSrc
      : `${window.location.origin}${mediaSrc}`;

    const mediaInfo = new window.chrome.cast.media.MediaInfo(absoluteUrl, "audio/mpeg");
    const metadata = new window.chrome.cast.media.MusicTrackMediaMetadata();
    metadata.title = song.title;
    metadata.artist = song.artist;
    if (song.album) metadata.albumName = song.album;
    if (song.image) {
      const imgUrl = song.image.startsWith("http")
        ? song.image
        : `${window.location.origin}${song.image}`;
      metadata.images = [new window.chrome.cast.Image(imgUrl)];
    }
    mediaInfo.metadata = metadata;
    mediaInfo.streamType = window.chrome.cast.media.StreamType.BUFFERED;
    mediaInfo.customData = {
      songId: song.id,
      lyrics: song.lyrics ?? null,
      lyricsType: song.lyricsType ?? null,
      romanizedLyrics: song.romanizedLyrics ?? null,
      queue: (options.queue ?? []).slice(0, 20).map((q) => ({
        id: q.id,
        title: q.title,
        artist: q.artist,
        album: q.album,
        image: q.image,
        duration: q.duration,
      })),
      isShuffle: Boolean(options.isShuffle),
      repeatMode: options.repeatMode ?? "off",
    };

    const request = new window.chrome.cast.media.LoadRequest(mediaInfo);
    request.autoplay = options.autoplay;
    request.currentTime = Math.max(0, options.currentTime || 0);

    try {
      await session.loadMedia(request);
      await this.sendCustomMessage({
        type: "TUNEX_SYNC_STATE",
        song,
        queue: options.queue ?? [],
        isShuffle: Boolean(options.isShuffle),
        repeatMode: options.repeatMode ?? "off",
      });
      return true;
    } catch (err) {
      this.emitState({ error: mapCastError(err) });
      return false;
    }
  }

  async sendCustomMessage(payload: Record<string, unknown>): Promise<void> {
    const session = this.getSession();
    if (!session) return;
    try {
      await session.sendMessage(TUNEX_CAST_NAMESPACE, payload);
    } catch {
      // Custom namespace optional on Default Media Receiver
    }
  }

  togglePlayPause() {
    this.remoteController?.playOrPause();
  }

  seek(timeSec: number) {
    if (!this.remotePlayer || !this.remoteController) return;
    this.remotePlayer.currentTime = Math.max(0, timeSec);
    this.remoteController.seek();
  }

  setVolume(volume0To100: number) {
    if (!this.remotePlayer || !this.remoteController) return;
    this.remotePlayer.volumeLevel = Math.max(0, Math.min(1, volume0To100 / 100));
    this.remoteController.setVolumeLevel();
  }

  toggleMute() {
    this.remoteController?.muteOrUnmute();
  }

  endSession(stopCasting = true) {
    try {
      window.cast?.framework?.CastContext.getInstance().endCurrentSession(stopCasting);
      this.emitState({
        connected: false,
        connecting: false,
        deviceName: null,
        sessionState: "SESSION_ENDED",
      });
    } catch (err) {
      this.emitState({ error: mapCastError(err) });
    }
  }
}

export const castSenderManager = new TuneXCastSenderManager();
