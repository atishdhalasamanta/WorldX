-- ============================================================================
-- TuneX — Add cover_storage_path to playlists table
-- ============================================================================

alter table public.playlists
  add column if not exists cover_storage_path text;

comment on column public.playlists.cover_storage_path is 'Storage path for playlist cover image in Supabase Storage';
