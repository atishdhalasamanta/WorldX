-- ============================================================================
-- TuneX — Disable RLS for user_presence (Server-Managed Table)
-- ============================================================================
-- Since user_presence is managed entirely by server-side operations using
-- the service role, we disable RLS to allow proper server management.
-- ============================================================================

-- Disable RLS for user_presence table
ALTER TABLE public.user_presence DISABLE ROW LEVEL SECURITY;
-- Add comment explaining why RLS is disabled
COMMENT ON TABLE public.user_presence IS 'Tracks currently logged-in Clerk users for real-time active user count. RLS disabled as this is server-managed via service role.';
