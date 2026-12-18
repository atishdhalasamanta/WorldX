"use client";

import { toast } from "sonner";
import {
  usePlayerStore,
  type PlaybackContext,
  type Song,
  type SongVideoSource,
} from "@/lib/playerStore";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";
import { fetchWithAuthRetry } from "@/lib/auth/fetch-with-auth";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";
import {
  clearPendingPlayback,
  readPendingPlayback,
  savePendingPlayback,
  usePlaybackAuthStore,
  type PendingPlaybackRequest,
} from "@/lib/stores/playbackAuthStore";

interface AuthorizeApiResponse {
  success: boolean;
  error?: string;
  code?: string;
  data?: {
    song: Song;
    collection: Song[];
    streamUrl: string;
    videoSources?: SongVideoSource[];
  };
}

let activeAuthorizationKey: string | null = null;

function buildLoginRedirectUrl(originPath: string, reason?: string): string {
  const safeOrigin = getSafeRedirectUrl(originPath);
  const params = new URLSearchParams();
  params.set("redirect_url", safeOrigin);
  if (reason) {
    params.set("reason", reason);
  }
  return `/user/login?${params.toString()}`;
}

export function getCurrentSafeOriginPath(): string {
  if (typeof window === "undefined") return "/";
  return getSafeRedirectUrl(window.location.pathname + window.location.search);
}

async function requestServerAuthorization(
  songId: string,
  collectionIds?: string[]
): Promise<{
  ok: boolean;
  status: number;
  isUnauthenticated?: boolean;
  isTransientError?: boolean;
  data?: { song: Song; collection: Song[]; streamUrl: string; videoSources?: SongVideoSource[] };
  error?: string;
  code?: string;
}> {
  const { response, isUnauthenticated, isTransientError } = await fetchWithAuthRetry(
    "/api/playback/authorize",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        songId,
        collectionIds,
      }),
    }
  );

  const payload = (await response.json().catch(() => null)) as AuthorizeApiResponse | null;

  if (!response.ok || !payload?.success || !payload.data?.song) {
    return {
      ok: false,
      status: response.status,
      isUnauthenticated,
      isTransientError,
      error: payload?.error || "Unable to authorize song playback.",
      code: payload?.code,
    };
  }

  return {
    ok: true,
    status: response.status,
    data: payload.data,
  };
}

function mergeAuthorizedSong(clientSong: Partial<Song> | null, authorized: Song): Song {
  return {
    ...clientSong,
    ...authorized,
    id: String(authorized.id),
    audio: authorized.audio || authorized.audio_url || "",
    image: authorized.image || authorized.cover_url || clientSong?.image || "/covers/default.png",
  };
}

export interface PlaySongOptions {
  openFullScreen?: boolean;
  startInVideoMode?: boolean;
  context?: PlaybackContext;
}

/**
 * Centralized authenticated playback initiator for a single song.
 * Validates the user session and song availability server-side before updating PlayerStore.
 */
export async function authorizeAndPlaySong(
  song: Song,
  options: PlaySongOptions = {}
): Promise<boolean> {
  const songId = String(song.id || "").trim();
  if (!songId) {
    toast.error("Invalid song selection.");
    return false;
  }

  const dedupeKey = `song:${songId}`;
  if (activeAuthorizationKey === dedupeKey) {
    return false;
  }
  activeAuthorizationKey = dedupeKey;

  try {
    const result = await requestServerAuthorization(songId);

    if (!result.ok) {
      if (result.status === 401 && result.isUnauthenticated) {
        const originPath = getCurrentSafeOriginPath();
        savePendingPlayback({
          songId,
          songTitle: song.title,
          openFullScreen: options.openFullScreen,
          startInVideoMode: options.startInVideoMode,
          context: options.context,
          originPath,
        });
        logAuthDiagnostic({
          event: "unexpected_redirect",
          layer: "client",
          route: originPath,
          reason: "Unauthenticated playback request redirected to login",
        });
        if (typeof window !== "undefined") {
          window.location.assign(buildLoginRedirectUrl(originPath));
        }
        return false;
      }

      if (result.status === 401 && result.isTransientError) {
        toast.error("Verifying your session. Please try playing again in a moment.");
        return false;
      }

      toast.error(result.error || "This song is unavailable right now.");
      return false;
    }

    const authorizedSong = mergeAuthorizedSong(song, result.data!.song);
    const store = usePlayerStore.getState();
    store.setVideoSources(result.data!.videoSources || []);
    store.playSong(authorizedSong, options);
    return true;
  } catch (err) {
    console.error("[playback/client] authorizeAndPlaySong error:", err);
    toast.error("Unable to start playback. Please check your connection.");
    return false;
  } finally {
    if (activeAuthorizationKey === dedupeKey) {
      activeAuthorizationKey = null;
    }
  }
}

