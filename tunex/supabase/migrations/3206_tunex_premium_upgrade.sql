-- ============================================================================
-- TuneX — Premium Futuristic Music Platform Upgrade Migration
-- Migration: 3206_tunex_premium_upgrade.sql
-- ============================================================================

-- 1. Add credits column to songs table
ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS credits JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS songs_credits_gin_idx
  ON public.songs USING gin (credits);

-- 2. Create normalized song_credits table
CREATE TABLE IF NOT EXISTS public.song_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id UUID NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('performer', 'songwriter', 'producer', 'composer', 'arranger', 'mixing', 'mastering', 'vocalist', 'record_label', 'featured', 'contributor')),
  name TEXT NOT NULL,
  artist_id UUID REFERENCES public.artists(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS song_credits_song_id_idx ON public.song_credits(song_id);
CREATE INDEX IF NOT EXISTS song_credits_artist_id_idx ON public.song_credits(artist_id);
CREATE INDEX IF NOT EXISTS song_credits_role_idx ON public.song_credits(role);

ALTER TABLE public.song_credits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_credits_select_all" ON public.song_credits;
CREATE POLICY "song_credits_select_all" ON public.song_credits FOR SELECT USING (true);

DROP POLICY IF EXISTS "song_credits_admin_all" ON public.song_credits;
CREATE POLICY "song_credits_admin_all" ON public.song_credits FOR ALL USING (true);

-- 3. Collaborative Playlists support
ALTER TABLE public.playlists
  ADD COLUMN IF NOT EXISTS is_collaborative BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS collaboration_code TEXT;

CREATE INDEX IF NOT EXISTS playlists_is_collaborative_idx 
  ON public.playlists (is_collaborative) WHERE is_collaborative = true;

-- Ensure playlist_collaborators table exists
CREATE TABLE IF NOT EXISTS public.playlist_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'collaborator' CHECK (role IN ('owner', 'collaborator', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT playlist_collaborators_unique UNIQUE (playlist_id, user_id)
);

CREATE INDEX IF NOT EXISTS playlist_collaborators_playlist_id_idx ON public.playlist_collaborators (playlist_id);
CREATE INDEX IF NOT EXISTS playlist_collaborators_user_id_idx ON public.playlist_collaborators (user_id);

ALTER TABLE public.playlist_collaborators ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "collaborators_select" ON public.playlist_collaborators;
CREATE POLICY "collaborators_select" ON public.playlist_collaborators FOR SELECT USING (true);

DROP POLICY IF EXISTS "collaborators_manage" ON public.playlist_collaborators;
CREATE POLICY "collaborators_manage" ON public.playlist_collaborators FOR ALL USING (true);

-- 4. User Listening Reports & Wrapped Cache
CREATE TABLE IF NOT EXISTS public.user_music_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('monthly', 'yearly_wrapped')),
  period_key TEXT NOT NULL, -- e.g. '2026-11' or '2026'
  stats_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  top_songs JSONB NOT NULL DEFAULT '[]'::jsonb,
  top_artists JSONB NOT NULL DEFAULT '[]'::jsonb,
  top_genres JSONB NOT NULL DEFAULT '[]'::jsonb,
  listening_aura JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_minutes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_music_reports_user_period_unique UNIQUE (user_id, report_type, period_key)
);

CREATE INDEX IF NOT EXISTS user_music_reports_user_type_idx 
  ON public.user_music_reports (user_id, report_type, period_key);

ALTER TABLE public.user_music_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_music_reports_all" ON public.user_music_reports;
CREATE POLICY "user_music_reports_all" ON public.user_music_reports FOR ALL USING (true);

-- 5. Helpful Discovery and Recommendation Indexes
CREATE INDEX IF NOT EXISTS idx_songs_plays ON public.songs (plays DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_artists_followers ON public.artists (followers DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_artist_follows_artist_user ON public.artist_follows (artist_id, user_id);
