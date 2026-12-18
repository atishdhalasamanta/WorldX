-- ============================================================================
-- WorldX — Fix Admin Profile Columns & Clerk Sync for Admin Dashboard
-- ============================================================================
-- Fixes PostgreSQL error 42703 (undefined_column) that prevented Clerk users
-- from appearing in the Admin Dashboard.
--
-- Root cause: The `admin` table (the profiles-equivalent for Clerk users) was
-- missing the presence/profile columns that the dashboard queries reference:
--   - is_online, last_seen, username (added by 0031 in some envs, missing in DB)
--   - clerk_id, avatar_url, is_premium, premium_since (never added)
--
-- This migration is fully idempotent (IF NOT EXISTS / DO blocks) and can be
-- safely re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add missing presence + profile columns to the `admin` table
-- ----------------------------------------------------------------------------
alter table public.admin
  add column if not exists username      text;

alter table public.admin
  add column if not exists is_online     boolean default false;

alter table public.admin
  add column if not exists last_seen     timestamptz;

alter table public.admin
  add column if not exists clerk_id      text;

alter table public.admin
  add column if not exists avatar_url    text;

alter table public.admin
  add column if not exists is_premium    boolean default false;

alter table public.admin
  add column if not exists premium_since timestamptz;

-- Indexes for the new columns
create index if not exists admin_username_idx    on public.admin (username);
create index if not exists admin_is_online_idx   on public.admin (is_online);
create index if not exists admin_last_seen_idx   on public.admin (last_seen desc);
create index if not exists admin_clerk_id_idx    on public.admin (clerk_id);
create index if not exists admin_is_premium_idx  on public.admin (is_premium);

-- Unique constraint on clerk_id (Clerk user IDs are unique per user)
-- Only add if it doesn't already exist
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_clerk_id_key'
    and conrelid = 'public.admin'::regclass
  ) then
    alter table public.admin
      add constraint admin_clerk_id_key unique (clerk_id);
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 2. Backfill existing rows: sync clerk_id from clerk_user_id, avatar_url from image_url
-- ----------------------------------------------------------------------------
update public.admin
  set clerk_id = clerk_user_id
  where clerk_id is null
  and clerk_user_id is not null;

update public.admin
  set avatar_url = image_url
  where avatar_url is null
  and image_url is not null;

