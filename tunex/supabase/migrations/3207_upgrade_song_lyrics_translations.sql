-- ============================================================================
-- TuneX — Upgrade Song Lyrics Translations Cache
-- ============================================================================
-- Ensures song_lyrics_translations supports hash-based cache invalidation,
-- provider tracking, deduplication per (song_id, target_language), and strict
-- RLS policies (public read, service-role-only write).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.song_lyrics_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  source_language text NOT NULL DEFAULT 'auto',
  target_language text NOT NULL,
  original_lyrics_hash text,
  translated_lyrics text NOT NULL,
  provider text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.song_lyrics_translations
  ADD COLUMN IF NOT EXISTS original_lyrics_hash text,
  ADD COLUMN IF NOT EXISTS provider text;

ALTER TABLE public.song_lyrics_translations
  ALTER COLUMN source_language SET DEFAULT 'auto';

-- Remove duplicate (song_id, target_language) rows, keeping the most recent
DELETE FROM public.song_lyrics_translations a
USING public.song_lyrics_translations b
WHERE a.song_id = b.song_id
  AND a.target_language = b.target_language
  AND (
    a.updated_at < b.updated_at
    OR (a.updated_at = b.updated_at AND a.ctid < b.ctid)
  );

-- Drop legacy 3-column unique constraint if it exists so we don't store
-- duplicate translations for the same song + target_language
ALTER TABLE public.song_lyrics_translations
  DROP CONSTRAINT IF EXISTS song_lyrics_translations_song_id_source_language_target_language_key;

DROP INDEX IF EXISTS idx_song_lyrics_translations_unique_song_target;
CREATE UNIQUE INDEX idx_song_lyrics_translations_unique_song_target
  ON public.song_lyrics_translations(song_id, target_language);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_translations_song_id
  ON public.song_lyrics_translations(song_id);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_translations_target_language
  ON public.song_lyrics_translations(target_language);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_translations_lookup
  ON public.song_lyrics_translations(song_id, target_language, original_lyrics_hash);

-- Row Level Security: public read, service-role-only write
ALTER TABLE public.song_lyrics_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_lyrics_translations_select_public" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_select_public"
  ON public.song_lyrics_translations
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "song_lyrics_translations_insert_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_insert_service"
  ON public.song_lyrics_translations
  FOR INSERT
  WITH CHECK (false);

DROP POLICY IF EXISTS "song_lyrics_translations_update_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_update_service"
  ON public.song_lyrics_translations
  FOR UPDATE
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "song_lyrics_translations_delete_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_delete_service"
  ON public.song_lyrics_translations
  FOR DELETE
  USING (false);
