-- ============================================================================
-- TuneX — Add cover_storage_path to playlists table
-- ============================================================================
-- Safe to re-run (uses IF NOT EXISTS).

alter table if exists public.playlists
  add column if not exists cover_storage_path text;

comment on column public.playlists.cover_storage_path is 'Storage path for playlist cover image in Supabase Storage';
