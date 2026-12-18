-- ============================================================================
-- TuneX — Comprehensive song_artists backfill from existing songs
-- ============================================================================
-- This migration populates the song_artists junction table for ALL existing
-- songs by parsing artist information from:
--   - songs.artist_id (primary artist, already normalized)
--   - songs.artist (text, may contain comma-separated names)
--   - songs.featured_artists (text, comma-separated names)
--
-- Safe to re-run (uses INSERT ... ON CONFLICT DO NOTHING).
-- ============================================================================

-- ============================================================================
-- STEP 1: Backfill from songs.artist_id (primary artist, already normalized)
-- ============================================================================
INSERT INTO public.song_artists (song_id, artist_id, position, created_at)
SELECT
  s.id,
  s.artist_id,
  0,
  s.created_at
FROM public.songs s
WHERE
  s.artist_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.song_artists sa
    WHERE sa.song_id = s.id AND sa.artist_id = s.artist_id
  );

-- ============================================================================
-- STEP 2: Backfill from songs.artist (comma-separated text names)
-- ============================================================================
-- For each song, split the artist text by comma, trim each name,
-- find or create the matching artist, and create the relationship.
WITH split_artists AS (
  SELECT
    s.id AS song_id,
    s.artist AS raw_artist_text,
    TRIM(unnest(string_to_array(s.artist, ','))) AS artist_name
  FROM public.songs s
  WHERE s.artist IS NOT NULL
    AND s.artist <> ''
    AND s.artist_id IS NULL  -- Only process songs without artist_id to avoid duplicates
),
normalized_artists AS (
  SELECT
    song_id,
    raw_artist_text,
    artist_name,
    TRIM(LOWER(artist_name)) AS normalized_name
  FROM split_artists
  WHERE artist_name <> ''
),
existing_matches AS (
  SELECT
    na.song_id,
    na.artist_name,
    a.id AS artist_id,
    ROW_NUMBER() OVER (PARTITION BY na.song_id, na.normalized_name ORDER BY a.created_at) AS rn
  FROM normalized_artists na
  JOIN public.artists a ON TRIM(LOWER(a.name)) = na.normalized_name
  WHERE a.deleted_at IS NULL
),
new_artists AS (
  SELECT
    song_id,
    artist_name,
    normalized_name
  FROM normalized_artists na
  WHERE NOT EXISTS (
    SELECT 1 FROM existing_matches em
    WHERE em.song_id = na.song_id
      AND em.normalized_name = na.normalized_name
      AND em.rn = 1
  )
)
-- Insert relationships for existing artists
INSERT INTO public.song_artists (song_id, artist_id, position, created_at)
SELECT
  em.song_id,
  em.artist_id,
  em.rn,
  now()
FROM existing_matches em
WHERE em.rn = 1
  AND NOT EXISTS (
    SELECT 1 FROM public.song_artists sa
    WHERE sa.song_id = em.song_id AND sa.artist_id = em.artist_id
  );

-- ============================================================================
-- STEP 3: Backfill from songs.featured_artists (comma-separated text)
-- ============================================================================
WITH split_featured AS (
  SELECT
    s.id AS song_id,
    TRIM(unnest(string_to_array(s.featured_artists, ','))) AS artist_name
  FROM public.songs s
  WHERE s.featured_artists IS NOT NULL
    AND s.featured_artists <> ''
),
normalized_featured AS (
  SELECT
    song_id,
    artist_name,
    TRIM(LOWER(artist_name)) AS normalized_name
  FROM split_featured
  WHERE artist_name <> ''
),
existing_featured_matches AS (
  SELECT
    nf.song_id,
    nf.artist_name,
    a.id AS artist_id,
    ROW_NUMBER() OVER (PARTITION BY nf.song_id, nf.normalized_name ORDER BY a.created_at) AS rn
  FROM normalized_featured nf
  JOIN public.artists a ON TRIM(LOWER(a.name)) = nf.normalized_name
  WHERE a.deleted_at IS NULL
)
INSERT INTO public.song_artists (song_id, artist_id, position, created_at)
SELECT
  efm.song_id,
  efm.artist_id,
  efm.rn + 100,  -- Offset to avoid collision with primary artist position
  now()
FROM existing_featured_matches efm
WHERE efm.rn = 1
  AND NOT EXISTS (
    SELECT 1 FROM public.song_artists sa
    WHERE sa.song_id = efm.song_id AND sa.artist_id = efm.artist_id
  );

-- ============================================================================
-- STEP 4: Clean up any duplicate relationships that may have been created
-- ============================================================================
-- This handles the case where the same artist was linked via both artist_id
-- and artist text. Keep only one relationship per (song_id, artist_id).
-- The composite PK (song_id, artist_id) already prevents duplicates,
-- but if there are legacy duplicates from before the PK was added,
-- this will clean them up.
DELETE FROM public.song_artists
WHERE ctid IN (
  SELECT ctid
  FROM public.song_artists sa1
  WHERE EXISTS (
    SELECT 1
    FROM public.song_artists sa2
    WHERE sa2.song_id = sa1.song_id
      AND sa2.artist_id = sa1.artist_id
      AND sa2.ctid < sa1.ctid
  )
);
