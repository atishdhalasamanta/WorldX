-- ============================================================================
-- TuneX — Fix Missing Columns and Tables
-- ============================================================================
-- Fixes PostgreSQL error 42703 (undefined_column) caused by queries
-- referencing columns/tables that don't exist in the schema.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add `position` column to banners table
--    homepage.ts queries: .eq("position", "hero") on banners
-- ----------------------------------------------------------------------------
alter table public.banners
  add column if not exists position text default 'hero'
  check (position in ('hero', 'featured', 'sidebar', 'footer', 'modal'));

create index if not exists banners_position_idx on public.banners (position);

-- ----------------------------------------------------------------------------
-- 2. Add `album_id` and `track_number` columns to songs table
--    player.ts getAlbumSongs queries: .eq("album_id", albumId) and
--    .order("track_number") on songs
-- ----------------------------------------------------------------------------
alter table public.songs
  add column if not exists album_id uuid references public.albums(id) on delete set null,
  add column if not exists track_number integer default 0;

create index if not exists songs_album_id_idx on public.songs (album_id);
create index if not exists songs_track_number_idx on public.songs (track_number);

-- ----------------------------------------------------------------------------
-- 3. Create album_songs junction table
--    admin-pages.ts getAlbumSongs queries: .from("album_songs")
-- ----------------------------------------------------------------------------
create table if not exists public.album_songs (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  track_number integer not null default 0,
  side text default 'a',
  created_at timestamptz not null default now(),
  unique(album_id, song_id)
);

create index if not exists album_songs_album_id_idx on public.album_songs (album_id);
create index if not exists album_songs_song_id_idx on public.album_songs (song_id);
create index if not exists album_songs_track_number_idx on public.album_songs (track_number);

alter table public.album_songs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'album_songs' and schemaname = 'public' and policyname = 'album_songs_select_all'
  ) then
    create policy "album_songs_select_all" on public.album_songs for select using (true);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'album_songs' and schemaname = 'public' and policyname = 'album_songs_insert_admin'
  ) then
    create policy "album_songs_insert_admin" on public.album_songs for insert with check (false);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'album_songs' and schemaname = 'public' and policyname = 'album_songs_update_admin'
  ) then
    create policy "album_songs_update_admin" on public.album_songs for update using (false);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'album_songs' and schemaname = 'public' and policyname = 'album_songs_delete_admin'
  ) then
    create policy "album_songs_delete_admin" on public.album_songs for delete using (false);
  end if;
end $$;

-- Add to realtime publication if not already present
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'album_songs'
  ) then
    alter publication supabase_realtime add table public.album_songs;
  end if;
end $$;

drop trigger if exists album_songs_touch_updated_at on public.album_songs;
create trigger album_songs_touch_updated_at before update on public.album_songs for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Add `thumbnail` and `thumbnail_storage_path` columns to songs table
--    admin/actions/songs.ts createSong/updateSong insert these columns
--    but only `thumbnail_url` exists on songs (from migration 0020)
-- ----------------------------------------------------------------------------
alter table public.songs
  add column if not exists thumbnail text,
  add column if not exists thumbnail_storage_path text;

-- ----------------------------------------------------------------------------
-- 5. Create analytics_events table
--    admin/actions/analytics.ts getAnalyticsDeviceStats queries .from("analytics_events")
-- ----------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  user_id uuid references auth.users(id) on delete set null,
  song_id uuid references public.songs(id) on delete set null,
  session_id text,
  device_type text,
  browser text,
  operating_system text,
  country text,
  city text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_event_type_idx on public.analytics_events (event_type);
create index if not exists analytics_events_user_id_idx on public.analytics_events (user_id);
create index if not exists analytics_events_created_at_idx on public.analytics_events (created_at desc);

alter table public.analytics_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'analytics_events' and schemaname = 'public' and policyname = 'analytics_events_select_admin'
  ) then
    create policy "analytics_events_select_admin" on public.analytics_events for select using (false);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'analytics_events' and schemaname = 'public' and policyname = 'analytics_events_insert_system'
  ) then
    create policy "analytics_events_insert_system" on public.analytics_events for insert with check (false);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'analytics_events' and schemaname = 'public' and policyname = 'analytics_events_update_admin'
  ) then
    create policy "analytics_events_update_admin" on public.analytics_events for update using (false);
  end if;
end $$;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'analytics_events' and schemaname = 'public' and policyname = 'analytics_events_delete_admin'
  ) then
    create policy "analytics_events_delete_admin" on public.analytics_events for delete using (false);
  end if;
end $$;
