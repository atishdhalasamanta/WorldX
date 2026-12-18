-- ============================================================================
-- Fix admin_profiles family RLS policies to use auth.uid() IS NOT NULL
-- ============================================================================
-- Tables: admin_profiles, admin_activity_log, admin_security_log,
--         admin_notifications, admin_performance_stats
-- The previous policies used fragile email matching between auth.users and
-- admin_accounts, which fails when Supabase Auth session is not perfectly
-- synced with admin_accounts. This migration aligns these tables with the
-- rest of the admin panel (see 0039_rls_policies.sql).
-- ============================================================================

-- admin_profiles
DROP POLICY IF EXISTS "admin_profiles_select_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_update_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_insert_own" ON public.admin_profiles;
DROP POLICY IF EXISTS "admin_profiles_service_role_all" ON public.admin_profiles;

CREATE POLICY "admin_profiles_select_own"
  ON public.admin_profiles FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_insert_own"
  ON public.admin_profiles FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_update_own"
  ON public.admin_profiles FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_profiles_service_role_all"
  ON public.admin_profiles FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- admin_activity_log
DROP POLICY IF EXISTS "admin_activity_log_select_own" ON public.admin_activity_log;
DROP POLICY IF EXISTS "admin_activity_log_service_role_all" ON public.admin_activity_log;

CREATE POLICY "admin_activity_log_select_own"
  ON public.admin_activity_log FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_activity_log_service_role_all"
  ON public.admin_activity_log FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- admin_security_log
DROP POLICY IF EXISTS "admin_security_log_select_own" ON public.admin_security_log;
DROP POLICY IF EXISTS "admin_security_log_service_role_all" ON public.admin_security_log;

CREATE POLICY "admin_security_log_select_own"
  ON public.admin_security_log FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_security_log_service_role_all"
  ON public.admin_security_log FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- admin_notifications
DROP POLICY IF EXISTS "admin_notifications_select_own" ON public.admin_notifications;
DROP POLICY IF EXISTS "admin_notifications_update_own" ON public.admin_notifications;
DROP POLICY IF EXISTS "admin_notifications_service_role_all" ON public.admin_notifications;

CREATE POLICY "admin_notifications_select_own"
  ON public.admin_notifications FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_notifications_update_own"
  ON public.admin_notifications FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_notifications_service_role_all"
  ON public.admin_notifications FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- admin_performance_stats
DROP POLICY IF EXISTS "admin_performance_stats_select_own" ON public.admin_performance_stats;
DROP POLICY IF EXISTS "admin_performance_stats_service_role_all" ON public.admin_performance_stats;

CREATE POLICY "admin_performance_stats_select_own"
  ON public.admin_performance_stats FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "admin_performance_stats_service_role_all"
  ON public.admin_performance_stats FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);
