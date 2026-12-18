-- ============================================================================
-- TuneX — Add cover_public_id to playlists table
-- ============================================================================
-- Safe to re-run (uses IF NOT EXISTS).

alter table if exists public.playlists
  add column if not exists cover_public_id text;

comment on column public.playlists.cover_public_id is 'Cloudinary public ID for playlist cover image';
