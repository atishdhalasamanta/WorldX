-- ============================================================================
-- TuneX Admin Dashboard — Missing Tables Migration
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. profiles table (for Clerk users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text unique not null,
  email text unique not null,
  name text not null,
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin','super_admin')),
  status text not null default 'active' check (status in ('active','inactive','banned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles
  add column if not exists clerk_user_id text;
alter table public.profiles
  add column if not exists email text;
alter table public.profiles
  add column if not exists name text;
alter table public.profiles
  add column if not exists avatar_url text;
alter table public.profiles
  add column if not exists role text;
alter table public.profiles
  add column if not exists status text;
alter table public.admin_accounts
  add column if not exists role text;
alter table public.admin_accounts
  add column if not exists status text;
create index if not exists profiles_clerk_user_id_idx on public.profiles (clerk_user_id);
create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists profiles_role_idx on public.profiles (role);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_select_admin" on public.profiles for select using (
  exists (select 1 from public.admin_accounts where admin_accounts.email = profiles.email and admin_accounts.status = 'approved' and admin_accounts.role in ('admin','super_admin'))
);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
-- ----------------------------------------------------------------------------
-- 2. artists table
-- ----------------------------------------------------------------------------
create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_url text,
  bio text,
  country text,
  genres text[] default '{}',
  social_links jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists artists_name_idx on public.artists (name);
alter table public.artists enable row level security;
create policy "artists_select_all" on public.artists for select using (true);
create policy "artists_insert_admin" on public.artists for insert with check (false);
create policy "artists_update_admin" on public.artists for update using (false);
create policy "artists_delete_admin" on public.artists for delete using (false);
alter publication supabase_realtime add table public.artists;
-- ----------------------------------------------------------------------------
-- 3. albums table
-- ----------------------------------------------------------------------------
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  artist_id uuid references public.artists(id) on delete set null,
  artist_name text not null,
  cover_url text,
  release_date date,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists albums_artist_id_idx on public.albums (artist_id);
create index if not exists albums_name_idx on public.albums (name);
alter table public.albums enable row level security;
create policy "albums_select_all" on public.albums for select using (true);
create policy "albums_insert_admin" on public.albums for insert with check (false);
create policy "albums_update_admin" on public.albums for update using (false);
create policy "albums_delete_admin" on public.albums for delete using (false);
alter publication supabase_realtime add table public.albums;
-- ----------------------------------------------------------------------------
-- 4. video_songs table
-- ----------------------------------------------------------------------------
create table if not exists public.video_songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  artist_id text,
  album text,
  genre text not null,
  duration integer,
  thumbnail_url text,
  video_url text,
  thumbnail_storage_path text,
  video_storage_path text,
  lyrics text,
  status text not null default 'active' check (status in ('active','inactive','draft')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists video_songs_artist_idx on public.video_songs (artist);
create index if not exists video_songs_genre_idx on public.video_songs (genre);
create index if not exists video_songs_created_at_idx on public.video_songs (created_at desc);
alter table public.video_songs enable row level security;
create policy "video_songs_select_all" on public.video_songs for select using (true);
create policy "video_songs_insert_admin" on public.video_songs for insert with check (false);
create policy "video_songs_update_admin" on public.video_songs for update using (false);
create policy "video_songs_delete_admin" on public.video_songs for delete using (false);
alter publication supabase_realtime add table public.video_songs;
-- ----------------------------------------------------------------------------
-- 5. movies table
-- ----------------------------------------------------------------------------
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  poster_url text,
  banner_url text,
  release_year integer,
  language text,
  genre text,
  description text,
  trailer_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists movies_name_idx on public.movies (name);
create index if not exists movies_release_year_idx on public.movies (release_year);
alter table public.movies enable row level security;
create policy "movies_select_all" on public.movies for select using (true);
create policy "movies_insert_admin" on public.movies for insert with check (false);
create policy "movies_update_admin" on public.movies for update using (false);
create policy "movies_delete_admin" on public.movies for delete using (false);
alter publication supabase_realtime add table public.movies;
-- ----------------------------------------------------------------------------
-- 6. likes table
-- ----------------------------------------------------------------------------
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint likes_user_song_unique unique (user_id, song_id),
  constraint likes_user_video_unique unique (user_id, video_id),
  constraint likes_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  )
);
create index if not exists likes_user_id_idx on public.likes (user_id);
create index if not exists likes_song_id_idx on public.likes (song_id);
create index if not exists likes_video_id_idx on public.likes (video_id);
alter table public.likes enable row level security;
create policy "likes_select_own" on public.likes for select using (auth.uid() = user_id);
create policy "likes_insert_own" on public.likes for insert with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.likes for delete using (auth.uid() = user_id);
alter publication supabase_realtime add table public.likes;
-- ----------------------------------------------------------------------------
-- 7. favorites table
-- ----------------------------------------------------------------------------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_user_song_unique unique (user_id, song_id),
  constraint favorites_user_video_unique unique (user_id, video_id),
  constraint favorites_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  )
);
create index if not exists favorites_user_id_idx on public.favorites (user_id);
alter table public.favorites enable row level security;
create policy "favorites_select_own" on public.favorites for select using (auth.uid() = user_id);
create policy "favorites_insert_own" on public.favorites for insert with check (auth.uid() = user_id);
create policy "favorites_delete_own" on public.favorites for delete using (auth.uid() = user_id);
alter publication supabase_realtime add table public.favorites;
-- ----------------------------------------------------------------------------
-- 8. history table
-- ----------------------------------------------------------------------------
create table if not exists public.history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  played_at timestamptz not null default now(),
  constraint history_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  )
);
create index if not exists history_user_id_idx on public.history (user_id);
create index if not exists history_played_at_idx on public.history (played_at desc);
alter table public.history enable row level security;
create policy "history_select_own" on public.history for select using (auth.uid() = user_id);
create policy "history_insert_own" on public.history for insert with check (auth.uid() = user_id);
create policy "history_delete_own" on public.history for delete using (auth.uid() = user_id);
alter publication supabase_realtime add table public.history;
-- ----------------------------------------------------------------------------
-- 9. playlist_items table (replaces playlist_songs for unified audio+video)
-- ----------------------------------------------------------------------------
create table if not exists public.playlist_items (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  constraint playlist_items_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  ),
  constraint playlist_items_unique unique (playlist_id, song_id, video_id)
);
create index if not exists playlist_items_playlist_id_idx on public.playlist_items (playlist_id);
create index if not exists playlist_items_user_id_idx on public.playlist_items (user_id);
alter table public.playlist_items enable row level security;
create policy "playlist_items_select_own" on public.playlist_items for select using (
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
create policy "playlist_items_insert_own" on public.playlist_items for insert with check (
  auth.uid() = user_id and
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
create policy "playlist_items_delete_own" on public.playlist_items for delete using (
  exists (select 1 from public.playlists where playlists.id = playlist_id and playlists.user_id = auth.uid())
);
alter publication supabase_realtime add table public.playlist_items;
-- ----------------------------------------------------------------------------
-- 10. Storage buckets (run in Supabase Dashboard > Storage if needed)
-- ----------------------------------------------------------------------------
-- Note: Storage buckets must be created via the Supabase Dashboard or API.
-- Recommended buckets:
--   - songs        (for audio files)
--   - covers       (for song/video thumbnails and artist photos)
--   - videos       (for video song files)
--   - posters      (for movie posters and banners)

-- ----------------------------------------------------------------------------
-- 11. Update existing songs table for admin use
-- ----------------------------------------------------------------------------
alter table public.songs add column if not exists status text not null default 'active' check (status in ('active','inactive','draft'));
alter table public.songs add column if not exists release_date date;
alter table public.songs add column if not exists thumbnail_url text;
-- ----------------------------------------------------------------------------
-- 12. Auto-update triggers for new tables
-- ----------------------------------------------------------------------------
drop trigger if exists artists_touch_updated_at on public.artists;
create trigger artists_touch_updated_at before update on public.artists for each row execute function public.touch_updated_at();
drop trigger if exists albums_touch_updated_at on public.albums;
create trigger albums_touch_updated_at before update on public.albums for each row execute function public.touch_updated_at();
drop trigger if exists video_songs_touch_updated_at on public.video_songs;
create trigger video_songs_touch_updated_at before update on public.video_songs for each row execute function public.touch_updated_at();
drop trigger if exists movies_touch_updated_at on public.movies;
create trigger movies_touch_updated_at before update on public.movies for each row execute function public.touch_updated_at();
