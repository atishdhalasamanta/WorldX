/**
 * Test Suite: TuneX Authentication Stability, Route Protection & Diagnostics
 *
 * Tests real production modules:
 * 1. Centralized route protection (protected routes, public routes, admin routes, redirect URLs)
 * 2. Safe redirect preservation & open-redirect / loop prevention
 * 3. Auth diagnostic logging & strict redaction of passwords/tokens/cookies
 * 4. Resilient fetchWithAuthRetry (401 token refresh recovery, 5xx transient tolerance, genuine 401)
 * 5. Admin session config (sensible session lifetime vs presence threshold)
 * 6. Cookie safety verification (Clerk __session / __client_uat never cleared by device-session)
 */

import fs from "fs";
import path from "path";
import {
  buildLoginRedirectUrl,
  isAuthRoute,
  isProtectedApi,
  isProtectedRoute,
  isPublicAdminPath,
  isPublicApiPath,
} from "../../src/lib/auth/route-protection";
import { getSafeRedirectUrl } from "../../src/lib/auth/redirect";
import {
  formatAuthDiagnostic,
  redactUserId,
  sanitizeDiagnosticValue,
} from "../../src/lib/auth/diagnostics";
import { fetchWithAuthRetry } from "../../src/lib/auth/fetch-with-auth";
import {
  ADMIN_SESSION_CONFIG,
  isSessionIdleExpired,
  isTimestampOffline,
} from "../../src/lib/admin/session-config";

