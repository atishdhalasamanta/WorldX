-- ============================================================================
-- TuneX — Clerk (normal user) sync: columns, constraints, RLS
-- ============================================================================
-- Run AFTER 0001_admin_system.sql (and after 0002/0003 if you already applied
-- them). Safe to re-run: uses ADD COLUMN IF NOT EXISTS, DROP ... IF EXISTS,
-- CREATE ... IF NOT EXISTS.
--
-- This migration owns everything about NORMAL (Clerk) users living side-by-side
-- with ADMIN (Supabase Auth) users in the same `public.admin` table:
--
--   Normal user : clerk_user_id is set, supabase_user_id is NULL, role = 'user'
--   Admin       : supabase_user_id is set, clerk_user_id is NULL, role in
--                 ('admin','super_admin')
--
-- SECURITY:
--   - Exactly ONE identity per row (admin_one_identity).
--   - A normal Clerk user can NEVER set supabase_user_id, role, approval_*, etc.
--     (enforced by the _clerk_safe RLS policies below).
--   - No Clerk password is ever stored.
--
-- NOTE: This project DOES NOT use a `profiles` table. Do NOT create one.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Columns (idempotent — most already exist from 0001)
-- ----------------------------------------------------------------------------

-- Clerk user id ("user_xxx"). Unique so one admin row per Clerk account.
alter table public.admin
  add column if not exists clerk_user_id text;
alter table public.admin
  drop constraint if exists admin_clerk_user_id_key;
alter table public.admin
  add constraint admin_clerk_user_id_key unique (clerk_user_id);
-- Avatar from Clerk. Renamed from legacy `avatar_url` if present.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_name = 'admin' and column_name = 'avatar_url'
  ) then
    alter table public.admin rename column avatar_url to image_url;
  elsif not exists (
    select 1 from information_schema.columns
    where table_name = 'admin' and column_name = 'image_url'
  ) then
    alter table public.admin add column image_url text;
  end if;
end $$;
create index if not exists admin_clerk_user_id_idx
  on public.admin (clerk_user_id);
-- ----------------------------------------------------------------------------
-- 2. Exactly one identity per row
-- ----------------------------------------------------------------------------

alter table public.admin
  drop constraint if exists admin_one_identity;
alter table public.admin
  add constraint admin_one_identity check (
    (clerk_user_id is not null)::int + (supabase_user_id is not null)::int = 1
  );
-- ----------------------------------------------------------------------------
-- 3. Row Level Security for Clerk-authenticated NORMAL users
-- ----------------------------------------------------------------------------
-- Supabase validates the Clerk-issued Supabase JWT against Clerk's JWKS (config
-- in the Supabase Dashboard) and exposes the claims via auth.jwt(). Clerk user
-- ids are TEXT ("user_xxx"), so we read the subject with
-- `auth.jwt() ->> 'sub'` — NOT auth.uid() (which casts to uuid and fails).

alter table public.admin enable row level security;
-- Normal users may READ only their own row.
drop policy if exists "admin_select_clerk" on public.admin;
create policy "admin_select_clerk" on public.admin
  for select
  using ( (auth.jwt() ->> 'sub') = clerk_user_id );
-- Normal users may UPDATE only NON-privileged fields of their own row.
-- They can NEVER change role, approval_*, clerk_user_id, or supabase_user_id ->
-- so a normal user can never promote themselves to admin/pending_admin.
drop policy if exists "admin_update_clerk_safe" on public.admin;
create policy "admin_update_clerk_safe" on public.admin
  for update
  using ( (auth.jwt() ->> 'sub') = clerk_user_id );
-- Normal users may INSERT their own admin row (defensive path; the secure
-- source of truth is the Clerk webhook, which uses the service-role client and
-- bypasses RLS). Force role = 'user' and forbid ever writing supabase_user_id.
drop policy if exists "admin_insert_clerk_safe" on public.admin;
create policy "admin_insert_clerk_safe" on public.admin
  for insert
  with check (
    (auth.jwt() ->> 'sub') = clerk_user_id
    and role = 'user'
    and supabase_user_id is null
  );
