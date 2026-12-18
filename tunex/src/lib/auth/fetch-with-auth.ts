"use client";

import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

interface ClerkWindowSession {
  getToken?: (options?: { skipCache?: boolean; template?: string }) => Promise<string | null>;
}

interface ClerkWindowGlobal {
  session?: ClerkWindowSession | null;
  user?: { id?: string } | null;
}

function getClerkGlobal(): ClerkWindowGlobal | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { Clerk?: ClerkWindowGlobal }).Clerk ?? null;
}

/**
 * Checks whether Clerk currently holds an active client session and refreshes
 * the session token if needed. Returns the refreshed token or null.
 */
export async function tryRefreshClerkSessionToken(): Promise<{
  hasActiveSession: boolean;
  token: string | null;
  userId: string | null;
}> {
  const clerk = getClerkGlobal();
  if (!clerk?.session) {
    return {
      hasActiveSession: false,
      token: null,
      userId: clerk?.user?.id ?? null,
    };
  }

  try {
    const token = (await clerk.session.getToken?.({ skipCache: true })) ?? null;
    if (token) {
      logAuthDiagnostic({
        event: "session_refreshed",
        layer: "client",
        userId: clerk.user?.id ?? null,
        reason: "Refreshed Clerk session token after transient 401",
      });
    }
    return {
      hasActiveSession: Boolean(clerk.session),
      token,
      userId: clerk.user?.id ?? null,
    };
  } catch (err) {
    logAuthDiagnostic({
      event: "network_error_retry",
      layer: "client",
      userId: clerk.user?.id ?? null,
      reason: err instanceof Error ? err.message : "Failed to refresh Clerk token",
    });
    return {
      hasActiveSession: Boolean(clerk.session),
      token: null,
      userId: clerk.user?.id ?? null,
    };
  }
}

/**
 * Resilient fetch wrapper for authenticated endpoints.
 *
 * - Never treats network failures or 5xx responses as session expiration.
 * - On 401, attempts one Clerk token refresh and retry before reporting unauthenticated.
 */
export async function fetchWithAuthRetry(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<{
  response: Response;
  isUnauthenticated: boolean;
  isTransientError: boolean;
}> {
  const headers = new Headers(init.headers);

  const performFetch = async (overrideToken?: string | null) => {
    const reqHeaders = new Headers(headers);
    if (overrideToken && !reqHeaders.has("Authorization")) {
      reqHeaders.set("Authorization", `Bearer ${overrideToken}`);
    }
    return fetch(input, {
      ...init,
      headers: reqHeaders,
      credentials: init.credentials ?? "include",
    });
  };

  let response = await performFetch();

  if (response.status !== 401) {
    return {
      response,
      isUnauthenticated: false,
      isTransientError: response.status >= 500,
    };
  }

  // Attempt single token refresh & retry if Clerk still has an active session
  const refreshed = await tryRefreshClerkSessionToken();
  if (refreshed.hasActiveSession) {
    response = await performFetch(refreshed.token);
    if (response.status !== 401) {
      return {
        response,
        isUnauthenticated: false,
        isTransientError: response.status >= 500,
      };
    }

    // Clerk still reports active session, so server 401 may be a transient sync mismatch
    logAuthDiagnostic({
      event: "auth_state_mismatch",
      layer: "client",
      route: typeof input === "string" ? input : undefined,
      userId: refreshed.userId,
      statusCode: 401,
      reason: "Server returned 401 while Clerk client session remains active",
    });
  }

  return {
    response,
    isUnauthenticated: !refreshed.hasActiveSession,
    isTransientError: refreshed.hasActiveSession,
  };
}
