-- ============================================================================
-- TuneX — Time Capsule (Musical Memories) Migration
-- Migration: 20261024000000_time_capsule_memories.sql
-- ============================================================================
-- Complete schema for TuneX Musical Memories Time Capsule:
-- 1. Table: time_capsule_memories
--    - Scoped strictly to authenticated Clerk user_id
--    - References songs(id) with ON DELETE SET NULL to preserve memories if song is modified/removed
--    - Snapshots essential song metadata (title, artist, image, audio) for offline/catalogue resilience
--    - Personal title, reflection notes, mood, and memory date
-- 2. Performance indexes on user_id, memory_date, song_id, mood
-- 3. Strict Row Level Security (RLS) policies guaranteeing private user isolation
-- ============================================================================

create table if not exists public.time_capsule_memories (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, -- Clerk User ID (e.g. user_2xxx)
  song_id uuid references public.songs(id) on delete set null,
  memory_title text,
  notes text,
  mood text not null default 'Nostalgic' check (
    mood in ('Happy', 'Nostalgic', 'Peaceful', 'Energetic', 'Reflective', 'Romantic', 'Melancholic')
  ),
  memory_date date not null default current_date,
  song_title text not null,
  song_artist text not null,
  song_image text,
  song_audio_url text,
  song_duration integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Performance and query indexes
create index if not exists time_capsule_memories_user_id_idx
  on public.time_capsule_memories (user_id);

create index if not exists time_capsule_memories_user_date_idx
  on public.time_capsule_memories (user_id, memory_date desc);

create index if not exists time_capsule_memories_song_id_idx
  on public.time_capsule_memories (song_id);

create index if not exists time_capsule_memories_mood_idx
  on public.time_capsule_memories (user_id, mood);

-- Enable Row Level Security (RLS)
alter table public.time_capsule_memories enable row level security;

-- Policies: Every user can strictly manage ONLY their own memories
drop policy if exists "time_capsule_memories_select_own" on public.time_capsule_memories;
create policy "time_capsule_memories_select_own" on public.time_capsule_memories
  for select
  using (
    (auth.jwt() ->> 'sub') = user_id
    or (auth.uid())::text = user_id
  );

drop policy if exists "time_capsule_memories_insert_own" on public.time_capsule_memories;
create policy "time_capsule_memories_insert_own" on public.time_capsule_memories
  for insert
  with check (
    (auth.jwt() ->> 'sub') = user_id
    or (auth.uid())::text = user_id
  );

drop policy if exists "time_capsule_memories_update_own" on public.time_capsule_memories;
create policy "time_capsule_memories_update_own" on public.time_capsule_memories
  for update
  using (
    (auth.jwt() ->> 'sub') = user_id
    or (auth.uid())::text = user_id
  );

drop policy if exists "time_capsule_memories_delete_own" on public.time_capsule_memories;
create policy "time_capsule_memories_delete_own" on public.time_capsule_memories
  for delete
  using (
    (auth.jwt() ->> 'sub') = user_id
    or (auth.uid())::text = user_id
  );

-- Automatically update updated_at on record change
create or replace function public.handle_time_capsule_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_time_capsule_updated_at on public.time_capsule_memories;
create trigger set_time_capsule_updated_at
  before update on public.time_capsule_memories
  for each row
  execute function public.handle_time_capsule_updated_at();
