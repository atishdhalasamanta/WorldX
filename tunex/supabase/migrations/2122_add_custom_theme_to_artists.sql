-- ============================================================================
-- TuneX — Add custom_theme to artists table
-- ============================================================================
-- This migration adds the custom_theme JSONB column to the artists table
-- to support per-entity color themes.
-- Safe to run: idempotent (uses IF NOT EXISTS).
-- ============================================================================

-- Artists table
alter table public.artists
  add column if not exists custom_theme jsonb default '{}'::jsonb;

create index if not exists artists_custom_theme_idx
  on public.artists
  using gin (custom_theme);
