-- ============================================================================
-- TuneX — Listening Party System Migration
-- Migration: 20261022000000_listening_party.sql
-- ============================================================================
-- Complete schema for TuneX Synchronized Listening Parties:
-- 1. listening_rooms: Room metadata, host identity, current playback state & drift timestamp
-- 2. listening_room_participants: Active participants, roles (host, co-host, dj, participant)
-- 3. listening_room_queue: Shared song queue with democratic voting & auto-rank
-- 4. listening_room_messages: In-room chat & live reaction history
-- 5. Full Row Level Security (RLS) compatible with Clerk authentication
-- 6. Supabase Realtime publication enablement
-- ============================================================================

-- 1. listening_rooms table
create table if not exists public.listening_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  host_id text not null, -- Clerk User ID (user_xxx)
  host_name text not null default 'TuneX Host',
  host_avatar text,
  is_private boolean not null default false,
  passcode text, -- Optional hashed or plaintext PIN for private rooms
  invite_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  join_code text not null unique default ('TXP-' || upper(substr(md5(random()::text), 1, 4))),
  status text not null default 'active' check (status in ('active', 'ended', 'expired')),
  max_participants integer not null default 20,
  current_song_id uuid references public.songs(id) on delete set null,
  playback_position numeric not null default 0,
  playback_state text not null default 'paused' check (playback_state in ('playing', 'paused', 'buffering', 'ended')),
  playback_updated_at timestamptz not null default now(),
  active_participants_count integer not null default 1,
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '12 hours'),
  settings jsonb not null default '{"allow_guest_suggestions": true, "allow_voting": true, "auto_skip_threshold": 0.5}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listening_rooms_host_id_idx on public.listening_rooms (host_id);
create index if not exists listening_rooms_join_code_idx on public.listening_rooms (join_code);
create index if not exists listening_rooms_invite_token_idx on public.listening_rooms (invite_token);
create index if not exists listening_rooms_status_idx on public.listening_rooms (status);
create index if not exists listening_rooms_expires_at_idx on public.listening_rooms (expires_at);

-- 2. listening_room_participants table
create table if not exists public.listening_room_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.listening_rooms(id) on delete cascade,
  user_id text not null, -- Clerk User ID
  user_name text not null default 'Listener',
  user_avatar text,
  role text not null default 'participant' check (role in ('host', 'co-host', 'dj', 'participant', 'listener')),
  is_active boolean not null default true,
  is_muted boolean not null default false,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique(room_id, user_id)
);

create index if not exists listening_room_participants_room_idx on public.listening_room_participants (room_id);
create index if not exists listening_room_participants_user_idx on public.listening_room_participants (user_id);
create index if not exists listening_room_participants_active_idx on public.listening_room_participants (room_id, is_active);

-- 3. listening_room_queue table
create table if not exists public.listening_room_queue (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.listening_rooms(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  added_by text not null, -- Clerk User ID
  added_by_name text not null default 'Listener',
  position integer not null default 0,
  votes_count integer not null default 0,
  voted_user_ids jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'playing', 'played', 'removed')),
  added_at timestamptz not null default now()
);

create index if not exists listening_room_queue_room_idx on public.listening_room_queue (room_id);
create index if not exists listening_room_queue_song_idx on public.listening_room_queue (song_id);
create index if not exists listening_room_queue_status_votes_idx on public.listening_room_queue (room_id, status, votes_count desc, added_at asc);

-- 4. listening_room_messages table
create table if not exists public.listening_room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.listening_rooms(id) on delete cascade,
  user_id text not null,
  user_name text not null default 'Listener',
  user_avatar text,
  message text not null,
  type text not null default 'chat' check (type in ('chat', 'system', 'song_added', 'reaction')),
  created_at timestamptz not null default now()
);

create index if not exists listening_room_messages_room_idx on public.listening_room_messages (room_id, created_at desc);

-- 5. Row Level Security Policies
alter table public.listening_rooms enable row level security;
alter table public.listening_room_participants enable row level security;
alter table public.listening_room_queue enable row level security;
alter table public.listening_room_messages enable row level security;

