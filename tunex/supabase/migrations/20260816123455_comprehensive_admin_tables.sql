-- ============================================================================
-- TuneX Admin Dashboard — Comprehensive Tables Migration
-- ============================================================================
-- This migration creates all missing tables for the production-ready admin dashboard
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Enhanced song_submissions table
-- ----------------------------------------------------------------------------
create table if not exists public.song_submissions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  artist_id uuid references public.artists(id) on delete set null,
  album text,
  album_id uuid references public.albums(id) on delete set null,
  genre text not null,
  language text,
  mood text,
  tags text[] default '{}',
  audio_url text,
  audio_storage_path text,
  video_url text,
  video_storage_path text,
  thumbnail text,
  thumbnail_storage_path text,
  duration integer,
  lyrics text,
  status text not null default 'pending' check (status in ('pending','review','approved','rejected','homepage')),
  admin_note text,
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_by_name text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_by_name text,
  approved_at timestamptz,
  rejected_at timestamptz,
  rejection_reason text,
  featured boolean default false,
  priority integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists song_submissions_status_idx on public.song_submissions (status);
create index if not exists song_submissions_artist_idx on public.song_submissions (artist);
create index if not exists song_submissions_genre_idx on public.song_submissions (genre);
create index if not exists song_submissions_created_at_idx on public.song_submissions (created_at desc);

alter table public.song_submissions enable row level security;

drop policy if exists "song_submissions_select_all" on public.song_submissions;
create policy "song_submissions_select_all" on public.song_submissions for select using (true);
drop policy if exists "song_submissions_insert_admin" on public.song_submissions;
create policy "song_submissions_insert_admin" on public.song_submissions for insert with check (false);
drop policy if exists "song_submissions_update_admin" on public.song_submissions;
create policy "song_submissions_update_admin" on public.song_submissions for update using (false);
drop policy if exists "song_submissions_delete_admin" on public.song_submissions;
create policy "song_submissions_delete_admin" on public.song_submissions for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.song_submissions;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 2. explore_sections table
-- ----------------------------------------------------------------------------
create table if not exists public.explore_sections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  icon text,
  color text default '#dc2626',
  banner text,
  banner_storage_path text,
  description text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive')),
  song_count integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists explore_sections_priority_idx on public.explore_sections (priority);
create index if not exists explore_sections_status_idx on public.explore_sections (status);

alter table public.explore_sections enable row level security;

drop policy if exists "explore_sections_select_all" on public.explore_sections;
create policy "explore_sections_select_all" on public.explore_sections for select using (true);
drop policy if exists "explore_sections_insert_admin" on public.explore_sections;
create policy "explore_sections_insert_admin" on public.explore_sections for insert with check (false);
drop policy if exists "explore_sections_update_admin" on public.explore_sections;
create policy "explore_sections_update_admin" on public.explore_sections for update using (false);
drop policy if exists "explore_sections_delete_admin" on public.explore_sections;
create policy "explore_sections_delete_admin" on public.explore_sections for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.explore_sections;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 3. explore_section_songs junction table
-- ----------------------------------------------------------------------------
create table if not exists public.explore_section_songs (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.explore_sections(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  constraint explore_section_songs_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  ),
  constraint explore_section_songs_unique unique (section_id, song_id, video_id)
);

create index if not exists explore_section_songs_section_id_idx on public.explore_section_songs (section_id);
create index if not exists explore_section_songs_song_id_idx on public.explore_section_songs (song_id);
create index if not exists explore_section_songs_video_id_idx on public.explore_section_songs (video_id);

alter table public.explore_section_songs enable row level security;

drop policy if exists "explore_section_songs_select_all" on public.explore_section_songs;
create policy "explore_section_songs_select_all" on public.explore_section_songs for select using (true);
drop policy if exists "explore_section_songs_insert_admin" on public.explore_section_songs;
create policy "explore_section_songs_insert_admin" on public.explore_section_songs for insert with check (false);
drop policy if exists "explore_section_songs_update_admin" on public.explore_section_songs;
create policy "explore_section_songs_update_admin" on public.explore_section_songs for update using (false);
drop policy if exists "explore_section_songs_delete_admin" on public.explore_section_songs;
create policy "explore_section_songs_delete_admin" on public.explore_section_songs for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.explore_section_songs;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. banners table
-- ----------------------------------------------------------------------------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image text,
  image_storage_path text,
  button_text text,
  button_link text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive','scheduled')),
  start_date timestamptz,
  end_date timestamptz,
  target_audience text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists banners_priority_idx on public.banners (priority);
