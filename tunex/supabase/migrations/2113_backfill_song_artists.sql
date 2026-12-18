-- ============================================================================
-- TuneX — Backfill song_artists from songs.artist_id
-- ============================================================================
-- This migration populates the song_artists junction table for existing songs
-- that have artist_id set but are not yet linked in song_artists.
--
-- Safe to re-run (uses INSERT ... SELECT with unique constraint).
-- Run this in the Supabase Dashboard > SQL Editor.
-- ============================================================================

insert into public.song_artists (song_id, artist_id, position, created_at)
select
  s.id,
  s.artist_id,
  0,
  s.created_at
from public.songs s
where
  s.artist_id is not null
  and not exists (
    select 1
    from public.song_artists sa
    where sa.song_id = s.id and sa.artist_id = s.artist_id
  );
