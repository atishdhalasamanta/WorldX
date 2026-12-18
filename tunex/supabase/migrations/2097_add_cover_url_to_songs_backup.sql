-- ============================================================================
-- TuneX — Add missing cover_url column to songs table
-- ============================================================================
-- Fixes PostgreSQL error: column songs.cover_url does not exist
-- ============================================================================

alter table public.songs
  add column if not exists cover_url text;
