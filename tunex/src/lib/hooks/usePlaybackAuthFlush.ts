"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import * as audioEngine from "@/lib/audioEngine";
import { usePlayerStore } from "@/lib/playerStore";
import {
  consumeLoginCancellationIfUnauthenticated,
  isAuthRoutePath,
  readPendingPlayback,
} from "@/lib/stores/playbackAuthStore";
import { restorePendingPlayback } from "@/lib/playback/client";

/**
 * Coordinates global player auth lifecycle:
 * 1. When signed out, immediately stops audio and resets player store so no audio
 *    or player UI survives logout or guest page refreshes.
 * 2. When a guest cancels login (navigates back out of /user/login without signing in),
 *    clears any pending playback request.
 * 3. When signed in on a non-auth route with a pending playback request, restores
 *    and automatically begins playback of that requested song once.
 */
export function usePlaybackAuthFlush() {
  const { isSignedIn, isLoaded } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      try {
        audioEngine.pause();
        audioEngine.loadSource("");
      } catch {
        // ignore if audio engine not initialized
      }

      const store = usePlayerStore.getState();
      if (store.currentSong !== null || store.isPlaying || store.songs.length > 0) {
        store.reset();
      }

      consumeLoginCancellationIfUnauthenticated(pathname);
      return;
    }

    if (isAuthRoutePath(pathname)) {
      return;
    }

    const pending = readPendingPlayback();
    if (pending) {
      void restorePendingPlayback();
    }
  }, [isSignedIn, isLoaded, pathname]);
}