create index if not exists banners_status_idx on public.banners (status);
create index if not exists banners_start_date_idx on public.banners (start_date);
create index if not exists banners_end_date_idx on public.banners (end_date);

alter table public.banners enable row level security;

drop policy if exists "banners_select_all" on public.banners;
create policy "banners_select_all" on public.banners for select using (true);
drop policy if exists "banners_insert_admin" on public.banners;
create policy "banners_insert_admin" on public.banners for insert with check (false);
drop policy if exists "banners_update_admin" on public.banners;
create policy "banners_update_admin" on public.banners for update using (false);
drop policy if exists "banners_delete_admin" on public.banners;
create policy "banners_delete_admin" on public.banners for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.banners;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 5. reports table
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  reporter_name text,
  reporter_email text,
  report_type text not null check (report_type in ('song','playlist','artist','comment','user')),
  target_id uuid not null,
  target_name text,
  reason text not null,
  description text,
  status text not null default 'pending' check (status in ('pending','reviewed','resolved','ignored')),
  resolution text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_by_name text,
  resolved_at timestamptz,
  action_taken text check (action_taken in ('none','deleted','warned','banned','content_removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reports_status_idx on public.reports (status);
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reports' and column_name = 'report_type') then
    create index if not exists reports_report_type_idx on public.reports (report_type);
  end if;
end $$;
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reports' and column_name = 'target_id') then
    create index if not exists reports_target_id_idx on public.reports (target_id);
  end if;
end $$;
create index if not exists reports_created_at_idx on public.reports (created_at desc);

alter table public.reports enable row level security;

drop policy if exists "reports_select_all" on public.reports;
create policy "reports_select_all" on public.reports for select using (true);
drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports for update using (false);
drop policy if exists "reports_delete_admin" on public.reports;
create policy "reports_delete_admin" on public.reports for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.reports;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 6. Enhanced admin_logs table (if not exists)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  admin_name text,
  admin_email text,
  action text not null,
  table_name text,
  record_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  user_agent text,
  browser text,
  device text,
  os text,
  success boolean default true,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists admin_logs_admin_id_idx on public.admin_logs (admin_id);
create index if not exists admin_logs_action_idx on public.admin_logs (action);
create index if not exists admin_logs_table_name_idx on public.admin_logs (table_name);
create index if not exists admin_logs_created_at_idx on public.admin_logs (created_at desc);

alter table public.admin_logs enable row level security;

drop policy if exists "admin_logs_select_all" on public.admin_logs;
create policy "admin_logs_select_all" on public.admin_logs for select using (true);
drop policy if exists "admin_logs_insert_system" on public.admin_logs;
create policy "admin_logs_insert_system" on public.admin_logs for insert with check (false);
drop policy if exists "admin_logs_delete_admin" on public.admin_logs;
create policy "admin_logs_delete_admin" on public.admin_logs for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.admin_logs;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 7. roles table
-- ----------------------------------------------------------------------------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name in ('super_admin','admin','moderator','editor','support')),
  display_name text not null,
  description text,
  permissions jsonb not null default '{}'::jsonb,
  is_system_role boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.roles enable row level security;

drop policy if exists "roles_select_all" on public.roles;
create policy "roles_select_all" on public.roles for select using (true);
drop policy if exists "roles_insert_admin" on public.roles;
create policy "roles_insert_admin" on public.roles for insert with check (false);
drop policy if exists "roles_update_admin" on public.roles;
create policy "roles_update_admin" on public.roles for update using (false);
drop policy if exists "roles_delete_admin" on public.roles;
create policy "roles_delete_admin" on public.roles for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.roles;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 8. homepage_sections table
-- ----------------------------------------------------------------------------
create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_type text not null check (section_type in ('hero_banner','featured_songs','trending','recommended','new_releases','explore','artists','albums','official_playlists','custom')),
  title text not null,
  subtitle text,
  content_config jsonb not null default '{}'::jsonb,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive')),
  layout_config jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists homepage_sections_priority_idx on public.homepage_sections (priority);
create index if not exists homepage_sections_status_idx on public.homepage_sections (status);
create index if not exists homepage_sections_section_type_idx on public.homepage_sections (section_type);

alter table public.homepage_sections enable row level security;

drop policy if exists "homepage_sections_select_all" on public.homepage_sections;
create policy "homepage_sections_select_all" on public.homepage_sections for select using (true);
drop policy if exists "homepage_sections_insert_admin" on public.homepage_sections;
create policy "homepage_sections_insert_admin" on public.homepage_sections for insert with check (false);
drop policy if exists "homepage_sections_update_admin" on public.homepage_sections;
create policy "homepage_sections_update_admin" on public.homepage_sections for update using (false);
drop policy if exists "homepage_sections_delete_admin" on public.homepage_sections;
create policy "homepage_sections_delete_admin" on public.homepage_sections for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.homepage_sections;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 9. notifications table
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  type text not null check (type in ('push','email','in_app')),
  target_type text not null check (target_type in ('all','premium','artists','admins','selected')),
  target_ids uuid[] default '{}',
  image_url text,
  action_url text,
  action_text text,
  status text not null default 'draft' check (status in ('draft','scheduled','sent','cancelled')),
  scheduled_for timestamptz,
  sent_at timestamptz,
  sent_by uuid references auth.users(id) on delete set null,
  sent_by_name text,
  delivery_stats jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notifications_status_idx on public.notifications (status);
create index if not exists notifications_type_idx on public.notifications (type);

-- Add scheduled_for column if it doesn't exist (for compatibility with older schema)
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'notifications' and column_name = 'scheduled_for'
  ) then
    alter table public.notifications add column scheduled_for timestamptz;
  end if;
