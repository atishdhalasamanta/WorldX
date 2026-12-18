-- ============================================================================
-- TuneX — Add missing song columns required by the admin publish workflow
-- ============================================================================
-- This migration adds columns that are referenced by the current
-- createSong/updateSong payloads but are not present in the database schema.
--
-- Safe to run: idempotent (uses IF NOT EXISTS).
-- ============================================================================

-- Songs table
alter table public.songs
  add column if not exists subtitle text,
  add column if not exists external_url text,
  add column if not exists promotional_artwork_url text,
  add column if not exists custom_theme jsonb default '{}'::jsonb;

-- Indexes
create index if not exists songs_subtitle_idx
  on public.songs (subtitle);

create index if not exists songs_external_url_idx
  on public.songs (external_url);

create index if not exists songs_promotional_artwork_url_idx
  on public.songs (promotional_artwork_url);

create index if not exists songs_custom_theme_idx
  on public.songs
  using gin (custom_theme);
