-- ============================================================================
-- TuneX — Complete Video & Lyrics Support for songs table
-- ============================================================================
-- This migration ensures all video and lyrics fields exist on the songs table.
-- Run this in the Supabase Dashboard > SQL Editor.
-- ============================================================================

-- Video fields
alter table public.songs
  add column if not exists video_url text,
  add column if not exists video_storage_path text,
  add column if not exists has_video boolean not null default false,
  add column if not exists video_thumbnail text,
  add column if not exists video_duration integer;

-- Lyrics fields
alter table public.songs
  add column if not exists lyrics text,
  add column if not exists lyrics_type text not null default 'plain';

-- Backfill has_video from existing video_url
update public.songs
set has_video = true
where video_url is not null
  and video_url <> ''
  and has_video = false;

-- Backfill video_thumbnail from cover_url when video exists (if cover_url column exists)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_name = 'songs' and column_name = 'cover_url'
  ) then
    update public.songs
    set video_thumbnail = coalesce(video_thumbnail, cover_url)
    where has_video = true
      and video_thumbnail is null;
  end if;
end $$;

-- Backfill lyrics_type for existing lyrics
update public.songs
set lyrics_type = 'plain'
where lyrics is not null
  and lyrics <> ''
  and (lyrics_type is null or lyrics_type = 'plain');

-- Detect LRC format lyrics
update public.songs
set lyrics_type = 'lrc'
where lyrics is not null
  and lyrics <> ''
  and lyrics ~ '\[\d{2}:\d{2}';

-- Constraints
alter table public.songs
  drop constraint if exists songs_lyrics_type_check;

alter table public.songs
  add constraint songs_lyrics_type_check
  check (lyrics_type in ('plain', 'lrc'));

-- Indexes for performance
create index if not exists songs_has_video_idx on public.songs (has_video) where has_video = true;
create index if not exists songs_lyrics_type_idx on public.songs (lyrics_type);
create index if not exists songs_lyrics_idx on public.songs using gin (to_tsvector('english', coalesce(lyrics, '')));
