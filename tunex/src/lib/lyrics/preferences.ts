"use client";

import { useCallback, useSyncExternalStore } from "react";

export type LyricsFontSize = "sm" | "md" | "lg" | "xl";
export type LyricsBackgroundTheme = "album-blur" | "midnight" | "cyber-cyan" | "electric-indigo" | "minimal";

export interface LyricsPreferences {
  fontSize: LyricsFontSize;
  autoScroll: boolean;
  glowEnabled: boolean;
  backgroundTheme: LyricsBackgroundTheme;
  dualLanguage: boolean;
  globalOffset: number; // in seconds
  songOffsets: Record<string, number>; // songId -> offset in seconds
}

const STORAGE_KEY = "tunex-lyrics-preferences-v1";

const DEFAULT_PREFERENCES: LyricsPreferences = {
  fontSize: "lg",
  autoScroll: true,
  glowEnabled: true,
  backgroundTheme: "album-blur",
  dualLanguage: false,
  globalOffset: 0,
  songOffsets: {},
};

let cachedRaw: string | null = null;
let cachedPreferences: LyricsPreferences = DEFAULT_PREFERENCES;

function getPreferencesSnapshot(): LyricsPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedPreferences;
    cachedRaw = raw;
    if (!raw) {
      cachedPreferences = DEFAULT_PREFERENCES;
    } else {
      const parsed = JSON.parse(raw);
      cachedPreferences = {
        ...DEFAULT_PREFERENCES,
        ...parsed,
        songOffsets: parsed.songOffsets || {},
      };
    }
  } catch {
    cachedPreferences = DEFAULT_PREFERENCES;
  }
  return cachedPreferences;
}

function getServerSnapshot(): LyricsPreferences {
  return DEFAULT_PREFERENCES;
}

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function savePreferences(updater: (prev: LyricsPreferences) => LyricsPreferences): void {
  if (typeof window === "undefined") return;
  try {
    const current = getPreferencesSnapshot();
    const updated = updater(current);
    const raw = JSON.stringify(updated);
    cachedRaw = raw;
    cachedPreferences = updated;
    window.localStorage.setItem(STORAGE_KEY, raw);
    listeners.forEach((listener) => listener());
  } catch {
    // Ignore quota or private-browsing errors
  }
}

export function useLyricsPreferences(songId?: string) {
  const preferences = useSyncExternalStore(subscribe, getPreferencesSnapshot, getServerSnapshot);

  const setFontSize = useCallback((fontSize: LyricsFontSize) => {
    savePreferences((prev) => ({ ...prev, fontSize }));
  }, []);

  const setAutoScroll = useCallback((autoScroll: boolean) => {
    savePreferences((prev) => ({ ...prev, autoScroll }));
  }, []);

  const setGlowEnabled = useCallback((glowEnabled: boolean) => {
    savePreferences((prev) => ({ ...prev, glowEnabled }));
  }, []);

  const setBackgroundTheme = useCallback((backgroundTheme: LyricsBackgroundTheme) => {
    savePreferences((prev) => ({ ...prev, backgroundTheme }));
  }, []);

  const setDualLanguage = useCallback((dualLanguage: boolean) => {
    savePreferences((prev) => ({ ...prev, dualLanguage }));
  }, []);

  const currentSongOffset = songId && preferences.songOffsets[songId] !== undefined
    ? preferences.songOffsets[songId]
    : preferences.globalOffset;

  const setTimingOffset = useCallback((offset: number) => {
    const clamped = Math.max(-10, Math.min(10, Math.round(offset * 100) / 100));
    savePreferences((prev) => ({
      ...prev,
      songOffsets: songId
        ? { ...prev.songOffsets, [songId]: clamped }
        : prev.songOffsets,
      globalOffset: !songId ? clamped : prev.globalOffset,
    }));
  }, [songId]);

  const adjustOffset = useCallback((deltaSeconds: number) => {
    setTimingOffset(currentSongOffset + deltaSeconds);
  }, [currentSongOffset, setTimingOffset]);

  const resetTimingOffset = useCallback(() => {
    savePreferences((prev) => {
      const newOffsets = { ...prev.songOffsets };
      if (songId) {
        delete newOffsets[songId];
      }
      return {
        ...prev,
        songOffsets: newOffsets,
        globalOffset: !songId ? 0 : prev.globalOffset,
      };
    });
  }, [songId]);

  return {
    fontSize: preferences.fontSize,
    setFontSize,
    autoScroll: preferences.autoScroll,
    setAutoScroll,
    glowEnabled: preferences.glowEnabled,
    setGlowEnabled,
    backgroundTheme: preferences.backgroundTheme,
    setBackgroundTheme,
    dualLanguage: preferences.dualLanguage,
    setDualLanguage,
    timingOffset: currentSongOffset,
    setTimingOffset,
    adjustOffset,
    resetTimingOffset,
  };
}
