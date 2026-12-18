-- ============================================================================
-- TuneX — Add Cloudinary public_id columns for artists, albums, and movies
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS).
-- ============================================================================

-- Artists
alter table public.artists
  add column if not exists photo_public_id text,
  add column if not exists banner_public_id text;

-- Albums
alter table public.albums
  add column if not exists cover_public_id text;

-- Movies
alter table public.movies
  add column if not exists poster_public_id text,
  add column if not exists backdrop_public_id text;

-- Songs already has audio_public_id, video_public_id, cover_public_id
-- No changes needed for songs table