end $$;

create index if not exists notifications_scheduled_for_idx on public.notifications (scheduled_for);

alter table public.notifications enable row level security;

-- Create policies only if they don't exist
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'notifications_select_all') then
    create policy "notifications_select_all" on public.notifications for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'notifications_insert_admin') then
    create policy "notifications_insert_admin" on public.notifications for insert with check (false);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'notifications_update_admin') then
    create policy "notifications_update_admin" on public.notifications for update using (false);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'notifications' and policyname = 'notifications_delete_admin') then
    create policy "notifications_delete_admin" on public.notifications for delete using (false);
  end if;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 10. user_notifications table (for in-app notifications)
-- ----------------------------------------------------------------------------
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notification_id uuid references public.notifications(id) on delete set null,
  title text not null,
  body text not null,
  type text not null,
  image_url text,
  action_url text,
  action_text text,
  read boolean default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists user_notifications_user_id_idx on public.user_notifications (user_id);
create index if not exists user_notifications_read_idx on public.user_notifications (read);
create index if not exists user_notifications_created_at_idx on public.user_notifications (created_at desc);

alter table public.user_notifications enable row level security;

drop policy if exists "user_notifications_select_own" on public.user_notifications;
create policy "user_notifications_select_own" on public.user_notifications for select using (auth.uid() = user_id);
drop policy if exists "user_notifications_insert_system" on public.user_notifications;
create policy "user_notifications_insert_system" on public.user_notifications for insert with check (false);
drop policy if exists "user_notifications_update_own" on public.user_notifications;
create policy "user_notifications_update_own" on public.user_notifications for update using (auth.uid() = user_id);
drop policy if exists "user_notifications_delete_own" on public.user_notifications;
create policy "user_notifications_delete_own" on public.user_notifications for delete using (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.user_notifications;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 11. blocked_ips table
-- ----------------------------------------------------------------------------
create table if not exists public.blocked_ips (
  id uuid primary key default gen_random_uuid(),
  ip_address text not null unique,
  reason text,
  blocked_by uuid references auth.users(id) on delete set null,
  blocked_by_name text,
  blocked_at timestamptz not null default now(),
  expires_at timestamptz,
  is_permanent boolean default false,
  attempt_count integer default 0,
  last_attempt_at timestamptz
);

create index if not exists blocked_ips_ip_address_idx on public.blocked_ips (ip_address);
create index if not exists blocked_ips_expires_at_idx on public.blocked_ips (expires_at);

alter table public.blocked_ips enable row level security;

drop policy if exists "blocked_ips_select_all" on public.blocked_ips;
create policy "blocked_ips_select_all" on public.blocked_ips for select using (true);
drop policy if exists "blocked_ips_insert_admin" on public.blocked_ips;
create policy "blocked_ips_insert_admin" on public.blocked_ips for insert with check (false);
drop policy if exists "blocked_ips_update_admin" on public.blocked_ips;
create policy "blocked_ips_update_admin" on public.blocked_ips for update using (false);
drop policy if exists "blocked_ips_delete_admin" on public.blocked_ips;
create policy "blocked_ips_delete_admin" on public.blocked_ips for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.blocked_ips;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 12. user_sessions table
-- ----------------------------------------------------------------------------
create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  session_token text unique not null,
  ip_address text,
  user_agent text,
  browser text,
  device text,
  os text,
  location_country text,
  location_city text,
  is_active boolean default true,
  last_activity timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists user_sessions_user_id_idx on public.user_sessions (user_id);
create index if not exists user_sessions_session_token_idx on public.user_sessions (session_token);
create index if not exists user_sessions_is_active_idx on public.user_sessions (is_active);
create index if not exists user_sessions_expires_at_idx on public.user_sessions (expires_at);

alter table public.user_sessions enable row level security;

drop policy if exists "user_sessions_select_own" on public.user_sessions;
create policy "user_sessions_select_own" on public.user_sessions for select using (auth.uid() = user_id);
drop policy if exists "user_sessions_insert_system" on public.user_sessions;
create policy "user_sessions_insert_system" on public.user_sessions for insert with check (false);
drop policy if exists "user_sessions_update_own" on public.user_sessions;
create policy "user_sessions_update_own" on public.user_sessions for update using (auth.uid() = user_id);
drop policy if exists "user_sessions_delete_own" on public.user_sessions;
create policy "user_sessions_delete_own" on public.user_sessions for delete using (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.user_sessions;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 13. app_settings table
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null,
  category text not null,
  description text,
  is_public boolean default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_settings_key_idx on public.app_settings (key);
create index if not exists app_settings_category_idx on public.app_settings (category);

alter table public.app_settings enable row level security;

drop policy if exists "app_settings_select_public" on public.app_settings;
create policy "app_settings_select_public" on public.app_settings for select using (is_public = true);
drop policy if exists "app_settings_select_admin" on public.app_settings;
create policy "app_settings_select_admin" on public.app_settings for select using (false);
drop policy if exists "app_settings_insert_admin" on public.app_settings;
create policy "app_settings_insert_admin" on public.app_settings for insert with check (false);
drop policy if exists "app_settings_update_admin" on public.app_settings;
create policy "app_settings_update_admin" on public.app_settings for update using (false);
drop policy if exists "app_settings_delete_admin" on public.app_settings;
create policy "app_settings_delete_admin" on public.app_settings for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.app_settings;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 14. backups table
-- ----------------------------------------------------------------------------
create table if not exists public.backups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('database','storage','full')),
  status text not null check (status in ('pending','in_progress','completed','failed')),
  file_url text,
  file_size bigint,
  storage_path text,
  tables text[] default '{}',
  buckets text[] default '{}',
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  auto_backup boolean default false,
  retention_days integer default 30,
  created_at timestamptz not null default now()
);

