-- ============================================================================
-- TuneX — Song Artists Junction Table (Many-to-Many)
-- ============================================================================
-- This migration creates the song_artists junction table for supporting
-- multiple artists per song. It also adds a position field for artist ordering.
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create song_artists junction table
-- ----------------------------------------------------------------------------
create table if not exists public.song_artists (
    id uuid primary key default gen_random_uuid(),
    song_id uuid not null references public.songs(id) on delete cascade,
    artist_id uuid not null references public.artists(id) on delete cascade,
    position integer not null default 0,
    created_at timestamptz not null default now(),
    unique (song_id, artist_id)
);

create index if not exists song_artists_song_id_idx on public.song_artists(song_id);
create index if not exists song_artists_artist_id_idx on public.song_artists(artist_id);
create index if not exists song_artists_position_idx on public.song_artists(song_id, position);

alter table public.song_artists enable row level security;

-- Public read access (songs are public)
create policy "song_artists_select_all" on public.song_artists for select using (true);

-- Admin full access
create policy "song_artists_insert_admin" on public.song_artists for insert with check (
    exists (
        select 1 from public.admin_accounts
        where supabase_user_id = auth.uid()
    )
);
create policy "song_artists_update_admin" on public.song_artists for update using (
    exists (
        select 1 from public.admin_accounts
        where supabase_user_id = auth.uid()
    )
);
create policy "song_artists_delete_admin" on public.song_artists for delete using (
    exists (
        select 1 from public.admin_accounts
        where supabase_user_id = auth.uid()
    )
);

alter publication supabase_realtime add table public.song_artists;

-- ----------------------------------------------------------------------------
-- 2. Add comment for documentation
-- ----------------------------------------------------------------------------
comment on table public.song_artists is 'Junction table for many-to-many relationship between songs and artists. Allows a song to have multiple artists with ordering via position field.';
comment on column public.song_artists.song_id is 'Foreign key to songs table';
comment on column public.song_artists.artist_id is 'Foreign key to artists table';
comment on column public.song_artists.position is 'Display order of artist for this song (lower = first)';