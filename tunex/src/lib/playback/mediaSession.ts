"use client";

import type { Song } from "@/lib/playerStore";

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPreviousTrack: () => void;
  onNextTrack: () => void;
  onSeekTo: (timeSec: number) => void;
  onSeekBackward: (offsetSec?: number) => void;
  onSeekForward: (offsetSec?: number) => void;
  onStop?: () => void;
}

function isMediaSessionSupported(): boolean {
  return typeof navigator !== "undefined" && "mediaSession" in navigator;
}

function resolveArtworkUrl(src: string | undefined): string | null {
  if (!src || typeof window === "undefined") return null;
  try {
    return new URL(src, window.location.origin).href;
  } catch {
    return null;
  }
}

export function syncMediaSessionMetadata(song: Song | null): void {
  if (!isMediaSessionSupported()) return;

  try {
    if (!song) {
      navigator.mediaSession.metadata = null;
      return;
    }

    const artworkUrl = resolveArtworkUrl(song.image || song.cover_url);
    const artwork: MediaImage[] = artworkUrl
      ? [
          { src: artworkUrl, sizes: "96x96" },
          { src: artworkUrl, sizes: "192x192" },
          { src: artworkUrl, sizes: "512x512" },
        ]
      : [];

    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title || "TuneX Track",
      artist: song.artist || "TuneX Artist",
      album: song.album || "TuneX",
      artwork,
    });
  } catch {
    // Some browsers throw if MediaMetadata is restricted in embedded contexts
  }
}

export function syncMediaSessionPlaybackState(isPlaying: boolean, hasSong: boolean): void {
  if (!isMediaSessionSupported()) return;
  try {
    navigator.mediaSession.playbackState = !hasSong
      ? "none"
      : isPlaying
        ? "playing"
        : "paused";
  } catch {
    // Ignore unsupported playbackState assignments
  }
}

export function syncMediaSessionPosition(
  duration: number,
  position: number,
  playbackRate: number
): void {
  if (!isMediaSessionSupported() || typeof navigator.mediaSession.setPositionState !== "function") {
    return;
  }

  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) {
    return;
  }

  const safeRate = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
  const safePosition = Math.max(0, Math.min(position, duration));

  try {
    navigator.mediaSession.setPositionState({
      duration,
      playbackRate: safeRate,
      position: safePosition,
    });
  } catch {
    // Ignore invalid position state errors during rapid track transitions
  }
}

export function registerMediaSessionHandlers(handlers: MediaSessionHandlers): () => void {
  if (!isMediaSessionSupported()) {
    return () => {};
  }

  const ms = navigator.mediaSession;
  const actions: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
    ["play", () => handlers.onPlay()],
    ["pause", () => handlers.onPause()],
    ["previoustrack", () => handlers.onPreviousTrack()],
    ["nexttrack", () => handlers.onNextTrack()],
    [
      "seekto",
      (details) => {
        if (typeof details.seekTime === "number" && Number.isFinite(details.seekTime)) {
          handlers.onSeekTo(details.seekTime);
        }
      },
    ],
    [
      "seekbackward",
      (details) => {
        handlers.onSeekBackward(details.seekOffset ?? 10);
      },
    ],
    [
      "seekforward",
      (details) => {
        handlers.onSeekForward(details.seekOffset ?? 10);
      },
    ],
    [
      "stop",
      () => {
        if (handlers.onStop) {
          handlers.onStop();
        } else {
          handlers.onPause();
        }
      },
    ],
  ];

  for (const [action, handler] of actions) {
    try {
      ms.setActionHandler(action, handler);
    } catch {
      // Unsupported MediaSessionAction in this browser
    }
  }

  return () => {
    for (const [action] of actions) {
      try {
        ms.setActionHandler(action, null);
      } catch {
        // Ignore cleanup errors
      }
    }
  };
}