create index if not exists backups_type_idx on public.backups (type);
create index if not exists backups_status_idx on public.backups (status);
create index if not exists backups_created_at_idx on public.backups (created_at desc);

alter table public.backups enable row level security;

drop policy if exists "backups_select_all" on public.backups;
create policy "backups_select_all" on public.backups for select using (true);
drop policy if exists "backups_insert_admin" on public.backups;
create policy "backups_insert_admin" on public.backups for insert with check (false);
drop policy if exists "backups_delete_admin" on public.backups;
create policy "backups_delete_admin" on public.backups for delete using (false);

do $$
begin
  alter publication supabase_realtime add table public.backups;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 15. Add missing columns to existing tables
-- ----------------------------------------------------------------------------

-- Add verification status to artists
alter table public.artists add column if not exists verification_status text default 'unverified' check (verification_status in ('unverified','pending','verified','rejected'));
alter table public.artists add column if not exists verification_requested_at timestamptz;
alter table public.artists add column if not exists verified_by uuid references auth.users(id) on delete set null;
alter table public.artists add column if not exists verified_at timestamptz;
alter table public.artists add column if not exists rejection_reason text;
alter table public.artists add column if not exists plays integer default 0;

-- Add featured flag to songs
alter table public.songs add column if not exists featured boolean default false;
alter table public.songs add column if not exists plays integer default 0;
alter table public.songs add column if not exists release_date date;
alter table public.songs add column if not exists mood text;
alter table public.songs add column if not exists tags text[] default '{}';
alter table public.songs add column if not exists language text;