export async function runAuthStabilityTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Auth Stability & Route Protection Tests");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } else {
      const msg = `  ✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`;
      console.error(msg);
      errors.push(msg);
      failed++;
    }
  }

  // 1. Public vs Protected Routes
  const publicRoutes = [
    "/",
    "/search",
    "/albums",
    "/albums/cyber-pulse",
    "/artists",
    "/artists/arijit-singh",
    "/discover",
    "/explore",
    "/moods",
    "/playlists",
    "/playlists/top-hits",
    "/song-dna",
    "/release-radar",
    "/social",
    "/u/user_123",
  ];
  const protectedRoutes = [
    "/library",
    "/library?tab=favorites",
    "/favorites",
    "/liked",
    "/recently-played",
    "/history",
    "/profile",
    "/settings",
    "/download",
    "/create",
    "/create-playlist",
    "/playlist-studio",
    "/music-dna",
    "/time-capsule",
    "/wrapped",
    "/reports",
    "/party-mix",
    "/listening-party",
  ];

  const allPublicAllowed = publicRoutes.every((r) => !isProtectedRoute(r.split("?")[0]));
  const allProtectedBlocked = protectedRoutes.every((r) => isProtectedRoute(r.split("?")[0]));

  assert(
    allPublicAllowed && allProtectedBlocked,
    "Route Protection: separates public TuneX browsing pages from private user routes"
  );

  assert(
    isProtectedApi("/api/user/settings") &&
      isProtectedApi("/api/user/stats") &&
      !isProtectedApi("/api/user/presence") &&
      !isProtectedApi("/api/search") &&
      isPublicAdminPath("/admin/login") &&
      !isPublicAdminPath("/admin/dashboard") &&
      isPublicApiPath("/api/admin/session") &&
      !isPublicApiPath("/api/admin/songs"),
    "API & Admin Protection: enforces consistent protection for APIs and admin routes"
  );

  assert(
    isAuthRoute("/user/login") &&
      isAuthRoute("/user/signup") &&
      isAuthRoute("/role") &&
      isAuthRoute("/session-expired") &&
      !isAuthRoute("/albums"),
    "Auth Routes: identifies authentication pages cleanly"
  );

  // 2. Destination Preservation & Loop Prevention
  assert(
    buildLoginRedirectUrl("/library?tab=liked") === "/user/login?redirect_url=%2Flibrary%3Ftab%3Dliked" &&
      buildLoginRedirectUrl("/user/login?redirect_url=/profile") === "/user/login" &&
      getSafeRedirectUrl("//evil.com") === "/" &&
      getSafeRedirectUrl("/settings?section=devices") === "/settings?section=devices",
    "Redirect Preservation: keeps original destination and prevents open redirects or login loops"
  );

  // 3. Diagnostic Redaction
  const redactedDiag = formatAuthDiagnostic({
    event: "cookie_sync_failure",
    layer: "supabase",
    route: "/settings",
    userId: "user_2abc123456789xyz",
    reason: "Failed with Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.sig",
    metadata: {
      password: "super-secret-password",
      accessToken: "eyJhbGciOi...",
      refresh_token: "rt_secret_value",
      __session: "cookie_value",
      safeField: "ok",
    },
  });

  const serialized = JSON.stringify(redactedDiag);
  assert(
    !serialized.includes("super-secret-password") &&
      !serialized.includes("rt_secret_value") &&
      !serialized.includes("cookie_value") &&
      !serialized.includes("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9") &&
      redactedDiag.user === "user_2ab...9xyz" &&
      redactUserId(null) === "anonymous" &&
      (sanitizeDiagnosticValue({ safe: "hello" }) as { safe: string }).safe === "hello",
    "Diagnostics Redaction: redacts passwords, tokens, JWTs, and cookies while keeping safe context"
  );

  // 4. Admin Session Lifetime Config
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const twentyHoursAgo = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString();
  assert(
    ADMIN_SESSION_CONFIG.IDLE_TIMEOUT_MS >= 60 * 60 * 1000 &&
      !isSessionIdleExpired(fiveMinutesAgo) &&
      isSessionIdleExpired(twentyHoursAgo) &&
      isTimestampOffline(fiveMinutesAgo),
    "Admin Session Policy: preserves active sessions across 5m sleep while marking presence offline after 90s"
  );

  // 5. Resilient Auth Fetch (mocking global fetch & Clerk window)
  const prevFetch = globalThis.fetch;
  const prevWindow = (globalThis as { window?: unknown }).window;

  try {
    // 5a. Transient 401 recovered by Clerk token refresh
    let callCount = 0;
    globalThis.fetch = (async () => {
      callCount++;
      if (callCount === 1) {
        return new Response(JSON.stringify({ error: "Expired JWT" }), { status: 401 });
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }) as typeof fetch;

    (globalThis as { window?: unknown }).window = {
      Clerk: {
        user: { id: "user_test_1" },
        session: {
          getToken: async () => "fresh_mock_token",
        },
      },
    };

    const recovered = await fetchWithAuthRetry("/api/user/settings");
    assert(
      recovered.response.status === 200 &&
        !recovered.isUnauthenticated &&
        !recovered.isTransientError &&
        callCount === 2,
      "Auth Fetch Recovery: retries once with refreshed Clerk token on transient 401"
    );

    // 5b. 5xx server error does NOT mark user unauthenticated
    globalThis.fetch = (async () => {
      return new Response(JSON.stringify({ error: "DB timeout" }), { status: 503 });
    }) as typeof fetch;

    const serverErr = await fetchWithAuthRetry("/api/user/settings");
    assert(
      serverErr.response.status === 503 &&
        !serverErr.isUnauthenticated &&
        serverErr.isTransientError,
      "Server Error Resilience: 503 response does not falsely mark session unauthenticated"
    );

    // 5c. Genuine unauthenticated 401 when Clerk has no session
    (globalThis as { window?: unknown }).window = {
      Clerk: { user: null, session: null },
    };
    globalThis.fetch = (async () => {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }) as typeof fetch;

    const unauth = await fetchWithAuthRetry("/api/user/settings");
    assert(
      unauth.response.status === 401 && unauth.isUnauthenticated,
      "Unauthenticated Enforcement: genuine 401 without Clerk session reports isUnauthenticated"
    );
  } finally {
    globalThis.fetch = prevFetch;
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }

  // 6. Verify source-level invariants (no Clerk cookie wiping, no beforeunload revoke, no token in localStorage)
  const deviceSessionSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/auth/device-session.ts"),
    "utf-8"
  );
  const useDeviceSessionSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/hooks/useDeviceSession.ts"),
    "utf-8"
  );
  const proxySrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/proxy.ts"),
    "utf-8"
  );

  assert(
    !deviceSessionSrc.includes('cookies.set("__session"') &&
      !deviceSessionSrc.includes('cookies.set("__client_uat"') &&
      deviceSessionSrc.includes("maxAge: DEVICE_COOKIE_MAX_AGE_SECONDS"),
    "Cookie Integrity: device-session never deletes Clerk __session or __client_uat cookies"
  );

  assert(
    !useDeviceSessionSrc.includes("beforeunload") &&
      !useDeviceSessionSrc.includes("signOut()") &&
      !useDeviceSessionSrc.includes("localStorage.setItem"),
    "Session Persistence: useDeviceSession never revokes on refresh, calls signOut, or stores tokens in localStorage"
  );

  assert(
    !proxySrc.includes("clearSessionCookies") &&
      !proxySrc.includes("validateServerDeviceSession") &&
      proxySrc.includes("syncSupabaseMiddlewareSession"),
    "Proxy Integrity: proxy relies on Clerk auth() + Supabase SSR sync without device-session disconnects"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-auth-stability.ts")) {
  runAuthStabilityTests().then(({ failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
