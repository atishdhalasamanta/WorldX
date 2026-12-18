"use client";

import { useEffect, useState, createContext, useContext, useRef, ReactNode, useCallback, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { supabase } from "@/lib/supabase/client";
import { useAdminPresence } from "@/lib/hooks/useAdminPresence";
import { getAdminProfile } from "../actions/profile";
import { usePlayerStore } from "@/lib/playerStore";
import { AuthLoadingSkeleton, AuthSessionErrorState } from "@/components/auth/AuthLoadingUI";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

interface AdminSession {
  id: string;
  full_name: string;
  email: string;
  admin_code: string;
  role: string;
  last_login_at: string | null;
  secret_verified: boolean;
  first_login_completed: boolean;
  account_status: string;
  supabase_user_id: string | null;
  loggedInAt: number;
  authMethod: string;
}

interface AdminFull {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  isOnline: boolean;
  lastSeenAt: string | null;
}

interface AdminAuthContextValue {
  session: AdminSession | null;
  admin: AdminFull | null;
  presenceLoading: boolean;
  refresh: () => Promise<void>;
  onLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthGuard");
  }
  return context;
}

const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/register",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/request",
  "/admin/verify-secret",
  "/admin/verify",
  "/admin/auth/callback",
];

interface AdminAuthGuardProps {
  children: ReactNode;
}

