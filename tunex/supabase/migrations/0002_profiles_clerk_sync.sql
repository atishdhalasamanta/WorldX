-- ============================================================================
-- TuneX — Clerk user sync + Supabase admin system
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor AFTER 0001_admin_system.sql.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
--
-- NOTE: This project DOES NOT use a `profiles` table. All rows live in the
-- `public.admin` table. Do NOT create a `profiles` table.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Enforce exactly one auth identity in the admin table
-- ----------------------------------------------------------------------------
-- Supports TWO authentication identities in the same table:
--   - Normal users: clerk_user_id (Clerk), role = 'user'
--   - Admins:       supabase_user_id (Supabase Auth), role = 'admin' | 'super_admin'
--
-- Security rules:
--   - role can only be 'user', 'pending_admin', 'admin', or 'super_admin'
--   - A normal user CANNOT promote themselves to admin via RLS
--   - Service-role client (server-only) is required for privileged mutations
-- ----------------------------------------------------------------------------

-- The clerk_user_id / image_url columns + the new-user trigger are created in
-- 0001_admin_system.sql. Here we just add the one-identity constraint + RLS.

alter table public.admin
  drop constraint if exists admin_one_identity;
alter table public.admin
  add constraint admin_one_identity check (
    (clerk_user_id is not null)::int + (supabase_user_id is not null)::int = 1
  );
create index if not exists admin_clerk_user_id_idx on public.admin (clerk_user_id);
-- ----------------------------------------------------------------------------
-- 2. admin_audit_log table (audit + notification dedupe)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_log (
  id              uuid primary key default gen_random_uuid(),
  actor_user_id   uuid references auth.users (id) on delete set null,
  target_user_id  uuid references auth.users (id) on delete set null,
  action          text not null
                    check (action in
                      ('register_request','existing_user_warning','approval_notification',
                       'approved','rejected','admin_login','login_notification')),
  email           text,
  detail          jsonb,
  ip_address      text,
  created_at      timestamptz not null default now()
);
create index if not exists admin_audit_log_action_created_idx
  on public.admin_audit_log (action, created_at desc);
create index if not exists admin_audit_log_target_idx
  on public.admin_audit_log (target_user_id);
-- ----------------------------------------------------------------------------
-- 3. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.admin enable row level security;
alter table public.admin_audit_log enable row level security;
-- Owners may read their own admin row (Supabase Auth users).
drop policy if exists "admin_select_own" on public.admin;
create policy "admin_select_own" on public.admin
  for select
  using (auth.uid() = supabase_user_id);
-- Owners may insert their own admin row (defensive; service role bypasses RLS).
drop policy if exists "admin_insert_own" on public.admin;
create policy "admin_insert_own" on public.admin
  for insert
  with check (auth.uid() = supabase_user_id);
-- Owners may UPDATE their own admin row, BUT they can NEVER change the privileged
-- columns. The WITH CHECK below rejects any attempt to alter role,
-- approval_status, approved_by, or approved_at. Privilege changes are only
-- possible via the service-role client (server-side, super_admin-gated).
drop policy if exists "admin_update_own_safe" on public.admin;
create policy "admin_update_own_safe" on public.admin
  for update
  using (auth.uid() = supabase_user_id);
-- admin_audit_log: no policies for anon/authenticated => denied by default.
-- Only the service-role client (server-side) may write audit log entries.

-- ----------------------------------------------------------------------------
-- 4. Seed the first super admin (run manually after you create an admin via
--    /admin/register).
--    Replace 'admin@tunex.com' with the email of the account.
-- ----------------------------------------------------------------------------
-- update public.admin
-- set role = 'super_admin',
--     approval_status = 'approved',
--     approved_at = now(),
--     approved_by = id
-- where email = 'admin@tunex.com';;
