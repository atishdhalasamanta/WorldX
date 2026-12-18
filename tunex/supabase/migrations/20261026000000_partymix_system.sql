-- ============================================================================
-- TuneX PartyMix — Real-Time Collaborative Music Queue Schema
-- Migration: 20261026000000_partymix_system.sql
-- ============================================================================

-- 1. partymix_rooms
create table if not exists public.partymix_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  host_id text not null, -- Clerk user id (e.g. user_xxx)
  host_name text not null default 'TuneX Host',
  host_avatar text,
  join_code text not null unique,
  invite_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  status text not null default 'active' check (status in ('active', 'ended', 'expired')),
  current_song_id uuid references public.songs(id) on delete set null,
  current_song_snapshot jsonb,
  playback_state text not null default 'paused' check (playback_state in ('playing', 'paused', 'ended')),
  playback_position numeric not null default 0,
  playback_updated_at timestamptz not null default now(),
  queue_settings jsonb not null default '{"allowVoting": true, "allowMembersToAdd": true, "preventDuplicates": true, "maxQueuePerUser": 10}'::jsonb,
  active_members_count integer not null default 1,
  expires_at timestamptz not null default (now() + interval '12 hours'),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partymix_rooms_host_id_idx on public.partymix_rooms (host_id);
create index if not exists partymix_rooms_join_code_idx on public.partymix_rooms (join_code);
create index if not exists partymix_rooms_invite_token_idx on public.partymix_rooms (invite_token);
create index if not exists partymix_rooms_status_idx on public.partymix_rooms (status);
create index if not exists partymix_rooms_expires_at_idx on public.partymix_rooms (expires_at);

-- 2. partymix_members
create table if not exists public.partymix_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.partymix_rooms(id) on delete cascade,
  user_id text not null, -- Clerk user id
  user_name text not null default 'Listener',
  user_avatar text,
  role text not null default 'member' check (role in ('host', 'co-host', 'dj', 'member')),
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique(room_id, user_id)
);

create index if not exists partymix_members_room_idx on public.partymix_members (room_id);
create index if not exists partymix_members_user_idx on public.partymix_members (user_id);
create index if not exists partymix_members_active_idx on public.partymix_members (room_id, is_active);

-- 3. partymix_queue
create table if not exists public.partymix_queue (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.partymix_rooms(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  song_data jsonb not null default '{}'::jsonb,
  added_by text not null, -- Clerk user id
  added_by_name text not null default 'Member',
  added_by_avatar text,
  vote_count integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'playing', 'played', 'removed')),
  manual_position integer,
  added_at timestamptz not null default now(),
  played_at timestamptz
);

create index if not exists partymix_queue_room_idx on public.partymix_queue (room_id);
create index if not exists partymix_queue_song_idx on public.partymix_queue (song_id);
create index if not exists partymix_queue_ranking_idx on public.partymix_queue (room_id, status, vote_count desc, added_at asc);

-- 4. partymix_votes
create table if not exists public.partymix_votes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.partymix_rooms(id) on delete cascade,
  queue_id uuid not null references public.partymix_queue(id) on delete cascade,
  user_id text not null, -- Clerk user id
  created_at timestamptz not null default now(),
  unique(queue_id, user_id)
);

create index if not exists partymix_votes_queue_user_idx on public.partymix_votes (queue_id, user_id);
create index if not exists partymix_votes_room_idx on public.partymix_votes (room_id);

-- 5. Atomic Voting RPC
create or replace function public.toggle_partymix_vote(
  p_room_id uuid,
  p_queue_id uuid,
  p_user_id text
)
returns table(voted boolean, new_vote_count integer) as $$
declare
  existing_vote_id uuid;
  total_votes integer;
  is_voted boolean;
begin
  select id into existing_vote_id
  from public.partymix_votes
  where queue_id = p_queue_id and user_id = p_user_id;

  if existing_vote_id is not null then
    delete from public.partymix_votes where id = existing_vote_id;
    is_voted := false;
  else
    insert into public.partymix_votes (room_id, queue_id, user_id)
    values (p_room_id, p_queue_id, p_user_id);
    is_voted := true;
  end if;

  select count(*)::integer into total_votes
  from public.partymix_votes
  where queue_id = p_queue_id;

  update public.partymix_queue
  set vote_count = total_votes
  where id = p_queue_id;

  return query select is_voted, total_votes;
