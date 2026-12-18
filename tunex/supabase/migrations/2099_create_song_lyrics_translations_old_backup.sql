-- ============================================================================
-- TuneX — Song Lyrics Translations
-- ============================================================================
-- Adds a cache table for AI-translated lyrics so we don't call the AI API
-- on every lyrics view.

CREATE TABLE IF NOT EXISTS public.song_lyrics_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  source_language text NOT NULL,
  target_language text NOT NULL,
  translated_lyrics text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(song_id, source_language, target_language)
);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_translations_song_id
  ON public.song_lyrics_translations(song_id);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_translations_target_language
  ON public.song_lyrics_translations(target_language);

ALTER TABLE public.song_lyrics_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_lyrics_translations_select_public" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_select_public"
  ON public.song_lyrics_translations FOR SELECT USING (true);

DROP POLICY IF EXISTS "song_lyrics_translations_insert_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_insert_service"
  ON public.song_lyrics_translations FOR INSERT WITH CHECK (false);

DROP POLICY IF EXISTS "song_lyrics_translations_update_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_update_service"
  ON public.song_lyrics_translations FOR UPDATE USING (false);

DROP POLICY IF EXISTS "song_lyrics_translations_delete_service" ON public.song_lyrics_translations;
CREATE POLICY "song_lyrics_translations_delete_service"
  ON public.song_lyrics_translations FOR DELETE USING (false);
