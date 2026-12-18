-- ============================================================================
-- TuneX Admin Profile Center — admin_profiles Table
-- ============================================================================
-- This table stores comprehensive profile information for admins including
-- personal details, preferences, security settings, bio, social links, and more.
-- It references the admin_accounts table for authentication data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin_profiles table
-- ----------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null unique references public.admin_accounts(id) on delete cascade,

  -- Personal Information
  username text,
  phone text,
  gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  date_of_birth date,
  country text,
  state text,
  city text,
  address text,
  language text default 'en',
  timezone text default 'UTC',

  -- Profile Images
  avatar_url text,
  cover_url text,

  -- Bio Section
  bio text,
  skills text[],
  experience text,
  website text,
  github text,
  linkedin text,
  instagram text,
  twitter text,
  facebook text,

  -- Profile Completion
  profile_completion integer default 0 check (profile_completion >= 0 and profile_completion <= 100),

  -- Preferences (JSONB for flexible settings)
  preferences jsonb default '{}'::jsonb,

  -- Notification Settings (JSONB for flexible settings)
  notification_settings jsonb default '{}'::jsonb,

  -- Security Settings
  two_factor_enabled boolean default false,
  secret_code_enabled boolean default false,
  recovery_email text,
  recovery_phone text,
  last_password_change timestamptz,
  failed_login_attempts integer default 0,
  trusted_devices jsonb default '[]'::jsonb,

  -- Connected Accounts (JSONB for OAuth providers)
  connected_accounts jsonb default '{}'::jsonb,

  -- Statistics
  login_count integer default 0,
  last_login timestamptz,
  last_active timestamptz,

  -- Verification
  verified boolean default false,
  email_verified boolean default false,
  phone_verified boolean default false,

  -- Status
  is_online boolean default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Create indexes for performance
create index if not exists admin_profiles_admin_id_idx on public.admin_profiles(admin_id);
create index if not exists admin_profiles_username_idx on public.admin_profiles(username);
create index if not exists admin_profiles_email_verified_idx on public.admin_profiles(email_verified);
create index if not exists admin_profiles_is_online_idx on public.admin_profiles(is_online);
create index if not exists admin_profiles_last_active_idx on public.admin_profiles(last_active desc);
create index if not exists admin_profiles_country_idx on public.admin_profiles(country);
create index if not exists admin_profiles_city_idx on public.admin_profiles(city);
-- ----------------------------------------------------------------------------
-- 2. admin_activity_log table (for activity timeline)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts(id) on delete cascade,
  activity_type text not null,
  activity_description text,
  metadata jsonb default '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists admin_activity_log_admin_id_idx on public.admin_activity_log(admin_id);
create index if not exists admin_activity_log_activity_type_idx on public.admin_activity_log(activity_type);
create index if not exists admin_activity_log_created_at_idx on public.admin_activity_log(created_at desc);
-- ----------------------------------------------------------------------------
-- 3. admin_security_log table (for security events)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_security_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts(id) on delete cascade,
  event_type text not null check (event_type in (
    'password_change',
    'secret_code_change',
    '2fa_enabled',
    '2fa_disabled',
    'trusted_device_added',
    'trusted_device_removed',
    'login_attempt',
    'failed_login',
    'logout_all_devices',
    'account_deactivated',
    'account_deleted'
  )),
  event_description text,
  metadata jsonb default '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists admin_security_log_admin_id_idx on public.admin_security_log(admin_id);
create index if not exists admin_security_log_event_type_idx on public.admin_security_log(event_type);
create index if not exists admin_security_log_created_at_idx on public.admin_security_log(created_at desc);
-- ----------------------------------------------------------------------------
-- 4. admin_notifications table (for notification center)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts(id) on delete cascade,
  notification_type text not null check (notification_type in (
    'security_alert',
    'system_update',
    'admin_message',
    'approval_request',
    'profile_update',
    'activity_alert'
  )),
  title text not null,
  message text not null,
  metadata jsonb default '{}'::jsonb,
  is_read boolean default false,
  priority text default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists admin_notifications_admin_id_idx on public.admin_notifications(admin_id);
