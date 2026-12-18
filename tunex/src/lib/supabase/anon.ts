import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl) {
  throw new Error(
    "[supabaseAnon] NEXT_PUBLIC_SUPABASE_URL is missing. " +
      "Add it to .env.local and restart Next.js."
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    "[supabaseAnon] NEXT_PUBLIC_SUPABASE_ANON_KEY is missing. " +
      "Add it to .env.local and restart Next.js."
  );
}

console.log("[supabaseAnon] Initializing server anon client...");
console.log("[supabaseAnon] URL:", supabaseUrl);
console.log("[supabaseAnon] Anon key loaded:", Boolean(supabaseAnonKey));

export const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
  global: {
    headers: {
      "x-application-name": "tunex-server-anon",
    },
  },
  db: {
    schema: "public",
  },
});

export type SupabaseAnonClient = SupabaseClient;

export default supabaseAnon;
