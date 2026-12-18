-- ============================================================================
-- Add INSERT policy for admin_profiles table
-- ============================================================================
-- This migration adds the missing INSERT policy that allows admins to create
-- their own profile when it doesn't exist.
-- ============================================================================

-- Drop existing INSERT policy if it exists (for idempotency)
drop policy if exists "admin_profiles_insert_own" on public.admin_profiles;
-- Admins can insert their own profile
create policy "admin_profiles_insert_own"
  on public.admin_profiles for insert
  with check (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
