"use client";

import { useEffect, useRef, useCallback, useState, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/nextjs";
import { parseUserAgent } from "@/lib/device-detection";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";
import { fetchWithAuthRetry } from "@/lib/auth/fetch-with-auth";

export interface DeviceSession {
  id: string;
  user_id: string;
  device_name: string;
  device_type: "desktop" | "mobile" | "tablet" | "other";
  platform: string;
  browser: string;
  session_id: string;
  is_online: boolean;
  last_seen_at: string;
  current_song_id: string | null;
  playback_position: number;
  is_playing: boolean;
  created_at: string;
  updated_at: string;
}

const DEVICE_SESSION_COOKIE = "tunex_device_session";
const DEVICE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SESSION_STORAGE_KEY = "tunex_device_session_id";
const HEARTBEAT_INTERVAL = 25000; // 25 seconds heartbeat interval

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(^|;\\s*)(${name})=([^;]*)`));
  return match ? decodeURIComponent(match[3]) : null;
}

function setPersistentDeviceCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${DEVICE_COOKIE_MAX_AGE_SECONDS}; samesite=lax${secureFlag}`;
}

function deleteCookie(name: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; samesite=lax`;
}

/**
 * Retrieve or create a stable device identifier for this browser.
 * Never stores authentication tokens in localStorage.
 */
function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";

  const cookieSession = getCookie(DEVICE_SESSION_COOKIE);
  if (cookieSession) {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, cookieSession);
    } catch {}
    return cookieSession;
  }

  let sessionId: string | null = null;
  try {
    sessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {}

  if (!sessionId) {
    const uniqueId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    sessionId = `device_${uniqueId}`;
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    } catch {}
  }

  setPersistentDeviceCookie(DEVICE_SESSION_COOKIE, sessionId);

  try {
    localStorage.removeItem("tunex_persistent_device_id");
  } catch {}

  return sessionId;
}

// Shared module-level state so multiple hooks (e.g. UserPresenceTracker + usePlayerDeviceSync)
// read the exact same sessionId without running duplicate heartbeat timers.
const sharedDeviceState = {
  sessionId: "",
  isRegistered: false,
  ownerInitialized: false,
  listeners: new Set<() => void>(),
};

function notifyDeviceListeners() {
  sharedDeviceState.listeners.forEach((listener) => listener());
}

function subscribeSharedDevice(listener: () => void): () => void {
  sharedDeviceState.listeners.add(listener);
  return () => {
    sharedDeviceState.listeners.delete(listener);
  };
}

/**
 * Read-only hook for consuming the active device session ID without starting
 * a duplicate registration/heartbeat loop.
 */
export function useActiveDeviceSessionId(): { sessionId: string; isRegistered: boolean } {
  const sessionId = useSyncExternalStore(
    subscribeSharedDevice,
    () => sharedDeviceState.sessionId,
    () => ""
  );
  const isRegistered = useSyncExternalStore(
    subscribeSharedDevice,
    () => sharedDeviceState.isRegistered,
    () => false
  );
  return { sessionId, isRegistered };
}

/**
 * Primary device session lifecycle hook (mounted once in UserPresenceTracker).
 * Registers the browser device for Connect & Settings while respecting Clerk's
 * session lifecycle — NEVER triggers Clerk logout or wipes Clerk cookies.
 */
export function useDeviceSession() {
  const { userId, isLoaded } = useAuth();
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const registeringRef = useRef(false);
  const retryCountRef = useRef(0);
  const sendHeartbeatRef = useRef<(() => Promise<void>) | null>(null);

  const registerDevice = useCallback(async () => {
    if (!userId || registeringRef.current) return;
    registeringRef.current = true;

    const sessionId = getOrCreateDeviceId();
    if (!sessionId) {
      registeringRef.current = false;
      return;
    }

    if (sharedDeviceState.sessionId !== sessionId) {
      sharedDeviceState.sessionId = sessionId;
      notifyDeviceListeners();
    }

    const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const deviceInfo = parseUserAgent(userAgent);
    const deviceName = `${deviceInfo.operating_system} - ${deviceInfo.browser}`;

    try {
      const { response, isUnauthenticated } = await fetchWithAuthRetry("/api/devices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-device-session-id": sessionId,
        },
        body: JSON.stringify({
          sessionId,
          deviceName,
          deviceType: deviceInfo.device_type,
          platform: deviceInfo.operating_system,
          browser: deviceInfo.browser,
        }),
      });

      if (response.ok) {
        sharedDeviceState.isRegistered = true;
        retryCountRef.current = 0;
        setPersistentDeviceCookie(DEVICE_SESSION_COOKIE, sessionId);
        try {
          sessionStorage.setItem("tunex_device_session_active", "true");
          window.dispatchEvent(new Event("tunex_device_session_id_change"));
        } catch {}
        notifyDeviceListeners();
        logAuthDiagnostic({
          event: "session_initialized",
          layer: "client",
          userId,
          reason: "Device session registered",
        });
      } else if (!isUnauthenticated) {
        sharedDeviceState.isRegistered = false;
        notifyDeviceListeners();
      }
    } catch (error) {
      logAuthDiagnostic({
        event: "network_error_retry",
        layer: "client",
        userId,
        reason: error instanceof Error ? error.message : "Device registration network failure",
      });
      sharedDeviceState.isRegistered = false;
      notifyDeviceListeners();
    } finally {
      registeringRef.current = false;
    }
  }, [userId]);

  const sendHeartbeat = useCallback(async () => {
    const activeSid = sharedDeviceState.sessionId;
    if (!userId || !activeSid) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }

    try {
      const { response, isUnauthenticated } = await fetchWithAuthRetry("/api/devices", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-device-session-id": activeSid,
        },
        body: JSON.stringify({
          sessionId: activeSid,
          isOnline: true,
        }),
      });

      if (response.ok) {
        retryCountRef.current = 0;
        if (!sharedDeviceState.isRegistered) {
          sharedDeviceState.isRegistered = true;
          notifyDeviceListeners();
        }
      } else if (!isUnauthenticated && (response.status === 404 || response.status === 400)) {
        // Device row not found or needs fresh registration — re-register seamlessly
        sharedDeviceState.isRegistered = false;
        notifyDeviceListeners();
        await registerDevice();
      }
    } catch (error) {
      logAuthDiagnostic({
        event: "network_error_retry",
        layer: "client",
        userId,
        reason: error instanceof Error ? error.message : "Heartbeat network interruption",
      });
      retryCountRef.current += 1;
      if (retryCountRef.current <= 3) {
        setTimeout(() => {
          if (typeof navigator !== "undefined" && navigator.onLine && userId) {
            void sendHeartbeatRef.current?.();
          }
        }, 5000);
      }
    }
  }, [userId, registerDevice]);

  useEffect(() => {
    sendHeartbeatRef.current = sendHeartbeat;
  }, [sendHeartbeat]);

  // Initial mount registration & cleanup when genuinely signed out
  useEffect(() => {
    if (!isLoaded) return;

    if (!userId) {
      sharedDeviceState.isRegistered = false;
      sharedDeviceState.sessionId = "";
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem("tunex_device_session_active");
      } catch {}
      deleteCookie(DEVICE_SESSION_COOKIE);
      notifyDeviceListeners();
      return;
    }

    void registerDevice();
  }, [isLoaded, userId, registerDevice]);

  // Heartbeat loop while authenticated
  useEffect(() => {
    if (!isLoaded) return;

    if (userId) {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }

      heartbeatIntervalRef.current = setInterval(() => {
        void sendHeartbeat();
      }, HEARTBEAT_INTERVAL);
    } else {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
    }

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
    };
  }, [isLoaded, userId, sendHeartbeat]);

  // Resume heartbeat when tab becomes visible or network reconnects
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && userId) {
        void sendHeartbeat();
      }
    };

    const handleOnline = () => {
      if (userId) {
        void sendHeartbeat();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
    };
  }, [userId, sendHeartbeat]);

  return useActiveDeviceSessionId();
}

/**
 * Hook to fetch and manage user's devices
 */
export function useUserDevices() {
  const [devices, setDevices] = useState<DeviceSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userId, isLoaded } = useAuth();

  const fetchDevices = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      const { response } = await fetchWithAuthRetry("/api/devices");
      const data = await response.json();

      if (response.ok) {
        setDevices(data.devices || []);
      } else {
        setError(data.error || "Failed to fetch devices");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch devices");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!isLoaded || !userId) return;

    const task = setTimeout(() => {
      void fetchDevices();
    }, 0);

    return () => clearTimeout(task);
  }, [isLoaded, userId, fetchDevices]);

  return {
    devices,
    loading,
    error,
    refetch: fetchDevices,
  };
}
