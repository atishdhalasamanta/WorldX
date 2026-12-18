-- ============================================================================
-- TuneX — Admin Playlist Songs Enhancement
-- ============================================================================
-- Creates playlist_songs table for admin playlist management
-- This is separate from playlist_items which handles user playlists (songs + videos)
-- Admin playlists only contain songs and use slugs for URLs

-- ----------------------------------------------------------------------------
-- 1. Add missing fields to playlists table for admin support
-- ----------------------------------------------------------------------------
alter table public.playlists
  add column if not exists slug text unique,
  add column if not exists published boolean not null default false,
  add column if not exists is_active boolean not null default true;

create index if not exists playlists_slug_idx on public.playlists(slug);
create index if not exists playlists_published_idx on public.playlists(published);
create index if not exists playlists_is_active_idx on public.playlists(is_active);

-- ----------------------------------------------------------------------------
-- 2. Create playlist_songs table for admin playlists
-- ----------------------------------------------------------------------------
create table if not exists public.playlist_songs (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint playlist_songs_unique unique (playlist_id, song_id)
);

create index if not exists playlist_songs_playlist_id_idx on public.playlist_songs(playlist_id);
create index if not exists playlist_songs_song_id_idx on public.playlist_songs(song_id);
create index if not exists playlist_songs_position_idx on public.playlist_songs(position);

alter table public.playlist_songs enable row level security;

alter publication supabase_realtime add table public.playlist_songs;

-- ----------------------------------------------------------------------------
-- 3. Update playlist RLS policies for admin management
-- ----------------------------------------------------------------------------
drop policy if exists "users_can_view_playlists" on public.playlists;
drop policy if exists "admins_can_view_all_playlists" on public.playlists;
drop policy if exists "users_can_insert_playlists" on public.playlists;
drop policy if exists "admins_can_insert_admin_playlists" on public.playlists;
drop policy if exists "users_can_update_own_playlists" on public.playlists;
drop policy if exists "admins_can_update_playlists" on public.playlists;
drop policy if exists "users_can_delete_own_playlists" on public.playlists;
drop policy if exists "admins_can_delete_playlists" on public.playlists;

-- Public users can view published and active admin playlists
create policy "public_can_view_published_playlists"
  on public.playlists for select
  using (published = true and is_active = true and deleted_at is null);

-- Users can view their own playlists
create policy "users_can_view_own_playlists"
  on public.playlists for select
  using (user_id = auth.uid() and deleted_at is null);

-- Admins can view all playlists
create policy "admins_can_view_all_playlists"
  on public.playlists for select
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can create their own playlists
create policy "users_can_insert_playlists"
  on public.playlists for insert
  with check (
    auth.uid() = user_id 
    and is_admin_playlist = false
  );

-- Admins can create admin playlists
create policy "admins_can_insert_playlists"
  on public.playlists for insert
  with check (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can update their own playlists
create policy "users_can_update_own_playlists"
  on public.playlists for update
  using (
    auth.uid() = user_id 
    and is_admin_playlist = false
  );

-- Admins can update any playlist
create policy "admins_can_update_playlists"
  on public.playlists for update
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can delete their own playlists
create policy "users_can_delete_own_playlists"
  on public.playlists for delete
  using (
    auth.uid() = user_id 
    and is_admin_playlist = false
  );

-- Admins can delete any playlist
create policy "admins_can_delete_playlists"
  on public.playlists for delete
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4. playlist_songs RLS policies
-- ----------------------------------------------------------------------------
-- Public users can view songs from published and active playlists
create policy "public_can_view_playlist_songs"
  on public.playlist_songs for select
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_songs.playlist_id
      and playlists.published = true
      and playlists.is_active = true
      and playlists.deleted_at is null
    )
  );

-- Users can view songs from their own playlists
create policy "users_can_view_own_playlist_songs"
  on public.playlist_songs for select
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_songs.playlist_id
      and playlists.user_id = auth.uid()
    )
  );

-- Admins can view all playlist songs
create policy "admins_can_view_all_playlist_songs"
  on public.playlist_songs for select
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Admins can insert playlist songs
create policy "admins_can_insert_playlist_songs"
  on public.playlist_songs for insert
  with check (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Admins can update playlist songs
create policy "admins_can_update_playlist_songs"
  on public.playlist_songs for update
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Admins can delete playlist songs
create policy "admins_can_delete_playlist_songs"
  on public.playlist_songs for delete
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Auto-update trigger for playlists
-- ----------------------------------------------------------------------------
drop trigger if exists playlists_touch_updated_at on public.playlists;
create trigger playlists_touch_updated_at
  before update on public.playlists
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Add comments
-- ----------------------------------------------------------------------------
comment on column public.playlists.slug is 'URL-friendly identifier for admin playlists';
comment on column public.playlists.published is 'Whether the playlist is published for public viewing';
comment on column public.playlists.is_active is 'Whether the playlist is active (not soft-deleted)';
comment on table public.playlist_songs is 'Junction table for admin playlists to songs (admin playlists only)';
