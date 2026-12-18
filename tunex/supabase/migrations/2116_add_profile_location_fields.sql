-- ============================================================================
-- TuneX — Add state and country_code to user profiles
-- ============================================================================
-- Complements the existing `timezone` column added by
-- `20260902000000_add_timezone_to_profiles.sql`.
--
-- The `profiles` table already has:
--   country  text
--   city      text
--   latitude  double precision
--   longitude double precision
--   timezone  text
--
-- This migration adds:
--   state          text      — state / region / province
--   country_code   text      — ISO 3166-1 alpha-2 (e.g. IN, US, GB)
-- ============================================================================

alter table public.profiles
  add column if not exists state text;

alter table public.profiles
  add column if not exists country_code text;

create index if not exists profiles_country_code_idx
  on public.profiles (country_code);

create index if not exists profiles_state_idx
  on public.profiles (state);
