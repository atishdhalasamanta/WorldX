-- ============================================================================
-- TuneX — Next-Generation Music Ecosystem Migration
-- Migration: 3208_tunex_next_gen_ecosystem.sql
-- ============================================================================
-- Non-destructive, idempotent migration designed to synchronize and extend
-- the live Supabase database without altering or deleting any existing
-- music, artists, albums, playlists, or user accounts.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Existing Core Tables Safely
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS country_code text,
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS public_profile boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_activity boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_online_status boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS analytics_opt_out boolean NOT NULL DEFAULT false;

ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS word_sync_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS word_sync_source text,
  ADD COLUMN IF NOT EXISTS is_downloadable boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS audio_bitrate integer,
  ADD COLUMN IF NOT EXISTS audio_format text;

ALTER TABLE public.playlists
  ADD COLUMN IF NOT EXISTS is_collaborative boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS collaboration_code text;

CREATE INDEX IF NOT EXISTS playlists_is_collaborative_idx
  ON public.playlists (is_collaborative) WHERE is_collaborative = true;

-- ----------------------------------------------------------------------------
-- 2. Listening Analytics & Sessions (Real Activity Only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.song_play_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  user_id text,
  session_id text NOT NULL DEFAULT 'default',
  event_type text NOT NULL CHECK (event_type IN ('play_start', 'progress_30s', 'progress_50', 'completed', 'skipped')),
  playback_duration_seconds integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS song_play_events_song_id_created_at_idx
  ON public.song_play_events (song_id, created_at DESC);
CREATE INDEX IF NOT EXISTS song_play_events_user_id_created_at_idx
  ON public.song_play_events (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS song_play_events_event_type_idx
  ON public.song_play_events (event_type, created_at DESC);

ALTER TABLE public.song_play_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "song_play_events_select_own" ON public.song_play_events;
CREATE POLICY "song_play_events_select_own" ON public.song_play_events
  FOR SELECT USING (
    user_id IS NOT NULL AND user_id = (auth.jwt() ->> 'sub')
  );

DROP POLICY IF EXISTS "song_play_events_insert_own" ON public.song_play_events;
CREATE POLICY "song_play_events_insert_own" ON public.song_play_events
  FOR INSERT WITH CHECK (
    user_id IS NULL OR user_id = (auth.jwt() ->> 'sub')
  );

CREATE TABLE IF NOT EXISTS public.listening_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0,
  tracks_played integer NOT NULL DEFAULT 0,
  device_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS listening_sessions_user_idx
  ON public.listening_sessions (user_id, started_at DESC);

ALTER TABLE public.listening_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "listening_sessions_own" ON public.listening_sessions;
CREATE POLICY "listening_sessions_own" ON public.listening_sessions
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

-- ----------------------------------------------------------------------------
-- 3. User Preferences, Audio Settings, Appearance Settings & Wrapped Snapshots
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_music_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL UNIQUE,
  preferred_moods text[] NOT NULL DEFAULT '{}',
  preferred_genres text[] NOT NULL DEFAULT '{}',
  preferred_languages text[] NOT NULL DEFAULT '{}',
  analytics_opt_out boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_music_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_music_preferences_own" ON public.user_music_preferences;
CREATE POLICY "user_music_preferences_own" ON public.user_music_preferences
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

CREATE TABLE IF NOT EXISTS public.user_audio_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL UNIQUE,
  eq_enabled boolean NOT NULL DEFAULT true,
  eq_mode text NOT NULL DEFAULT '10-band' CHECK (eq_mode IN ('10-band', '20-band')),
  eq_bands jsonb NOT NULL DEFAULT '[0,0,0,0,0,0,0,0,0,0]'::jsonb,
  eq_bands_20 jsonb NOT NULL DEFAULT '[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]'::jsonb,
  preamp_db real NOT NULL DEFAULT 0,
  bass_boost_db real NOT NULL DEFAULT 0,
  treble_boost_db real NOT NULL DEFAULT 0,
  vocal_enhance_db real NOT NULL DEFAULT 0,
  spatial_3d_enabled boolean NOT NULL DEFAULT false,
  stereo_pan real NOT NULL DEFAULT 0,
  stereo_width real NOT NULL DEFAULT 1,
  volume_normalization boolean NOT NULL DEFAULT false,
  preferred_quality text NOT NULL DEFAULT 'auto',
  custom_profiles jsonb NOT NULL DEFAULT '[]'::jsonb,
  active_profile_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_audio_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_audio_settings_own" ON public.user_audio_settings;
CREATE POLICY "user_audio_settings_own" ON public.user_audio_settings
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

CREATE TABLE IF NOT EXISTS public.user_appearance_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL UNIQUE,
  accent_preset text NOT NULL DEFAULT 'cyber-indigo',
  player_theme text NOT NULL DEFAULT 'midnight-glass',
  mini_player_style text NOT NULL DEFAULT 'docked',
  lyrics_theme text NOT NULL DEFAULT 'karaoke-glow',
  layout_density text NOT NULL DEFAULT 'comfortable',
  dynamic_album_bg boolean NOT NULL DEFAULT true,
  animated_backgrounds boolean NOT NULL DEFAULT true,
  reduced_motion boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_appearance_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_appearance_settings_own" ON public.user_appearance_settings;
CREATE POLICY "user_appearance_settings_own" ON public.user_appearance_settings
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

CREATE TABLE IF NOT EXISTS public.music_wrapped_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  report_type text NOT NULL CHECK (report_type IN ('monthly', 'yearly')),
  period_key text NOT NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, report_type, period_key)
);

