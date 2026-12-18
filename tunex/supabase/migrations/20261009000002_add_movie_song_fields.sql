-- ============================================================================
-- TuneX — Add missing columns to movie_songs junction table
-- ============================================================================
-- Adds the `featured`, `status`, and `notes` columns to the movie_songs
-- junction table. These columns are referenced by the batch link / single
-- link actions in src/app/admin/actions/movies.ts.
--
-- Runs after 20260808000001_add_movie_playlist_enhancements.sql which
-- creates the movie_songs table, ensuring the table exists when this
-- ALTER TABLE executes.
--
-- Database target: hosted Supabase project (ieamzvupamgwdreegisl)
-- Safe to re-run (uses IF NOT EXISTS). No data loss.
-- ============================================================================

ALTER TABLE IF EXISTS public.movie_songs
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'draft')),
  ADD COLUMN IF NOT EXISTS notes text;

CREATE INDEX IF NOT EXISTS movie_songs_featured_idx ON public.movie_songs(featured);
CREATE INDEX IF NOT EXISTS movie_songs_status_idx ON public.movie_songs(status);

CREATE UNIQUE INDEX IF NOT EXISTS movie_songs_movie_song_unique
  ON public.movie_songs(movie_id, song_id);
