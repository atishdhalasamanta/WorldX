-- ============================================================================
-- TuneX — Songs & Playlists
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Safe to re-run (uses DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. songs table
-- ----------------------------------------------------------------------------
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  artist_id text,
  featured_artists text,
  album text,
  genre text not null,
  language text not null,
  mood text,
  lyrics text,
  description text,
  cover_url text,
  audio_url text,
  cover_storage_path text,
  audio_storage_path text,
  duration integer,
  explicit boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index songs_artist_idx on public.songs(artist);
create index songs_genre_idx on public.songs(genre);
create index songs_created_at_idx on public.songs(created_at desc);
alter table public.songs enable row level security;
create policy "songs_select_all" on public.songs for select using (true);
create policy "songs_insert_admin" on public.songs for insert with check (false);
create policy "songs_update_admin" on public.songs for update using (false);
create policy "songs_delete_admin" on public.songs for delete using (false);
drop trigger if exists songs_touch_updated_at on public.songs;
create trigger songs_touch_updated_at before update on public.songs for each row execute function public.touch_updated_at();
-- ----------------------------------------------------------------------------
-- 2. playlists table
-- ----------------------------------------------------------------------------
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index playlists_user_id_idx on public.playlists(user_id);
create index playlists_visibility_idx on public.playlists(visibility);
alter table public.playlists enable row level security;
create policy "playlists_select_own" on public.playlists for select using (auth.uid() = user_id);
create policy "playlists_select_public" on public.playlists for select using (visibility = 'public');
create policy "playlists_insert_own" on public.playlists for insert with check (auth.uid() = user_id);
create policy "playlists_update_own" on public.playlists for update using (auth.uid() = user_id);
create policy "playlists_delete_own" on public.playlists for delete using (auth.uid() = user_id);
drop trigger if exists playlists_touch_updated_at on public.playlists;
create trigger playlists_touch_updated_at before update on public.playlists for each row execute function public.touch_updated_at();
-- ----------------------------------------------------------------------------
-- 3. playlist_songs table
-- ----------------------------------------------------------------------------
create table if not exists public.playlist_songs (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  unique(playlist_id, song_id)
);
create index playlist_songs_playlist_id_idx on public.playlist_songs(playlist_id);
create index playlist_songs_song_id_idx on public.playlist_songs(song_id);
alter table public.playlist_songs enable row level security;
create policy "playlist_songs_select_own" on public.playlist_songs for select using (
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
create policy "playlist_songs_insert_own" on public.playlist_songs for insert with check (
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
create policy "playlist_songs_delete_own" on public.playlist_songs for delete using (
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
-- ----------------------------------------------------------------------------
-- 4. Enable Realtime (alter publication)
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.songs;
alter publication supabase_realtime add table public.playlists;
alter publication supabase_realtime add table public.user_song_submissions;
