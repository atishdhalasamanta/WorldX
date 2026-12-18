-- ============================================================================
-- TuneX — Add movie_name to songs table for Movie Songs feature
-- ============================================================================
-- Adds movie_name column to songs and backfills from existing movie_id data.
-- Run this in Supabase Dashboard > SQL Editor.
-- ============================================================================

-- Add movie_name column
alter table public.songs
  add column if not exists movie_name text;

-- Create index for movie_name lookups
create index if not exists songs_movie_name_idx on public.songs(movie_name) where movie_name is not null;

-- Backfill movie_name from existing movie_id relationships
update public.songs s
set movie_name = m.name
from public.movies m
where s.movie_id = m.id
  and s.movie_name is null
  and s.movie_id is not null;

-- Add comment
comment on column public.songs.movie_name is 'Movie name metadata for movie-wise song grouping. No foreign key constraint - stores the movie name directly on the song.';
