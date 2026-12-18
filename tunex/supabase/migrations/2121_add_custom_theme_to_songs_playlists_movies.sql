-- ============================================================================
-- TuneX — Add custom_theme to songs, playlists, and movies tables
-- ============================================================================
-- This migration adds the custom_theme JSONB column to songs, playlists,
-- and movies tables to support per-entity color themes.
-- Safe to run: idempotent (uses IF NOT EXISTS).
-- ============================================================================

-- Songs table
alter table public.songs
  add column if not exists custom_theme jsonb default '{}'::jsonb;

create index if not exists songs_custom_theme_idx
  on public.songs
  using gin (custom_theme);

-- Playlists table
alter table public.playlists
  add column if not exists custom_theme jsonb default '{}'::jsonb;

create index if not exists playlists_custom_theme_idx
  on public.playlists
  using gin (custom_theme);

-- Movies table
alter table public.movies
  add column if not exists custom_theme jsonb default '{}'::jsonb;

create index if not exists movies_custom_theme_idx
  on public.movies
  using gin (custom_theme);
