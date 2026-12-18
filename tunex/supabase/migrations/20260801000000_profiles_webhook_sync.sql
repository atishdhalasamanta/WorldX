-- ============================================================================
-- WorldX — Profiles table: Clerk webhook sync, realtime & dashboard readiness
-- ============================================================================
-- Makes the `profiles` table fully compatible with the Clerk webhook sync
-- defined in src/app/api/webhooks/clerk/route.ts and the Admin Dashboard.
--
-- Idempotent: safe to re-run (uses IF NOT EXISTS / DO blocks / DROP IF EXISTS).
-- Run AFTER 0020_admin_dashboard_tables.sql and 0040_profiles_dashboard_sync.sql
-- so it only adds the `image_url` column and hardens constraints.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Ensure the `profiles` table exists with the base Clerk columns.
--    (Created by 0020 if not present; re-created here only if missing entirely.)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key default gen_random_uuid(),
  clerk_user_id text unique not null,
  email         text unique not null,
  name          text not null,
  avatar_url    text,
  role          text not null default 'user' check (role in ('user')),
  status        text not null default 'active' check (status in ('active','inactive','banned')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Add the columns the webhook + dashboard require (idempotent).
--    0040 already adds full_name, is_online, last_seen, username etc.
--    We add `image_url` here (the canonical avatar URL written by the webhook)
--    and guarantee the presence/profile columns exist.
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists clerk_user_id text;
alter table public.profiles add column if not exists email         text;
alter table public.profiles add column if not exists full_name     text;
alter table public.profiles add column if not exists image_url     text;
alter table public.profiles add column if not exists avatar_url    text;
alter table public.profiles add column if not exists role          text not null default 'user' check (role in ('user'));
alter table public.profiles add column if not exists is_online     boolean default false;
alter table public.profiles add column if not exists last_seen     timestamptz;
alter table public.profiles add column if not exists username      text;
alter table public.profiles add column if not exists status        text not null default 'active' check (status in ('active','inactive','banned'));
alter table public.profiles add column if not exists is_premium    boolean default false;
alter table public.profiles add column if not exists premium_since timestamptz;
alter table public.profiles add column if not exists created_at    timestamptz not null default now();
alter table public.profiles add column if not exists updated_at    timestamptz not null default now();

-- Backfill: keep avatar_url in sync with image_url (and vice-versa) for any
-- pre-existing rows so the dashboard and legacy readers both work.
update public.profiles set avatar_url = image_url where avatar_url is null and image_url is not null;
update public.profiles set image_url = avatar_url where image_url is null and avatar_url is not null;

-- ----------------------------------------------------------------------------
-- 3. Enforce a UNIQUE constraint on clerk_user_id (prevents duplicate users).
--    0020 defines it as `text unique`, but guard against environments where it
--    was added later without the unique modifier.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_clerk_user_id_key'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles add constraint profiles_clerk_user_id_key unique (clerk_user_id);
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. Indexes for the dashboard queries
-- ----------------------------------------------------------------------------
create index if not exists profiles_clerk_user_id_idx on public.profiles (clerk_user_id);
create index if not exists profiles_email_idx         on public.profiles (email);
create index if not exists profiles_role_idx          on public.profiles (role);
create index if not exists profiles_is_online_idx    on public.profiles (is_online);
create index if not exists profiles_last_seen_idx    on public.profiles (last_seen desc);
create index if not exists profiles_created_at_idx   on public.profiles (created_at desc);
create index if not exists profiles_username_idx     on public.profiles (username);

-- ----------------------------------------------------------------------------
-- 5. Row Level Security + policies
--    - Admins (Supabase Auth) read all profiles via admin_accounts match.
--    - Users read their own profile via Clerk sub claim.
--    - service_role bypasses everything (webhook + server actions).
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;

-- Service role may do everything (webhook, server actions) — bypasses RLS.
drop policy if exists "profiles_service_role_all" on public.profiles;
create policy "profiles_service_role_all"
  on public.profiles for all
  using (true) with check (true);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
  for select
  using (
    exists (
      select 1 from public.admin_accounts
      where admin_accounts.email = profiles.email
        and admin_accounts.status = 'approved'
        and admin_accounts.role = 'admin'
    )
  );

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select
  using (
    (auth.uid() = id)
    or ((auth.jwt() ->> 'sub') = clerk_user_id)
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update
  using (
    (auth.uid() = id)
    or ((auth.jwt() ->> 'sub') = clerk_user_id)
  );

-- ----------------------------------------------------------------------------
-- 6. Auto-update updated_at on every profile change
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Realtime: enable Supabase Realtime on profiles so the Admin Dashboard
--    (and DashboardCards) receive live updates without a page refresh.
--    Idempotent: 0040_profiles_dashboard_sync.sql already adds profiles to the
--    supabase_realtime publication; this only adds it if missing.
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- 8. Presence sync: mirror login_activity is_online / last_seen changes onto
--    the matching profiles row (Clerk user_id = login_activity.user_id).
--    This keeps Active Users / Latest Users accurate in realtime.
-- ----------------------------------------------------------------------------
create or replace function public.sync_profiles_presence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'UPDATE' then
    if NEW.is_online is distinct from OLD.is_online
       or NEW.last_seen is distinct from OLD.last_seen then
      update public.profiles
      set is_online = NEW.is_online,
          last_seen = NEW.last_seen
      where public.profiles.clerk_user_id = NEW.user_id
         or public.profiles.id::text = NEW.user_id;
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trigger_sync_profiles_presence on public.login_activity;
create trigger trigger_sync_profiles_presence
  after update of is_online, last_seen on public.login_activity
  for each row execute function public.sync_profiles_presence();
