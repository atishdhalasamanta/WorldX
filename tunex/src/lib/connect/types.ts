import type { RepeatMode } from "@/lib/playerStore";

export type ConnectDeviceType =
  | "tv"
  | "chromecast"
  | "google_tv"
  | "android_tv"
  | "speaker"
  | "airplay"
  | "desktop"
  | "mobile"
  | "tablet"
  | "web_receiver"
  | "other";

export type ConnectReceiverKind =
  | "web_receiver"
  | "google_cast"
  | "airplay"
  | "browser_device"
  | "audio_sink";

export type ConnectDeviceStatus =
  | "available"
  | "connecting"
  | "connected"
  | "offline"
  | "disconnected"
  | "revoked";

export type ConnectSessionStatus =
  | "active"
  | "paused"
  | "transferred"
  | "disconnected"
  | "expired";

export interface ConnectSongDTO {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  image: string;
  duration?: number | null;
  lyrics?: string | null;
  lyricsType?: "plain" | "lrc" | null;
  hasLyrics?: boolean;
  romanizedLyrics?: string | null;
  videoUrl?: string | null;
  hasVideo?: boolean;
  streamUrl?: string | null;
  streamExpiresAt?: number | null;
}

export interface ConnectDeviceDTO {
  id: string;
  deviceName: string;
  deviceType: ConnectDeviceType;
  receiverKind: ConnectReceiverKind;
  clientDeviceId?: string | null;
  platform?: string | null;
  browser?: string | null;
  status: ConnectDeviceStatus;
  available: boolean;
  isCurrentBrowser?: boolean;
  currentlyPlaying?: {
    songId: string;
    title: string;
    artist: string;
    image?: string | null;
    isPlaying: boolean;
  } | null;
  lastActiveAt: string;
  capabilities?: Record<string, unknown>;
}

export interface ConnectPlaybackSessionDTO {
  id: string;
  status: ConnectSessionStatus;
  activeDeviceId: string | null;
  activeDevice: ConnectDeviceDTO | null;
  controllerDeviceId: string | null;
  currentSongId: string | null;
  currentSong: ConnectSongDTO | null;
  queueSongIds: string[];
  queueSongs: ConnectSongDTO[];
  playbackPosition: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  playbackMode: "audio" | "video";
  stateVersion: number;
  lastActivityAt: string;
  expiresAt: string;
  pairedAccount?: {
    displayName: string;
    avatarUrl?: string | null;
  } | null;
}

export type ConnectCommandType =
  | "play"
  | "pause"
  | "toggle"
  | "next"
  | "previous"
  | "seek"
  | "volume"
  | "mute"
  | "shuffle"
  | "repeat"
  | "queue_add"
  | "queue_remove"
  | "queue_reorder"
  | "queue_clear"
  | "play_song"
  | "sync_position";

export interface ConnectCommandPayload {
  command: ConnectCommandType;
  position?: number;
  volume?: number;
  isMuted?: boolean;
  isShuffle?: boolean;
  repeatMode?: RepeatMode;
  songId?: string;
  fromIndex?: number;
  toIndex?: number;
  playNext?: boolean;
}

export interface ConnectTransferStatePayload {
  currentSongId: string | null;
  queueSongIds: string[];
  playbackPosition: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  playbackMode: "audio" | "video";
}

export interface CastAvailabilityState {
  sdkLoaded: boolean;
  configured: boolean;
  available: boolean;
  connected: boolean;
  connecting: boolean;
  deviceName: string | null;
  sessionState: string;
  error: string | null;
}

export interface AirPlayAvailabilityState {
  supportedBrowser: boolean;
  available: boolean;
  wirelessActive: boolean;
  instructions: string | null;
}
