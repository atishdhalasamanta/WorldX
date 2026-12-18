-- ============================================================================
-- TuneX Admin Music Profile — Preferences, Favorite Artists, Favorite Songs
-- ============================================================================
-- Adds music-focused fields to admin_profiles and creates normalized tables
-- for admin favorite artists/songs.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend admin_profiles with music fields
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_profiles
  ADD COLUMN IF NOT EXISTS favorite_genres text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS music_profile_visibility text NOT NULL DEFAULT 'public'
    CHECK (music_profile_visibility IN ('public', 'private'));

-- ----------------------------------------------------------------------------
-- 2. Admin favorite artists
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_favorite_artists (
  admin_id uuid NOT NULL REFERENCES public.admin_accounts(id) ON DELETE CASCADE,
  artist_id uuid NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (admin_id, artist_id)
);

CREATE INDEX IF NOT EXISTS admin_favorite_artists_admin_id_idx
  ON public.admin_favorite_artists(admin_id);
CREATE INDEX IF NOT EXISTS admin_favorite_artists_artist_id_idx
  ON public.admin_favorite_artists(artist_id);
CREATE INDEX IF NOT EXISTS admin_favorite_artists_created_at_idx
  ON public.admin_favorite_artists(created_at DESC);

ALTER TABLE public.admin_favorite_artists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_favorite_artists_select_own" ON public.admin_favorite_artists;
CREATE POLICY "admin_favorite_artists_select_own"
  ON public.admin_favorite_artists FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_artists_insert_own" ON public.admin_favorite_artists;
CREATE POLICY "admin_favorite_artists_insert_own"
  ON public.admin_favorite_artists FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_artists_delete_own" ON public.admin_favorite_artists;
CREATE POLICY "admin_favorite_artists_delete_own"
  ON public.admin_favorite_artists FOR DELETE
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_artists_service_role_all" ON public.admin_favorite_artists;
CREATE POLICY "admin_favorite_artists_service_role_all"
  ON public.admin_favorite_artists FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 3. Admin favorite songs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_favorite_songs (
  admin_id uuid NOT NULL REFERENCES public.admin_accounts(id) ON DELETE CASCADE,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (admin_id, song_id)
);

CREATE INDEX IF NOT EXISTS admin_favorite_songs_admin_id_idx
  ON public.admin_favorite_songs(admin_id);
CREATE INDEX IF NOT EXISTS admin_favorite_songs_song_id_idx
  ON public.admin_favorite_songs(song_id);
CREATE INDEX IF NOT EXISTS admin_favorite_songs_created_at_idx
  ON public.admin_favorite_songs(created_at DESC);

ALTER TABLE public.admin_favorite_songs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_favorite_songs_select_own" ON public.admin_favorite_songs;
CREATE POLICY "admin_favorite_songs_select_own"
  ON public.admin_favorite_songs FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_songs_insert_own" ON public.admin_favorite_songs;
CREATE POLICY "admin_favorite_songs_insert_own"
  ON public.admin_favorite_songs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_songs_delete_own" ON public.admin_favorite_songs;
CREATE POLICY "admin_favorite_songs_delete_own"
  ON public.admin_favorite_songs FOR DELETE
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admin_favorite_songs_service_role_all" ON public.admin_favorite_songs;
CREATE POLICY "admin_favorite_songs_service_role_all"
  ON public.admin_favorite_songs FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 4. Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS admin_favorite_artists_touch_updated_at ON public.admin_favorite_artists;
CREATE TRIGGER admin_favorite_artists_touch_updated_at
  BEFORE UPDATE ON public.admin_favorite_artists
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS admin_favorite_songs_touch_updated_at ON public.admin_favorite_songs;
CREATE TRIGGER admin_favorite_songs_touch_updated_at
  BEFORE UPDATE ON public.admin_favorite_songs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Realtime
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'admin_favorite_artists'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_favorite_artists;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'admin_favorite_songs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_favorite_songs;
  END IF;
END $$;