-- Add is_premium to profiles
alter table public.profiles add column if not exists is_premium boolean default false;
alter table public.profiles add column if not exists premium_since timestamptz;

-- Add official flag to playlists
alter table public.playlists add column if not exists is_official boolean default false;
alter table public.playlists add column if not exists featured boolean default false;
alter table public.playlists add column if not exists followers integer default 0;

-- ----------------------------------------------------------------------------
-- 16. Create helper functions
-- ----------------------------------------------------------------------------

-- Function to log admin actions
create or replace function public.log_admin_action(
  p_admin_id uuid,
  p_admin_name text,
  p_admin_email text,
  p_action text,
  p_table_name text default null,
  p_record_id uuid default null,
  p_old_values jsonb default null,
  p_new_values jsonb default null,
  p_ip_address text default null,
  p_user_agent text default null,
  p_success boolean default true,
  p_error_message text default null
) returns uuid as $$
declare
  v_log_id uuid;
begin
  insert into public.admin_logs (
    admin_id,
    admin_name,
    admin_email,
    action,
    table_name,
    record_id,
    old_values,
    new_values,
    ip_address,
    user_agent,
    success,
    error_message
  ) values (
    p_admin_id,
    p_admin_name,
    p_admin_email,
    p_action,
    p_table_name,
    p_record_id,
    p_old_values,
    p_new_values,
    p_ip_address,
    p_user_agent,
    p_success,
    p_error_message
  ) returning id into v_log_id;
  
  return v_log_id;
end;
$$ language plpgsql security definer;

-- Function to get device info from user agent
create or replace function public.parse_user_agent(p_user_agent text)
returns jsonb as $$
declare
  v_result jsonb := '{}'::jsonb;
begin
  -- Simple user agent parsing (can be enhanced with a proper parser)
  if p_user_agent ilike '%Mobile%' or p_user_agent ilike '%Android%' or p_user_agent ilike '%iPhone%' then
    v_result := v_result || jsonb_build_object('device', 'mobile');
  elsif p_user_agent ilike '%Tablet%' or p_user_agent ilike '%iPad%' then
    v_result := v_result || jsonb_build_object('device', 'tablet');
  else
    v_result := v_result || jsonb_build_object('device', 'desktop');
  end if;

  if p_user_agent ilike '%Chrome%' then
    v_result := v_result || jsonb_build_object('browser', 'chrome');
  elsif p_user_agent ilike '%Firefox%' then
    v_result := v_result || jsonb_build_object('browser', 'firefox');
  elsif p_user_agent ilike '%Safari%' and p_user_agent not ilike '%Chrome%' then
    v_result := v_result || jsonb_build_object('browser', 'safari');
  elsif p_user_agent ilike '%Edge%' then
    v_result := v_result || jsonb_build_object('browser', 'edge');
  else
    v_result := v_result || jsonb_build_object('browser', 'other');
  end if;

  if p_user_agent ilike '%Windows%' then
    v_result := v_result || jsonb_build_object('os', 'windows');
  elsif p_user_agent ilike '%Mac%' then
    v_result := v_result || jsonb_build_object('os', 'macos');
  elsif p_user_agent ilike '%Linux%' then
    v_result := v_result || jsonb_build_object('os', 'linux');
  elsif p_user_agent ilike '%Android%' then
    v_result := v_result || jsonb_build_object('os', 'android');
  elsif p_user_agent ilike '%iOS%' then
    v_result := v_result || jsonb_build_object('os', 'ios');
  else
    v_result := v_result || jsonb_build_object('os', 'other');
  end if;

  return v_result;
