-- ============================================================================
-- TuneX — Add movie_id to songs table
-- ============================================================================
-- This migration adds a movie_id foreign key column to the songs table
-- and migrates existing relationships from the movie_songs junction table.
-- Run this in the Supabase Dashboard > SQL Editor.
-- ============================================================================

-- Add movie_id column to songs table
alter table public.songs
  add column if not exists movie_id uuid references public.movies(id) on delete set null;

-- Create index for performance
create index if not exists songs_movie_id_idx on public.songs(movie_id) where movie_id is not null;

-- Migrate existing relationships from movie_songs junction table
-- This preserves existing movie-song relationships
update public.songs
set movie_id = ms.movie_id
from public.movie_songs ms
where songs.id = ms.song_id
  and songs.movie_id is null;

-- Add comment for documentation
comment on column public.songs.movie_id is 'Foreign key to movies table. A song can optionally belong to a movie.';

-- Note: The movie_songs junction table is kept for backward compatibility
-- but new code should use the movie_id column on songs. The junction table
-- can be dropped in a future migration after confirming all relationships
-- have been migrated successfully.