create index if not exists admin_notifications_is_read_idx on public.admin_notifications(is_read);
create index if not exists admin_notifications_created_at_idx on public.admin_notifications(created_at desc);
create index if not exists admin_notifications_priority_idx on public.admin_notifications(priority);
-- ----------------------------------------------------------------------------
-- 5. admin_performance_stats table (for admin performance metrics)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_performance_stats (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null unique references public.admin_accounts(id) on delete cascade,
  
  -- Approval metrics
  total_approvals integer default 0,
  total_rejections integer default 0,
  
  -- Content metrics
  songs_uploaded integer default 0,
  videos_uploaded integer default 0,
  albums_created integer default 0,
  playlists_created integer default 0,
  
  -- Moderation metrics
  reports_solved integer default 0,
  
  -- Response time (in seconds)
  average_response_time integer default 0,
  
  -- Activity metrics
  daily_activity jsonb default '{}'::jsonb,
  weekly_activity jsonb default '{}'::jsonb,
  monthly_activity jsonb default '{}'::jsonb,
  
  -- Storage usage (in bytes)
  storage_used bigint default 0,
  
  updated_at timestamptz not null default now()
);
create index if not exists admin_performance_stats_admin_id_idx on public.admin_performance_stats(admin_id);
-- ----------------------------------------------------------------------------
-- 6. Enable Row Level Security
-- ----------------------------------------------------------------------------
alter table public.admin_profiles enable row level security;
alter table public.admin_activity_log enable row level security;
alter table public.admin_security_log enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.admin_performance_stats enable row level security;
-- RLS Policies for admin_profiles
-- Admins can read their own profile
DROP POLICY IF EXISTS "admin_profiles_select_own" ON public.admin_profiles;
create policy "admin_profiles_select_own"
  on public.admin_profiles for select
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Admins can update their own profile (except admin_id)
DROP POLICY IF EXISTS "admin_profiles_update_own" ON public.admin_profiles;
create policy "admin_profiles_update_own"
  on public.admin_profiles for update
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ))
  with check (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Service role can do everything
DROP POLICY IF EXISTS "admin_profiles_service_role_all" ON public.admin_profiles;
create policy "admin_profiles_service_role_all"
  on public.admin_profiles for all
  to service_role
  using (true)
  with check (true);
-- RLS Policies for admin_activity_log
-- Admins can read their own activity
DROP POLICY IF EXISTS "admin_activity_log_select_own" ON public.admin_activity_log;
create policy "admin_activity_log_select_own"
  on public.admin_activity_log for select
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Service role can do everything
DROP POLICY IF EXISTS "admin_activity_log_service_role_all" ON public.admin_activity_log;
create policy "admin_activity_log_service_role_all"
  on public.admin_activity_log for all
  to service_role
  using (true)
  with check (true);
-- RLS Policies for admin_security_log
-- Admins can read their own security log
DROP POLICY IF EXISTS "admin_security_log_select_own" ON public.admin_security_log;
create policy "admin_security_log_select_own"
  on public.admin_security_log for select
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Service role can do everything
DROP POLICY IF EXISTS "admin_security_log_service_role_all" ON public.admin_security_log;
create policy "admin_security_log_service_role_all"
  on public.admin_security_log for all
  to service_role
  using (true)
  with check (true);
-- RLS Policies for admin_notifications
-- Admins can read and update their own notifications
DROP POLICY IF EXISTS "admin_notifications_select_own" ON public.admin_notifications;
create policy "admin_notifications_select_own"
  on public.admin_notifications for select
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
DROP POLICY IF EXISTS "admin_notifications_update_own" ON public.admin_notifications;
create policy "admin_notifications_update_own"
  on public.admin_notifications for update
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Service role can do everything
DROP POLICY IF EXISTS "admin_notifications_service_role_all" ON public.admin_notifications;
create policy "admin_notifications_service_role_all"
  on public.admin_notifications for all
  to service_role
  using (true)
  with check (true);
-- RLS Policies for admin_performance_stats
-- Admins can read their own performance stats
DROP POLICY IF EXISTS "admin_performance_stats_select_own" ON public.admin_performance_stats;
create policy "admin_performance_stats_select_own"
  on public.admin_performance_stats for select
  using (admin_id = (
    select id from public.admin_accounts 
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));
-- Service role can do everything
DROP POLICY IF EXISTS "admin_performance_stats_service_role_all" ON public.admin_performance_stats;
create policy "admin_performance_stats_service_role_all"
  on public.admin_performance_stats for all
  to service_role
  using (true)
  with check (true);
-- ----------------------------------------------------------------------------
-- 7. Auto-update triggers
-- ----------------------------------------------------------------------------
create or replace function public.touch_admin_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists admin_profiles_touch_updated_at on public.admin_profiles;
create trigger admin_profiles_touch_updated_at
  before update on public.admin_profiles
  for each row execute function public.touch_admin_profiles_updated_at();
drop trigger if exists admin_performance_stats_touch_updated_at on public.admin_performance_stats;
create trigger admin_performance_stats_touch_updated_at
  before update on public.admin_performance_stats
  for each row execute function public.touch_admin_profiles_updated_at();
-- ----------------------------------------------------------------------------
-- 8. Function to calculate profile completion percentage
-- ----------------------------------------------------------------------------
create or replace function public.calculate_profile_completion(admin_uuid uuid)
returns integer
language plpgsql
as $$
declare
  completion integer := 0;
  profile record;
begin
  select * into profile from public.admin_profiles where admin_id = admin_uuid;
  
  if not found then
    return 0;
  end if;
  
  -- Check each field (10% each for 10 fields)
  if profile.avatar_url is not null then
    completion := completion + 10;
  end if;
  
  if profile.cover_url is not null then
    completion := completion + 10;
  end if;
  
  if profile.phone is not null then
    completion := completion + 10;
  end if;
  
  if profile.address is not null then
    completion := completion + 10;
  end if;
  
  if profile.bio is not null then
    completion := completion + 10;
  end if;
  
  if profile.email_verified = true then
    completion := completion + 10;
  end if;
  
  if profile.secret_code_enabled = true then
    completion := completion + 10;
  end if;
  
  if profile.two_factor_enabled = true then
    completion := completion + 10;
  end if;
  
  if profile.country is not null then
    completion := completion + 10;
  end if;
  
  if profile.city is not null then
    completion := completion + 10;
  end if;
  
  return completion;
end;
$$;
-- ----------------------------------------------------------------------------
-- 9. Trigger to auto-calculate profile completion on update
-- ----------------------------------------------------------------------------
create or replace function public.auto_calculate_profile_completion()
returns trigger
language plpgsql
as $$
begin
  new.profile_completion = public.calculate_profile_completion(new.admin_id);
  return new;
end;
$$;
drop trigger if exists admin_profiles_auto_completion on public.admin_profiles;
create trigger admin_profiles_auto_completion
  before insert or update on public.admin_profiles
  for each row execute function public.auto_calculate_profile_completion();
-- ----------------------------------------------------------------------------
-- 10. Enable Realtime for all tables
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'admin_profiles') THEN
    alter publication supabase_realtime add table public.admin_profiles;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'admin_activity_log') THEN
    alter publication supabase_realtime add table public.admin_activity_log;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'admin_security_log') THEN
    alter publication supabase_realtime add table public.admin_security_log;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'admin_notifications') THEN
    alter publication supabase_realtime add table public.admin_notifications;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'admin_performance_stats') THEN
    alter publication supabase_realtime add table public.admin_performance_stats;
  END IF;
END $$;
-- ----------------------------------------------------------------------------
-- 11. Add comments for documentation
-- ----------------------------------------------------------------------------
comment on table public.admin_profiles is 'Comprehensive profile information for admin users';
comment on table public.admin_activity_log is 'Activity timeline for admin actions';
comment on table public.admin_security_log is 'Security events for admin accounts';
comment on table public.admin_notifications is 'Notifications for admin users';
comment on table public.admin_performance_stats is 'Performance metrics and statistics for admins';
