-- ============================================================================
-- TuneX — Admin approval requests table (admin_requests)
-- ============================================================================
-- Run AFTER 0001_admin_system.sql (which creates public.admin + admin_audit_log).
-- Safe to re-run: uses CREATE TABLE IF NOT EXISTS, ADD COLUMN IF NOT EXISTS,
-- CREATE INDEX IF NOT EXISTS, DROP/CREATE POLICY IF EXISTS.
--
-- This table holds each admin-access request submitted via
-- /api/admin/register-request. Super admins review requests from the
-- Super Admin dashboard and approve/reject them (server-side, service-role).
--
-- SECURITY MODEL (Row Level Security):
--   - The service-role client (server-only) is the ONLY writer. It bypasses RLS.
--   - Authenticated Supabase Auth users may READ their OWN request row so they
--     can see their pending/rejected status on the client.
--   - Authenticated users can NEVER insert/update/delete requests (all changes
--     go through the super-admin-gated API routes via the service-role client).
--   - Anon role has NO access at all (denied by default).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin_requests table
-- ----------------------------------------------------------------------------
create table if not exists public.admin_requests (
  id               uuid primary key default gen_random_uuid(),
  supabase_user_id uuid,
  full_name        text,
  email            text not null,
  phone            text,
  organization     text,
  role_requested   text not null default 'admin',
  status           text not null default 'pending'
                     check (status in ('pending','approved','rejected')),
  approved_by      uuid,
  approved_at      timestamptz,
  rejected_by      uuid,
  rejected_at      timestamptz,
  rejection_reason text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint admin_requests_supabase_user_id_fkey
    foreign key (supabase_user_id) references auth.users (id) on delete cascade
);
alter table public.admin_requests
  add column if not exists supabase_user_id uuid;
create index if not exists admin_requests_supabase_user_id_idx
  on public.admin_requests (supabase_user_id);
create index if not exists admin_requests_email_idx
  on public.admin_requests (email);
create index if not exists admin_requests_status_idx
  on public.admin_requests (status);
create index if not exists admin_requests_created_at_idx
  on public.admin_requests (created_at desc);
-- Keep updated_at fresh on admin_requests changes.
create or replace function public.touch_admin_requests_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists admin_requests_touch_updated_at on public.admin_requests;
create trigger admin_requests_touch_updated_at
  before update on public.admin_requests
  for each row execute function public.touch_admin_requests_updated_at();
-- ----------------------------------------------------------------------------
-- 2. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.admin_requests enable row level security;
-- Owners (Supabase Auth users) may READ their OWN request row. This lets the
-- pending/rejected status screens fetch the trusted status from the database.
drop policy if exists "admin_requests_select_own" on public.admin_requests;
create policy "admin_requests_select_own" on public.admin_requests
  for select
  using (auth.uid() = supabase_user_id);
-- No INSERT/UPDATE/DELETE policies for anon or authenticated => denied by
-- default. All writes happen via the service-role client in the API routes,
-- which are gated by requireSuperAdmin() server-side.

-- ----------------------------------------------------------------------------
-- 3. Seed the first super admin (run manually, then you can approve others).
--    Replace 'admin@tunex.com' with the email of the account you created
--    through /admin/register (and verified). Keep this SQL private.
-- ----------------------------------------------------------------------------
-- update public.admin
-- set role = 'super_admin',
--     approval_status = 'approved',
--     approved_at = now(),
--     approved_by = id
-- where email = 'admin@tunex.com';;
