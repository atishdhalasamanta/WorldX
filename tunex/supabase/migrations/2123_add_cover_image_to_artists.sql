-- ============================================================================
-- TuneX — Add cover_image to artists table
-- ============================================================================
-- Adds cover image support for artists using the existing
-- custom_theme / Cloudinary / Supabase stack.
-- Safe to run: idempotent (uses IF NOT EXISTS).
-- ============================================================================

alter table public.artists
  add column if not exists cover_image_url text null,
  add column if not exists cover_image_public_id text null;

create index if not exists artists_cover_image_url_idx
  on public.artists
  using btree (cover_image_url);