ALTER TABLE public.music_wrapped_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "music_wrapped_snapshots_own" ON public.music_wrapped_snapshots;
CREATE POLICY "music_wrapped_snapshots_own" ON public.music_wrapped_snapshots
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

CREATE TABLE IF NOT EXISTS public.recommendation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  source_surface text NOT NULL,
  score real NOT NULL DEFAULT 0,
  action text NOT NULL CHECK (action IN ('impression', 'play', 'like', 'skip', 'dismiss')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recommendation_events_user_idx
  ON public.recommendation_events (user_id, created_at DESC);

ALTER TABLE public.recommendation_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "recommendation_events_own" ON public.recommendation_events;
CREATE POLICY "recommendation_events_own" ON public.recommendation_events
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

-- ----------------------------------------------------------------------------
-- 4. Social Music Ecosystem (User Follows & Activity)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id text NOT NULL,
  following_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_follows_no_self CHECK (follower_id <> following_id),
  CONSTRAINT user_follows_unique UNIQUE (follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS user_follows_follower_idx ON public.user_follows (follower_id);
CREATE INDEX IF NOT EXISTS user_follows_following_idx ON public.user_follows (following_id);

ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_follows_select_public" ON public.user_follows;
CREATE POLICY "user_follows_select_public" ON public.user_follows
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "user_follows_manage_own" ON public.user_follows;
CREATE POLICY "user_follows_manage_own" ON public.user_follows
  FOR ALL USING (follower_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (follower_id = (auth.jwt() ->> 'sub'));

CREATE TABLE IF NOT EXISTS public.user_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('playing', 'liked', 'playlist_created', 'room_hosted', 'followed_user')),
  song_id uuid REFERENCES public.songs(id) ON DELETE SET NULL,
  target_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_activity_user_idx ON public.user_activity (user_id, created_at DESC);
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_activity_select_all" ON public.user_activity;
CREATE POLICY "user_activity_select_all" ON public.user_activity FOR SELECT USING (true);
DROP POLICY IF EXISTS "user_activity_insert_own" ON public.user_activity;
CREATE POLICY "user_activity_insert_own" ON public.user_activity
  FOR INSERT WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

-- ----------------------------------------------------------------------------
-- 5. Offline Authorized Downloads Metadata
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  download_type text NOT NULL DEFAULT 'audio' CHECK (download_type IN ('audio', 'video')),
  file_size bigint DEFAULT 0,
  quality text DEFAULT 'standard',
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('downloading', 'completed', 'removed', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, song_id, download_type)
);

CREATE INDEX IF NOT EXISTS user_downloads_user_idx ON public.user_downloads (user_id, created_at DESC);
ALTER TABLE public.user_downloads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_downloads_own" ON public.user_downloads;
CREATE POLICY "user_downloads_own" ON public.user_downloads
  FOR ALL USING (user_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (auth.jwt() ->> 'sub'));

-- ----------------------------------------------------------------------------
-- 6. Word-Synced Karaoke Lyrics (if 3207 not applied yet)
-- ----------------------------------------------------------------------------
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
  line_start_time_ms integer,
  line_end_time_ms integer,
  alignment_source text NOT NULL DEFAULT 'enhanced_lrc',
  confidence real NOT NULL DEFAULT 1.0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT song_lyrics_words_unique UNIQUE (song_id, language, line_index, word_index)
);

