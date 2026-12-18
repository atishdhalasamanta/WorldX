-- ============================================================================
-- TuneX — Ensure playlist_songs unique constraint
-- ============================================================================
-- Guarantees that the same song cannot be added twice to the same playlist,
-- even if the original table-creation migration was skipped because the table
-- already existed at that time.

-- 1. Clean up any pre-existing duplicates (keep the oldest row)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_namespace n ON n.oid = c.connamespace
    WHERE c.conname = 'playlist_songs_unique'
      AND n.nspname = 'public'
      AND c.conrelid = 'public.playlist_songs'::regclass
  ) THEN
    RETURN;
  END IF;

  DELETE FROM public.playlist_songs a
  USING public.playlist_songs b
  WHERE a.id > b.id
    AND a.playlist_id = b.playlist_id
    AND a.song_id = b.song_id;
END;
$$;

-- 2. Add unique constraint if it does not already exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_namespace n ON n.oid = c.connamespace
    WHERE c.conname = 'playlist_songs_unique'
      AND n.nspname = 'public'
      AND c.conrelid = 'public.playlist_songs'::regclass
  ) THEN
    ALTER TABLE public.playlist_songs
      ADD CONSTRAINT playlist_songs_unique UNIQUE (playlist_id, song_id);
  END IF;
END;
$$;

-- 3. Ensure supporting indexes exist (idempotent)
CREATE INDEX IF NOT EXISTS playlist_songs_playlist_id_idx ON public.playlist_songs(playlist_id);
CREATE INDEX IF NOT EXISTS playlist_songs_song_id_idx ON public.playlist_songs(song_id);
CREATE INDEX IF NOT EXISTS playlist_songs_position_idx ON public.playlist_songs(position);
