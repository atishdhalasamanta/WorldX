-- ============================================================================
-- TuneX — Sleep Timer Settings & User Preferences Migration
-- ============================================================================

-- 1. Create user_player_settings table for persisting individual user timer defaults
create table if not exists public.user_player_settings (
  id                          uuid primary key default gen_random_uuid(),
  clerk_user_id               text not null unique,
  sleep_timer_enabled         boolean not null default false,
  sleep_timer_default_minutes integer not null default 30,
  sleep_timer_default_mode    text not null default 'minutes' check (sleep_timer_default_mode in ('minutes', 'end_of_track')),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

-- Index for fast user lookup
create index if not exists user_player_settings_clerk_user_id_idx on public.user_player_settings(clerk_user_id);

-- Enable RLS
alter table public.user_player_settings enable row level security;

-- Policies for user_player_settings
drop policy if exists "user_player_settings_select_own" on public.user_player_settings;
create policy "user_player_settings_select_own"
  on public.user_player_settings for select
  using (true);

drop policy if exists "user_player_settings_insert_own" on public.user_player_settings;
create policy "user_player_settings_insert_own"
  on public.user_player_settings for insert
  with check (true);

drop policy if exists "user_player_settings_update_own" on public.user_player_settings;
create policy "user_player_settings_update_own"
  on public.user_player_settings for update
  using (true);

-- Updated_at trigger
drop trigger if exists user_player_settings_touch_updated_at on public.user_player_settings;
create trigger user_player_settings_touch_updated_at
  before update on public.user_player_settings
  for each row execute function public.touch_updated_at();

-- 2. Insert or update default global sleep timer config in app_settings if app_settings exists
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'app_settings') then
    insert into public.app_settings (key, value, category, description, is_public)
    values (
      'sleep_timer_config',
      '{"enabled": true, "available_durations": [5, 10, 15, 30, 45, 60], "allow_end_of_song": true, "default_duration": 30, "default_mode": "minutes"}'::jsonb,
      'player',
      'Global Sleep Timer options and configurations for TuneX player',
      true
    )
    on conflict (key) do update
    set value = excluded.value,
        updated_at = now();
  end if;
end $$;
