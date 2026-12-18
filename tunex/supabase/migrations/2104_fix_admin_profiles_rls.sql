-- ============================================================================
-- Fix admin_profiles RLS policies to use auth.uid() IS NOT NULL
-- ============================================================================
-- The previous policies used fragile email matching between auth.users and
-- admin_accounts, which fails when Supabase Auth session is not perfectly
-- synced with admin_accounts. This migration aligns admin_profiles RLS with
-- the rest of the admin panel (see 0039_rls_policies.sql).
-- ============================================================================

-- Drop old policies
DROP POLICY IF EXISTS "admin_profiles_select_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_update_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_insert_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_service_role_all" ON public.admin_profiles;

-- Recreate with simplified auth check consistent with other admin tables
CREATE POLICY "admin_profiles_select_own"
  ON public.admin_profiles
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_insert_own"
  ON public.admin_profiles
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_update_own"
  ON public.admin_profiles
  FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_service_role_all"
  ON public.admin_profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
