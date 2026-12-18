-- ============================================================================
-- TuneX — Device Sessions
-- ============================================================================
-- Device session tracking for Connect to Device feature
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. device_sessions table
-- ----------------------------------------------------------------------------
create table if not exists public.device_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_name text not null,
  device_type text not null check (device_type in ('desktop', 'mobile', 'tablet', 'other')),
  platform text,
  browser text,
  session_id text not null,
  is_online boolean not null default false,
  last_seen_at timestamptz not null default now(),
  current_song_id uuid references public.songs(id) on delete set null,
  playback_position numeric not null default 0,
  is_playing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, session_id)
);

create index device_sessions_user_id_idx on public.device_sessions(user_id);
create index device_sessions_session_id_idx on public.device_sessions(session_id);
create index device_sessions_is_online_idx on public.device_sessions(is_online);
create index device_sessions_last_seen_at_idx on public.device_sessions(last_seen_at desc);

alter table public.device_sessions enable row level security;

create policy "device_sessions_select_own" on public.device_sessions for select using (auth.uid() = user_id);
create policy "device_sessions_insert_own" on public.device_sessions for insert with check (auth.uid() = user_id);
create policy "device_sessions_update_own" on public.device_sessions for update using (auth.uid() = user_id);
create policy "device_sessions_delete_own" on public.device_sessions for delete using (auth.uid() = user_id);

drop trigger if exists device_sessions_touch_updated_at on public.device_sessions;
create trigger device_sessions_touch_updated_at before update on public.device_sessions for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Enable Realtime
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.device_sessions;

-- ----------------------------------------------------------------------------
-- 3. Function to update device heartbeat
-- ----------------------------------------------------------------------------
create or replace function update_device_heartbeat(p_session_id text, p_is_online boolean default true, p_current_song_id uuid default null, p_playback_position numeric default 0, p_is_playing boolean default false)
returns void as $$
begin
  update public.device_sessions
  set 
    is_online = p_is_online,
    last_seen_at = now(),
    current_song_id = p_current_song_id,
    playback_position = p_playback_position,
    is_playing = p_is_playing,
    updated_at = now()
  where session_id = p_session_id and user_id = auth.uid();
  
  -- If no rows updated, insert new session
  if not found then
    insert into public.device_sessions (user_id, device_name, device_type, platform, browser, session_id, is_online, current_song_id, playback_position, is_playing)
    values (
      auth.uid(),
      'Unknown Device',
      'other',
      'Unknown',
      'Unknown',
      p_session_id,
      p_is_online,
      p_current_song_id,
      p_playback_position,
      p_is_playing
    );
  end if;
end;
$$ language plpgsql security definer;

-- ----------------------------------------------------------------------------
-- 4. Function to mark device as offline
-- ----------------------------------------------------------------------------
create or replace function mark_device_offline(p_session_id text)
returns void as $$
begin
  update public.device_sessions
  set 
    is_online = false,
    last_seen_at = now(),
    is_playing = false,
    updated_at = now()
  where session_id = p_session_id;
end;
$$ language plpgsql security definer;
