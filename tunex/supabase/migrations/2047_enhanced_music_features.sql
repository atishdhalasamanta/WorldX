-- ============================================================================
-- TuneX — Enhanced Music Features Migration
-- ============================================================================
-- This migration adds tables for:
-- - Artist follows
-- - Fusion system
-- - User listening stats
-- - Content reports
-- - Crossfade/settings enhancements
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Artist Follows Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.artist_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  artist_id TEXT NOT NULL,
  followed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, artist_id)
);

CREATE INDEX IF NOT EXISTS artist_follows_user_id_idx ON public.artist_follows(user_id);
CREATE INDEX IF NOT EXISTS artist_follows_artist_id_idx ON public.artist_follows(artist_id);
CREATE INDEX IF NOT EXISTS artist_follows_followed_at_idx ON public.artist_follows(followed_at DESC);

ALTER TABLE public.artist_follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_follows" ON public.artist_follows;
CREATE POLICY "users_can_view_own_follows" ON public.artist_follows FOR SELECT USING (auth.uid()::text = user_id);
DROP POLICY IF EXISTS "users_can_insert_own_follows" ON public.artist_follows;
CREATE POLICY "users_can_insert_own_follows" ON public.artist_follows FOR INSERT WITH CHECK (auth.uid()::text = user_id);
DROP POLICY IF EXISTS "users_can_delete_own_follows" ON public.artist_follows;
CREATE POLICY "users_can_delete_own_follows" ON public.artist_follows FOR DELETE USING (auth.uid()::text = user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'artist_follows'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.artist_follows;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Fusion System Tables
-- ----------------------------------------------------------------------------

-- Fusions table
CREATE TABLE IF NOT EXISTS public.fusions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  fusion_type TEXT NOT NULL DEFAULT 'duo' CHECK (fusion_type IN ('duo', 'group', 'artist', 'movie', 'mood', 'genre')),
  match_score INTEGER DEFAULT 0 CHECK (match_score BETWEEN 0 AND 100),
  is_dynamic BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS fusions_created_by_idx ON public.fusions(created_by);
CREATE INDEX IF NOT EXISTS fusions_type_idx ON public.fusions(fusion_type);
CREATE INDEX IF NOT EXISTS fusions_created_at_idx ON public.fusions(created_at DESC);

ALTER TABLE public.fusions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_fusions" ON public.fusions;
CREATE POLICY "users_can_view_own_fusions" ON public.fusions FOR SELECT USING (auth.uid() = created_by);
DROP POLICY IF EXISTS "users_can_insert_own_fusions" ON public.fusions;
CREATE POLICY "users_can_insert_own_fusions" ON public.fusions FOR INSERT WITH CHECK (auth.uid() = created_by);
DROP POLICY IF EXISTS "users_can_update_own_fusions" ON public.fusions;
CREATE POLICY "users_can_update_own_fusions" ON public.fusions FOR UPDATE USING (auth.uid() = created_by);
DROP POLICY IF EXISTS "users_can_delete_own_fusions" ON public.fusions;
CREATE POLICY "users_can_delete_own_fusions" ON public.fusions FOR DELETE USING (auth.uid() = created_by);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'fusions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fusions;
  END IF;
END $$;

-- Fusion members table
CREATE TABLE IF NOT EXISTS public.fusion_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fusion_id UUID NOT NULL REFERENCES public.fusions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(fusion_id, user_id)
);

CREATE INDEX IF NOT EXISTS fusion_members_fusion_id_idx ON public.fusion_members(fusion_id);
CREATE INDEX IF NOT EXISTS fusion_members_user_id_idx ON public.fusion_members(user_id);

ALTER TABLE public.fusion_members ENABLE ROW LEVEL SECURITY;

-- Fusion tracks table
CREATE TABLE IF NOT EXISTS public.fusion_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fusion_id UUID NOT NULL REFERENCES public.fusions(id) ON DELETE CASCADE,
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  section TEXT NOT NULL DEFAULT 'both_love' CHECK (section IN ('both_love', 'your_influence', 'friend_influence', 'new_discoveries', 'movie_picks', 'mood_matches', 'hidden_gems', 'wildcards')),
  position INTEGER DEFAULT 0,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(fusion_id, song_id)
);

CREATE INDEX IF NOT EXISTS fusion_tracks_fusion_id_idx ON public.fusion_tracks(fusion_id);
CREATE INDEX IF NOT EXISTS fusion_tracks_song_id_idx ON public.fusion_tracks(song_id);
CREATE INDEX IF NOT EXISTS fusion_tracks_section_idx ON public.fusion_tracks(section);

ALTER TABLE public.fusion_tracks ENABLE ROW LEVEL SECURITY;