-- ----------------------------------------------------------------------------
-- 3. Enable Realtime on the `admin` table so the dashboard updates live
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.admin;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. RLS: allow approved admins (Supabase Auth) to read ALL admin rows
--    (needed for the Admin Dashboard's realtime client using anon key)
-- ----------------------------------------------------------------------------
drop policy if exists "admin_select_admin_all" on public.admin;
create policy "admin_select_admin_all"
  on public.admin
  for select
  using (
    exists (
      select 1 from public.admin as caller
      where caller.supabase_user_id = auth.uid()
      and caller.role = 'admin'
      and caller.approval_status = 'approved'
    )
  );

-- Also allow Clerk users to read their own admin row via JWT sub claim
drop policy if exists "admin_select_clerk_own" on public.admin;
create policy "admin_select_clerk_own"
  on public.admin
  for select
  using (
    (auth.jwt() ->> 'sub') = clerk_id
    and clerk_id is not null
  );

-- ----------------------------------------------------------------------------
-- 5. Sync trigger: when login_activity presence changes, mirror to admin table
-- ----------------------------------------------------------------------------
create or replace function public.sync_admin_presence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'UPDATE' then
    if NEW.is_online is distinct from OLD.is_online
       or NEW.last_seen is distinct from OLD.last_seen then
      update public.admin
      set is_online = NEW.is_online,
          last_seen = NEW.last_seen
      where public.admin.clerk_id = NEW.user_id
         or public.admin.supabase_user_id::text = NEW.user_id;
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trigger_sync_admin_presence on public.login_activity;
create trigger trigger_sync_admin_presence
  after update of is_online, last_seen on public.login_activity
  for each row execute function public.sync_admin_presence();

-- ----------------------------------------------------------------------------
-- 6. Sync trigger: when admin table presence changes, mirror to login_activity
-- ----------------------------------------------------------------------------
create or replace function public.sync_login_activity_presence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'UPDATE' then
    if NEW.is_online is distinct from OLD.is_online then
      if NEW.is_online = false and OLD.is_online = true then
        update public.login_activity
        set is_online = false,
            logout_at = COALESCE(logout_at, now()),
            last_seen = now()
        where (user_id = NEW.clerk_id or user_id = NEW.supabase_user_id::text)
          and is_online = true;
      end if;
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trigger_sync_login_activity_presence on public.admin;
create trigger trigger_sync_login_activity_presence
  after update of is_online on public.admin
  for each row execute function public.sync_login_activity_presence();

-- ----------------------------------------------------------------------------
-- 7. Helper RPC: upsert a Clerk user profile into the admin table
--    Called by the Clerk webhook on user.created / user.updated events.
--    Uses clerk_id as the conflict key.
-- ----------------------------------------------------------------------------
create or replace function public.upsert_clerk_profile(
  p_clerk_id      text,
  p_email         text,
  p_full_name     text,
  p_username      text,
  p_avatar_url    text,
  p_image_url     text default null
)
returns table (id uuid, clerk_id text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avatar text := coalesce(p_avatar_url, p_image_url, null);
begin
  insert into public.admin (
    clerk_id,
    clerk_user_id,
    email,
    full_name,
    username,
    avatar_url,
    image_url,
    role,
    approval_status,
    is_online,
    last_seen,
    is_premium,
    created_at,
    updated_at
  ) values (
    p_clerk_id,
    p_clerk_id,
    lower(p_email),
    p_full_name,
    p_username,
    v_avatar,
    v_avatar,
    'user',
    'none',
    false,
    now(),
    false,
    now(),
    now()
  )
  on conflict (clerk_id) do update
    set email        = excluded.email,
        full_name    = excluded.full_name,
        username     = excluded.username,
        avatar_url   = excluded.avatar_url,
        image_url    = excluded.image_url,
        updated_at   = now()
  returning id, clerk_id into v_avatar;

  -- The above returning syntax won't work for multiple columns in all PG versions
  -- Use a simpler approach
  return query
  select id, clerk_id from public.admin where clerk_id = p_clerk_id;
end;
$$;

-- Actually, the function above has a syntax issue with the RETURNING clause.
-- Let's create a cleaner version:
create or replace function public.upsert_clerk_profile(
  p_clerk_id      text,
  p_email         text,
  p_full_name     text,
  p_username      text,
  p_avatar_url    text,
  p_image_url     text default null
)
returns table (id uuid, clerk_id text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avatar text := coalesce(p_avatar_url, p_image_url, null);
begin
  insert into public.admin (
    clerk_id,
    clerk_user_id,
    email,
    full_name,
    username,
    avatar_url,
    image_url,
    role,
    approval_status,
    is_online,
    last_seen,
    is_premium,
    created_at,
    updated_at
  ) values (
    p_clerk_id,
    p_clerk_id,
    lower(p_email),
    p_full_name,
    p_username,
    v_avatar,
    v_avatar,
    'user',
    'none',
    false,
    now(),
    false,
    now(),
    now()
  )
  on conflict (clerk_id) do update
    set email        = excluded.email,
        full_name    = excluded.full_name,
        username     = excluded.username,
        avatar_url   = excluded.avatar_url,
        image_url    = excluded.image_url,
        updated_at   = now();

  return query
  select id, clerk_id from public.admin where clerk_id = p_clerk_id;
end;
$$;

revoke all on function public.upsert_clerk_profile(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.upsert_clerk_profile(text, text, text, text, text, text) to service_role;

-- ----------------------------------------------------------------------------
-- 8. Helper RPC: set Clerk user online (called on login)
-- ----------------------------------------------------------------------------
create or replace function public.set_clerk_user_online(
  p_clerk_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.admin
  set is_online = true,
      last_seen = now(),
      updated_at = now()
  where clerk_id = p_clerk_id
     or clerk_user_id = p_clerk_id;
end;
$$;

revoke all on function public.set_clerk_user_online(text) from public, anon, authenticated;
grant execute on function public.set_clerk_user_online(text) to service_role;

-- ----------------------------------------------------------------------------
-- 9. Helper RPC: set Clerk user offline (called on logout)
-- ----------------------------------------------------------------------------
create or replace function public.set_clerk_user_offline(
  p_clerk_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.admin
  set is_online = false,
      last_seen = now(),
      updated_at = now()
  where clerk_id = p_clerk_id
     or clerk_user_id = p_clerk_id;
end;
$$;

revoke all on function public.set_clerk_user_offline(text) from public, anon, authenticated;
grant execute on function public.set_clerk_user_offline(text) to service_role;
