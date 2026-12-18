-- ============================================================================
-- TuneX — Fix infinite RLS recursion on admin_accounts
-- ============================================================================
-- Root cause:
--   The policy "super_admins_can_delete_admin_accounts" on admin_accounts
--   contained a subquery that read from admin_accounts itself, causing
--   Postgres to recurse infinitely when evaluating RLS.
--
-- Fix:
--   1. Drop the old recursive policy if it exists.
--   2. Ensure safe helper functions exist.
--   3. Create the final admin_accounts policies (idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop the old recursive policy if it exists (idempotent)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "super_admins_can_delete_admin_accounts" ON public.admin_accounts;

-- ----------------------------------------------------------------------------
-- 2. Ensure safe helper functions exist
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_accounts
    WHERE supabase_user_id = auth.uid()
      AND role = 'super_admin'
      AND status = 'approved'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Create final admin_accounts policies (idempotent)
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_all_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_view_all_admin_accounts"
  ON public.admin_accounts
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "admins_can_insert_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_insert_admin_accounts"
  ON public.admin_accounts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "admins_can_update_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_update_admin_accounts"
  ON public.admin_accounts
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "super_admins_can_delete_admin_accounts" ON public.admin_accounts;
CREATE POLICY "super_admins_can_delete_admin_accounts"
  ON public.admin_accounts
  FOR DELETE
  TO authenticated
  USING (
    (SELECT public.is_super_admin())
  );