-- Fusion reactions table
CREATE TABLE IF NOT EXISTS public.fusion_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fusion_id UUID NOT NULL REFERENCES public.fusions(id) ON DELETE CASCADE,
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('love', 'fire', 'nice', 'fun', 'replay', 'not_for_me')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(fusion_id, song_id, user_id)
);

CREATE INDEX IF NOT EXISTS fusion_reactions_fusion_id_idx ON public.fusion_reactions(fusion_id);
CREATE INDEX IF NOT EXISTS fusion_reactions_song_id_idx ON public.fusion_reactions(song_id);
CREATE INDEX IF NOT EXISTS fusion_reactions_user_id_idx ON public.fusion_reactions(user_id);

ALTER TABLE public.fusion_reactions ENABLE ROW LEVEL SECURITY;

-- Fusion messages table (for real-time chat)
CREATE TABLE IF NOT EXISTS public.fusion_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fusion_id UUID NOT NULL REFERENCES public.fusions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'emoji', 'song_reaction')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS fusion_messages_fusion_id_idx ON public.fusion_messages(fusion_id);
CREATE INDEX IF NOT EXISTS fusion_messages_user_id_idx ON public.fusion_messages(user_id);
CREATE INDEX IF NOT EXISTS fusion_messages_created_at_idx ON public.fusion_messages(created_at DESC);

ALTER TABLE public.fusion_messages ENABLE ROW LEVEL SECURITY;

-- Helper function to avoid recursive RLS on fusion_members
CREATE OR REPLACE FUNCTION public.is_fusion_member(p_fusion_id UUID, p_user_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.fusion_members
    WHERE fusion_members.fusion_id = p_fusion_id
      AND fusion_members.user_id::text = p_user_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_fusion_member(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_fusion_member(UUID, TEXT) TO authenticated;

-- Fusion RLS policies (created after tables and helper exist)
DROP POLICY IF EXISTS "users_can_view_fusion_members" ON public.fusion_members;
CREATE POLICY "users_can_view_fusion_members" ON public.fusion_members FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.fusions
    WHERE fusions.id = fusion_id
    AND (fusions.created_by::text = auth.uid()::text OR public.is_fusion_member(fusion_id, auth.uid()::text))
  )
);
DROP POLICY IF EXISTS "fusion_members_insert" ON public.fusion_members;
CREATE POLICY "fusion_members_insert" ON public.fusion_members FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
DROP POLICY IF EXISTS "fusion_members_delete" ON public.fusion_members;
CREATE POLICY "fusion_members_delete" ON public.fusion_members FOR DELETE USING (auth.uid()::text = user_id::text);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'fusion_members'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fusion_members;
  END IF;
END $$;

DROP POLICY IF EXISTS "users_can_view_fusion_tracks" ON public.fusion_tracks;
CREATE POLICY "users_can_view_fusion_tracks" ON public.fusion_tracks FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.fusions
    WHERE fusions.id = fusion_id
    AND (fusions.created_by::text = auth.uid()::text OR public.is_fusion_member(fusion_id, auth.uid()::text))
  )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'fusion_tracks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fusion_tracks;
  END IF;
END $$;

DROP POLICY IF EXISTS "users_can_view_fusion_reactions" ON public.fusion_reactions;
CREATE POLICY "users_can_view_fusion_reactions" ON public.fusion_reactions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.fusions
    WHERE fusions.id = fusion_id
    AND (fusions.created_by::text = auth.uid()::text OR public.is_fusion_member(fusion_id, auth.uid()::text))
  )
);
DROP POLICY IF EXISTS "users_can_insert_fusion_reactions" ON public.fusion_reactions;
CREATE POLICY "users_can_insert_fusion_reactions" ON public.fusion_reactions FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
DROP POLICY IF EXISTS "users_can_delete_fusion_reactions" ON public.fusion_reactions;
CREATE POLICY "users_can_delete_fusion_reactions" ON public.fusion_reactions FOR DELETE USING (auth.uid()::text = user_id::text);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'fusion_reactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fusion_reactions;
  END IF;
END $$;

