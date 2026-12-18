import "server-only";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

/**
 * Checks whether the incoming request carries any Supabase Auth (`sb-*`) cookies.
 * Allows skipping unnecessary Supabase Auth round-trips on normal Clerk-only requests.
 */
export function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((c) => c.name.startsWith("sb-") && Boolean(c.value));
}

/**
 * Refreshes and synchronizes Supabase SSR auth cookies safely inside Next.js middleware/proxy.
 *
 * - Uses `getAll` / `setAll` cookie semantics required by `@supabase/ssr`.
 * - Never overwrites valid authentication cookies if Supabase Auth is temporarily unreachable.
 * - Never clears cookies on transient network or 5xx errors.
 */
export async function syncSupabaseMiddlewareSession(
  request: NextRequest,
  response: NextResponse
): Promise<NextResponse> {
  if (!hasSupabaseAuthCookie(request)) {
    return response;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const activeResponse = response;
  const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];

  try {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            // Guard: never overwrite an existing non-empty sb-* auth cookie with an empty string
            // unless Supabase explicitly issued a signed-out/removal maxAge=0 directive.
            const existing = request.cookies.get(name)?.value;
            const isExplicitDeletion = options?.maxAge === 0;
            if (!value && existing && !isExplicitDeletion) {
              return;
            }
            request.cookies.set(name, value);
            pendingCookies.push({ name, value, options });
          });

          if (pendingCookies.length > 0 && activeResponse === response) {
            pendingCookies.forEach(({ name, value, options }) => {
              activeResponse.cookies.set(name, value, options);
            });
          }
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();

    if (error) {
      // Distinguish transient errors from genuine invalid/expired refresh tokens
      const status = (error as { status?: number }).status;
      if (!status || status >= 500) {
        logAuthDiagnostic({
          event: "cookie_sync_failure",
          layer: "supabase",
          route: request.nextUrl.pathname,
          reason: `Transient Supabase SSR refresh notice: ${error.message}`,
          statusCode: status,
        });
        return response;
      }
    } else if (data?.user) {
      if (pendingCookies.length > 0) {
        logAuthDiagnostic({
          event: "session_refreshed",
          layer: "supabase",
          route: request.nextUrl.pathname,
          userId: data.user.id,
          reason: "Supabase SSR cookies refreshed cleanly",
        });
      }
    }
  } catch (err) {
    logAuthDiagnostic({
      event: "cookie_sync_failure",
      layer: "supabase",
      route: request.nextUrl.pathname,
      reason: err instanceof Error ? err.message : "Supabase middleware exception",
    });
    return response;
  }

  return activeResponse;
}
