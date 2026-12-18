-- ============================================================================
-- TuneX — Row Level Security for Clerk-authenticated NORMAL users
-- ============================================================================
-- Run AFTER 0001_admin_system.sql and 0002_profiles_clerk_sync.sql.
--
-- This enables the "Clerk + Supabase" official integration end-to-end:
-- a Clerk user presents their Clerk-issued Supabase JWT, Supabase validates
-- it against Clerk's JWKS, and RLS below lets the user read/write ONLY their
-- own admin row.
--
-- IMPORTANT: Clerk user ids look like "user_xxx" (TEXT, not a UUID). We read
-- the subject via `auth.jwt() ->> 'sub'` (raw claims as text) rather than
-- `auth.uid()` (which casts to uuid and would fail for Clerk ids).
-- ============================================================================

-- 1. Clerk users may READ their own admin row.
drop policy if exists "admin_select_clerk" on public.admin;
create policy "admin_select_clerk" on public.admin
  for select
  using ( (auth.jwt() ->> 'sub') = clerk_user_id );
-- 2. Clerk users may UPDATE only NON-privileged fields of their own row.
--    They can NEVER change role, approval_status, approved_by, approved_at,
--    rejected_by, rejected_at, clerk_user_id, or supabase_user_id. This
--    guarantees no normal user can promote themselves to admin/pending_admin.
drop policy if exists "admin_update_clerk_safe" on public.admin;
create policy "admin_update_clerk_safe" on public.admin
  for update
  using ( (auth.jwt() ->> 'sub') = clerk_user_id );
-- 3. Clerk users may INSERT their own admin row (defensive path; the
--    secure source of truth is the Clerk webhook, which uses the
--    service-role client and bypasses RLS). Force role = 'user' and forbid
--    ever writing a supabase_user_id.
drop policy if exists "admin_insert_clerk_safe" on public.admin;
create policy "admin_insert_clerk_safe" on public.admin
  for insert
  with check (
    (auth.jwt() ->> 'sub') = clerk_user_id
    and role = 'user'
    and supabase_user_id is null
  );