-- listening_rooms RLS
drop policy if exists "listening_rooms_select" on public.listening_rooms;
create policy "listening_rooms_select" on public.listening_rooms
  for select using (
    is_private = false
    or host_id = (auth.jwt() ->> 'sub')
    or exists (
      select 1 from public.listening_room_participants
      where listening_room_participants.room_id = listening_rooms.id
      and listening_room_participants.user_id = (auth.jwt() ->> 'sub')
      and listening_room_participants.is_active = true
    )
  );

drop policy if exists "listening_rooms_insert" on public.listening_rooms;
create policy "listening_rooms_insert" on public.listening_rooms
  for insert with check ((auth.jwt() ->> 'sub') = host_id);

drop policy if exists "listening_rooms_update" on public.listening_rooms;
create policy "listening_rooms_update" on public.listening_rooms
  for update using ((auth.jwt() ->> 'sub') = host_id);

drop policy if exists "listening_rooms_delete" on public.listening_rooms;
create policy "listening_rooms_delete" on public.listening_rooms
  for delete using ((auth.jwt() ->> 'sub') = host_id);

-- listening_room_participants RLS
drop policy if exists "listening_room_participants_select" on public.listening_room_participants;
create policy "listening_room_participants_select" on public.listening_room_participants
  for select using (true);

drop policy if exists "listening_room_participants_insert" on public.listening_room_participants;
create policy "listening_room_participants_insert" on public.listening_room_participants
  for insert with check ((auth.jwt() ->> 'sub') = user_id);

drop policy if exists "listening_room_participants_update" on public.listening_room_participants;
create policy "listening_room_participants_update" on public.listening_room_participants
  for update using (
    (auth.jwt() ->> 'sub') = user_id
    or exists (
      select 1 from public.listening_rooms
      where listening_rooms.id = listening_room_participants.room_id
      and listening_rooms.host_id = (auth.jwt() ->> 'sub')
    )
  );

-- listening_room_queue RLS
drop policy if exists "listening_room_queue_select" on public.listening_room_queue;
create policy "listening_room_queue_select" on public.listening_room_queue
  for select using (true);

drop policy if exists "listening_room_queue_insert" on public.listening_room_queue;
create policy "listening_room_queue_insert" on public.listening_room_queue
  for insert with check (
    exists (
      select 1 from public.listening_room_participants
      where listening_room_participants.room_id = listening_room_queue.room_id
      and listening_room_participants.user_id = (auth.jwt() ->> 'sub')
      and listening_room_participants.is_active = true
    )
  );

drop policy if exists "listening_room_queue_update" on public.listening_room_queue;
create policy "listening_room_queue_update" on public.listening_room_queue
  for update using (
    exists (
      select 1 from public.listening_room_participants
      where listening_room_participants.room_id = listening_room_queue.room_id
      and listening_room_participants.user_id = (auth.jwt() ->> 'sub')
      and listening_room_participants.is_active = true
    )
  );

-- listening_room_messages RLS
drop policy if exists "listening_room_messages_select" on public.listening_room_messages;
create policy "listening_room_messages_select" on public.listening_room_messages
  for select using (true);

drop policy if exists "listening_room_messages_insert" on public.listening_room_messages;
create policy "listening_room_messages_insert" on public.listening_room_messages
  for insert with check ((auth.jwt() ->> 'sub') = user_id);

-- 6. Helper function to generate unique join codes
create or replace function public.generate_listening_room_code()
returns text as $$
declare
  code text;
  exists_code boolean;
begin
  loop
    code := 'TXP-' || upper(substr(md5(random()::text), 1, 4));
    select exists(select 1 from public.listening_rooms where join_code = code) into exists_code;
    if not exists_code then
      return code;
    end if;
  end loop;
end;
$$ language plpgsql volatile;

-- 7. Add to Realtime Publication
do $$
begin
  alter publication supabase_realtime add table public.listening_rooms;
  alter publication supabase_realtime add table public.listening_room_participants;
  alter publication supabase_realtime add table public.listening_room_queue;
  alter publication supabase_realtime add table public.listening_room_messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
