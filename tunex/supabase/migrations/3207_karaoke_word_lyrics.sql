-- ============================================================================
-- TuneX — Real-Time Word-by-Word Synchronized Karaoke Lyrics
-- Migration: 3207_karaoke_word_lyrics.sql
-- ============================================================================
-- Preserves all existing songs.lyrics and song_lyrics_translations records.
-- Adds normalized word-level karaoke timing storage with strict deduplication.
-- ============================================================================

-- 1. Word-level karaoke timestamps table
CREATE TABLE IF NOT EXISTS public.song_lyrics_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'original',
  line_index integer NOT NULL CHECK (line_index >= 0),
  word_index integer NOT NULL CHECK (word_index >= 0),
  word_text text NOT NULL,
  start_time_ms integer NOT NULL CHECK (start_time_ms >= 0),
  end_time_ms integer NOT NULL CHECK (end_time_ms >= start_time_ms),
  line_text text,
  line_start_time_ms integer CHECK (line_start_time_ms IS NULL OR line_start_time_ms >= 0),
  line_end_time_ms integer CHECK (line_end_time_ms IS NULL OR line_end_time_ms >= 0),
  alignment_source text NOT NULL DEFAULT 'enhanced_lrc',
  confidence real NOT NULL DEFAULT 1.0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT song_lyrics_words_unique UNIQUE (song_id, language, line_index, word_index)
);

-- Fast lookups for player playback & ordered reconstruction
CREATE INDEX IF NOT EXISTS idx_song_lyrics_words_lookup
  ON public.song_lyrics_words (song_id, language, line_index, word_index);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_words_timeline
  ON public.song_lyrics_words (song_id, language, start_time_ms, end_time_ms);

ALTER TABLE public.song_lyrics_words ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_lyrics_words_select_public" ON public.song_lyrics_words;
CREATE POLICY "song_lyrics_words_select_public"
  ON public.song_lyrics_words FOR SELECT USING (true);

DROP POLICY IF EXISTS "song_lyrics_words_insert_service" ON public.song_lyrics_words;
CREATE POLICY "song_lyrics_words_insert_service"
  ON public.song_lyrics_words FOR INSERT WITH CHECK (false);

DROP POLICY IF EXISTS "song_lyrics_words_update_service" ON public.song_lyrics_words;
CREATE POLICY "song_lyrics_words_update_service"
  ON public.song_lyrics_words FOR UPDATE USING (false);

DROP POLICY IF EXISTS "song_lyrics_words_delete_service" ON public.song_lyrics_words;
CREATE POLICY "song_lyrics_words_delete_service"
  ON public.song_lyrics_words FOR DELETE USING (false);

-- 2. Extend song_lyrics_translations to track whether word-level alignment exists
ALTER TABLE public.song_lyrics_translations
  ADD COLUMN IF NOT EXISTS word_timings_synced boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS alignment_source text;

-- 3. Non-destructive optional metadata on songs table (preserves existing lyrics)
ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS word_sync_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS word_sync_source text;
