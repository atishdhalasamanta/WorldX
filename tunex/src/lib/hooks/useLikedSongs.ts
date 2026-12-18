"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useUser } from "@clerk/nextjs";
import { useClerkSupabaseClient } from "@/lib/supabase/clerk-client";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { toast } from "sonner";

const LIKED_SONGS_KEY = "tunex-liked-songs";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type Listener = () => void;

type UserLikeStore = {
  userId: string | null;
  likedSongIds: Set<string>;
  pendingSongIds: Set<string>;
  loading: boolean;
  initialized: boolean;
  refreshed: boolean;
};

// -----------------------------------------------------------------------------
// Module-level external store
// -----------------------------------------------------------------------------

const stores = new Map<string, UserLikeStore>();
const listeners = new Map<string, Set<Listener>>();

let loggedOutStore: UserLikeStore = {
  userId: null,
  likedSongIds: new Set<string>(),
  pendingSongIds: new Set<string>(),
  loading: false,
  initialized: true,
  refreshed: true,
};

const EMPTY_SNAPSHOT = {
  userId: null,
  likedSongIds: new Set<string>(),
  pendingSongIds: new Set<string>(),
  loading: false,
  initialized: false,
  refreshed: false,
};

// -----------------------------------------------------------------------------
// Store helpers
// -----------------------------------------------------------------------------

function createStore(userId: string): UserLikeStore {
  const existing = stores.get(userId);

  if (existing) {
    return existing;
  }

  const stored = getStoredLikedSongs(userId);

  const store: UserLikeStore = {
    userId,
    likedSongIds: stored,
    pendingSongIds: new Set<string>(),
    loading: false,
    initialized: true,
    refreshed: false,
  };

  stores.set(userId, store);

  return store;
}

function getStore(userId: string | null): UserLikeStore {
  if (!userId) {
    return loggedOutStore;
  }

  return createStore(userId);
}

function getListeners(userId: string | null): Set<Listener> {
  const key = userId ?? "__logged_out__";

  let set = listeners.get(key);

  if (!set) {
    set = new Set<Listener>();
    listeners.set(key, set);
  }

  return set;
}

function notify(userId: string | null) {
  const subscribers = getListeners(userId);

  subscribers.forEach((listener) => {
    try {
      listener();
    } catch (error) {
      console.error(
        "[useLikedSongs] Listener failed:",
        error
      );
    }
  });
}

function updateStore(
  userId: string | null,
  updater: (store: UserLikeStore) => void
) {
  const store = getStore(userId);

  updater(store);

  notify(userId);
}

// -----------------------------------------------------------------------------
// localStorage
// -----------------------------------------------------------------------------

function getStorageKey(userId: string) {
  return `${LIKED_SONGS_KEY}:${userId}`;
}

function getStoredLikedSongs(
  userId: string | null
): Set<string> {
  if (
    typeof window === "undefined" ||
    !userId
  ) {
    return new Set<string>();
  }

  try {
    const stored = window.localStorage.getItem(
      getStorageKey(userId)
    );

    if (!stored) {
      return new Set<string>();
    }

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return new Set<string>();
    }

    return new Set(
      parsed.filter(
        (id): id is string =>
          typeof id === "string" &&
          id.length > 0
      )
    );
  } catch (error) {
    console.warn(
      "[useLikedSongs] Failed to read localStorage:",
      error
    );

    return new Set<string>();
  }
}

function saveLikedSongs(
  userId: string | null,
  songIds: Set<string>
) {
  if (
    typeof window === "undefined" ||
    !userId
  ) {
    return;
  }

  try {
    window.localStorage.setItem(
      getStorageKey(userId),
      JSON.stringify([...songIds])
    );
  } catch (error) {
    console.warn(
      "[useLikedSongs] Failed to save localStorage:",
      error
    );
  }
}

function clearLegacyStorage() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(
      LIKED_SONGS_KEY
    );
  } catch {
    // Ignore localStorage failures.
  }
}

// -----------------------------------------------------------------------------
// External store subscription
// -----------------------------------------------------------------------------

function subscribe(
  userId: string | null,
  listener: Listener
) {
  const subscribers = getListeners(userId);

  subscribers.add(listener);

  return () => {
    subscribers.delete(listener);
  };
}

function getSnapshot(userId: string | null) {
  if (!userId) {
    return loggedOutStore;
  }

  return getStore(userId);
}

