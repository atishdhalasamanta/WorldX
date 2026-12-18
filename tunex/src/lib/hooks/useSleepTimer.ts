"use client";

import { useEffect, useRef, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { usePlayerStore } from "@/lib/playerStore";
import { useClerkSupabaseClient } from "@/lib/supabase/clerk-client";
import { toast } from "sonner";

const TIMER_STORAGE_KEY = "tunex_sleep_timer_state_v1";

interface SavedTimerState {
  mode: "minutes" | "end_of_track";
  duration: number | null;
  startedAt: number;
  endsAt: number | null;
  userId?: string | null;
}

export function useSleepTimer() {
  const { userId, isLoaded } = useAuth();
  const supabase = useClerkSupabaseClient();
  const hasRestoredRef = useRef(false);
  const previousExpiryHandledRef = useRef<number | null>(null);

  const {
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerDuration,
    sleepTimerStartedAt,
    sleepTimerEndsAt,
    sleepTimerRemaining,
    startSleepTimer,
    cancelSleepTimer,
    updateSleepTimerRemaining,
    handleSleepTimerExpiry,
  } = usePlayerStore();

  /**
   * Log analytics events safely to analytics_events table
   */
  const logTimerEvent = useCallback(
    async (eventType: string, metadata: Record<string, unknown> = {}) => {
      try {
        if (!supabase) return;
        await supabase.from("analytics_events").insert({
          event_type: eventType,
          metadata: {
            ...metadata,
            client: "web",
            timestamp: new Date().toISOString(),
          },
        });
      } catch (err) {
        console.warn("[SleepTimer] Failed to log event:", err);
      }
    },
    [supabase]
  );

  /**
   * Safe timer expiry trigger with toast notification
   */
  const triggerTimerExpiry = useCallback(
    (reason: "fixed_timer" | "end_of_track" = "fixed_timer") => {
      handleSleepTimerExpiry();
      if (typeof window !== "undefined") {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      }

      logTimerEvent("sleep_timer_completed", { reason });

      toast("🌙 Sleep Timer finished", {
        description: "Playback has been automatically paused.",
        duration: 5000,
      });
    },
    [handleSleepTimerExpiry, logTimerEvent]
  );

  /**
   * Restore active timer from localStorage on page refresh
   */
  useEffect(() => {
    if (typeof window === "undefined" || hasRestoredRef.current) return;
    hasRestoredRef.current = true;

    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (!raw) return;
      const saved: SavedTimerState = JSON.parse(raw);

      // Verify if saved timer belongs to currently logged in user (if userId is available)
      if (saved.userId && userId && saved.userId !== userId) {
        localStorage.removeItem(TIMER_STORAGE_KEY);
        return;
      }

      if (saved.mode === "end_of_track") {
        startSleepTimer(-1, "end_of_track");
      } else if (saved.mode === "minutes" && saved.endsAt) {
        const now = Date.now();
        if (now >= saved.endsAt) {
          // Timer already expired while away/closed
          localStorage.removeItem(TIMER_STORAGE_KEY);
          handleSleepTimerExpiry();
        } else {
          // Calculate remaining duration
          const remainingMinutes = (saved.endsAt - now) / (60 * 1000);
          startSleepTimer(remainingMinutes, "minutes");
        }
      }
    } catch (e) {
      console.warn("[SleepTimer] Error restoring timer state:", e);
      localStorage.removeItem(TIMER_STORAGE_KEY);
    }
  }, [userId, startSleepTimer, handleSleepTimerExpiry]);

  /**
   * Synchronize active timer state to localStorage
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!sleepTimerEnabled || sleepTimerMode === "off") {
      localStorage.removeItem(TIMER_STORAGE_KEY);
      return;
    }

    const stateToSave: SavedTimerState = {
      mode: sleepTimerMode,
      duration: sleepTimerDuration,
      startedAt: sleepTimerStartedAt ?? Date.now(),
      endsAt: sleepTimerEndsAt,
      userId: userId ?? null,
    };

    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(stateToSave));
  }, [
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerDuration,
    sleepTimerStartedAt,
    sleepTimerEndsAt,
    userId,
  ]);

  /**
   * Single reliable tick mechanism using timestamps
   */
  useEffect(() => {
    if (!sleepTimerEnabled || sleepTimerMode !== "minutes" || !sleepTimerEndsAt) {
      return;
    }

    // Initial check
    const now = Date.now();
    if (now >= sleepTimerEndsAt) {
      if (previousExpiryHandledRef.current !== sleepTimerEndsAt) {
        previousExpiryHandledRef.current = sleepTimerEndsAt;
        triggerTimerExpiry("fixed_timer");
      }
      return;
    }

    updateSleepTimerRemaining();

    const intervalId = setInterval(() => {
      const currentTime = Date.now();
      if (currentTime >= sleepTimerEndsAt) {
        clearInterval(intervalId);
        if (previousExpiryHandledRef.current !== sleepTimerEndsAt) {
          previousExpiryHandledRef.current = sleepTimerEndsAt;
          triggerTimerExpiry("fixed_timer");
        }
      } else {
        updateSleepTimerRemaining();
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerEndsAt,
    updateSleepTimerRemaining,
    triggerTimerExpiry,
  ]);

  /**
   * Handle tab visibility / focus change to prevent lag or tab backgrounding delay
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleCheckOnFocus = () => {
      if (!sleepTimerEnabled || sleepTimerMode !== "minutes" || !sleepTimerEndsAt) {
        return;
      }
      if (Date.now() >= sleepTimerEndsAt) {
        if (previousExpiryHandledRef.current !== sleepTimerEndsAt) {
          previousExpiryHandledRef.current = sleepTimerEndsAt;
          triggerTimerExpiry("fixed_timer");
        }
      } else {
        updateSleepTimerRemaining();
      }
    };

    window.addEventListener("focus", handleCheckOnFocus);
    document.addEventListener("visibilitychange", handleCheckOnFocus);

    return () => {
      window.removeEventListener("focus", handleCheckOnFocus);
      document.removeEventListener("visibilitychange", handleCheckOnFocus);
    };
  }, [
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerEndsAt,
    updateSleepTimerRemaining,
    triggerTimerExpiry,
  ]);

  /**
   * Handle logout state cleanup
   */
  useEffect(() => {
    if (isLoaded && !userId) {
      cancelSleepTimer();
      if (typeof window !== "undefined") {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    }
  }, [userId, isLoaded, cancelSleepTimer]);

  /**
   * Load user default preferences on login
   */
  useEffect(() => {
    if (!isLoaded || !userId || !supabase) return;

    const fetchUserSettings = async () => {
      try {
        const { data, error } = await supabase
          .from("user_player_settings")
          .select("*")
          .eq("clerk_user_id", userId)
          .single();

        if (error && error.code !== "PGRST116") {
          console.warn("[SleepTimer] Error fetching user settings:", error);
          return;
        }

        if (data) {
          // Options loaded into local store / context if user preference defaults exist
          console.log("[SleepTimer] Loaded user preferences:", data);
        }
      } catch (err) {
        console.warn("[SleepTimer] Failed to fetch settings:", err);
      }
    };

    fetchUserSettings();
  }, [userId, isLoaded, supabase]);

  return {
    sleepTimerEnabled,
    sleepTimerMode,
    sleepTimerDuration,
    sleepTimerStartedAt,
    sleepTimerEndsAt,
    sleepTimerRemaining,
    triggerTimerExpiry,
  };
}
