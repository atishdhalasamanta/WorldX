"use client";

import { useAuth, useSession } from "@clerk/nextjs";
import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { useEffect } from "react";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const CLERK_JWT_TEMPLATE = process.env.NEXT_PUBLIC_CLERK_JWT_TEMPLATE;

if (!SUPABASE_URL) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL environment variable."
  );
}

if (!SUPABASE_ANON_KEY) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable."
  );
}

type ClerkSessionLike = {
  user?: { id?: string } | null;
  getToken: (opts?: { template?: string }) => Promise<string | null>;
} | null | undefined;

type ClerkGetTokenLike = ((opts?: { template?: string }) => Promise<string | null>) | undefined;

const tokenHolder: {
  session: ClerkSessionLike;
  getToken: ClerkGetTokenLike;
} = {
  session: null,
  getToken: undefined,
};

let clerkSupabaseSingleton: SupabaseClient | null = null;

function getClerkSupabaseSingleton(): SupabaseClient {
  if (clerkSupabaseSingleton) {
    return clerkSupabaseSingleton;
  }

  clerkSupabaseSingleton = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    accessToken: async () => {
      const activeSession = tokenHolder.session;
      const activeGetToken = tokenHolder.getToken;

      try {
        let token: string | null = null;
        if (activeSession) {
          token = await activeSession.getToken({
            template: CLERK_JWT_TEMPLATE || undefined,
          });
        } else if (activeGetToken) {
          token = await activeGetToken({
            template: CLERK_JWT_TEMPLATE || undefined,
          });
        }

        if (!token && activeSession) {
          logAuthDiagnostic({
            event: "cookie_sync_failure",
            layer: "supabase",
            userId: activeSession.user?.id ?? null,
            reason: "Clerk session active but Supabase JWT template returned null",
          });
        }

        return token;
      } catch (error) {
        logAuthDiagnostic({
          event: "cookie_sync_failure",
          layer: "supabase",
          userId: activeSession?.user?.id ?? null,
          reason: error instanceof Error ? error.message : "Failed to fetch Clerk token for Supabase",
        });
        return null;
      }
    },
  });

  return clerkSupabaseSingleton;
}

/**
 * Returns a stable Supabase client that authenticates requests
 * using the currently signed-in Clerk session without tearing down
 * the client instance when Clerk rotates tokens or navigates.
 */
export function useClerkSupabaseClient(): SupabaseClient {
  const { session } = useSession();
  const { getToken } = useAuth();

  useEffect(() => {
    tokenHolder.session = session;
    tokenHolder.getToken = getToken;
  }, [session, getToken]);

  return getClerkSupabaseSingleton();
}

export default useClerkSupabaseClient;
