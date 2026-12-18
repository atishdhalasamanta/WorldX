-- ============================================================================
-- TuneX — Add timezone support to user profiles
-- ============================================================================
-- Adds a `timezone` column to `public.profiles` so regular Clerk users can
-- store their preferred IANA timezone identifier (e.g. Asia/Kolkata).
-- This is separate from admin_profiles which already has a timezone column.
-- ============================================================================

alter table public.profiles add column if not exists timezone text default 'UTC';

create index if not exists profiles_timezone_idx on public.profiles(timezone);
