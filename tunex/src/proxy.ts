import "server-only";

import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextRequest, NextResponse } from "next/server";

import { getCountryFromRequest, isBlockedCountry, REGION_RESTRICTED } from "@/lib/security/country-access";
import { getSafeRedirectUrl } from "@/lib/auth/redirect";
import {
  buildLoginRedirectUrl,
  isProtectedApi,
  isProtectedRoute,
  isPublicAdminPath,
  isPublicApiPath,
  isPublicStaticRoute,
} from "@/lib/auth/route-protection";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";
import { syncSupabaseMiddlewareSession } from "@/lib/supabase/middleware";

import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
} from "@/lib/admin/session-token";

export {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
};

const COUNTRY_RESTRICTED_PATTERNS = [
  /^\/user\/login(\/.*)?$/,
  /^\/user\/signup(\/.*)?$/,
  /^\/library(\/.*)?$/,
  /^\/favorites(\/.*)?$/,
  /^\/liked(\/.*)?$/,
  /^\/recently-played(\/.*)?$/,
  /^\/settings(\/.*)?$/,
  /^\/profile(\/.*)?$/,
  /^\/create(\/.*)?$/,
  /^\/create-playlist(\/.*)?$/,
  /^\/playlist-studio(\/.*)?$/,
  /^\/party-mix(\/.*)?$/,
  /^\/time-capsule(\/.*)?$/,
  /^\/music-dna(\/.*)?$/,
  /^\/download(\/.*)?$/,
  /^\/history(\/.*)?$/,
  /^\/reports(\/.*)?$/,
  /^\/fusion(\/.*)?$/,
  /^\/listening-party(\/.*)?$/,
  /^\/connect\/pair(\/.*)?$/,
  /^\/api\/user\/sync/,
  /^\/api\/user\/stats/,
  /^\/api\/user\/history/,
  /^\/api\/user\/favorites/,
  /^\/api\/user\/login-activity/,
  /^\/api\/search/,
  /^\/api\/search\/trending/,
  /^\/api\/search\/history/,
  /^\/api\/explore/,
  /^\/api\/explore\/moods/,
  /^\/api\/explore\/genres/,
  /^\/api\/fusion(\/.*)?$/,
  /^\/api\/player\/smart-dj/,
  /^\/api\/player\/radio/,
  /^\/api\/player\/mood-radio/,
  /^\/api\/player(\/.*)?$/,
  /^\/api\/downloads/,
  /^\/api\/downloads\/authorize/,
  /^\/api\/notifications/,
  /^\/api\/notifications\/mark-read/,
  /^\/api\/reports/,
  /^\/api\/support\/tickets/,
  /^\/api\/support\/tickets\/\d+\/messages/,
  /^\/api\/support\/faqs/,
  /^\/api\/cloudinary\/upload\//,
  /^\/api\/songs$/,
  /^\/api\/artists$/,
  /^\/api\/playlists(\/.*)?$/,
];

function isCountryRestricted(pathname: string): boolean {
  return COUNTRY_RESTRICTED_PATTERNS.some((pattern) => pattern.test(pathname));
}

async function handleCountryRestriction(request: NextRequest, pathname: string): Promise<NextResponse | null> {
  try {
    const countryCode = await getCountryFromRequest(request);

    if (isBlockedCountry(countryCode)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            success: false,
            error: "Region restricted",
            message: "This service is not available in your region.",
          },
          { status: 403 }
        );
      }

      const url = new URL("/region-restricted", request.url);
      return NextResponse.redirect(url);
    }
  } catch (error) {
    if (error instanceof Error && error.message === REGION_RESTRICTED) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            success: false,
            error: "Region restricted",
            message: "This service is not available in your region.",
          },
          { status: 403 }
        );
      }

      const url = new URL("/region-restricted", request.url);
      return NextResponse.redirect(url);
    }

    console.error("[country-access] Geolocation error:", error);
  }

  return null;
}