CREATE INDEX IF NOT EXISTS idx_song_lyrics_words_lookup
  ON public.song_lyrics_words (song_id, language, line_index, word_index);

ALTER TABLE public.song_lyrics_words ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "song_lyrics_words_select_public" ON public.song_lyrics_words;
CREATE POLICY "song_lyrics_words_select_public" ON public.song_lyrics_words FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- 7. Shared Listening Rooms (if 20261022000000 not applied yet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listening_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  host_id text NOT NULL,
  host_name text NOT NULL DEFAULT 'TuneX Host',
  host_avatar text,
  is_private boolean NOT NULL DEFAULT false,
  passcode text,
  invite_token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  join_code text NOT NULL UNIQUE DEFAULT ('TXP-' || upper(substr(md5(random()::text), 1, 4))),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'expired')),
  max_participants integer NOT NULL DEFAULT 20,
  current_song_id uuid REFERENCES public.songs(id) ON DELETE SET NULL,
  playback_position numeric NOT NULL DEFAULT 0,
  playback_state text NOT NULL DEFAULT 'paused' CHECK (playback_state IN ('playing', 'paused', 'buffering', 'ended')),
  playback_updated_at timestamptz NOT NULL DEFAULT now(),
  active_participants_count integer NOT NULL DEFAULT 1,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '12 hours'),
  settings jsonb NOT NULL DEFAULT '{"allow_guest_suggestions": true, "allow_voting": true, "auto_skip_threshold": 0.5}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.listening_room_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_name text NOT NULL DEFAULT 'Listener',
  user_avatar text,
  role text NOT NULL DEFAULT 'participant' CHECK (role IN ('host', 'co-host', 'dj', 'participant', 'listener')),
  is_active boolean NOT NULL DEFAULT true,
  is_muted boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.listening_room_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  song_id uuid NOT NULL REFERENCES public.songs(id) ON DELETE CASCADE,
  added_by text NOT NULL,
  added_by_name text NOT NULL DEFAULT 'Listener',
  position integer NOT NULL DEFAULT 0,
  votes_count integer NOT NULL DEFAULT 0,
  voted_user_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'playing', 'played', 'removed')),
  added_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.listening_room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.listening_rooms(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_name text NOT NULL DEFAULT 'Listener',
  user_avatar text,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'chat' CHECK (type IN ('chat', 'system', 'song_added', 'reaction')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.listening_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_room_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_room_messages ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 8. Admin Audit Logs (if 3204 not applied yet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id text,
  admin_email text,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_created_at_idx
  ON public.admin_audit_logs (created_at DESC);
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 9. High-Performance Discovery & Search Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS songs_genre_idx ON public.songs (genre) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_mood_idx ON public.songs (mood) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_language_idx ON public.songs (language) WHERE published = true;
CREATE INDEX IF NOT EXISTS songs_plays_idx ON public.songs (plays DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS artists_followers_idx ON public.artists (followers DESC) WHERE published = true;
