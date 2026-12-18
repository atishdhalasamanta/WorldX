"use client";

import { usePlayerStore } from "@/lib/playerStore";
import { clearPendingPlayback } from "@/lib/stores/playbackAuthStore";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";
import * as audioEngine from "@/lib/audioEngine";

const DEVICE_SESSION_COOKIE = "tunex_device_session";
const SESSION_STORAGE_KEY = "tunex_device_session_id";
const ACTIVE_SESSION_STORAGE_KEY = "tunex_device_session_active";

function clearDeviceCookieClient(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DEVICE_SESSION_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; samesite=lax`;
}

export interface ExplicitLogoutOptions {
  signOut: () => Promise<void>;
  userId?: string | null;
  redirectTo?: string;
  onNavigate?: (path: string) => void;
}

/**
 * Centralized explicit logout handler.
 * Clears playback, revokes active device session, records presence logout,
 * signs out of Clerk cleanly, and navigates to the destination.
 */
export async function performExplicitLogout({
  signOut,
  userId,
  redirectTo = "/user/login",
  onNavigate,
}: ExplicitLogoutOptions): Promise<void> {
  logAuthDiagnostic({
    event: "explicit_logout",
    layer: "client",
    userId: userId ?? null,
    reason: "User initiated explicit sign out",
  });

  // 1. Stop audio playback and reset player store
  try {
    audioEngine.pause();
    audioEngine.loadSource("");
  } catch {
    // ignore if not initialized
  }

  try {
    usePlayerStore.getState().reset();
  } catch (e) {
    console.error("[LOGOUT] Error resetting player state:", e);
  }

  clearPendingPlayback();

  // 2. Revoke device session and presence on the server
  let sessionId: string | null = null;
  try {
    sessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }

  await Promise.allSettled([
    fetch("/api/auth/device-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ sessionId }),
    }),
    fetch("/api/user/presence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ action: "logout", userId: userId ?? undefined }),
    }),
  ]);

  // 3. Clear device-tracking storage (never touches Clerk cookies; Clerk signOut handles those)
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    clearDeviceCookieClient();
  } catch {
    // ignore
  }

  // 4. Sign out from Clerk
  try {
    await signOut();
  } catch (err) {
    console.warn("[LOGOUT] Clerk signOut notice:", err);
  }

  // 5. Navigate cleanly
  if (onNavigate) {
    onNavigate(redirectTo);
  } else if (typeof window !== "undefined") {
    window.location.assign(redirectTo);
  }
}
