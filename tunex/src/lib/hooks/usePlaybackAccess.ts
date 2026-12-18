"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import {
  usePlayerStore,
  type PlaybackContext,
  type RecommendationExplanation,
  type Song,
} from "@/lib/playerStore";
import {
  clearPendingPlayback,
  savePendingPlayback,
  type PendingPlaybackInput,
} from "@/lib/stores/playbackAuthStore";
import {
  authorizeAndPlayCollection,
  authorizeAndPlaySong,
  getCurrentSafeOriginPath,
  type PlaySongOptions,
} from "@/lib/playback/client";

/**
 * `usePlaybackAccess` — the centralized authentication gatekeeper for all playback actions.
 *
 * - Authenticated users: authorizes the requested song/collection on the server
 *   and initiates playback via PlayerStore.
 * - Guest users: securely saves the requested song ID and context in sessionStorage,
 *   then redirects to `/user/login?redirect_url=...` so playback starts automatically
 *   upon successful login.
 */
export function usePlaybackAccess() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  const isReady = Boolean(isLoaded && isSignedIn);

  const redirectToLogin = useCallback(
    (pending?: Omit<PendingPlaybackInput, "originPath">) => {
      const originPath = getCurrentSafeOriginPath();
      if (pending?.songId) {
        savePendingPlayback({
          ...pending,
          originPath,
        });
      }
      router.push(`/user/login?redirect_url=${encodeURIComponent(originPath)}`);
    },
    [router]
  );

  const requestPlayback = useCallback(
    (
      action: () => void,
      pendingMeta?: Omit<PendingPlaybackInput, "originPath">
    ): boolean => {
      if (!isLoaded) return false;
      if (isSignedIn) {
        action();
        return true;
      }
      redirectToLogin(pendingMeta);
      return false;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const playSong = useCallback(
    async (song: Song, options: PlaySongOptions = {}): Promise<boolean> => {
      if (!isLoaded || !song?.id) return false;

      if (!isSignedIn) {
        redirectToLogin({
          songId: String(song.id),
          songTitle: song.title,
          openFullScreen: options.openFullScreen,
          startInVideoMode: options.startInVideoMode,
          context: options.context,
        });
        return false;
      }

      return authorizeAndPlaySong(song, options);
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const playCollection = useCallback(
    async (
      songs: Song[],
      startIndex = 0,
      context?: PlaybackContext
    ): Promise<boolean> => {
      if (!isLoaded) return false;
      const safeSongs = Array.isArray(songs) ? songs.filter((s) => Boolean(s && s.id)) : [];
      if (safeSongs.length === 0) return false;

      const safeIndex = Math.max(0, Math.min(startIndex, safeSongs.length - 1));
      const targetSong = safeSongs[safeIndex];

      if (!isSignedIn) {
        redirectToLogin({
          songId: String(targetSong.id),
          songTitle: targetSong.title,
          collectionIds: safeSongs.map((s) => String(s.id)),
          startIndex: safeIndex,
          context,
        });
        return false;
      }

      return authorizeAndPlayCollection(safeSongs, safeIndex, context);
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const playPlaylist = useCallback(
    (songs: Song[], startIndex = 0, context?: PlaybackContext) => {
      return playCollection(songs, startIndex, context);
    },
    [playCollection]
  );

  const togglePlay = useCallback(
    (fallbackSong?: Song | null): boolean => {
      if (!isLoaded) return false;

      if (!isSignedIn) {
        if (fallbackSong?.id) {
          redirectToLogin({
            songId: String(fallbackSong.id),
            songTitle: fallbackSong.title,
          });
        } else {
          redirectToLogin();
        }
        return false;
      }

      const store = usePlayerStore.getState();
      if (store.currentSong) {
        store.togglePlay();
        return true;
      }

      if (fallbackSong?.id) {
        void authorizeAndPlaySong(fallbackSong);
        return true;
      }

      return false;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const startRadio = useCallback(
    async (source: {
      type: "song" | "artist" | "album" | "movie" | "playlist" | "genre" | "mood";
      id: string;
      name?: string;
    }): Promise<boolean> => {
      if (!isLoaded) return false;

      if (!isSignedIn) {
        redirectToLogin(
          source.type === "song"
            ? {
                songId: String(source.id),
                songTitle: source.name,
                startFlow: true,
              }
            : undefined
        );
        return false;
      }

      await usePlayerStore.getState().startRadio(source);
      return true;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const startTuneXFlow = useCallback(
    async (
      song: Song,
      options: { userId?: string; startPlayback?: boolean } = {}
    ): Promise<boolean> => {
      if (!isLoaded || !song?.id) return false;

      if (!isSignedIn) {
        redirectToLogin({
          songId: String(song.id),
          songTitle: song.title,
          startFlow: true,
        });
        return false;
      }

      const ok = await authorizeAndPlaySong(song);
      if (!ok) return false;

      await usePlayerStore.getState().startTuneXFlow(
        usePlayerStore.getState().currentSong || song,
        { ...options, startPlayback: false }
      );
      return true;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const addToQueue = useCallback(
    (
      song: Song,
      options?: { isManual?: boolean; explanation?: RecommendationExplanation }
    ): boolean => {
      if (!isLoaded || !song?.id) return false;
      if (!isSignedIn) {
        redirectToLogin({
          songId: String(song.id),
          songTitle: song.title,
        });
        return false;
      }
      usePlayerStore.getState().addToQueue(song, options);
      return true;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  const addToQueueNext = useCallback(
    (
      song: Song,
      options?: { isManual?: boolean; explanation?: RecommendationExplanation }
    ): boolean => {
      if (!isLoaded || !song?.id) return false;
      if (!isSignedIn) {
        redirectToLogin({
          songId: String(song.id),
          songTitle: song.title,
        });
        return false;
      }
      usePlayerStore.getState().addToQueueNext(song, options);
      return true;
    },
    [isLoaded, isSignedIn, redirectToLogin]
  );

  return {
    isSignedIn: Boolean(isSignedIn),
    isLoaded,
    isReady,
    requestPlayback,
    playSong,
    playCollection,
    playPlaylist,
    togglePlay,
    startRadio,
    startTuneXFlow,
    addToQueue,
    addToQueueNext,
    clearPendingAction: clearPendingPlayback,
  };
}