export default function AdminAuthGuard({ children }: AdminAuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn: _isSignedIn } = useAuth();

  const [session, setSession] = useState<AdminSession | null>(null);
  const [profile, setProfile] = useState<{ avatar_url: string | null; username: string | null; full_name: string | null } | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [retryingSession, setRetryingSession] = useState(false);
  const redirectedRef = useRef(false);
  const validatingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const routerRef = useRef(router);
  const sessionRef = useRef<AdminSession | null>(null);
  const supabaseSessionSetRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heartbeatStartedRef = useRef(false);
  const heartbeatInProgressRef = useRef(false);
  const sessionValidatedRef = useRef(false);
  const profileRef = useRef<{ avatar_url: string | null; username: string | null; full_name: string | null } | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const onlineHandlerRef = useRef<(() => void) | null>(null);

  const presence = useAdminPresence(session?.supabase_user_id ?? null);

  const fetchAdminProfile = useCallback(async () => {
    try {
      const data = await getAdminProfile();
      if (data?.profile) {
        const profileData = {
          avatar_url: data.profile.avatar_url ?? null,
          username: data.profile.username ?? null,
          full_name: data.account.full_name ?? null,
        };
        setProfile(profileData);
        profileRef.current = profileData;
      }
    } catch (error) {
      console.error("[AUTH GUARD] Failed to load admin profile:", error);
    } finally {
      setProfileLoaded(true);
    }
  }, []);

  const refresh = useCallback(async () => {
    await fetchAdminProfile();
  }, [fetchAdminProfile]);

  useEffect(() => {
    routerRef.current = router;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, [router]);

  const getFailureRedirect = useCallback(() => {
    return "/admin/login";
  }, []);

   const isPublicPath = PUBLIC_ADMIN_PATHS.some(
     (path) => pathname === path || pathname.startsWith(path + "/")
   );

    const stopHeartbeat = useCallback(() => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
        heartbeatStartedRef.current = false;
        console.log("[AUTH GUARD] Heartbeat stopped");
      }
      // Remove visibility change listener
      if (visibilityHandlerRef.current) {
        document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
        visibilityHandlerRef.current = null;
      }
      // Remove online network listener
      if (onlineHandlerRef.current) {
        window.removeEventListener("online", onlineHandlerRef.current);
        onlineHandlerRef.current = null;
      }
    }, []);

    const startHeartbeat = useCallback(async (supabaseUserId: string, serverSessionId: string | null) => {
    if (!mountedRef.current) return;
    if (heartbeatIntervalRef.current) return; // Already running
    if (heartbeatStartedRef.current) return; // Already started

    // Use server-provided session_id, or fallback to user_id lookup
    const sessionId = serverSessionId || sessionIdRef.current;

    if (!sessionId) {
      console.log("[AUTH GUARD] Heartbeat deferred: session_id not yet available - user may need to logout and login again");
      return;
    }

    heartbeatStartedRef.current = true;
    sessionIdRef.current = sessionId;
    console.log("[AUTH GUARD] Starting heartbeat for admin:", supabaseUserId, "session:", sessionId);

    const updatePresence = async () => {
      if (!mountedRef.current || !sessionIdRef.current) return;
      if (heartbeatInProgressRef.current) return;
      heartbeatInProgressRef.current = true;

      try {
        const response = await fetch("/api/admin/presence/heartbeat", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ session_id: sessionIdRef.current }),
        });

         if (response.ok) {
           console.log("[AUTH GUARD] Admin heartbeat updated successfully");
           window.dispatchEvent(new Event("admin-presence-updated"));
         } else if (response.status === 404) {
          console.warn("[AUTH GUARD] Heartbeat endpoint not found; skipping presence updates");
        } else if (response.status === 400) {
          console.warn("[AUTH GUARD] Heartbeat missing session_id; stopping heartbeat");
          stopHeartbeat();
        } else if (response.status === 401) {
          console.warn("[AUTH GUARD] Heartbeat 401 - verifying session status before logout");
          try {
            const verifyRes = await fetch("/api/admin/session", { credentials: "include", cache: "no-store" });
            if (verifyRes.status === 401 || verifyRes.status === 403) {
              stopHeartbeat();
              logAuthDiagnostic({
                event: "session_expired",
                layer: "admin",
                route: pathname,
                reason: "Admin session genuinely expired or revoked",
                statusCode: verifyRes.status,
              });
              try {
                usePlayerStore.getState().reset();
              } catch (resetErr) {
                console.error("[AUTH GUARD] Player reset error on session expiry:", resetErr);
              }
              routerRef.current.replace("/admin/login");
            }
          } catch {
            // Network error during verification — keep session alive and retry on next interval
          }
        } else {
          console.error("[AUTH GUARD] Admin heartbeat update failed:", response.status);
        }
      } catch (error) {
        console.error("[AUTH GUARD] Admin heartbeat update failed:", error);
      } finally {
        heartbeatInProgressRef.current = false;
      }
    };

    // Initial presence update
    await updatePresence();

    // Start heartbeat interval (every 30 seconds)
    heartbeatIntervalRef.current = setInterval(() => {
      updatePresence();
    }, 30000);

    // Run heartbeat when tab becomes visible again
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        updatePresence();
      }
    };

    // Run heartbeat immediately on reconnecting to network
    const handleOnline = () => {
      console.log("[AUTH GUARD] Network online detected, resuming heartbeat");
      updatePresence();
    };

    visibilityHandlerRef.current = handleVisibility;
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    }, [stopHeartbeat, pathname]);

    const validateSession = useCallback(async () => {
    if (validatingRef.current) return;
    if (sessionValidatedRef.current && sessionRef.current) return; // Already validated
    validatingRef.current = true;

    console.log("[AUTH GUARD] validateSession called");
    
    // Create new AbortController for this request
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      console.log("[AUTH GUARD] Fetching /api/admin/session");
      const res = await fetch("/api/admin/session", {
        method: "GET",
        credentials: "include",
        signal: abortController.signal,
      });
      console.log("[AUTH GUARD] Response status:", res.status, "ok:", res.ok);

      // Check if component is still mounted before updating state
      if (!mountedRef.current) {
        console.log("[AUTH GUARD] Component unmounted, aborting state update");
        return;
      }

      if (res.ok) {
        const data = await res.json();
        console.log("[AUTH GUARD] Response data:", data);
        if (data.success && data.admin) {
          const adminSession: AdminSession = {
            id: data.admin.id,
            full_name: data.admin.full_name,
            email: data.admin.email,
            admin_code: data.admin.admin_code,
            role: data.admin.role,
            last_login_at: data.admin.last_login_at ?? null,
            secret_verified: data.admin.secret_verified ?? false,
            first_login_completed: data.admin.first_login_completed ?? false,
            account_status: data.admin.account_status ?? "active",
            supabase_user_id: data.admin.supabase_user_id ?? null,
            loggedInAt: sessionRef.current?.loggedInAt ?? data.admin.last_login_at ? new Date(data.admin.last_login_at).getTime() : Date.now(),
            authMethod: data.auth_method ?? "password",
          };

          if (data.supabase_session && !supabaseSessionSetRef.current) {
            try {
              await supabase.auth.setSession({
                access_token: data.supabase_session.access_token,
                refresh_token: data.supabase_session.refresh_token,
              });
              supabaseSessionSetRef.current = true;
            } catch (sessionError) {
              console.error("[AUTH GUARD] Failed to set Supabase session:", sessionError);
            }
          }

          // Always use server-provided session_id if available
          if (data.session_id) {
            sessionIdRef.current = data.session_id;
            console.log("[AUTH GUARD] Using server session ID:", sessionIdRef.current);
          }

          console.log("[AUTH GUARD] Session validated successfully for:", adminSession.email);

          // Only update session if data has actually changed
          const sessionChanged = !sessionRef.current ||
            sessionRef.current.id !== adminSession.id ||
            sessionRef.current.email !== adminSession.email ||
            sessionRef.current.supabase_user_id !== adminSession.supabase_user_id;

          if (sessionChanged) {
            setSession(adminSession);
            sessionRef.current = adminSession;
          }

          sessionValidatedRef.current = true;
          setVerificationError(null);
          setReady(true);

          // Start heartbeat only if we have a Supabase user ID AND a session ID from the server
          if (adminSession.supabase_user_id && sessionIdRef.current) {
            await startHeartbeat(adminSession.supabase_user_id, sessionIdRef.current);
          }

          if (adminSession.authMethod !== "google" && (!adminSession.secret_verified || !adminSession.first_login_completed)) {
            if (!redirectedRef.current) {
              redirectedRef.current = true;
              routerRef.current.replace("/admin/verify-secret");
            }
            validatingRef.current = false;
            return;
          }

          if (adminSession.account_status === "suspended" || adminSession.account_status === "locked") {
            if (!redirectedRef.current) {
              redirectedRef.current = true;
              routerRef.current.replace("/admin/login");
            }
          }

          validatingRef.current = false;
          return;
        }
      }

      if (res.status === 401 || res.status === 403) {
        logAuthDiagnostic({
          event: "session_expired",
          layer: "admin",
          route: pathname,
          reason: "Admin session validation rejected",
          statusCode: res.status,
        });
        if (!redirectedRef.current && mountedRef.current) {
          redirectedRef.current = true;
          routerRef.current.replace(getFailureRedirect());
        }
      } else {
        // Temporary server error (5xx) — preserve UI & offer retry instead of kicking admin out
        logAuthDiagnostic({
          event: "network_error_retry",
          layer: "admin",
          route: pathname,
          statusCode: res.status,
          reason: "Temporary admin session API error; preserving session",
        });
        if (mountedRef.current) {
          setVerificationError("Admin verification service returned a temporary error. Please retry.");
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        console.log("[AUTH GUARD] Request aborted");
        return;
      }
      logAuthDiagnostic({
        event: "network_error_retry",
        layer: "admin",
        route: pathname,
        reason: err instanceof Error ? err.message : "Network interruption during admin session check",
      });
      if (mountedRef.current) {
        setVerificationError("Unable to reach TuneX Studio servers. Check your connection and retry.");
      }
    } finally {
      if (mountedRef.current) {
        setReady(true);
        setRetryingSession(false);
      }
      validatingRef.current = false;
      abortControllerRef.current = null;
    }
  }, [startHeartbeat, getFailureRedirect, pathname]);

  useEffect(() => {
    if (isPublicPath) {
      return;
    }

    mountedRef.current = true;
    redirectedRef.current = false;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    validateSession();

    return () => {
      mountedRef.current = false;
      stopHeartbeat();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPublicPath]);

  const onLogout = useCallback(async () => {
    // 1. Stop playback and clear in-memory player state
    try {
      usePlayerStore.getState().reset();
    } catch (e) {
      console.error("[AdminAuthGuard] Error resetting player state on logout:", e);
    }

    // 2. Stop heartbeat before logout
    stopHeartbeat();

    const currentSessionId = sessionIdRef.current;
    const currentAdminId = sessionRef.current?.id ?? session?.id;

    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId: currentAdminId, session_id: currentSessionId }),
        credentials: "include",
      });
    } catch (error) {
      console.error("[AdminAuthGuard] Error during logout:", error);
    }

    setSession(null);
    sessionRef.current = null;
    sessionIdRef.current = null;
    sessionValidatedRef.current = false;
    router.replace("/admin/login");
  }, [session, stopHeartbeat, router]);

  const admin = useMemo<AdminFull | null>(() => {
    if (!session) return null;
    return {
      id: session.id,
      name: profile?.full_name ?? session.full_name,
      email: session.email,
      role: session.role,
      avatarUrl: profile?.avatar_url ?? null,
      isOnline: presence.isOnline,
      lastSeenAt: presence.lastSeen,
    };
  }, [session, profile, presence.isOnline, presence.lastSeen]);

  useEffect(() => {
    if (session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAdminProfile();
    }
  }, [session, fetchAdminProfile]);

  const contextValue = useMemo(
    () => ({ session, admin, presenceLoading: presence.loading, refresh, onLogout }),
    [session, admin, presence.loading, refresh, onLogout]
  );

  const handleRetryVerification = useCallback(async () => {
    setRetryingSession(true);
    setVerificationError(null);
    sessionValidatedRef.current = false;
    await validateSession();
  }, [validateSession]);

  if (isPublicPath) {
    return (
      <AdminAuthContext.Provider value={{ session: null, admin: null, presenceLoading: true, refresh: async () => {}, onLogout: () => {} }}>
        {children}
      </AdminAuthContext.Provider>
    );
  }

  // Only show loading state after component is mounted on client to prevent hydration mismatch
  if (!mounted || !ready) {
    return (
      <AuthLoadingSkeleton
        fullscreen
        title="Verifying Studio Admin Session"
        subtitle="Establishing encrypted TuneX Admin workspace..."
      />
    );
  }

  if (verificationError && !session) {
    return (
      <AuthSessionErrorState
        title="Studio Connection Interrupted"
        description={verificationError}
        isOffline={typeof navigator !== "undefined" && !navigator.onLine}
        retrying={retryingSession}
        onRetry={() => void handleRetryVerification()}
        loginHref="/admin/login"
      />
    );
  }

  if (!session || !profileLoaded || presence.loading) {
    return (
      <AuthLoadingSkeleton
        fullscreen
        title="Loading TuneX Studio Console"
        subtitle="Synchronizing admin profile and live presence..."
      />
    );
  }

  return (
    <AdminAuthContext.Provider value={contextValue}>
      {children}
    </AdminAuthContext.Provider>
  );
}
