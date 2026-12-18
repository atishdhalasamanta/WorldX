"use client";

import { useCallback, useSyncExternalStore } from "react";

export type ListeningScene = "aurora" | "deep_space" | "midnight" | "pulse" | "cinema";
export type AmbientGlowIntensity = "off" | "subtle" | "medium" | "vibrant";
export type ArtworkSize = "compact" | "balanced" | "cinema";

export interface FullscreenPreferences {
  scene: ListeningScene;
  glowIntensity: AmbientGlowIntensity;
  artworkSize: ArtworkSize;
  showCenterVisualizer: boolean;
  precisionToolsEnabled: boolean;
  reducedMotionOverride: boolean | null; // null = use system
}

const STORAGE_KEY = "tunex-fullscreen-preferences-v1";

const DEFAULT_PREFERENCES: FullscreenPreferences = {
  scene: "aurora",
  glowIntensity: "medium",
  artworkSize: "balanced",
  showCenterVisualizer: true,
  precisionToolsEnabled: true,
  reducedMotionOverride: null,
};

let cachedRaw: string | null = null;
let cachedPreferences: FullscreenPreferences = DEFAULT_PREFERENCES;

function getPreferencesSnapshot(): FullscreenPreferences {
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
      };
    }
  } catch {
    cachedPreferences = DEFAULT_PREFERENCES;
  }
  return cachedPreferences;
}

function getServerSnapshot(): FullscreenPreferences {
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

function updatePreferences(updater: (prev: FullscreenPreferences) => FullscreenPreferences): void {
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
    // Ignore quota errors
  }
}

export function useFullscreenPreferences() {
  const preferences = useSyncExternalStore(subscribe, getPreferencesSnapshot, getServerSnapshot);

  const setScene = useCallback((scene: ListeningScene) => {
    updatePreferences((prev) => ({ ...prev, scene }));
  }, []);

  const setGlowIntensity = useCallback((glowIntensity: AmbientGlowIntensity) => {
    updatePreferences((prev) => ({ ...prev, glowIntensity }));
  }, []);

  const setArtworkSize = useCallback((artworkSize: ArtworkSize) => {
    updatePreferences((prev) => ({ ...prev, artworkSize }));
  }, []);

  const setShowCenterVisualizer = useCallback((showCenterVisualizer: boolean) => {
    updatePreferences((prev) => ({ ...prev, showCenterVisualizer }));
  }, []);

  const setPrecisionToolsEnabled = useCallback((precisionToolsEnabled: boolean) => {
    updatePreferences((prev) => ({ ...prev, precisionToolsEnabled }));
  }, []);

  const setReducedMotionOverride = useCallback((reducedMotionOverride: boolean | null) => {
    updatePreferences((prev) => ({ ...prev, reducedMotionOverride }));
  }, []);

  const resetPreferences = useCallback(() => {
    updatePreferences(() => DEFAULT_PREFERENCES);
  }, []);

  return {
    preferences,
    scene: preferences.scene,
    setScene,
    glowIntensity: preferences.glowIntensity,
    setGlowIntensity,
    artworkSize: preferences.artworkSize,
    setArtworkSize,
    showCenterVisualizer: preferences.showCenterVisualizer,
    setShowCenterVisualizer,
    precisionToolsEnabled: preferences.precisionToolsEnabled,
    setPrecisionToolsEnabled,
    reducedMotionOverride: preferences.reducedMotionOverride,
    setReducedMotionOverride,
    resetPreferences,
  };
}
