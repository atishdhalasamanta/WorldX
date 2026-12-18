"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface AdminPresenceState {
  isOnline: boolean;
  lastSeen: string | null;
  loading: boolean;
  activeSessions: number;
  hasDbError: boolean;
}

const EMPTY_PRESENCE: AdminPresenceState = {
  isOnline: false,
  lastSeen: null,
  loading: false,
  activeSessions: 0,
  hasDbError: false,
};

const LOADING_PRESENCE: AdminPresenceState = {
  isOnline: false,
  lastSeen: null,
  loading: true,
  activeSessions: 0,
  hasDbError: false,
};

const PRESENCE_POLL_INTERVAL_MS = 30_000;

export function useAdminPresence(userId: string | null) {
  const [state, setState] = useState<AdminPresenceState>(
    userId ? LOADING_PRESENCE : EMPTY_PRESENCE
  );

  const mountedRef = useRef(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const userIdRef = useRef(userId);
  const inFlightRef = useRef(false);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const loadPresence = useCallback(async () => {
    if (!userIdRef.current || !mountedRef.current) {
      return;
    }
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;

    try {
      const res = await fetch("/api/admin/presence/status", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
        },
      });

      if (!mountedRef.current) return;

      if (!res.ok) {
        console.warn(
          "[useAdminPresence] Presence request failed:",
          res.status
        );

        setState((prev) => {
          if (!prev.loading) return prev;
          return {
            ...prev,
            loading: false,
          };
        });

        return;
      }

      const data = await res.json();

      if (!mountedRef.current) return;

      if (!data?.success) {
        console.warn(
          "[useAdminPresence] Presence API returned unsuccessful response:",
          data
        );

        setState((prev) => {
          if (!prev.loading) return prev;
          return {
            ...prev,
            loading: false,
          };
        });

        return;
      }

      const isOnline =
        typeof data.profile?.is_online === "boolean"
          ? data.profile.is_online
          : Boolean(data.computed?.isOnline);

      const lastSeen =
        data.profile?.lastSeen ??
        data.computed?.lastSeen ??
        null;

      const activeSessions =
        typeof data.profile?.activeSessions === "number"
          ? data.profile.activeSessions
          : 0;

      const hasDbError = Boolean(data.profile?.dbError ?? data.computed?.hasDbError);

      console.log("[useAdminPresence] Presence updated:", {
        isOnline,
        lastSeen,
        activeSessions,
      });

      setState((prev) => {
        if (
          prev.isOnline === isOnline &&
          prev.lastSeen === lastSeen &&
          prev.activeSessions === activeSessions &&
          prev.hasDbError === hasDbError &&
          !prev.loading
        ) {
          return prev;
        }

        return {
          isOnline,
          lastSeen,
          loading: false,
          activeSessions,
          hasDbError,
        };
      });
    } catch (error) {
      if (!mountedRef.current) return;

      console.error(
        "[useAdminPresence] Failed to load presence:",
        error
      );

      setState((prev) => {
        if (!prev.loading) return prev;
        return {
          ...prev,
          loading: false,
        };
      });
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;

    const runLoad = async () => {
      if (cancelled || !mountedRef.current) return;
      await loadPresence();
    };

    void runLoad();

    intervalRef.current = setInterval(() => {
      if (!cancelled && mountedRef.current) {
        void loadPresence();
      }
    }, PRESENCE_POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        !cancelled &&
        mountedRef.current
      ) {
        void loadPresence();
      }
    };

    const handleOnline = () => {
      if (!cancelled && mountedRef.current) {
        void loadPresence();
      }
    };

    /*
     * AdminAuthGuard dispatches this event immediately
     * after the heartbeat successfully updates the DB.
     */
    const handlePresenceUpdated = () => {
      if (!cancelled && mountedRef.current) {
        console.log(
          "[useAdminPresence] Heartbeat completed, refreshing presence..."
        );

        void loadPresence();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    window.addEventListener("online", handleOnline);

    window.addEventListener(
      "admin-presence-updated",
      handlePresenceUpdated
    );

    return () => {
      cancelled = true;

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

      window.removeEventListener("online", handleOnline);

      window.removeEventListener(
        "admin-presence-updated",
        handlePresenceUpdated
      );
    };
  }, [userId, loadPresence]);

  if (!userId) {
    return EMPTY_PRESENCE;
  }

  return state;
}