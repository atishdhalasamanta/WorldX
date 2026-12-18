"use client";

import { create } from "zustand";
import type { PlaybackContext } from "@/lib/playerStore";

export const PENDING_PLAYBACK_STORAGE_KEY = "tunex_pending_playback";
export const LOGIN_VISITED_STORAGE_KEY = "tunex_login_visited";
export const PENDING_PLAYBACK_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface PendingPlaybackRequest {
  songId: string;
  songTitle?: string;
  collectionIds?: string[];
  startIndex?: number;
  openFullScreen?: boolean;
  startInVideoMode?: boolean;
  startFlow?: boolean;
  context?: PlaybackContext;
  originPath: string;
  createdAt: number;
  requestNonce: string;
}

export type PendingPlaybackInput = Omit<
  PendingPlaybackRequest,
  "createdAt" | "requestNonce"
>;

function createNonce(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function isAuthRoutePath(pathname?: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/user/login") ||
    pathname.startsWith("/user/signup") ||
    pathname.startsWith("/role") ||
    pathname.startsWith("/sso-callback")
  );
}

export function savePendingPlayback(
  input: PendingPlaybackInput
): PendingPlaybackRequest | null {
  if (!input.songId || typeof input.songId !== "string") return null;

  const record: PendingPlaybackRequest = {
    ...input,
    songId: input.songId.trim(),
    createdAt: Date.now(),
    requestNonce: createNonce(),
  };

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(
        PENDING_PLAYBACK_STORAGE_KEY,
        JSON.stringify(record)
      );
      window.sessionStorage.removeItem(LOGIN_VISITED_STORAGE_KEY);
    } catch {
      // sessionStorage unavailable
    }
  }

  usePlaybackAuthStore.setState({
    pendingRequest: record,
    isRedirectingToLogin: true,
  });

  return record;
}

export function readPendingPlayback(): PendingPlaybackRequest | null {
  if (typeof window === "undefined") {
    return usePlaybackAuthStore.getState().pendingRequest;
  }

  try {
    const raw = window.sessionStorage.getItem(PENDING_PLAYBACK_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<PendingPlaybackRequest>;
    if (
      !parsed ||
      typeof parsed.songId !== "string" ||
      !parsed.songId.trim() ||
      typeof parsed.createdAt !== "number" ||
      typeof parsed.requestNonce !== "string"
    ) {
      clearPendingPlayback();
      return null;
    }

    if (Date.now() - parsed.createdAt > PENDING_PLAYBACK_TTL_MS) {
      clearPendingPlayback();
      return null;
    }

    return parsed as PendingPlaybackRequest;
  } catch {
    clearPendingPlayback();
    return null;
  }
}

export function clearPendingPlayback(): void {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(PENDING_PLAYBACK_STORAGE_KEY);
      window.sessionStorage.removeItem(LOGIN_VISITED_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  usePlaybackAuthStore.setState({
    pendingRequest: null,
    isRedirectingToLogin: false,
  });
}

export function markLoginPageVisited(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(PENDING_PLAYBACK_STORAGE_KEY)) {
      window.sessionStorage.setItem(LOGIN_VISITED_STORAGE_KEY, "1");
    }
  } catch {
    // ignore
  }
}

/**
 * If an unauthenticated visitor actually landed on the login/signup flow and
 * navigated back out without signing in (cancelled login), discard the pending
 * playback request so it never triggers unexpectedly later.
 */
export function consumeLoginCancellationIfUnauthenticated(
  pathname?: string | null
): boolean {
  if (typeof window === "undefined") return false;
  if (isAuthRoutePath(pathname)) return false;

  try {
    const visitedLogin = window.sessionStorage.getItem(LOGIN_VISITED_STORAGE_KEY);
    if (visitedLogin === "1") {
      clearPendingPlayback();
      return true;
    }
  } catch {
    // ignore
  }

  return false;
}

interface PlaybackAuthState {
  pendingRequest: PendingPlaybackRequest | null;
  isRedirectingToLogin: boolean;
  isRestoringPlayback: boolean;
  handledNonces: Record<string, true>;
  setRestoringPlayback: (restoring: boolean) => void;
  markNonceHandled: (nonce: string) => void;
  hasHandledNonce: (nonce: string) => boolean;
}

export const usePlaybackAuthStore = create<PlaybackAuthState>((set, get) => ({
  pendingRequest: null,
  isRedirectingToLogin: false,
  isRestoringPlayback: false,
  handledNonces: {},

  setRestoringPlayback: (isRestoringPlayback) => set({ isRestoringPlayback }),

  markNonceHandled: (nonce) =>
    set((state) => ({
      handledNonces: {
        ...state.handledNonces,
        [nonce]: true,
      },
    })),

  hasHandledNonce: (nonce) => Boolean(get().handledNonces[nonce]),
}));
