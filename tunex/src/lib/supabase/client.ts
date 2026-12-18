"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

let browserClientSingleton: SupabaseClient | null = null;
let authListenerAttached = false;

/**
 * Browser Supabase SSR client (singleton).
 *
 * Uses @supabase/ssr's cookie-backed storage + PKCE + autoRefreshToken so
 * browser and server SSR cookies stay synchronized automatically.
 *
 * SECURITY:
 * - Uses ONLY the public anon key.
 * - NEVER imports or uses SUPABASE_SERVICE_ROLE_KEY.
 */
function getOrCreateBrowserSupabaseClient(): SupabaseClient {
  if (browserClientSingleton) {
    return browserClientSingleton;
  }

  const client = createBrowserClient(supabaseUrl!, supabaseAnonKey!, {
    isSingleton: true,
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  });

  if (typeof window !== "undefined" && !authListenerAttached) {
    authListenerAttached = true;
    client.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") {
        logAuthDiagnostic({
          event: "session_refreshed",
          layer: "supabase",
          userId: session?.user?.id ?? null,
          reason: "Supabase browser token refreshed",
        });
      } else if (event === "SIGNED_IN") {
        logAuthDiagnostic({
          event: "session_initialized",
          layer: "supabase",
          userId: session?.user?.id ?? null,
          reason: "Supabase browser session active",
        });
      } else if (event === "SIGNED_OUT") {
        logAuthDiagnostic({
          event: "explicit_logout",
          layer: "supabase",
          reason: "Supabase browser session signed out",
        });
      }
    });
  }

  browserClientSingleton = client;
  return client;
}

export const supabase = getOrCreateBrowserSupabaseClient();

export default supabase;
