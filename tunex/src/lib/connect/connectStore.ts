"use client";

import { create } from "zustand";
import type {
  AirPlayAvailabilityState,
  CastAvailabilityState,
  ConnectCommandPayload,
  ConnectDeviceDTO,
  ConnectPlaybackSessionDTO,
  ConnectSongDTO,
  ConnectTransferStatePayload,
} from "@/lib/connect/types";
import { getInitialAirPlayState } from "@/lib/connect/airplay";
import { getConfiguredCastReceiverAppId } from "@/lib/connect/castSender";

const CLIENT_DEVICE_STORAGE_KEY = "tunex_connect_client_device_id";

export function getOrCreateClientDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.localStorage.getItem(CLIENT_DEVICE_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `browser_${crypto.randomUUID()}`
        : `browser_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(CLIENT_DEVICE_STORAGE_KEY, created);
    return created;
  } catch {
    return `browser_${Date.now()}`;
  }
}

export interface ConnectStoreState {
  isModalOpen: boolean;
  devices: ConnectDeviceDTO[];
  currentBrowserDeviceId: string | null;
  activeSession: ConnectPlaybackSessionDTO | null;
  loadingDevices: boolean;
  connectingDeviceId: string | null;
  connectionError: string | null;
  castState: CastAvailabilityState;
  airplayState: AirPlayAvailabilityState;
  isControllingRemote: boolean;
  remoteReceiverKind: "none" | "web_receiver" | "google_cast" | "airplay";
  remoteDeviceName: string | null;
  castPlaybackPosition: number;
  castDuration: number;
  castIsPlaying: boolean;
  castVolume: number;
  castIsMuted: boolean;

  openModal: () => void;
  closeModal: () => void;
  toggleModal: () => void;
  setDevices: (devices: ConnectDeviceDTO[]) => void;
  setCurrentBrowserDeviceId: (id: string | null) => void;
  setActiveSession: (session: ConnectPlaybackSessionDTO | null) => void;
  setLoadingDevices: (loading: boolean) => void;
  setConnectingDeviceId: (id: string | null) => void;
  setConnectionError: (error: string | null) => void;
  setCastState: (state: CastAvailabilityState) => void;
  setAirPlayState: (state: AirPlayAvailabilityState) => void;
  setCastMediaSnapshot: (patch: {
    position?: number;
    duration?: number;
    isPlaying?: boolean;
    volume?: number;
    isMuted?: boolean;
  }) => void;
  recomputeRemoteStatus: () => void;
}

export const useConnectStore = create<ConnectStoreState>((set, get) => ({
  isModalOpen: false,
  devices: [],
  currentBrowserDeviceId: null,
  activeSession: null,
  loadingDevices: false,
  connectingDeviceId: null,
  connectionError: null,
  castState: {
    sdkLoaded: false,
    configured: Boolean(getConfiguredCastReceiverAppId()),
    available: false,
    connected: false,
    connecting: false,
    deviceName: null,
    sessionState: "NO_SESSION",
    error: null,
  },
  airplayState: getInitialAirPlayState(),
  isControllingRemote: false,
  remoteReceiverKind: "none",
  remoteDeviceName: null,
  castPlaybackPosition: 0,
  castDuration: 0,
  castIsPlaying: false,
  castVolume: 100,
  castIsMuted: false,

  openModal: () => set({ isModalOpen: true, connectionError: null }),
  closeModal: () => set({ isModalOpen: false }),
  toggleModal: () => set((s) => ({ isModalOpen: !s.isModalOpen, connectionError: null })),
  setDevices: (devices) => set({ devices }),
  setCurrentBrowserDeviceId: (id) => {
    set({ currentBrowserDeviceId: id });
    get().recomputeRemoteStatus();
  },
  setActiveSession: (session) => {
    set({ activeSession: session });
    get().recomputeRemoteStatus();
  },
  setLoadingDevices: (loadingDevices) => set({ loadingDevices }),
  setConnectingDeviceId: (connectingDeviceId) => set({ connectingDeviceId }),
  setConnectionError: (connectionError) => set({ connectionError }),
  setCastState: (castState) => {
    set({ castState });
    get().recomputeRemoteStatus();
  },
  setAirPlayState: (airplayState) => {
    set({ airplayState });
    get().recomputeRemoteStatus();
  },
  setCastMediaSnapshot: (patch) =>
    set((s) => ({
      castPlaybackPosition: patch.position ?? s.castPlaybackPosition,
      castDuration: patch.duration ?? s.castDuration,
      castIsPlaying: patch.isPlaying ?? s.castIsPlaying,
      castVolume: patch.volume ?? s.castVolume,
      castIsMuted: patch.isMuted ?? s.castIsMuted,
    })),

  recomputeRemoteStatus: () => {
    const state = get();
    if (state.castState.connected) {
      set({
        isControllingRemote: true,
        remoteReceiverKind: "google_cast",
        remoteDeviceName: state.castState.deviceName || "Google Cast",
      });
      return;
    }

    const session = state.activeSession;
    if (
      session &&
      (session.status === "active" || session.status === "paused") &&
      session.activeDeviceId &&
      session.activeDeviceId !== state.currentBrowserDeviceId
    ) {
      set({
        isControllingRemote: true,
        remoteReceiverKind: "web_receiver",
        remoteDeviceName: session.activeDevice?.deviceName || "TuneX TV Receiver",
      });
      return;
    }

    if (state.airplayState.wirelessActive) {
      set({
        isControllingRemote: false, // AirPlay routes the native media element itself
        remoteReceiverKind: "airplay",
        remoteDeviceName: "AirPlay Receiver",
      });
      return;
    }

    set({
      isControllingRemote: false,
      remoteReceiverKind: "none",
      remoteDeviceName: null,
    });
  },
}));

export async function apiFetchDevices(clientDeviceId: string) {
  const res = await fetch(
    `/api/connect/devices?clientDeviceId=${encodeURIComponent(clientDeviceId)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Failed to load devices");
  }
  return (await res.json()) as {
    success: boolean;
    devices: ConnectDeviceDTO[];
    activeSession: ConnectPlaybackSessionDTO | null;
  };
}