end;
$$ language plpgsql immutable;

-- ----------------------------------------------------------------------------
-- 17. Insert default roles
-- ----------------------------------------------------------------------------
do $$
begin
  delete from public.roles where name not in ('super_admin','admin','moderator','editor','support');
  alter table public.roles drop constraint if exists roles_name_check;
  alter table public.roles add constraint roles_name_check check (name in ('super_admin','admin','moderator','editor','support'));
end
$$;

insert into public.roles (name, display_name, description, permissions, is_system_role)
values 
  ('super_admin', 'Super Admin', 'Full access to all features', '{
    "dashboard": true,
    "songs": { "view": true, "create": true, "edit": true, "delete": true, "approve": true, "feature": true },
    "artists": { "view": true, "create": true, "edit": true, "delete": true, "verify": true },
    "albums": { "view": true, "create": true, "edit": true, "delete": true },
    "users": { "view": true, "edit": true, "delete": true, "ban": true, "unban": true },
    "admins": { "view": true, "create": true, "edit": true, "delete": true, "approve": true },
    "playlists": { "view": true, "create": true, "edit": true, "delete": true, "feature": true },
    "reports": { "view": true, "resolve": true, "ignore": true },
    "analytics": { "view": true },
    "storage": { "view": true, "manage": true },
    "settings": { "view": true, "edit": true },
    "notifications": { "view": true, "create": true, "send": true },
    "security": { "view": true, "manage": true }
  }'::jsonb, true),
  ('admin', 'Admin', 'Access to most features except user management', '{
    "dashboard": true,
    "songs": { "view": true, "create": true, "edit": true, "delete": true, "approve": true, "feature": true },
    "artists": { "view": true, "create": true, "edit": true, "delete": true, "verify": true },
    "albums": { "view": true, "create": true, "edit": true, "delete": true },
    "users": { "view": true },
    "admins": { "view": true },
    "playlists": { "view": true, "create": true, "edit": true, "delete": true, "feature": true },
    "reports": { "view": true, "resolve": true, "ignore": true },
    "analytics": { "view": true },
    "storage": { "view": true },
    "settings": { "view": true },
    "notifications": { "view": true, "create": true, "send": true },
    "security": { "view": true }
  }'::jsonb, true),
  ('moderator', 'Moderator', 'Content moderation and approvals', '{
    "dashboard": true,
    "songs": { "view": true, "approve": true },
    "artists": { "view": true, "verify": true },
    "albums": { "view": true },
    "users": { "view": true },
    "admins": { "view": true },
    "playlists": { "view": true },
    "reports": { "view": true, "resolve": true, "ignore": true },
    "analytics": { "view": true }
  }'::jsonb, true),
  ('editor', 'Editor', 'Content creation and editing', '{
    "dashboard": true,
    "songs": { "view": true, "create": true, "edit": true },
    "artists": { "view": true, "create": true, "edit": true },
    "albums": { "view": true, "create": true, "edit": true },
    "playlists": { "view": true, "create": true, "edit": true }
  }'::jsonb, true),
  ('support', 'Support', 'View-only access for support team', '{
    "dashboard": true,
    "songs": { "view": true },
    "artists": { "view": true },
    "albums": { "view": true },
    "users": { "view": true },
    "admins": { "view": true },
    "playlists": { "view": true },
    "reports": { "view": true },
    "analytics": { "view": true }
  }'::jsonb, true)
on conflict (name) do nothing;

