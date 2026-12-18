"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/lib/playerStore";
import { useActiveDeviceSessionId } from "./useDeviceSession";

/**
 * Hook to sync player state with device session
 * Updates the device_sessions table with current song, playback position, and state
 */
export function usePlayerDeviceSync() {
  const { sessionId } = useActiveDeviceSessionId();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const activeDeviceSessionId = usePlayerStore((state) => state.activeDeviceSessionId);

  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousStateRef = useRef({
    songId: null as string | null,
    isPlaying: false,
    currentTime: 0,
  });

  useEffect(() => {
    if (!sessionId) return;

    // Initialize active device session ID in player store
    if (!activeDeviceSessionId) {
      usePlayerStore.getState().setActiveDeviceSessionId(sessionId);
    }

    const syncDeviceState = async () => {
      if (!sessionId) return;

      const songId = currentSong?.id || null;
      const { songId: prevSongId, isPlaying: prevPlaying, currentTime: prevTime } = previousStateRef.current;

      // Only sync if state changed
      if (
        songId === prevSongId &&
        isPlaying === prevPlaying &&
        Math.abs(currentTime - prevTime) < 1
      ) {
        return;
      }

      try {
        const response = await fetch("/api/devices", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            isOnline: true,
            currentSongId: songId,
            playbackPosition: currentTime,
            isPlaying: isPlaying,
          }),
        });

        if (response.ok) {
          previousStateRef.current = {
            songId,
            isPlaying,
            currentTime,
          };
        }
      } catch (error) {
        console.error("[PLAYER DEVICE SYNC] Error syncing device state:", error);
      }
    };

    // Sync immediately when state changes
    syncDeviceState();

    // Set up interval for periodic sync (every 10 seconds)
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
    }

    syncIntervalRef.current = setInterval(() => {
      syncDeviceState();
    }, 10000);

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [sessionId, currentSong, isPlaying, currentTime, activeDeviceSessionId]);
}
