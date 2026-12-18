-- ============================================================================
-- TuneX — Add backdrop_url column to movies table
-- ============================================================================
-- The createMovie() and updateMovie() actions in src/app/admin/actions/movies.ts
-- reference `backdrop_url` on insert/update, and the Movie type declares it,
-- but the column was never added to public.movies. This migration adds it
-- alongside the existing backdrop_public_id column (added in migration 0044).
--
-- Database target: hosted Supabase project (https://ieamzvupamgwdreegisl.supabase.co)
-- Safe to re-run (uses IF NOT EXISTS). Does not drop data, disable RLS, or
-- weaken permissions.
-- ============================================================================

alter table public.movies
  add column if not exists backdrop_url text;

-- Keep backdrop_url in sync conceptually with banner_url when both are set
-- by the same upload. We do NOT auto-populate banner_url here to avoid
-- overwriting existing data; the application is responsible for setting
-- both fields in its insert/update payloads.
