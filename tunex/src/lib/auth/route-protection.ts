/**
 * Centralized Route Protection & Auth URL Configuration
 *
 * Single source of truth used by src/proxy.ts, Server Components, and Client Guards.
 */

import { getSafeRedirectUrl } from "@/lib/auth/redirect";

export const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/register",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/request",
  "/admin/verify-secret",
  "/admin/verify",
  "/admin/auth/callback",
] as const;

export const PUBLIC_API_PATHS = [
  "/api/admin/login",
  "/api/admin/register",
  "/api/admin/approve",
  "/api/admin/reject",
  "/api/admin/status",
  "/api/admin/session",
  "/api/admin/request-status",
  "/api/admin/login/forgot-secret-code",
  "/api/admin/forgot-secret-code",
  "/api/admin/forgot-password",
  "/api/admin/oauth/google",
  "/api/admin/logout",
  "/api/admin/support/conversations",
  "/api/admin/support/stats",
  "/api/admin/presence/heartbeat",
  "/api/admin/presence/status",
  "/api/user/presence",
] as const;

export const AUTH_ROUTE_PATHS = [
  "/user/login",
  "/user/signup",
  "/role",
  "/session-expired",
] as const;

export const PROTECTED_ROUTE_PATTERNS: RegExp[] = [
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
  /^\/wrapped(\/.*)?$/,
  /^\/fusion(\/.*)?$/,
  /^\/listening-party(\/.*)?$/,
  /^\/connect\/pair(\/.*)?$/,
];

export const PROTECTED_API_PATTERNS: RegExp[] = [
  /^\/api\/user\/(?!presence).*/,
  /^\/api\/downloads\/authorize/,
  /^\/api\/player\/(?!public).*/,
];

export const PUBLIC_STATIC_PATTERNS: RegExp[] = [
  /^\/_next(\/.*)?$/,
  /^\/favicon\.ico$/,
  /^\/icon\.png$/,
  /^\/apple-icon\.png$/,
];

export function isPublicAdminPath(pathname: string): boolean {
  return PUBLIC_ADMIN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function isPublicApiPath(pathname: string): boolean {
  return PUBLIC_API_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTE_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTE_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function isPublicStaticRoute(pathname: string): boolean {
  return PUBLIC_STATIC_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function buildLoginRedirectUrl(
  destination?: string | null,
  reason?: string | null,
  origin?: string
): string {
  const safeDest = getSafeRedirectUrl(destination, origin);
  const params = new URLSearchParams();
  if (safeDest && safeDest !== "/") {
    params.set("redirect_url", safeDest);
  }
  if (reason && reason.trim()) {
    params.set("reason", reason.trim());
  }
  const query = params.toString();
  return query ? `/user/login?${query}` : "/user/login";
}
