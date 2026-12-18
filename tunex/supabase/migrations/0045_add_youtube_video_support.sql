-- ============================================================================
-- TuneX — Add YouTube video support to songs table
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS).
-- ============================================================================

alter table public.songs
  add column if not exists video_source_type text not null default 'upload',
  add column if not exists youtube_video_id text;

-- Constraint for valid video source types
alter table public.songs
  drop constraint if exists songs_video_source_type_check;

alter table public.songs
  add constraint songs_video_source_type_check
  check (video_source_type in ('upload', 'youtube'));

-- Backfill existing rows
update public.songs
set video_source_type = 'upload'
where video_source_type is null;

-- Index for querying YouTube videos
create index if not exists songs_youtube_video_id_idx
  on public.songs (youtube_video_id)
  where youtube_video_id is not null;

-- Index for querying by source type
create index if not exists songs_video_source_type_idx
  on public.songs (video_source_type);
