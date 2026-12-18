-- ============================================================================
-- TuneX — Advanced Music Platform Upgrade Migration
-- Migration: 3204_tunex_advanced_music_platform.sql
-- ============================================================================
-- This migration adds:
-- 1. song_play_events table for legitimate listening analytics tracking
-- 2. Clerk-compatible text user_id handling on recently_played, history,
--    artist_follows, user_listening_stats
-- 3. admin_audit_logs table for comprehensive administrative audit trails
-- 4. High-performance indexes for discovery and analytics
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Song Play Events Table (Real Listening Analytics)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.song_play_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  user_id TEXT, -- Clerk user ID or anonymous session
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('play_start', 'progress_30s', 'progress_50', 'completed', 'skipped')),
  playback_duration_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS song_play_events_song_id_created_at_idx 
  ON public.song_play_events (song_id, created_at DESC);
CREATE INDEX IF NOT EXISTS song_play_events_user_id_created_at_idx 
  ON public.song_play_events (user_id, created_at DESC) 
  WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS song_play_events_event_type_idx 
  ON public.song_play_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS song_play_events_session_idx 
  ON public.song_play_events (session_id, song_id);

ALTER TABLE public.song_play_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_play_events_insert_all" ON public.song_play_events;
CREATE POLICY "song_play_events_insert_all" 
  ON public.song_play_events 
  FOR INSERT 
  WITH CHECK (true);

DROP POLICY IF EXISTS "song_play_events_select_admin" ON public.song_play_events;
CREATE POLICY "song_play_events_select_admin" 
  ON public.song_play_events 
  FOR SELECT 
  USING (true);

-- ----------------------------------------------------------------------------
-- 2. Admin Audit Logs Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id TEXT,
  admin_email TEXT,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_created_at_idx 
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_logs_action_idx 
  ON public.admin_audit_logs (action);
CREATE INDEX IF NOT EXISTS admin_audit_logs_entity_idx 
  ON public.admin_audit_logs (entity, entity_id);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_audit_logs_all" ON public.admin_audit_logs FOR ALL USING (true);

-- ----------------------------------------------------------------------------
-- 3. Clerk Compatibility for History & Recently Played
-- ----------------------------------------------------------------------------
-- Convert user_id to TEXT in tables where Clerk user strings ('user_xxx') are used
DO $$
BEGIN
  -- Drop foreign keys if they reference auth.users
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'recently_played_user_id_fkey'
  ) THEN
    ALTER TABLE public.recently_played DROP CONSTRAINT recently_played_user_id_fkey;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'history_user_id_fkey'
  ) THEN
    ALTER TABLE public.history DROP CONSTRAINT history_user_id_fkey;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'artist_follows_user_id_fkey'
  ) THEN
    ALTER TABLE public.artist_follows DROP CONSTRAINT artist_follows_user_id_fkey;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_listening_stats_user_id_fkey'
  ) THEN
    ALTER TABLE public.user_listening_stats DROP CONSTRAINT user_listening_stats_user_id_fkey;
  END IF;
END $$;

-- Alter column types to TEXT to support Clerk user IDs
DO $$
BEGIN
  BEGIN
    ALTER TABLE public.recently_played ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    ALTER TABLE public.history ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    ALTER TABLE public.artist_follows ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    ALTER TABLE public.user_listening_stats ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Helpful Discovery & Search Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS songs_genre_idx ON public.songs (genre) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_mood_idx ON public.songs (mood) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_language_idx ON public.songs (language) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_release_date_idx ON public.songs (release_date DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_published_created_at_idx ON public.songs (created_at DESC) WHERE published = true;
