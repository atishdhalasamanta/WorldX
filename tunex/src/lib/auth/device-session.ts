import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { type NextResponse } from "next/server";
import crypto from "crypto";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

export const DEVICE_SESSION_COOKIE = "tunex_device_session";
const DEVICE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days persistent device identifier

// Configurable device online presence inactivity window (default: 120 seconds)
export function getDeviceSessionTimeoutSeconds(): number {
  const envVal = process.env.DEVICE_SESSION_TIMEOUT_SECONDS;
  if (envVal) {
    const parsed = parseInt(envVal, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 120;
}

export function getDeviceSessionTimeoutMs(): number {
  return getDeviceSessionTimeoutSeconds() * 1000;
}

export const DEVICE_HEARTBEAT_INTERVAL_MS = 25000; // 25 seconds heartbeat interval

export interface CachedDeviceSession {
  sessionId: string;
  clerkUserId: string;
  profileId: string;
  lastSeenAt: number; // millisecond timestamp
  isOnline: boolean;
}

// Global in-memory cache to preserve fast lookups across requests in Node.js
const globalSessionCache = globalThis as unknown as {
  __tunexDeviceSessionCache?: Map<string, CachedDeviceSession>;
  __tunexProfileIdCache?: Map<string, string>;
};

if (!globalSessionCache.__tunexDeviceSessionCache) {
  globalSessionCache.__tunexDeviceSessionCache = new Map();
}

if (!globalSessionCache.__tunexProfileIdCache) {
  globalSessionCache.__tunexProfileIdCache = new Map();
}

const sessionCache = globalSessionCache.__tunexDeviceSessionCache;
const profileIdCache = globalSessionCache.__tunexProfileIdCache;

/**
 * Generate a cryptographically random, unguessable device session ID
 */
export function generateDeviceSessionId(): string {
  if (typeof crypto.randomUUID === "function") {
    return `device_${crypto.randomUUID()}`;
  }
  return `device_${crypto.randomBytes(16).toString("hex")}`;
}

/**
 * Resolve user's Supabase profile ID from their Clerk user ID, with memory caching
 */
export async function getProfileIdForClerkUser(clerkUserId: string): Promise<string | null> {
  if (!clerkUserId) return null;

  const cached = profileIdCache.get(clerkUserId);
  if (cached) return cached;

  try {
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", clerkUserId)
      .maybeSingle();

    if (profile?.id) {
      profileIdCache.set(clerkUserId, profile.id);
      return profile.id;
    }

    // Upsert fallback if profile record not found yet
    const now = new Date().toISOString();
    const { data: newProfile, error } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          clerk_user_id: clerkUserId,
          role: "user",
          status: "active",
          is_online: true,
          created_at: now,
          updated_at: now,
        },
        { onConflict: "clerk_user_id" }
      )
      .select("id")
      .maybeSingle();

    if (newProfile?.id) {
      profileIdCache.set(clerkUserId, newProfile.id);
      return newProfile.id;
    }

    if (error) {
      console.error("[DEVICE SESSION] Error resolving profile ID:", error);
    }
  } catch (err) {
    console.error("[DEVICE SESSION] Exception resolving profile ID:", err);
  }

  return null;
}

/**
 * Validates whether a device session is active for presence & Connect features.
 * Note: Device presence expiration NEVER revokes the user's Clerk authentication session.
 */