/**
 * Centralized authenticated playback initiator for a collection/playlist/album.
 */
export async function authorizeAndPlayCollection(
  songs: Song[],
  startIndex = 0,
  context?: PlaybackContext
): Promise<boolean> {
  const safeSongs = Array.isArray(songs) ? songs.filter((s) => Boolean(s && s.id)) : [];
  if (safeSongs.length === 0) return false;

  const safeIndex = Math.max(0, Math.min(startIndex, safeSongs.length - 1));
  const targetSong = safeSongs[safeIndex];
  const targetId = String(targetSong.id).trim();
  const collectionIds = safeSongs.map((s) => String(s.id).trim());

  const dedupeKey = `collection:${targetId}:${safeIndex}`;
  if (activeAuthorizationKey === dedupeKey) {
    return false;
  }
  activeAuthorizationKey = dedupeKey;

  try {
    const result = await requestServerAuthorization(targetId, collectionIds);

    if (!result.ok) {
      if (result.status === 401 && result.isUnauthenticated) {
        const originPath = getCurrentSafeOriginPath();
        savePendingPlayback({
          songId: targetId,
          songTitle: targetSong.title,
          collectionIds,
          startIndex: safeIndex,
          context,
          originPath,
        });
        logAuthDiagnostic({
          event: "unexpected_redirect",
          layer: "client",
          route: originPath,
          reason: "Unauthenticated collection playback request redirected to login",
        });
        if (typeof window !== "undefined") {
          window.location.assign(buildLoginRedirectUrl(originPath));
        }
        return false;
      }

      if (result.status === 401 && result.isTransientError) {
        toast.error("Verifying your session. Please try playing again in a moment.");
        return false;
      }

      toast.error(result.error || "This song is unavailable right now.");
      return false;
    }

    const authorizedMap = new Map(
      result.data!.collection.map((item) => [String(item.id), item])
    );

    const mergedCollection = safeSongs
      .map((clientItem) => {
        const authItem = authorizedMap.get(String(clientItem.id));
        return authItem ? mergeAuthorizedSong(clientItem, authItem) : null;
      })
      .filter((item): item is Song => Boolean(item));

    if (mergedCollection.length === 0) {
      mergedCollection.push(mergeAuthorizedSong(targetSong, result.data!.song));
    }

    const resolvedIndex = Math.max(
      0,
      mergedCollection.findIndex((s) => String(s.id) === targetId)
    );

    const store = usePlayerStore.getState();
    store.setVideoSources(result.data!.videoSources || []);
    store.playCollection(mergedCollection, resolvedIndex, context);
    return true;
  } catch (err) {
    console.error("[playback/client] authorizeAndPlayCollection error:", err);
    toast.error("Unable to start playback. Please check your connection.");
    return false;
  } finally {
    if (activeAuthorizationKey === dedupeKey) {
      activeAuthorizationKey = null;
    }
  }
}

/**
 * Restores and executes a pending playback request after successful login.
 * Strictly deduplicated via nonce and cleared immediately to prevent duplicate playback.
 */
export async function restorePendingPlayback(): Promise<boolean> {
  const pending: PendingPlaybackRequest | null = readPendingPlayback();
  if (!pending) return false;

  const authStore = usePlaybackAuthStore.getState();
  if (authStore.isRestoringPlayback || authStore.hasHandledNonce(pending.requestNonce)) {
    return false;
  }

  authStore.setRestoringPlayback(true);
  authStore.markNonceHandled(pending.requestNonce);
  clearPendingPlayback();

  try {
    const result = await requestServerAuthorization(pending.songId, pending.collectionIds);

    if (!result.ok || !result.data?.song) {
      toast.error(
        result.error || "The requested song is expired or unavailable."
      );
      return false;
    }

    const { song: authorizedSong, collection } = result.data;
    const playerStore = usePlayerStore.getState();

    if (pending.startFlow) {
      await playerStore.startTuneXFlow(authorizedSong, { startPlayback: true });
    } else if (collection && collection.length > 1) {
      const targetIdx = Math.max(
        0,
        collection.findIndex((s) => String(s.id) === String(authorizedSong.id))
      );
      playerStore.playCollection(collection, targetIdx, pending.context);
    } else {
      playerStore.playSong(authorizedSong, {
        openFullScreen: pending.openFullScreen,
        startInVideoMode: pending.startInVideoMode,
        context: pending.context,
      });
    }

    return true;
  } catch (err) {
    console.error("[playback/client] restorePendingPlayback error:", err);
    toast.error("Unable to restore your requested song. Please try playing it again.");
    return false;
  } finally {
    usePlaybackAuthStore.getState().setRestoringPlayback(false);
  }
}