end;
$$ language plpgsql security definer;

-- 6. RLS Policies
alter table public.partymix_rooms enable row level security;
alter table public.partymix_members enable row level security;
alter table public.partymix_queue enable row level security;
alter table public.partymix_votes enable row level security;

-- Rooms policies
drop policy if exists "partymix_rooms_select" on public.partymix_rooms;
create policy "partymix_rooms_select" on public.partymix_rooms
  for select using (
    status = 'active'
    or host_id = (auth.jwt() ->> 'sub')
    or exists (
      select 1 from public.partymix_members
      where partymix_members.room_id = partymix_rooms.id
      and partymix_members.user_id = (auth.jwt() ->> 'sub')
      and partymix_members.is_active = true
    )
  );

drop policy if exists "partymix_rooms_insert" on public.partymix_rooms;
create policy "partymix_rooms_insert" on public.partymix_rooms
  for insert with check ((auth.jwt() ->> 'sub') = host_id);

drop policy if exists "partymix_rooms_update" on public.partymix_rooms;
create policy "partymix_rooms_update" on public.partymix_rooms
  for update using ((auth.jwt() ->> 'sub') = host_id);

drop policy if exists "partymix_rooms_delete" on public.partymix_rooms;
create policy "partymix_rooms_delete" on public.partymix_rooms
  for delete using ((auth.jwt() ->> 'sub') = host_id);

-- Members policies
drop policy if exists "partymix_members_select" on public.partymix_members;
create policy "partymix_members_select" on public.partymix_members
  for select using (true);

drop policy if exists "partymix_members_insert" on public.partymix_members;
create policy "partymix_members_insert" on public.partymix_members
  for insert with check ((auth.jwt() ->> 'sub') = user_id);

drop policy if exists "partymix_members_update" on public.partymix_members;
create policy "partymix_members_update" on public.partymix_members
  for update using (
    (auth.jwt() ->> 'sub') = user_id
    or exists (
      select 1 from public.partymix_rooms
      where partymix_rooms.id = partymix_members.room_id
      and partymix_rooms.host_id = (auth.jwt() ->> 'sub')
    )
  );

-- Queue policies
drop policy if exists "partymix_queue_select" on public.partymix_queue;
create policy "partymix_queue_select" on public.partymix_queue
  for select using (true);

drop policy if exists "partymix_queue_insert" on public.partymix_queue;
create policy "partymix_queue_insert" on public.partymix_queue
  for insert with check (
    exists (
      select 1 from public.partymix_members
      where partymix_members.room_id = partymix_queue.room_id
      and partymix_members.user_id = (auth.jwt() ->> 'sub')
      and partymix_members.is_active = true
    )
  );

drop policy if exists "partymix_queue_update" on public.partymix_queue;
create policy "partymix_queue_update" on public.partymix_queue
  for update using (
    exists (
      select 1 from public.partymix_members
      where partymix_members.room_id = partymix_queue.room_id
      and partymix_members.user_id = (auth.jwt() ->> 'sub')
      and partymix_members.is_active = true
    )
  );

-- Votes policies
drop policy if exists "partymix_votes_select" on public.partymix_votes;
create policy "partymix_votes_select" on public.partymix_votes
  for select using (true);

drop policy if exists "partymix_votes_insert" on public.partymix_votes;
create policy "partymix_votes_insert" on public.partymix_votes
  for insert with check ((auth.jwt() ->> 'sub') = user_id);

drop policy if exists "partymix_votes_delete" on public.partymix_votes;
create policy "partymix_votes_delete" on public.partymix_votes
  for delete using ((auth.jwt() ->> 'sub') = user_id);

-- 7. Add to Realtime Publication
do $$
begin
  alter publication supabase_realtime add table public.partymix_rooms;
  alter publication supabase_realtime add table public.partymix_members;
  alter publication supabase_realtime add table public.partymix_queue;
  alter publication supabase_realtime add table public.partymix_votes;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