function getServerSnapshot() {
  return EMPTY_SNAPSHOT;
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useLikedSongs() {
  const { user, isLoaded } = useUser();

  const userId = user?.id ?? null;

  const supabase = useClerkSupabaseClient();

  // ---------------------------------------------------------------------------
  // React 19 external store snapshot
  // ---------------------------------------------------------------------------

  const snapshot = useSyncExternalStore(
    useCallback(
      (listener: Listener) =>
        subscribe(userId, listener),
      [userId]
    ),
    useCallback(
      () => getSnapshot(userId),
      [userId]
    ),
    getServerSnapshot
  );

  const likedSongIds = snapshot.likedSongIds;
  const pendingSongIds = snapshot.pendingSongIds;
  const loading = snapshot.loading;

  // ---------------------------------------------------------------------------
  // Initialize / refresh from Supabase
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!isLoaded || !userId) {
      return;
    }

    const store = getStore(userId);

    if (store.refreshed) {
      return;
    }

    let cancelled = false;

    updateStore(userId, (current) => {
      current.loading = true;
      current.refreshed = true;
    });

    const refreshFromSupabase = async () => {
      try {
        const { data, error } = await supabase
          .from("likes")
          .select("song_id")
          .eq("user_id", userId);

        if (cancelled) {
          return;
        }

        const currentStore = getStore(userId);

        if (error) {
          logSupabaseError({
            table: "likes",
            operation: "select",
            query:
              `.select("song_id")` +
              `.eq("user_id", "${userId}")`,
            error,
            context: {
              clerkUserId: userId,
            },
          });

          updateStore(userId, (current) => {
            current.loading = false;
            current.refreshed = false;
          });

          toast.error(
            "Failed to load liked songs"
          );

          return;
        }

        const ids = new Set<string>(
          (data ?? [])
            .map(
              (row: {
                song_id: string | null;
              }) => row.song_id
            )
            .filter(
              (id): id is string =>
                typeof id === "string" &&
                id.length > 0
            )
        );

        currentStore.likedSongIds = ids;
        currentStore.loading = false;
        currentStore.initialized = true;
        currentStore.refreshed = true;

        saveLikedSongs(userId, ids);

        notify(userId);
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error(
          "[useLikedSongs] Failed to refresh:",
          error
        );

        updateStore(userId, (current) => {
          current.loading = false;
          current.refreshed = false;
        });

        toast.error(
          "Failed to load liked songs"
        );
      }
    };

    void refreshFromSupabase();

    return () => {
      cancelled = true;
    };
  }, [
    isLoaded,
    userId,
    supabase,
  ]);

  // ---------------------------------------------------------------------------
  // Clear legacy storage
  // ---------------------------------------------------------------------------

  useEffect(() => {
    clearLegacyStorage();
  }, []);

  // ---------------------------------------------------------------------------
  // Refresh manually
  // ---------------------------------------------------------------------------

  const refresh = useCallback(async () => {
    if (!userId) {
      loggedOutStore = {
        userId: null,
        likedSongIds: new Set<string>(),
        pendingSongIds: new Set<string>(),
        loading: false,
        initialized: true,
        refreshed: true,
      };

      notify(null);

      return;
    }

    updateStore(userId, (store) => {
      store.loading = true;
    });

    try {
      const { data, error } = await supabase
        .from("likes")
        .select("song_id")
        .eq("user_id", userId);

      if (error) {
        logSupabaseError({
          table: "likes",
          operation: "select",
          query:
            `.select("song_id")` +
            `.eq("user_id", "${userId}")`,
          error,
          context: {
            clerkUserId: userId,
          },
        });

        updateStore(userId, (store) => {
          store.loading = false;
        });

        toast.error(
          "Failed to load liked songs"
        );

        return;
      }

      const ids = new Set<string>(
        (data ?? [])
          .map(
            (row: {
              song_id: string | null;
            }) => row.song_id
          )
          .filter(
            (id): id is string =>
              typeof id === "string" &&
              id.length > 0
          )
      );

      updateStore(userId, (store) => {
        store.likedSongIds = ids;
        store.loading = false;
        store.initialized = true;
        store.refreshed = true;
      });

      saveLikedSongs(userId, ids);
    } catch (error) {
      console.error(
        "[useLikedSongs] Manual refresh failed:",
        error
      );

      updateStore(userId, (store) => {
        store.loading = false;
      });

      toast.error(
        "Failed to load liked songs"
      );
    }
  }, [supabase, userId]);

  // ---------------------------------------------------------------------------
  // Is liked
  // ---------------------------------------------------------------------------

  const isLiked = useCallback(
    (songId: string | number) => {
      const id = String(songId);

      return likedSongIds.has(id);
    },
    [likedSongIds]
  );

  // ---------------------------------------------------------------------------
  // Is pending
  // ---------------------------------------------------------------------------

  const isPending = useCallback(
    (
      songId:
        | string
        | number
        | undefined
    ) => {
      if (
        songId === undefined ||
        songId === null
      ) {
        return false;
      }

      return pendingSongIds.has(
        String(songId)
      );
    },
    [pendingSongIds]
  );

  // ---------------------------------------------------------------------------
  // Toggle like
  // ---------------------------------------------------------------------------

  const toggleLike = useCallback(
    async (songId: string | number) => {
      if (!userId) {
        toast.error(
          "Sign in to like songs"
        );

        return false;
      }

      const id = String(songId);

      if (!id) {
        return false;
      }

      const store = getStore(userId);

      // Prevent duplicate requests.
      if (store.pendingSongIds.has(id)) {
        return store.likedSongIds.has(id);
      }

      const currentlyLiked =
        store.likedSongIds.has(id);

      const previousIds =
        new Set(store.likedSongIds);

      const nextIds =
        new Set(previousIds);

      if (currentlyLiked) {
        nextIds.delete(id);
      } else {
        nextIds.add(id);
      }

      // -----------------------------------------------------------------------
      // Optimistic update
      // -----------------------------------------------------------------------

      updateStore(userId, (current) => {
        current.pendingSongIds.add(id);
        current.likedSongIds = nextIds;
      });

      saveLikedSongs(userId, nextIds);

      try {
        // ---------------------------------------------------------------------
        // Unlike
        // ---------------------------------------------------------------------

        if (currentlyLiked) {
          const { error } = await supabase
            .from("likes")
            .delete()
            .eq("user_id", userId)
            .eq("song_id", id);

          if (error) {
            logSupabaseError({
              table: "likes",
              operation: "delete",
              query:
                `.eq("user_id", "${userId}")` +
                `.eq("song_id", "${id}")`,
              error,
              context: {
                clerkUserId: userId,
                songId: id,
              },
            });

            throw new Error(
              "Failed to remove like"
            );
          }

          return false;
        }

        // ---------------------------------------------------------------------
        // Like
        // ---------------------------------------------------------------------

        console.log(
          "[useLikedSongs] Attempting LIKE insert",
          {
            clerkUserId: userId,
            songId: id,
          }
        );

        const { error } = await supabase
          .from("likes")
          .insert({
            user_id: userId,
            song_id: id,
          });

        if (error) {
          logSupabaseError({
            table: "likes",
            operation: "insert",
            query:
              `{ user_id: "${userId}", ` +
              `song_id: "${id}" }`,
            error,
            context: {
              clerkUserId: userId,
              songId: id,
            },
          });

          throw new Error(
            "Failed to like song"
          );
        }

        return true;
      } catch (error) {
        console.error(
          "[useLikedSongs] Like operation failed:",
          error,
          {
            clerkUserId: userId,
            songId: id,
          }
        );

        // ---------------------------------------------------------------------
        // Rollback optimistic update
        // ---------------------------------------------------------------------

        updateStore(userId, (current) => {
          current.likedSongIds =
            previousIds;
        });

        saveLikedSongs(
          userId,
          previousIds
        );

        toast.error(
          currentlyLiked
            ? "Failed to remove like"
            : "Failed to like song"
        );

        return currentlyLiked;
      } finally {
        updateStore(userId, (current) => {
          current.pendingSongIds.delete(id);
        });
      }
    },
    [supabase, userId]
  );

  // ---------------------------------------------------------------------------
  // Return API
  // ---------------------------------------------------------------------------

  return useMemo(
    () => ({
      likedSongIds,
      isLiked,
      toggleLike,
      refresh,
      loading,
      isPending,
      pendingSongIds,
    }),
    [
      likedSongIds,
      isLiked,
      toggleLike,
      refresh,
      loading,
      isPending,
      pendingSongIds,
    ]
  );
}

export default useLikedSongs;