export default clerkMiddleware(async (auth, request: NextRequest) => {
  const { pathname } = request.nextUrl;

  if (
    pathname === "/upload-song" ||
    pathname.startsWith("/upload-song/")
  ) {
    const url = new URL("/admin/upload-song", request.url);

    if (pathname.length > "/upload-song".length) {
      url.search = request.nextUrl.search;
    }

    return NextResponse.redirect(url, 301);
  }

  if (pathname.startsWith("/api/user/presence")) {
    return NextResponse.next();
  }

  // Admin API route protection (wx_admin_session + Supabase SSR sync)
  if (pathname.startsWith("/api/admin/")) {
    if (isPublicApiPath(pathname)) {
      return syncSupabaseMiddlewareSession(request, NextResponse.next());
    }

    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const session = verifySessionToken(token);

    if (!session) {
      logAuthDiagnostic({
        event: "session_expired",
        layer: "proxy",
        route: pathname,
        reason: "Invalid or expired wx_admin_session token",
      });
      const response = NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    return syncSupabaseMiddlewareSession(request, NextResponse.next());
  }

  // Admin page route protection
  if (pathname.startsWith("/admin/") || pathname === "/admin") {
    if (isPublicAdminPath(pathname)) {
      return syncSupabaseMiddlewareSession(request, NextResponse.next());
    }

    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    const session = verifySessionToken(token);

    if (!session) {
      logAuthDiagnostic({
        event: "session_expired",
        layer: "proxy",
        route: pathname,
        reason: "Invalid or expired wx_admin_session cookie on admin route",
      });
      const response = NextResponse.redirect(new URL("/admin/login", request.url));
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    return syncSupabaseMiddlewareSession(request, NextResponse.next());
  }

  if (pathname.startsWith("/api/webhooks/")) {
    return NextResponse.next();
  }

  if (isCountryRestricted(pathname)) {
    const countryResult = await handleCountryRestriction(request, pathname);
    if (countryResult) {
      return countryResult;
    }
  }

  // Verified Clerk session check (single source of truth for TuneX user routes)
  let currentUserId: string | null = null;
  try {
    const authObj = await auth();
    currentUserId = authObj?.userId ?? null;
  } catch (err) {
    logAuthDiagnostic({
      event: "auth_state_mismatch",
      layer: "proxy",
      route: pathname,
      reason: err instanceof Error ? err.message : "Clerk auth() check failed in proxy",
    });
  }

  // Authenticated users visiting /user/login, /user/signup, or /role are redirected to destination or home.
  // Never clear Clerk cookies here!
  if (
    currentUserId &&
    (pathname === "/user/login" || pathname === "/user/signup" || pathname === "/role")
  ) {
    const rawRedirect = request.nextUrl.searchParams.get("redirect_url");
    const safeTarget = getSafeRedirectUrl(rawRedirect, request.nextUrl.origin);
    return NextResponse.redirect(new URL(safeTarget, request.url));
  }

  // Centralized protected routes & protected APIs
  const isProtected =
    (isProtectedRoute(pathname) || isProtectedApi(pathname)) &&
    !isPublicStaticRoute(pathname);

  if (isProtected) {
    if (pathname === "/api/playlists" && request.method === "GET") {
      return syncSupabaseMiddlewareSession(request, NextResponse.next());
    }

    if (!currentUserId) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            success: false,
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          },
          { status: 401 }
        );
      }

      const destination = request.nextUrl.pathname + request.nextUrl.search;
      const loginPath = buildLoginRedirectUrl(destination, null, request.nextUrl.origin);
      logAuthDiagnostic({
        event: "unexpected_redirect",
        layer: "proxy",
        route: destination,
        reason: "Unauthenticated access to protected route; redirecting to login",
      });
      return NextResponse.redirect(new URL(loginPath, request.url));
    }

    return syncSupabaseMiddlewareSession(request, NextResponse.next());
  }

  return syncSupabaseMiddlewareSession(request, NextResponse.next());
}, {
  clockSkewInMs: 300_000,
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