-- ----------------------------------------------------------------------------
-- 18. Insert default app settings
-- ----------------------------------------------------------------------------
insert into public.app_settings (key, value, category, description, is_public)
values 
  ('app_name', '"TuneX"'::jsonb, 'general', 'Application name', true),
  ('app_logo', '"/logo.png"'::jsonb, 'general', 'Application logo path', true),
  ('default_theme', '"dark"'::jsonb, 'general', 'Default theme', true),
  ('max_upload_size', '104857600'::jsonb, 'storage', 'Max upload size in bytes (100MB)', false),
  ('allowed_audio_formats', '["mp3","wav","flac","aac"]'::jsonb, 'storage', 'Allowed audio formats', false),
  ('allowed_video_formats', '["mp4","webm","mov"]'::jsonb, 'storage', 'Allowed video formats', false),
  ('allowed_image_formats', '["jpg","jpeg","png","webp"]'::jsonb, 'storage', 'Allowed image formats', false),
  ('storage_quota_per_user', '5368709120'::jsonb, 'storage', 'Storage quota per user in bytes (5GB)', false),
  ('premium_storage_quota', '107374182400'::jsonb, 'storage', 'Premium storage quota in bytes (100GB)', false),
  ('enable_registrations', 'true'::jsonb, 'auth', 'Enable user registrations', false),
  ('require_email_verification', 'true'::jsonb, 'auth', 'Require email verification', false),
  ('enable_song_submissions', 'true'::jsonb, 'content', 'Enable song submissions', false),
  ('auto_approve_songs', 'false'::jsonb, 'content', 'Auto-approve submitted songs', false),
  ('smtp_enabled', 'false'::jsonb, 'email', 'Enable SMTP', false),
  ('smtp_host', '""'::jsonb, 'email', 'SMTP host', false),
  ('smtp_port', '587'::jsonb, 'email', 'SMTP port', false),
  ('smtp_user', '""'::jsonb, 'email', 'SMTP username', false),
  ('notification_push_enabled', 'false'::jsonb, 'notifications', 'Enable push notifications', false),
  ('notification_email_enabled', 'false'::jsonb, 'notifications', 'Enable email notifications', false)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- 19. Auto-update triggers for new tables
-- ----------------------------------------------------------------------------
drop trigger if exists song_submissions_touch_updated_at on public.song_submissions;
create trigger song_submissions_touch_updated_at before update on public.song_submissions for each row execute function public.touch_updated_at();

drop trigger if exists explore_sections_touch_updated_at on public.explore_sections;
create trigger explore_sections_touch_updated_at before update on public.explore_sections for each row execute function public.touch_updated_at();

drop trigger if exists banners_touch_updated_at on public.banners;
create trigger banners_touch_updated_at before update on public.banners for each row execute function public.touch_updated_at();

drop trigger if exists reports_touch_updated_at on public.reports;
create trigger reports_touch_updated_at before update on public.reports for each row execute function public.touch_updated_at();

drop trigger if exists homepage_sections_touch_updated_at on public.homepage_sections;
create trigger homepage_sections_touch_updated_at before update on public.homepage_sections for each row execute function public.touch_updated_at();

drop trigger if exists notifications_touch_updated_at on public.notifications;
create trigger notifications_touch_updated_at before update on public.notifications for each row execute function public.touch_updated_at();

drop trigger if exists user_notifications_touch_updated_at on public.user_notifications;
create trigger user_notifications_touch_updated_at before update on public.user_notifications for each row execute function public.touch_updated_at();

drop trigger if exists app_settings_touch_updated_at on public.app_settings;
create trigger app_settings_touch_updated_at before update on public.app_settings for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 20. Create view for active banners
-- ----------------------------------------------------------------------------
create or replace view public.active_banners as
select *
from public.banners
where status = 'active'
  and (start_date is null or start_date <= now())
  and (end_date is null or end_date >= now())
order by priority asc, created_at desc;

-- ----------------------------------------------------------------------------
-- 21. Create view for active homepage sections
-- ----------------------------------------------------------------------------
create or replace view public.active_homepage_sections as
select *
from public.homepage_sections
where status = 'active'
order by priority asc, created_at desc;

-- ----------------------------------------------------------------------------
-- 22. Create view for active explore sections
-- ----------------------------------------------------------------------------
create or replace view public.active_explore_sections as
select *
from public.explore_sections
where status = 'active'
order by priority asc, created_at desc;