DROP POLICY IF EXISTS "users_can_view_fusion_messages" ON public.fusion_messages;
CREATE POLICY "users_can_view_fusion_messages" ON public.fusion_messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.fusions
    WHERE fusions.id = fusion_id
    AND (fusions.created_by::text = auth.uid()::text OR public.is_fusion_member(fusion_id, auth.uid()::text))
  )
);
DROP POLICY IF EXISTS "users_can_insert_fusion_messages" ON public.fusion_messages;
CREATE POLICY "users_can_insert_fusion_messages" ON public.fusion_messages FOR INSERT WITH CHECK (
  auth.uid()::text = user_id::text AND EXISTS (
    SELECT 1 FROM public.fusion_members
    WHERE fusion_id = fusion_messages.fusion_id AND user_id::text = fusion_messages.user_id::text
  )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'fusion_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.fusion_messages;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. User Listening Stats Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_listening_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_listening_time INTEGER DEFAULT 0,
  top_song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
  top_artist_id TEXT,
  top_album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  top_movie_id UUID REFERENCES public.movies(id) ON DELETE SET NULL,
  top_genre TEXT,
  listening_streak INTEGER DEFAULT 0,
  last_listened_at TIMESTAMPTZ,
  week_start_date DATE,
  week_listening_time INTEGER DEFAULT 0,
  month_start_date DATE,
  month_listening_time INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS user_listening_stats_user_id_idx ON public.user_listening_stats(user_id);

ALTER TABLE public.user_listening_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_stats" ON public.user_listening_stats;
CREATE POLICY "users_can_view_own_stats" ON public.user_listening_stats FOR SELECT USING (auth.uid()::text = user_id::text);
DROP POLICY IF EXISTS "users_can_update_own_stats" ON public.user_listening_stats;
CREATE POLICY "users_can_update_own_stats" ON public.user_listening_stats FOR UPDATE USING (auth.uid()::text = user_id::text);

-- ----------------------------------------------------------------------------
-- 4. Content Reports Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('song', 'video', 'artist', 'album', 'movie', 'playlist')),
  content_id TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('broken_content', 'wrong_metadata', 'wrong_artist', 'wrong_movie', 'other')),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS content_reports_user_id_idx ON public.content_reports(user_id);
CREATE INDEX IF NOT EXISTS content_reports_content_idx ON public.content_reports(content_type, content_id);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON public.content_reports(status);
CREATE INDEX IF NOT EXISTS content_reports_created_at_idx ON public.content_reports(created_at DESC);

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_reports" ON public.content_reports;
CREATE POLICY "users_can_view_own_reports" ON public.content_reports FOR SELECT USING (auth.uid()::text = user_id::text);
DROP POLICY IF EXISTS "users_can_insert_reports" ON public.content_reports;
CREATE POLICY "users_can_insert_reports" ON public.content_reports FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- ----------------------------------------------------------------------------
-- 5. Crossfade and Settings Enhancements
-- ----------------------------------------------------------------------------
INSERT INTO public.app_settings (key, value, category, updated_at)
VALUES
  ('crossfade_enabled', 'false'::jsonb, 'music_features', now()),
  ('crossfade_duration', '3'::jsonb, 'music_features', now())
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Trigger for updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to new tables
DROP TRIGGER IF EXISTS touch_fusion_updated_at ON public.fusions;
CREATE TRIGGER touch_fusion_updated_at BEFORE UPDATE ON public.fusions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS touch_user_listening_stats_updated_at ON public.user_listening_stats;
CREATE TRIGGER touch_user_listening_stats_updated_at BEFORE UPDATE ON public.user_listening_stats FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Helper Functions for Stats
-- ----------------------------------------------------------------------------

-- Function to update listening stats
CREATE OR REPLACE FUNCTION public.update_listening_stats(p_user_id UUID, p_listening_seconds INTEGER)
RETURNS void AS $$
BEGIN
  INSERT INTO public.user_listening_stats (user_id, total_listening_time, last_listened_at)
  VALUES (p_user_id, p_listening_seconds, now())
  ON CONFLICT (user_id)
  DO UPDATE SET
    total_listening_time = user_listening_stats.total_listening_time + p_listening_seconds,
    last_listened_at = now(),
    week_listening_time = CASE
      WHEN user_listening_stats.week_start_date = date_trunc('week', current_date)::date
      THEN user_listening_stats.week_listening_time + p_listening_seconds
      ELSE p_listening_seconds
    END,
    week_start_date = CASE
      WHEN user_listening_stats.week_start_date = date_trunc('week', current_date)::date
      THEN user_listening_stats.week_start_date
      ELSE date_trunc('week', current_date)::date
    END,
    month_listening_time = CASE
      WHEN user_listening_stats.month_start_date = date_trunc('month', current_date)::date
      THEN user_listening_stats.month_listening_time + p_listening_seconds
      ELSE p_listening_seconds
    END,
    month_start_date = CASE
      WHEN user_listening_stats.month_start_date = date_trunc('month', current_date)::date
      THEN user_listening_stats.month_start_date
      ELSE date_trunc('month', current_date)::date
    END,
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.update_listening_stats(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_listening_stats(UUID, INTEGER) TO authenticated;
