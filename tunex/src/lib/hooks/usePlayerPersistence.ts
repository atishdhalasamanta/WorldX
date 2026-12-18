"use client";

import { useEffect } from "react";
import { usePlayerStore, type RepeatMode, type EqPreset, type PlayerAppearanceMode, type VisualizerStyle } from "@/lib/playerStore";

const STORAGE_KEY = "tunex-player-settings-v2";

export interface SupportedPlayerSettings {
  volume: number;
  isMuted: boolean;
  playbackSpeed: number;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  crossfadeEnabled: boolean;
  crossfadeDuration: number;
  gaplessPlayback: boolean;
  eqPreset: EqPreset;
  appearanceMode: PlayerAppearanceMode;
  visualizerStyle: VisualizerStyle;
  autoplayEnabled: boolean;
}

const VALID_REPEAT_MODES: RepeatMode[] = ["off", "all", "one"];
const VALID_EQ_PRESETS: EqPreset[] = [
  "flat",
  "bass_boost",
  "pop",
  "rock",
  "balanced",
  "vocal_clarity",
  "acoustic",
  "electronic",
  "classical",
  "custom",
];
const VALID_APPEARANCE_MODES: PlayerAppearanceMode[] = ["dynamic", "immersive", "focus", "visualizer"];
const VALID_VISUALIZER_STYLES: VisualizerStyle[] = ["bars", "waveform", "circular", "spectrum", "aurora", "minimal"];

export function validatePlayerSettings(raw: unknown): Partial<SupportedPlayerSettings> {
  if (!raw || typeof raw !== "object") return {};
  const data = raw as Record<string, unknown>;
  const validated: Partial<SupportedPlayerSettings> = {};

  if (typeof data.volume === "number" && !isNaN(data.volume)) {
    validated.volume = Math.max(0, Math.min(100, Math.round(data.volume)));
  }

  if (typeof data.isMuted === "boolean") {
    validated.isMuted = data.isMuted;
  }

  if (typeof data.playbackSpeed === "number" && !isNaN(data.playbackSpeed)) {
    validated.playbackSpeed = Math.max(0.5, Math.min(2.0, Number(data.playbackSpeed.toFixed(2))));
  }

  if (typeof data.repeatMode === "string" && VALID_REPEAT_MODES.includes(data.repeatMode as RepeatMode)) {
    validated.repeatMode = data.repeatMode as RepeatMode;
  }

  if (typeof data.isShuffle === "boolean") {
    validated.isShuffle = data.isShuffle;
  }

  if (typeof data.crossfadeEnabled === "boolean") {
    validated.crossfadeEnabled = data.crossfadeEnabled;
  }

  if (typeof data.crossfadeDuration === "number" && !isNaN(data.crossfadeDuration)) {
    validated.crossfadeDuration = Math.max(1, Math.min(12, Math.round(data.crossfadeDuration)));
  }

  if (typeof data.gaplessPlayback === "boolean") {
    validated.gaplessPlayback = data.gaplessPlayback;
  }

  if (typeof data.eqPreset === "string" && VALID_EQ_PRESETS.includes(data.eqPreset as EqPreset)) {
    validated.eqPreset = data.eqPreset as EqPreset;
  }

  if (typeof data.appearanceMode === "string" && VALID_APPEARANCE_MODES.includes(data.appearanceMode as PlayerAppearanceMode)) {
    validated.appearanceMode = data.appearanceMode as PlayerAppearanceMode;
  }

  if (typeof data.visualizerStyle === "string" && VALID_VISUALIZER_STYLES.includes(data.visualizerStyle as VisualizerStyle)) {
    validated.visualizerStyle = data.visualizerStyle as VisualizerStyle;
  }

  if (typeof data.autoplayEnabled === "boolean") {
    validated.autoplayEnabled = data.autoplayEnabled;
  }

  return validated;
}

export function usePlayerPersistence() {
  // 1. Restore only genuinely supported settings on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;

      const parsed = JSON.parse(stored);
      const settings = validatePlayerSettings(parsed);
      const store = usePlayerStore.getState();

      if (typeof settings.volume === "number") store.setVolume(settings.volume);
      if (typeof settings.isMuted === "boolean") store.setIsMuted(settings.isMuted);
      if (typeof settings.playbackSpeed === "number") store.setPlaybackSpeed(settings.playbackSpeed);
      if (settings.repeatMode) store.setRepeatMode(settings.repeatMode);
      if (typeof settings.isShuffle === "boolean") store.setIsShuffle(settings.isShuffle);
      if (typeof settings.crossfadeEnabled === "boolean") store.setCrossfadeEnabled(settings.crossfadeEnabled);
      if (typeof settings.crossfadeDuration === "number") store.setCrossfadeDuration(settings.crossfadeDuration);
      if (typeof settings.gaplessPlayback === "boolean") store.setGaplessPlayback(settings.gaplessPlayback);
      if (settings.eqPreset) store.setEqPreset(settings.eqPreset);
      if (settings.appearanceMode) store.setAppearanceMode(settings.appearanceMode);
      if (settings.visualizerStyle) store.setVisualizerStyle(settings.visualizerStyle);
      if (typeof settings.autoplayEnabled === "boolean") store.setAutoplayEnabled(settings.autoplayEnabled);
    } catch (e) {
      console.warn("[TuneX] Could not restore player settings:", e);
    }
  }, []);

  // 2. Persist genuine settings dynamically on store changes
  useEffect(() => {
    const handleStorage = () => {
      try {
        const state = usePlayerStore.getState();
        const supportedSettings: SupportedPlayerSettings = {
          volume: state.volume,
          isMuted: state.isMuted,
          playbackSpeed: state.playbackSpeed,
          repeatMode: state.repeatMode,
          isShuffle: state.isShuffle,
          crossfadeEnabled: state.crossfadeEnabled,
          crossfadeDuration: state.crossfadeDuration,
          gaplessPlayback: state.gaplessPlayback,
          eqPreset: state.eqPreset,
          appearanceMode: state.appearanceMode,
          visualizerStyle: state.visualizerStyle,
          autoplayEnabled: state.autoplayEnabled,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(supportedSettings));
      } catch {
        // Non-fatal if localStorage is disabled/full
      }
    };

    // Initial write
    handleStorage();

    // Subscribe to store updates with latest state
    const unsubscribe = usePlayerStore.subscribe(handleStorage);
    return unsubscribe;
  }, []);
}