export async function validateServerDeviceSession(
  sessionId: string,
  clerkUserId: string
): Promise<{
  valid: boolean;
  reason?: "expired" | "not_found" | "revoked" | "user_mismatch" | "transient_error";
}> {
  if (!sessionId || !clerkUserId) {
    return { valid: false, reason: "not_found" };
  }

  const now = Date.now();
  const timeoutMs = getDeviceSessionTimeoutMs();

  // 1. Check in-memory session cache for instant zero-latency validation
  const cached = sessionCache.get(sessionId);
  if (cached) {
    if (cached.clerkUserId !== clerkUserId) {
      return { valid: false, reason: "user_mismatch" };
    }

    if (!cached.isOnline) {
      return { valid: false, reason: "revoked" };
    }

    if (now - cached.lastSeenAt > timeoutMs) {
      cached.isOnline = false;
      sessionCache.delete(sessionId);
      void markDeviceOfflineInSupabase(sessionId, cached.profileId);
      return { valid: false, reason: "expired" };
    }

    return { valid: true };
  }

  // 2. Query persistent database
  const profileId = await getProfileIdForClerkUser(clerkUserId);
  if (!profileId) {
    return { valid: false, reason: "transient_error" };
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("device_sessions")
      .select("session_id, user_id, is_online, last_seen_at")
      .eq("session_id", sessionId)
      .eq("user_id", profileId)
      .maybeSingle();

    if (error) {
      logAuthDiagnostic({
        event: "network_error_retry",
        layer: "server",
        userId: clerkUserId,
        reason: `Device session DB query failed: ${error.message}`,
      });
      return { valid: false, reason: "transient_error" };
    }

    if (!data) {
      return { valid: false, reason: "not_found" };
    }

    if (!data.is_online) {
      return { valid: false, reason: "revoked" };
    }

    const lastSeenMs = new Date(data.last_seen_at).getTime();
    if (isNaN(lastSeenMs) || now - lastSeenMs > timeoutMs) {
      void markDeviceOfflineInSupabase(sessionId, profileId);
      return { valid: false, reason: "expired" };
    }

    sessionCache.set(sessionId, {
      sessionId,
      clerkUserId,
      profileId,
      lastSeenAt: lastSeenMs,
      isOnline: true,
    });

    return { valid: true };
  } catch (err) {
    console.error("[DEVICE SESSION] Database error during session validation:", err);
    return { valid: false, reason: "transient_error" };
  }
}

/**
 * Register (or re-activate) a device session in database and in-memory cache
 */
export async function registerServerDeviceSession(params: {
  sessionId: string;
  clerkUserId: string;
  deviceName: string;
  deviceType: "desktop" | "mobile" | "tablet" | "other";
  platform?: string;
  browser?: string;
}): Promise<{ success: boolean; sessionId: string; error?: string }> {
  const { sessionId, clerkUserId, deviceName, deviceType, platform, browser } = params;

  if (!sessionId || !clerkUserId) {
    return { success: false, sessionId: "", error: "Missing required parameters" };
  }

  const profileId = await getProfileIdForClerkUser(clerkUserId);
  if (!profileId) {
    return { success: false, sessionId: "", error: "User profile could not be resolved" };
  }

  const now = new Date();
  const nowIso = now.toISOString();

  try {
    const { data: existing } = await supabaseAdmin
      .from("device_sessions")
      .select("id")
      .eq("session_id", sessionId)
      .eq("user_id", profileId)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("device_sessions")
        .update({
          device_name: deviceName,
          device_type: deviceType,
          platform: platform || "Unknown",
          browser: browser || "Unknown",
          is_online: true,
          last_seen_at: nowIso,
          updated_at: nowIso,
        })
        .eq("session_id", sessionId)
        .eq("user_id", profileId);
    } else {
      await supabaseAdmin.from("device_sessions").insert({
        user_id: profileId,
        session_id: sessionId,
        device_name: deviceName,
        device_type: deviceType,
        platform: platform || "Unknown",
        browser: browser || "Unknown",
        is_online: true,
        last_seen_at: nowIso,
        created_at: nowIso,
        updated_at: nowIso,
      });
    }

    sessionCache.set(sessionId, {
      sessionId,
      clerkUserId,
      profileId,
      lastSeenAt: now.getTime(),
      isOnline: true,
    });

    return { success: true, sessionId };
  } catch (err) {
    console.error("[DEVICE SESSION] Error registering session:", err);
    return { success: false, sessionId: "", error: "Failed to register session" };
  }
}