export async function apiRegisterBrowserDevice(payload: {
  deviceName: string;
  deviceType: "desktop" | "mobile" | "tablet";
  clientDeviceId: string;
  platform: string;
  browser: string;
}) {
  const res = await fetch("/api/connect/devices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      receiverKind: "browser_device",
      capabilities: { audio: true, video: true, lyrics: true },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { success: boolean; device?: ConnectDeviceDTO };
  return data.device ?? null;
}

export async function apiTransferToDevice(payload: {
  targetDeviceId: string;
  controllerDeviceId?: string | null;
  transferState: ConnectTransferStatePayload;
}) {
  const res = await fetch("/api/connect/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
    session?: ConnectPlaybackSessionDTO;
  };
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to transfer playback.");
  }
  return data.session ?? null;
}

export async function apiSendConnectCommand(
  payload: ConnectCommandPayload & { sessionId?: string }
) {
  const res = await fetch("/api/connect/session", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
    session?: ConnectPlaybackSessionDTO;
  };
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to send remote command.");
  }
  return data.session ?? null;
}

export async function apiDisconnectSession() {
  const res = await fetch("/api/connect/session", { method: "DELETE" });
  if (!res.ok) {
    throw new Error("Failed to disconnect active session.");
  }
}

export async function apiRevokeDevice(deviceId: string) {
  const res = await fetch(`/api/connect/devices?deviceId=${encodeURIComponent(deviceId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Failed to disconnect device.");
  }
}

export async function apiAuthorizeCastPlayback(payload: {
  castSessionId: string | null;
  deviceName: string;
  currentSongId: string;
  queueSongIds: string[];
  playbackPosition: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: string;
  playbackMode: "audio" | "video";
}): Promise<{ session: ConnectPlaybackSessionDTO; song: ConnectSongDTO } | null> {
  const res = await fetch("/api/connect/cast/authorize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
    session?: ConnectPlaybackSessionDTO;
  };
  if (!res.ok || !data.success || !data.session?.currentSong) {
    throw new Error(data.error || "Failed to authorize Cast playback.");
  }
  return { session: data.session, song: data.session.currentSong };
}
