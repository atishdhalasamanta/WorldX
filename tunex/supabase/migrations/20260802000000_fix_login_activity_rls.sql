-- ============================================================================
-- Fix login_activity RLS policy to use public.is_admin()
-- ============================================================================
-- The previous policy checked public.admin directly, but public.admin is not
-- updated during the admin approval flow. As a result, approved admins could
-- not read their own login_activity rows, causing the admin profile page to
-- always show "Offline".
--
-- This migration switches the policy to use public.is_admin(), which checks
-- admin_accounts (the table that IS updated during approval).
-- ============================================================================

drop policy if exists "Allow admins to read all login activity" on public.login_activity;

create policy "Allow admins to read all login activity"
  on public.login_activity
  for select
  to authenticated
  using (public.is_admin());
