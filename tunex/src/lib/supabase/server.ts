import "server-only";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

/**
 * Server Supabase client bound to the request cookies.
 *
 * Always creates a fresh per-request client using `@supabase/ssr` `getAll` / `setAll`.
 * Safely ignores cookie mutations inside read-only Server Components while preserving
 * existing valid cookies (never overwrites valid cookies with empty values on error).
 */
export async function getServerSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!supabaseAnonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            const existing = cookieStore.get(name)?.value;
            const isExplicitDeletion = options?.maxAge === 0;
            if (!value && existing && !isExplicitDeletion) {
              return;
            }
            cookieStore.set(name, value, options);
          });
        } catch (err) {
          // cookies() is read-only outside route handlers / server actions.
          // The proxy/middleware path handles cookie refresh across page renders.
          if (process.env.NODE_ENV === "development") {
            logAuthDiagnostic({
              event: "cookie_sync_failure",
              layer: "supabase",
              reason:
                err instanceof Error
                  ? `Read-only Server Component cookie write skipped: ${err.message}`
                  : "Read-only Server Component cookie write skipped",
            });
          }
        }
      },
    },
  });
}

export default getServerSupabaseClient;
