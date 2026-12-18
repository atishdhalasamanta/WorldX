-- ============================================================================
-- TuneX — Jam System
-- ============================================================================
-- Jam feature for shared music sessions with friends
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. jam_sessions table
-- ----------------------------------------------------------------------------
create table if not exists public.jam_sessions (
  id uuid primary key default gen_random_uuid(),
  host_user_id uuid not null references auth.users(id) on delete cascade,
  join_code text not null unique,
  status text not null default 'active' check (status in ('active', 'ended')),
  max_participants integer not null default 4,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index jam_sessions_host_user_id_idx on public.jam_sessions(host_user_id);
create index jam_sessions_join_code_idx on public.jam_sessions(join_code);
create index jam_sessions_status_idx on public.jam_sessions(status);

alter table public.jam_sessions enable row level security;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'jam_participants') then
    create policy "jam_sessions_select_own" on public.jam_sessions for select using (
      auth.uid() = host_user_id or
      exists (select 1 from public.jam_participants where jam_participants.jam_id = jam_sessions.id and jam_participants.user_id = auth.uid())
    );
  else
    create policy "jam_sessions_select_own" on public.jam_sessions for select using (auth.uid() = host_user_id);
  end if;
end
$$;
create policy "jam_sessions_insert_own" on public.jam_sessions for insert with check (auth.uid() = host_user_id);
create policy "jam_sessions_update_host" on public.jam_sessions for update using (auth.uid() = host_user_id);
create policy "jam_sessions_delete_host" on public.jam_sessions for delete using (auth.uid() = host_user_id);

drop trigger if exists jam_sessions_touch_updated_at on public.jam_sessions;
create trigger jam_sessions_touch_updated_at before update on public.jam_sessions for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. jam_participants table
-- ----------------------------------------------------------------------------
create table if not exists public.jam_participants (
  id uuid primary key default gen_random_uuid(),
  jam_id uuid not null references public.jam_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'participant' check (role in ('host', 'participant')),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  is_active boolean not null default true,
  unique(jam_id, user_id)
);

create index jam_participants_jam_id_idx on public.jam_participants(jam_id);
create index jam_participants_user_id_idx on public.jam_participants(user_id);
create index jam_participants_is_active_idx on public.jam_participants(is_active);

alter table public.jam_participants enable row level security;

create policy "jam_participants_select_own" on public.jam_participants for select using (
  auth.uid() = user_id or
  exists (select 1 from public.jam_sessions where jam_sessions.id = jam_participants.jam_id and jam_sessions.host_user_id = auth.uid())
);
create policy "jam_participants_insert_own" on public.jam_participants for insert with check (auth.uid() = user_id);
create policy "jam_participants_update_own" on public.jam_participants for update using (auth.uid() = user_id);
create policy "jam_participants_delete_own" on public.jam_participants for delete using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. jam_queue table
-- ----------------------------------------------------------------------------
create table if not exists public.jam_queue (
  id uuid primary key default gen_random_uuid(),
  jam_id uuid not null references public.jam_sessions(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  added_by uuid not null references auth.users(id) on delete set null,
  position integer not null,
  added_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'playing', 'played', 'removed'))
);

create index jam_queue_jam_id_idx on public.jam_queue(jam_id);
create index jam_queue_song_id_idx on public.jam_queue(song_id);
create index jam_queue_position_idx on public.jam_queue(jam_id, position);
create index jam_queue_status_idx on public.jam_queue(status);

alter table public.jam_queue enable row level security;

create policy "jam_queue_select_participants" on public.jam_queue for select using (
  exists (
    select 1 from public.jam_participants 
    where jam_participants.jam_id = jam_queue.jam_id 
    and jam_participants.user_id = auth.uid()
  )
);
create policy "jam_queue_insert_participants" on public.jam_queue for insert with check (
  exists (
    select 1 from public.jam_participants 
    where jam_participants.jam_id = jam_queue.jam_id 
    and jam_participants.user_id = auth.uid()
  )
);
create policy "jam_queue_update_host" on public.jam_queue for update using (
  exists (
    select 1 from public.jam_sessions 
    where jam_sessions.id = jam_queue.jam_id 
    and jam_sessions.host_user_id = auth.uid()
  )
);
create policy "jam_queue_delete_host" on public.jam_queue for delete using (
  exists (
    select 1 from public.jam_sessions 
    where jam_sessions.id = jam_queue.jam_id 
    and jam_sessions.host_user_id = auth.uid()
  ) or added_by = auth.uid()
);

-- ----------------------------------------------------------------------------
-- 4. jam_playback_state table
-- ----------------------------------------------------------------------------
create table if not exists public.jam_playback_state (
  jam_id uuid primary key references public.jam_sessions(id) on delete cascade,
  current_song_id uuid references public.songs(id) on delete set null,
  position numeric not null default 0,
  is_playing boolean not null default false,
  started_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.jam_playback_state enable row level security;

create policy "jam_playback_state_select_participants" on public.jam_playback_state for select using (
  exists (
    select 1 from public.jam_participants 
    where jam_participants.jam_id = jam_playback_state.jam_id 
    and jam_participants.user_id = auth.uid()
  )
);
create policy "jam_playback_state_update_participants" on public.jam_playback_state for update using (
  exists (
    select 1 from public.jam_participants 
    where jam_participants.jam_id = jam_playback_state.jam_id 
    and jam_participants.user_id = auth.uid()
  )
);

-- ----------------------------------------------------------------------------
-- 5. Enable Realtime
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.jam_sessions;
alter publication supabase_realtime add table public.jam_participants;
alter publication supabase_realtime add table public.jam_queue;
alter publication supabase_realtime add table public.jam_playback_state;

-- ----------------------------------------------------------------------------
-- 6. Helper function to generate unique join codes
-- ----------------------------------------------------------------------------
create or replace function generate_jam_code()
returns text as $$
declare
  code text;
  exists boolean;
begin
  loop
    code := 'TXJ-' || upper(substr(md5(random()::text), 1, 4));
    select exists(select 1 from public.jam_sessions where join_code = code) into exists;
    if not exists then
      return code;
    end if;
  end loop;
end;
$$ language plpgsql volatile security definer;
