"use client";

import * as audioEngine from "@/lib/audioEngine";
import { usePlayerStore } from "@/lib/playerStore";

type TimelineListener = (timeMs: number) => void;

let registeredAudioEl: HTMLAudioElement | null = null;
let registeredVideoEl: HTMLVideoElement | null = null;
let activePreviewAudioEl: HTMLAudioElement | null = null;
let onPreviewInterrupted: (() => void) | null = null;
const listeners = new Set<TimelineListener>();
let rafId: number | null = null;

/**
 * Registers the primary <audio> and <video> elements controlled by MusicPlayer
 * so every lyrics and player surface reads and seeks the exact authoritative media element.
 */
export function registerPlaybackMediaElements(
  audioEl: HTMLAudioElement | null,
  videoEl: HTMLVideoElement | null
): void {
  registeredAudioEl = audioEl;
  registeredVideoEl = videoEl;
}

/**
 * Returns the currently registered primary audio and video media elements.
 */
export function getRegisteredMediaElements(): {
  audioEl: HTMLAudioElement | null;
  videoEl: HTMLVideoElement | null;
} {
  return {
    audioEl: registeredAudioEl || audioEngine.getAudioElement(),
    videoEl: registeredVideoEl,
  };
}

/**
 * Registers a transient preview <audio> element (e.g. ContextPreview, SongPicker)
 * and pauses the global player so two audio streams never play simultaneously.
 */
export function registerActivePreviewAudio(
  previewEl: HTMLAudioElement | null,
  onInterrupted?: () => void
): void {
  if (activePreviewAudioEl && activePreviewAudioEl !== previewEl) {
    try {
      activePreviewAudioEl.pause();
    } catch {}
    try {
      onPreviewInterrupted?.();
    } catch {}
  }

  activePreviewAudioEl = previewEl;
  onPreviewInterrupted = onInterrupted ?? null;

  if (previewEl) {
    const store = usePlayerStore.getState();
    if (store.isPlaying) {
      store.setIsPlaying(false);
    }
    audioEngine.pause();
    if (registeredVideoEl && !registeredVideoEl.paused) {
      try {
        registeredVideoEl.pause();
      } catch {}
    }
  }
}

/**
 * Pauses any active transient preview <audio> element when global playback starts.
 */
export function pauseActivePreviewAudio(): void {
  if (!activePreviewAudioEl) return;
  try {
    activePreviewAudioEl.pause();
  } catch {}
  try {
    onPreviewInterrupted?.();
  } catch {}
  activePreviewAudioEl = null;
  onPreviewInterrupted = null;
}

/**
 * Seeks the authoritative active media element (and keeps any secondary element aligned),
 * updates PlayerStore.currentTime, and notifies all 60fps timeline subscribers.
 */
export function seekActiveMedia(timeSec: number): number {
  if (!Number.isFinite(timeSec)) return 0;

  const state = usePlayerStore.getState();
  const { audioEl, videoEl } = getRegisteredMediaElements();

  const activeEl = state.playerMode === "video" && videoEl ? videoEl : audioEl;
  const maxDuration =
    activeEl && Number.isFinite(activeEl.duration) && activeEl.duration > 0
      ? activeEl.duration
      : state.duration > 0
        ? state.duration
        : Infinity;

  const clamped = Math.max(0, Math.min(timeSec, maxDuration));

  if (videoEl) {
    const vDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : clamped;
    try {
      videoEl.currentTime = Math.max(0, Math.min(clamped, vDur));
    } catch {}
  }

  if (audioEl) {
    const aDur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : clamped;
    const safeAudio = Math.max(0, Math.min(clamped, aDur));
    try {
      audioEl.currentTime = safeAudio;
    } catch {}
    audioEngine.seek(safeAudio);
  }

  state.setCurrentTime(clamped);
  notifyPlaybackTimelineUpdate(clamped);
  return clamped;
}

/**
 * Returns the authoritative playback time in milliseconds from the currently active
 * media element (direct <video> in video mode, otherwise <audio>).
 */
export function getActivePlaybackTimeMs(fallbackTimeSec?: number): number {
  const state = usePlayerStore.getState();
  const audioEl = registeredAudioEl || audioEngine.getAudioElement();
  const videoEl = registeredVideoEl;

  if (state.playerMode === "video" && videoEl && videoEl.readyState >= 1) {
    const t = videoEl.currentTime;
    if (Number.isFinite(t) && t >= 0) {
      return t * 1000;
    }
  }

  if (audioEl && (audioEl.readyState >= 1 || audioEl.currentTime > 0)) {
    const t = audioEl.currentTime;
    if (Number.isFinite(t) && t >= 0) {
      return t * 1000;
    }
  }

  if (typeof fallbackTimeSec === "number" && Number.isFinite(fallbackTimeSec)) {
    return Math.max(0, fallbackTimeSec * 1000);
  }

  return Math.max(0, (state.currentTime || 0) * 1000);
}

function broadcastTick() {
  const timeMs = getActivePlaybackTimeMs();
  for (const fn of [...listeners]) {
    try {
      fn(timeMs);
    } catch {
      // ignore subscriber errors
    }
  }
}

function loop() {
  broadcastTick();
  const state = usePlayerStore.getState();
  if (listeners.size > 0 && state.isPlaying) {
    rafId = window.requestAnimationFrame(loop);
  } else {
    rafId = null;
  }
}

export function ensureTimelineLoop(): void {
  if (typeof window === "undefined") return;
  const state = usePlayerStore.getState();
  if (listeners.size > 0 && state.isPlaying && rafId === null) {
    rafId = window.requestAnimationFrame(loop);
  } else {
    broadcastTick();
  }
}

/**
 * Immediately pushes a timeline update to all karaoke consumers
 * (called on seek, pause, resume, playbackRate change, and audio/video mode switch).
 */
export function notifyPlaybackTimelineUpdate(explicitTimeSec?: number): void {
  if (typeof window === "undefined") return;
  const timeMs =
    typeof explicitTimeSec === "number" && Number.isFinite(explicitTimeSec)
      ? Math.max(0, explicitTimeSec * 1000)
      : getActivePlaybackTimeMs();

  for (const fn of [...listeners]) {
    try {
      fn(timeMs);
    } catch {
      // ignore
    }
  }
  ensureTimelineLoop();
}

/**
 * Subscribes a high-precision 60fps playback tick listener (active while playing).
 */
export function subscribePlaybackTimeline(listener: TimelineListener): () => void {
  listeners.add(listener);
  listener(getActivePlaybackTimeMs());

  const unsubStore = usePlayerStore.subscribe((state, prevState) => {
    if (
      state.isPlaying !== prevState.isPlaying ||
      state.playerMode !== prevState.playerMode ||
      state.playbackSpeed !== prevState.playbackSpeed ||
      state.currentSong?.id !== prevState.currentSong?.id
    ) {
      ensureTimelineLoop();
    }
  });

  ensureTimelineLoop();

  return () => {
    listeners.delete(listener);
    unsubStore();
    if (listeners.size === 0 && rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}
