"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { usePlayerStore } from "@/lib/playerStore";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

const PRESENCE_ENDPOINT = "/api/user/presence";

export function useUserPresence() {
  const { userId, isLoaded } = useAuth();
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousUserIdRef = useRef<string | null>(null);
  const consecutiveErrorsRef = useRef<number>(0);
  const recordingRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    const recordPresence = async (action: "login" | "heartbeat" | "logout") => {
      if (recordingRef.current) return;

      const userIdToSend = action === "logout" ? previousUserIdRef.current : userId;

      if (!userIdToSend && action !== "logout") return;

      recordingRef.current = true;

      try {
        console.log(`[PRESENCE] Recording presence: ${action}`, userIdToSend || "no user");

        const response = await fetch(PRESENCE_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, userId: userIdToSend }),
        });

        const contentType = response.headers.get("content-type");
        const isJson = contentType?.includes("application/json");

        if (!response.ok) {
          // A 401 during logout is expected: the user's session may already be
          // invalidated by Clerk, so we treat it as a successful logout.
          if (response.status === 401 && action === "logout") {
            console.log(`[PRESENCE] Logout recorded (session already cleared):`, userIdToSend || "no user");
            consecutiveErrorsRef.current = 0;
          } else if (response.status === 401) {
            // A 401 for heartbeat/login means the Clerk session token is
            // temporarily invalid (common during token refresh). Don't count
            // it as an error so the heartbeat continues and self-recovers.
            console.warn(`[PRESENCE] 401 on ${action} — token may be refreshing, will retry`);
            consecutiveErrorsRef.current = 0;
          } else if (isJson) {
            const data = await response.json();
            console.error(`[PRESENCE] Failed to record ${action}:`, response.status, data);
            consecutiveErrorsRef.current += 1;
          } else {
            const text = await response.text();
            console.error(`[PRESENCE] Failed to record ${action}:`, response.status, text.slice(0, 200));
            consecutiveErrorsRef.current += 1;
          }

          if (consecutiveErrorsRef.current >= 3 && action === "heartbeat") {
            console.warn(`[PRESENCE] Too many consecutive errors (${consecutiveErrorsRef.current}), stopping heartbeat temporarily`);
            stopHeartbeat();
            setTimeout(() => {
              if (userId && heartbeatIntervalRef.current === null) {
                console.log("[PRESENCE] Retrying heartbeat after error cooldown");
                consecutiveErrorsRef.current = 0;
                startHeartbeat();
              }
            }, 60000);
          }
        } else {
          consecutiveErrorsRef.current = 0;
        }
      } catch (error) {
        console.error(`[PRESENCE] Error recording ${action}:`, error);
        consecutiveErrorsRef.current += 1;
      } finally {
        recordingRef.current = false;
      }
    };

    const startHeartbeat = () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }

      heartbeatIntervalRef.current = setInterval(() => {
        recordPresence("heartbeat");
      }, 30000);

      console.log("[PRESENCE] Heartbeat started");
    };

    const stopHeartbeat = () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
        console.log("[PRESENCE] Heartbeat stopped");
      }
    };

    if (userId && userId !== previousUserIdRef.current) {
      logAuthDiagnostic({
        event: "session_initialized",
        layer: "client",
        userId,
        reason: "Clerk client session active",
      });
      recordPresence("login");
      startHeartbeat();
      previousUserIdRef.current = userId;
    } else if (!userId && previousUserIdRef.current) {
      // User signed out: stop playback and clear state
      logAuthDiagnostic({
        event: "explicit_logout",
        layer: "client",
        userId: previousUserIdRef.current,
        reason: "Clerk userId transitioned to signed out",
      });
      try {
        usePlayerStore.getState().reset();
      } catch (e) {
        console.warn("[PRESENCE] Error resetting player state on user logout:", e);
      }
      recordPresence("logout");
      stopHeartbeat();
      previousUserIdRef.current = null;
    } else if (userId) {
      if (!heartbeatIntervalRef.current) {
        startHeartbeat();
      }
    }

    // Immediate heartbeat when user returns to tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && userId) {
        recordPresence("heartbeat");
      }
    };

    // Immediate heartbeat when internet reconnects
    const handleOnline = () => {
      if (userId) {
        console.log("[PRESENCE] Network online detected, resuming heartbeat");
        recordPresence("heartbeat");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);

    return () => {
      // NOTE: Unmount must NOT send 'logout'! Device shutdown or page navigation is not explicit logout.
      stopHeartbeat();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
    };
  }, [userId, isLoaded]);
}

