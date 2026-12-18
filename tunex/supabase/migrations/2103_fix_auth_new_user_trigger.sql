-- ============================================================================
-- TuneX — Fix auth.users trigger RLS failure and duplicate email conflicts
-- ============================================================================
-- Root cause:
--   The on_auth_user_created trigger on auth.users calls handle_new_user(),
--   which inserts into public.admin. The RLS policy admin_insert_own requires
--   auth.uid() = supabase_user_id, but during auth service user creation,
--   auth.uid() is null. This causes the insert to fail with:
--   "Database error saving new user".
--
-- Additionally, the previous ON CONFLICT (supabase_user_id) DO NOTHING did not
-- handle duplicate emails, causing unique constraint violations when the same
-- email was used across different sign-in methods.
--
-- Fix:
--   1. Drop the old trigger
--   2. Recreate handle_new_user() as SECURITY DEFINER owned by postgres
--   3. Use INSERT ... WHERE NOT EXISTS to avoid both supabase_user_id and
--      email conflicts
--   4. Recreate the trigger
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop the old trigger
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- ----------------------------------------------------------------------------
-- 2. Recreate handle_new_user() with safe insert logic
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin (supabase_user_id, email, full_name, role, approval_status)
  SELECT
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'user',
    'none'
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.admin
    WHERE supabase_user_id = new.id
       OR email = lower(coalesce(new.email, ''))
  );

  RETURN new;
END;
$$;

-- Ensure the function is owned by postgres so SECURITY DEFINER bypasses RLS
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

-- ----------------------------------------------------------------------------
-- 3. Recreate the trigger
-- ----------------------------------------------------------------------------
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
