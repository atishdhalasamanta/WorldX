-- ============================================================================
-- WorldX — Profiles Dashboard Sync Migration
-- ============================================================================
-- Adds missing columns to profiles table for admin dashboard
-- Enables realtime on profiles
-- Updates RLS policies for admin dashboard access
-- Backfills existing Clerk users from admin table
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add missing columns to profiles table
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists is_verified boolean default false;
alter table public.profiles add column if not exists is_online boolean default false;
alter table public.profiles add column if not exists last_seen timestamptz;
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists country text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists latitude double precision;
alter table public.profiles add column if not exists longitude double precision;
alter table public.profiles add column if not exists login_at timestamptz;

-- ----------------------------------------------------------------------------
-- 2. Backfill full_name from name for existing rows
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'profiles'
    and column_name = 'name'
  ) then
    update public.profiles set full_name = name where full_name is null and name is not null;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 3. Backfill existing Clerk users from admin table into profiles
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'profiles'
    and column_name = 'name'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'name'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'is_online'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'last_seen'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'username'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'is_premium'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'premium_since'
  )
  and exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'admin'
    and column_name = 'avatar_url'
  ) then
    insert into public.profiles (
      clerk_user_id,
      email,
      full_name,
      name,
      avatar_url,
      role,
      status,
      is_online,
      last_seen,
      username,
      is_premium,
      premium_since,
      is_verified,
      created_at,
      updated_at
    )
    select
      admin.clerk_user_id,
      admin.email,
      admin.full_name,
      admin.name,
      coalesce(admin.avatar_url, admin.image_url),
      admin.role,
      case
        when admin.approval_status = 'rejected' then 'inactive'
        when admin.approval_status = 'banned' then 'banned'
        else 'active'
      end,
      admin.is_online,
      admin.last_seen,
      admin.username,
      admin.is_premium,
      admin.premium_since,
      false,
      admin.created_at,
      admin.updated_at
    from public.admin
    where admin.clerk_user_id is not null
      and not exists (
        select 1 from public.profiles p where p.clerk_user_id = admin.clerk_user_id
      )
    on conflict (clerk_user_id) do nothing;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. Indexes for performance
-- ----------------------------------------------------------------------------
create index if not exists profiles_clerk_user_id_idx on public.profiles (clerk_user_id);
create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists profiles_is_online_idx on public.profiles (is_online);
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_last_seen_idx on public.profiles (last_seen desc);
create index if not exists profiles_username_idx on public.profiles (username);

-- ----------------------------------------------------------------------------
-- 5. Enable Realtime on profiles table
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 6. Update RLS policies for profiles
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_admin" on public.profiles;

create policy "profiles_select_admin"
  on public.profiles for select
  using (
    exists (
      select 1 from public.admin_accounts
      where admin_accounts.email = profiles.email
        and admin_accounts.status = 'approved'
        and admin_accounts.role = 'admin'
    )
  );

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Allow service role to do everything (webhook, server actions)
drop policy if exists "profiles_service_role_all" on public.profiles;
create policy "profiles_service_role_all"
  on public.profiles for all
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 7. Trigger to auto-update updated_at on profiles
-- ----------------------------------------------------------------------------
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Sync trigger: when login_activity presence changes, mirror to profiles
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
