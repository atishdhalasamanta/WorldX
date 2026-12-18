-- ============================================================================
-- Fix: Clerk user login -> Admin Dashboard sync
-- ============================================================================
-- 1. Add username, is_online, last_seen columns to the `admin` table
-- 2. Change login_activity.user_id from UUID to TEXT (Clerk IDs are "user_xxx")
-- 3. Fix login_activity RLS to reference the `admin` table (not admin_accounts)
-- 4. Enable Realtime on the `admin` table
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add presence columns to admin table
-- ----------------------------------------------------------------------------
alter table public.admin
  add column if not exists username text;

alter table public.admin
  add column if not exists is_online boolean default false;

alter table public.admin
  add column if not exists last_seen timestamptz;

create index if not exists admin_username_idx on public.admin (username);
create index if not exists admin_is_online_idx on public.admin (is_online);

-- ----------------------------------------------------------------------------
-- 2. Change login_activity.user_id from UUID to TEXT
--    Clerk user IDs are TEXT ("user_xxx"), not UUIDs.
--    Existing rows with UUID values will be cast to text automatically.
-- ----------------------------------------------------------------------------
-- Drop dependent views before altering column
drop view if exists public.login_statistics;
drop view if exists public.active_sessions;

-- Only alter if the column is currently UUID type
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'login_activity'
    and column_name = 'user_id'
    and data_type = 'uuid'
  ) then
    alter table public.login_activity
      alter column user_id drop not null;

    -- Create a new text column, copy data, drop old, rename
    alter table public.login_activity add column user_id_text text;
    update public.login_activity set user_id_text = user_id::text where user_id is not null;
    alter table public.login_activity drop column user_id;
    alter table public.login_activity rename column user_id_text to user_id;
    alter table public.login_activity alter column user_id type text;

    create index if not exists idx_login_activity_user_id_text on public.login_activity (user_id);
  end if;
end
$$;

-- Recreate views after column type change
create or replace view public.active_sessions as
select
  id,
  user_id,
  is_online,
  login_at,
  logout_at,
  last_seen,
  ip_address,
  device_type,
  browser,
  operating_system,
  country,
  city,
  session_duration
from public.login_activity
where is_online = true;

grant select on public.active_sessions to authenticated;
grant select on public.active_sessions to service_role;

create or replace view public.login_statistics as
select
  count(distinct user_id) as total_unique_users,
  count(distinct country) as total_countries,
  count(distinct country_code) as total_country_codes,
  count(distinct city) as total_cities,
  count(*) filter (where role = 'user') as total_user_logins,
  count(*) filter (where role = 'admin') as total_admin_logins,
  count(*) filter (where is_online = true) as current_online_users,
  count(*) filter (where is_online = true and role = 'admin') as current_online_admins,
  count(*) filter (where is_online = false) as offline_users,
  count(*) filter (where device_type = 'desktop') as desktop_logins,
  count(*) filter (where device_type = 'mobile') as mobile_logins,
  count(*) filter (where device_type = 'tablet') as tablet_logins,
  count(*) filter (where date(login_at) = current_date) as today_logins,
  count(*) filter (where login_at >= date_trunc('week', current_date)) as this_week_logins,
  count(*) filter (where login_at >= date_trunc('month', current_date)) as this_month_logins,
  avg(session_duration) filter (where session_duration is not null) as avg_session_duration_seconds,
  count(*) filter (where is_suspicious = true) as suspicious_logins,
  count(*) filter (where is_vpn = true) as vpn_logins,
  (select country from public.login_activity where country is not null group by country order by count(*) desc limit 1) as most_active_country,
  (select city from public.login_activity where city is not null group by city order by count(*) desc limit 1) as most_active_city,
  (select max(concurrent_count) from (
    select count(*) as concurrent_count
    from public.login_activity
    where is_online = true
    group by date_trunc('hour', login_at)
  ) peak) as peak_concurrent_users
from public.login_activity;

grant select on public.login_statistics to authenticated;
grant select on public.login_statistics to service_role;

-- ----------------------------------------------------------------------------
-- 3. Fix login_activity RLS policy to reference the `admin` table
--    Previously referenced admin_accounts which doesn't have the right shape.
--    Now checks: any admin (role = 'admin') who is approved.
-- ----------------------------------------------------------------------------
drop policy if exists "Allow admins to read all login activity" on public.login_activity;

create policy "Allow admins to read all login activity"
  on public.login_activity for select
  to authenticated
  using (
    exists (
      select 1 from public.admin
      where public.admin.supabase_user_id = auth.uid()
      and public.admin.role = 'admin'
      and public.admin.approval_status = 'approved'
    )
  );

-- Also allow Clerk users to read their own login activity
create policy "Allow users to read own login activity"
  on public.login_activity for select
  to authenticated
  using (
    (auth.jwt() ->> 'sub') = login_activity.user_id
    and login_activity.user_id is not null
  );

-- ----------------------------------------------------------------------------
-- 3b. Add RLS policy to admin table so approved admins can read all rows
--     This is needed for the Admin Dashboard's realtime client.
-- ----------------------------------------------------------------------------
drop policy if exists "admin_select_admin_all" on public.admin;
create policy "admin_select_admin_all" on public.admin
  for select
  using (
    exists (
      select 1 from public.admin as caller
      where caller.supabase_user_id = auth.uid()
      and caller.role = 'admin'
      and caller.approval_status = 'approved'
    )
  );

-- ----------------------------------------------------------------------------
-- 4. Enable Realtime on the admin table
--    This allows the Admin Dashboard to receive real-time updates when
--    Clerk users are synced via the webhook.
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.admin;

-- ----------------------------------------------------------------------------
-- 5. Add trigger to update is_online/last_seen on admin table when
--    login_activity is updated (heartbeat)
-- ----------------------------------------------------------------------------
create or replace function public.sync_admin_presence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'UPDATE' then
    -- Update admin table is_online and last_seen based on login_activity changes
    if NEW.is_online is distinct from OLD.is_online or NEW.last_seen is distinct from OLD.last_seen then
      update public.admin
      set is_online = NEW.is_online,
          last_seen = NEW.last_seen
      where public.admin.clerk_user_id = NEW.user_id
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
-- 6. Add trigger to update login_activity when admin table is_online changes
--    (for admin-initiated session termination)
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
        -- Admin went offline - mark their active session as offline
        update public.login_activity
        set is_online = false,
            logout_at = COALESCE(logout_at, now()),
            last_seen = now()
        where (user_id = NEW.clerk_user_id or user_id = NEW.supabase_user_id::text)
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