/**
 * Process a heartbeat update from an active device session.
 * Automatically restores an inactive/missing device row when Clerk auth is still valid.
 */
export async function updateServerDeviceHeartbeat(
  sessionId: string,
  clerkUserId: string,
  playbackData?: {
    currentSongId?: string | null;
    playbackPosition?: number;
    isPlaying?: boolean;
  }
): Promise<{ success: boolean; expired?: boolean; error?: string }> {
  const profileId = await getProfileIdForClerkUser(clerkUserId);
  if (!profileId) {
    return { success: false, error: "Profile not found" };
  }

  const now = new Date();
  const nowIso = now.toISOString();

  const cached = sessionCache.get(sessionId);
  if (cached && cached.clerkUserId === clerkUserId) {
    cached.lastSeenAt = now.getTime();
    cached.isOnline = true;
  } else {
    sessionCache.set(sessionId, {
      sessionId,
      clerkUserId,
      profileId,
      lastSeenAt: now.getTime(),
      isOnline: true,
    });
  }

  try {
    const updatePayload: Record<string, unknown> = {
      is_online: true,
      last_seen_at: nowIso,
      updated_at: nowIso,
    };

    if (playbackData) {
      if (playbackData.currentSongId !== undefined) {
        updatePayload.current_song_id = playbackData.currentSongId;
      }
      if (playbackData.playbackPosition !== undefined) {
        updatePayload.playback_position = playbackData.playbackPosition;
      }
      if (playbackData.isPlaying !== undefined) {
        updatePayload.is_playing = playbackData.isPlaying;
      }
    }

    const { data: updatedRows } = await supabaseAdmin
      .from("device_sessions")
      .update(updatePayload)
      .eq("session_id", sessionId)
      .eq("user_id", profileId)
      .select("id");

    if (!updatedRows || updatedRows.length === 0) {
      return { success: false, error: "Session not registered yet" };
    }

    return { success: true };
  } catch (err) {
    console.error("[DEVICE SESSION] Error updating heartbeat:", err);
    return { success: true };
  }
}

/**
 * Revoke a device session (only on explicit logout or explicit device removal)
 */
export async function revokeServerDeviceSession(
  sessionId: string,
  clerkUserId?: string
): Promise<{ success: boolean }> {
  sessionCache.delete(sessionId);

  try {
    let profileId: string | null = null;
    if (clerkUserId) {
      profileId = await getProfileIdForClerkUser(clerkUserId);
    }

    let query = supabaseAdmin
      .from("device_sessions")
      .update({
        is_online: false,
        is_playing: false,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId);

    if (profileId) {
      query = query.eq("user_id", profileId);
    }

    await query;
    return { success: true };
  } catch (err) {
    console.error("[DEVICE SESSION] Error revoking session:", err);
    return { success: false };
  }
}

async function markDeviceOfflineInSupabase(sessionId: string, profileId: string) {
  try {
    await supabaseAdmin
      .from("device_sessions")
      .update({
        is_online: false,
        is_playing: false,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId)
      .eq("user_id", profileId);
  } catch (err) {
    console.warn("[DEVICE SESSION] Non-critical warning updating offline status:", err);
  }
}

/**
 * Attach persistent device identifier cookie (survives browser refreshes & restarts).
 * This identifies the physical browser/device for Connect, NOT Clerk auth.
 */
export function setDeviceSessionCookie(response: NextResponse, sessionId: string): void {
  response.cookies.set(DEVICE_SESSION_COOKIE, sessionId, {
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE_SECONDS,
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });
}

/**
 * Clear ONLY the TuneX device session tracking cookie.
 * NEVER clears Clerk's __session or __client_uat cookies — Clerk owns its own session lifecycle.
 */
export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(DEVICE_SESSION_COOKIE, "", {
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    sameSite: "lax",
  });
}
