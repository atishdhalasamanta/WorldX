import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const clerkJwtTemplate = process.env.NEXT_PUBLIC_CLERK_JWT_TEMPLATE;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}
if (!supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

/**
 * Build a per-request Supabase client that authenticates the CURRENT Clerk user
 * via their Clerk session token without exposing the service-role key.
 */
export async function createClerkSupabaseClient(): Promise<SupabaseClient> {
  const { getToken, userId } = await auth();

  return createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: async (url, options = {}) => {
        let clerkToken: string | null = null;
        try {
          clerkToken = await getToken({
            template: clerkJwtTemplate || undefined,
          });
        } catch (err) {
          logAuthDiagnostic({
            event: "cookie_sync_failure",
            layer: "supabase",
            userId: userId ?? null,
            reason: err instanceof Error ? err.message : "Server getToken failed",
          });
        }
        const headers = new Headers(options?.headers);
        if (clerkToken) {
          headers.set("Authorization", `Bearer ${clerkToken}`);
        }
        return fetch(url, { ...options, headers });
      },
    },
  });
}

export default createClerkSupabaseClient;
