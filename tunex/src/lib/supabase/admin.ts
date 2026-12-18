/**
 * Supabase Service-Role Client
 * SERVER ONLY
 *
 * Used for:
 * - Clerk webhooks
 * - Admin APIs
 * - Server actions that require RLS bypass
 *
 * IMPORTANT:
 * Never import this file from a Client Component.
 * Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 */

import "server-only";

import { createClient } from "@supabase/supabase-js";

// -----------------------------------------------------------------------------
// Environment
// -----------------------------------------------------------------------------

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl) {
  throw new Error(
    "[supabaseAdmin] NEXT_PUBLIC_SUPABASE_URL is missing. " +
      "Add it to .env.local and restart Next.js."
  );
}

if (!serviceRoleKey) {
  throw new Error(
    "[supabaseAdmin] SUPABASE_SERVICE_ROLE_KEY is missing. " +
      "Add the Supabase server-side service-role key to .env.local " +
      "and restart Next.js."
  );
}

// -----------------------------------------------------------------------------
// Service-role client
// -----------------------------------------------------------------------------

export const supabaseAdmin = createClient(
  supabaseUrl,
  serviceRoleKey,
  {
    auth: {
      // This client must NEVER behave like a user's Supabase session.
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },

    global: {
      headers: {
        "x-application-name": "tunex-server",
      },
    },

    db: {
      schema: "public",
    },
  }
);

export default supabaseAdmin;