-- ============================================================================
-- TuneX Connect — Smart TV & Multi-Device Streaming Schema
-- ============================================================================
-- Tables:
--   1. connect_devices           (paired TVs, receivers, and registered devices)
--   2. connect_pairing_sessions  (single-use, expiring QR/code pairing sessions)
--   3. connect_playback_sessions (authoritative active playback + transfer state)
-- ============================================================================

create table if not exists public.connect_devices (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  clerk_user_id text not null,
  device_name text not null,
  device_type text not null check (device_type in (
    'tv', 'chromecast', 'google_tv', 'android_tv', 'speaker',
    'airplay', 'desktop', 'mobile', 'tablet', 'web_receiver', 'other'
  )),
  receiver_kind text not null check (receiver_kind in (
    'web_receiver', 'google_cast', 'airplay', 'browser_device', 'audio_sink'
  )),
  client_device_id text,
  platform text,
  browser text,
  capabilities jsonb not null default '{}'::jsonb,
  status text not null default 'available' check (status in (
    'available', 'connecting', 'connected', 'offline', 'disconnected', 'revoked'
  )),
  receiver_secret_hash text,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists connect_devices_profile_client_uidx
  on public.connect_devices (profile_id, client_device_id)
  where client_device_id is not null;

create index if not exists connect_devices_profile_status_idx
  on public.connect_devices (profile_id, status, last_active_at desc);

create index if not exists connect_devices_clerk_idx
  on public.connect_devices (clerk_user_id);

alter table public.connect_devices enable row level security;

drop policy if exists "connect_devices_select_own" on public.connect_devices;
create policy "connect_devices_select_own"
  on public.connect_devices for select
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_devices_insert_own" on public.connect_devices;
create policy "connect_devices_insert_own"
  on public.connect_devices for insert
  to authenticated
  with check (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_devices_update_own" on public.connect_devices;
create policy "connect_devices_update_own"
  on public.connect_devices for update
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()))
  with check (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_devices_delete_own" on public.connect_devices;
create policy "connect_devices_delete_own"
  on public.connect_devices for delete
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop trigger if exists connect_devices_touch_updated_at on public.connect_devices;
create trigger connect_devices_touch_updated_at
  before update on public.connect_devices
  for each row execute function public.touch_updated_at();


create table if not exists public.connect_pairing_sessions (
  id uuid primary key default gen_random_uuid(),
  pairing_code text not null unique,
  tv_poll_secret_hash text not null,
  device_name text not null default 'TuneX Smart TV',
  device_type text not null default 'tv' check (device_type in (
    'tv', 'google_tv', 'android_tv', 'web_receiver', 'other'
  )),
  platform text,
  status text not null default 'pending' check (status in (
    'pending', 'claimed', 'expired', 'revoked'
  )),
  claimed_by_profile_id uuid references public.profiles(id) on delete set null,
  claimed_by_clerk_user_id text,
  paired_device_id uuid references public.connect_devices(id) on delete set null,
  issued_receiver_secret text,
  expires_at timestamptz not null,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists connect_pairing_sessions_code_status_idx
  on public.connect_pairing_sessions (pairing_code, status, expires_at);

create index if not exists connect_pairing_sessions_claimed_profile_idx
  on public.connect_pairing_sessions (claimed_by_profile_id)
  where claimed_by_profile_id is not null;

create index if not exists connect_pairing_sessions_paired_device_idx
  on public.connect_pairing_sessions (paired_device_id)
  where paired_device_id is not null;

alter table public.connect_pairing_sessions enable row level security;

drop policy if exists "connect_pairing_select_claimed_own" on public.connect_pairing_sessions;
create policy "connect_pairing_select_claimed_own"
  on public.connect_pairing_sessions for select
  to authenticated
  using (
    claimed_by_clerk_user_id = (select auth.jwt() ->> 'sub')
    or claimed_by_profile_id = (select auth.uid())
  );

drop trigger if exists connect_pairing_sessions_touch_updated_at on public.connect_pairing_sessions;
create trigger connect_pairing_sessions_touch_updated_at
  before update on public.connect_pairing_sessions
  for each row execute function public.touch_updated_at();


create table if not exists public.connect_playback_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  clerk_user_id text not null,
  active_device_id uuid references public.connect_devices(id) on delete set null,
  controller_device_id uuid references public.connect_devices(id) on delete set null,
  status text not null default 'active' check (status in (
    'active', 'paused', 'transferred', 'disconnected', 'expired'
  )),
  current_song_id uuid references public.songs(id) on delete set null,
  queue_song_ids jsonb not null default '[]'::jsonb,
  playback_position numeric not null default 0 check (playback_position >= 0),
  is_playing boolean not null default false,
  volume integer not null default 100 check (volume >= 0 and volume <= 100),
  is_muted boolean not null default false,
  is_shuffle boolean not null default false,
  repeat_mode text not null default 'off' check (repeat_mode in ('off', 'all', 'one')),
  playback_mode text not null default 'audio' check (playback_mode in ('audio', 'video')),
  state_version bigint not null default 1,
  last_command jsonb,
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists connect_playback_sessions_profile_status_idx
  on public.connect_playback_sessions (profile_id, status, last_activity_at desc);

create index if not exists connect_playback_sessions_active_device_idx
  on public.connect_playback_sessions (active_device_id)
  where active_device_id is not null;

create index if not exists connect_playback_sessions_controller_device_idx
  on public.connect_playback_sessions (controller_device_id)
  where controller_device_id is not null;

create index if not exists connect_playback_sessions_current_song_idx
  on public.connect_playback_sessions (current_song_id)
  where current_song_id is not null;

alter table public.connect_playback_sessions enable row level security;

drop policy if exists "connect_playback_select_own" on public.connect_playback_sessions;
create policy "connect_playback_select_own"
  on public.connect_playback_sessions for select
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_playback_insert_own" on public.connect_playback_sessions;
create policy "connect_playback_insert_own"
  on public.connect_playback_sessions for insert
  to authenticated
  with check (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_playback_update_own" on public.connect_playback_sessions;
create policy "connect_playback_update_own"
  on public.connect_playback_sessions for update
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()))
  with check (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop policy if exists "connect_playback_delete_own" on public.connect_playback_sessions;
create policy "connect_playback_delete_own"
  on public.connect_playback_sessions for delete
  to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub') or profile_id = (select auth.uid()));

drop trigger if exists connect_playback_sessions_touch_updated_at on public.connect_playback_sessions;
create trigger connect_playback_sessions_touch_updated_at
  before update on public.connect_playback_sessions
  for each row execute function public.touch_updated_at();


create or replace function public.cleanup_expired_connect_sessions()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  affected_count integer := 0;
  row_count_step integer := 0;
begin
  update public.connect_pairing_sessions
  set status = 'expired',
      issued_receiver_secret = null
  where status = 'pending'
    and expires_at <= now();
  get diagnostics row_count_step = row_count;
  affected_count := affected_count + row_count_step;

  update public.connect_playback_sessions
  set status = 'expired',
      is_playing = false
  where status in ('active', 'paused', 'transferred')
    and expires_at <= now();
  get diagnostics row_count_step = row_count;
  affected_count := affected_count + row_count_step;

  update public.connect_devices
  set status = 'offline'
  where status in ('available', 'connecting')
    and last_active_at < (now() - interval '15 minutes');
  get diagnostics row_count_step = row_count;
  affected_count := affected_count + row_count_step;

  return affected_count;
end;
$$;

revoke all on function public.cleanup_expired_connect_sessions() from public;
grant execute on function public.cleanup_expired_connect_sessions() to service_role;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'connect_playback_sessions'
  ) then
    alter publication supabase_realtime add table public.connect_playback_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'connect_devices'
  ) then
    alter publication supabase_realtime add table public.connect_devices;
  end if;
end $$;
