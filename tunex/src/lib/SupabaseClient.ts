/**
 * Backwards-compatible alias for the browser Supabase client.
 *
 * Legacy code imported the browser client from `@/lib/SupabaseClient`.
 * The canonical, project-recommended location is now
 * `@/lib/supabase/client`. This file re-exports it so existing imports
 * keep working. New code should import from `@/lib/supabase/client`.
 *
 * SECURITY: this is the PUBLIC anon-key client. It must never be used for
 * privileged server-side work (role promotion, approvals, mail). Use
 * `@/lib/supabase/admin` (service role) on the server instead.
 */
export { supabase } from "@/lib/supabase/client";
export { default } from "@/lib/supabase/client";
