"use client";

import { useEffect, useRef } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

const SYNC_ENDPOINT = "/api/user/sync";

export function useClerkUserSync() {
  const { userId, isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const syncingRef = useRef(false);
  const syncedUserIdRef = useRef<string | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId || !user) return;
    if (syncedUserIdRef.current === userId) return;
    if (syncingRef.current) return;

    const syncUserToSupabase = async () => {
      if (syncingRef.current) return;
      syncingRef.current = true;

      try {
        const primaryEmail = user.emailAddresses?.[0]?.emailAddress;
        const firstName = user.firstName;
        const lastName = user.lastName;
        const fullName = [firstName, lastName].filter(Boolean).join(" ") || "User";
        const avatarUrl = user.imageUrl;

        if (!primaryEmail) {
          console.warn("[CLERK SYNC] No email found for user:", userId);
          return;
        }

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        try {
          const token = await getToken();
          if (token) {
            headers["Authorization"] = `Bearer ${token}`;
          }
        } catch {
          // Token retrieval may fail if clock is skewed or refreshing
        }

        const response = await fetch(SYNC_ENDPOINT, {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify({
            email: primaryEmail,
            fullName,
            avatarUrl,
          }),
        });

        const contentType = response.headers.get("content-type");
        const isJson = contentType?.includes("application/json");

        if (response.ok) {
          syncedUserIdRef.current = userId;
          retryCountRef.current = 0;
          if (isJson) {
            const data = await response.json();
            console.log("[CLERK SYNC] User synced successfully:", data.action || "ok");
          }
        } else if (response.status === 401) {
          logAuthDiagnostic({
            event: "session_refreshed",
            layer: "client",
            route: SYNC_ENDPOINT,
            userId,
            statusCode: 401,
            reason: "Sync received 401 while Clerk session establishes; scheduling retry",
          });
          // A 401 means the Clerk session token is still establishing or clock skew exists
          if (retryCountRef.current < 3) {
            retryCountRef.current += 1;
            const delay = retryCountRef.current * 1500;
            console.warn(`[CLERK SYNC] 401 on sync — session token establishing, retrying in ${delay}ms`);
            retryTimeoutRef.current = setTimeout(() => {
              syncingRef.current = false;
              syncUserToSupabase();
            }, delay);
            return;
          } else {
            console.warn("[CLERK SYNC] Session not yet validated by server (verify system clock is synchronized). Will retry in 20s.");
            retryTimeoutRef.current = setTimeout(() => {
              syncingRef.current = false;
              syncUserToSupabase();
            }, 20000);
            return;
          }
        } else {
          if (isJson) {
            const data = await response.json();
            console.error("[CLERK SYNC] Failed to sync user:", response.status, data);
          } else {
            const text = await response.text();
            console.error("[CLERK SYNC] Failed to sync user:", response.status, text.slice(0, 200));
          }
        }
      } catch (error) {
        console.error("[CLERK SYNC] Error syncing user:", error);
      } finally {
        syncingRef.current = false;
      }
    };

    syncUserToSupabase();

    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [userId, isLoaded, isSignedIn, user, getToken]);
}
