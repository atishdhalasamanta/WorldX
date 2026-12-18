-- ============================================================================
-- TuneX — Fix Security Definer and Lint Errors
-- ============================================================================
-- Fixes runtime SQL errors and security issues identified by supabase db lint:
--   - terminate_user_session: ambiguous session_id column reference
--   - force_logout_user: text = uuid type mismatch on login_activity.user_id
--   - upsert_clerk_profile: references non-existent is_premium column on admin
--   - generate_jam_code: missing RETURN after loop
--   - get_popular_artists: uuid = text type mismatch in CTE joins
--   - parse_user_agent: incorrect IMMUTABLE volatility class
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Fix terminate_user_session: ambiguous session_id column reference
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.terminate_user_session(UUID, UUID, TEXT);
CREATE OR REPLACE FUNCTION public.terminate_user_session(
  p_session_id UUID,
  p_admin_id UUID,
  p_reason TEXT DEFAULT 'Terminated by admin'
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE login_activity
  SET is_online = false,
      logout_at = NOW(),
      terminated_by = p_admin_id,
      terminated_at = NOW(),
      termination_reason = p_reason,
      session_duration = EXTRACT(EPOCH FROM (NOW() - login_at))::INTEGER
  WHERE id = p_session_id
    AND is_online = true;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

GRANT EXECUTE ON FUNCTION public.terminate_user_session TO authenticated;
REVOKE EXECUTE ON FUNCTION public.terminate_user_session FROM PUBLIC;

-- ----------------------------------------------------------------------------
-- 2. Fix force_logout_user: text = uuid type mismatch
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.force_logout_user(UUID, UUID, TEXT);
CREATE OR REPLACE FUNCTION public.force_logout_user(
  p_target_user_id UUID,
  p_admin_id UUID,
  p_reason TEXT DEFAULT 'Force logout by admin'
)
RETURNS INTEGER AS $$
DECLARE
  v_terminated_count INTEGER;
BEGIN
  UPDATE login_activity
  SET is_online = false,
      logout_at = NOW(),
      terminated_by = p_admin_id,
      terminated_at = NOW(),
      termination_reason = p_reason,
      session_duration = EXTRACT(EPOCH FROM (NOW() - login_at))::INTEGER
  WHERE user_id = p_target_user_id::text
    AND is_online = true;

  GET DIAGNOSTICS v_terminated_count = ROW_COUNT;
  RETURN v_terminated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

GRANT EXECUTE ON FUNCTION public.force_logout_user TO authenticated;
REVOKE EXECUTE ON FUNCTION public.force_logout_user FROM PUBLIC;

-- ----------------------------------------------------------------------------
-- 3. Fix upsert_clerk_profile: remove non-existent is_premium column
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.upsert_clerk_profile(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.upsert_clerk_profile(
  p_clerk_id      text,
  p_email         text,
  p_full_name     text,
  p_username      text,
  p_avatar_url    text,
  p_image_url     text default null
)
RETURNS TABLE (id uuid, out_clerk_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_avatar text := coalesce(p_avatar_url, p_image_url, null);
BEGIN
  INSERT INTO public.admin (
    clerk_id,
    clerk_user_id,
    email,
    full_name,
    username,
    avatar_url,
    image_url,
    role,
    approval_status,
    is_online,
    last_seen,
    created_at,
    updated_at
  ) VALUES (
    p_clerk_id,
    p_clerk_id,
    lower(p_email),
    p_full_name,
    p_username,
    v_avatar,
    v_avatar,
    'user',
    'none',
    false,
    now(),
    now(),
    now()
  )
  ON CONFLICT (clerk_id) DO UPDATE
    SET email        = excluded.email,
        full_name    = excluded.full_name,
        username     = excluded.username,
        avatar_url   = excluded.avatar_url,
        image_url    = excluded.image_url,
        updated_at   = now();

  RETURN QUERY
  SELECT admin.id, admin.clerk_id FROM public.admin WHERE admin.clerk_id = p_clerk_id;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_clerk_profile(text, text, text, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_clerk_profile(text, text, text, text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 4. Fix generate_jam_code: add explicit RETURN after loop
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.generate_jam_code();
CREATE OR REPLACE FUNCTION public.generate_jam_code()
RETURNS TEXT AS $$
DECLARE
  v_code TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_code := 'TXJ-' || upper(substr(md5(random()::text), 1, 4));
    SELECT EXISTS(SELECT 1 FROM public.jam_sessions WHERE join_code = v_code) INTO v_exists;
    IF NOT v_exists THEN
      RETURN v_code;
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public;

-- ----------------------------------------------------------------------------
-- 5. Fix get_popular_artists: cast artist_id to text in CTEs to avoid
--    uuid = text operator mismatch
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_popular_artists(INTEGER);
CREATE OR REPLACE FUNCTION public.get_popular_artists(p_limit integer DEFAULT 12)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  display_name text,
  photo_url text,
  bio text,
  country text,
  genres text[],
  followers integer,
  is_featured boolean,
  active_songs_count bigint,
  total_plays bigint,
  total_likes bigint,
  total_favorites bigint,
  total_follows bigint,
  popularity_score bigint
) AS $$
BEGIN
  RETURN QUERY
  WITH artist_base AS (
    SELECT
      a.id,
      a.name,
      a.slug,
      a.display_name,
      a.photo_url,
      a.bio,
      a.country,
      a.genres,
      a.followers,
      a.is_featured
    FROM public.artists a
    WHERE a.published = true
      AND a.is_active = true
      AND a.deleted_at IS NULL
  ),
  song_stats AS (
    SELECT
      s.artist_id::text AS artist_id,
      COUNT(*) AS song_count,
      COALESCE(SUM(s.plays), 0) AS total_plays
    FROM public.songs s
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  like_stats AS (
    SELECT
      s.artist_id::text AS artist_id,
      COUNT(*) AS total_likes
    FROM public.likes l
    JOIN public.songs s ON s.id = l.song_id
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  favorite_stats AS (
    SELECT
      s.artist_id::text AS artist_id,
      COUNT(*) AS total_favorites
    FROM public.favorites f
    JOIN public.songs s ON s.id = f.song_id
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  follow_stats AS (
    SELECT
      af.artist_id::text AS artist_id,
      COUNT(*) AS total_follows
    FROM public.artist_follows af
    GROUP BY af.artist_id
  ),
  history_stats AS (
    SELECT
      s.artist_id::text AS artist_id,
      COUNT(*) AS total_history_plays
    FROM public.history h
    JOIN public.songs s ON s.id = h.song_id
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  )
  SELECT
    ab.id,
    ab.name,
    ab.slug,
    ab.display_name,
    ab.photo_url,
    ab.bio,
    ab.country,
    ab.genres,
    ab.followers,
    ab.is_featured,
    COALESCE(ss.song_count, 0) AS active_songs_count,
    COALESCE(ss.total_plays, 0) AS total_plays,
    COALESCE(ls.total_likes, 0) AS total_likes,
    COALESCE(fs.total_favorites, 0) AS total_favorites,
    COALESCE(fos.total_follows, 0) AS total_follows,
    (
      COALESCE(ss.total_plays, 0) * 2
      + COALESCE(ls.total_likes, 0) * 3
      + COALESCE(fs.total_favorites, 0) * 3
      + COALESCE(fos.total_follows, 0) * 5
      + COALESCE(hs.total_history_plays, 0) * 1
      + COALESCE(ss.song_count, 0) * 2
    ) AS popularity_score
  FROM artist_base ab
  LEFT JOIN song_stats ss ON ss.artist_id = ab.id::text
  LEFT JOIN like_stats ls ON ls.artist_id = ab.id::text
  LEFT JOIN favorite_stats fs ON fs.artist_id = ab.id::text
  LEFT JOIN follow_stats fos ON fos.artist_id = ab.id::text
  LEFT JOIN history_stats hs ON hs.artist_id = ab.id::text
  ORDER BY popularity_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_popular_artists TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_popular_artists FROM anon;

-- ----------------------------------------------------------------------------
-- 6. Fix parse_user_agent: change IMMUTABLE to STABLE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.parse_user_agent(p_user_agent text)
RETURNS jsonb AS $$
DECLARE
  v_result jsonb := '{}'::jsonb;
BEGIN
  IF p_user_agent ILIKE '%Mobile%' OR p_user_agent ILIKE '%Android%' OR p_user_agent ILIKE '%iPhone%' THEN
    v_result := v_result || jsonb_build_object('device', 'mobile');
  ELSIF p_user_agent ILIKE '%Tablet%' OR p_user_agent ILIKE '%iPad%' THEN
    v_result := v_result || jsonb_build_object('device', 'tablet');
  ELSE
    v_result := v_result || jsonb_build_object('device', 'desktop');
  END IF;

  IF p_user_agent ILIKE '%Chrome%' THEN
    v_result := v_result || jsonb_build_object('browser', 'chrome');
  ELSIF p_user_agent ILIKE '%Firefox%' THEN
    v_result := v_result || jsonb_build_object('browser', 'firefox');
  ELSIF p_user_agent ILIKE '%Safari%' AND p_user_agent NOT ILIKE '%Chrome%' THEN
    v_result := v_result || jsonb_build_object('browser', 'safari');
  ELSIF p_user_agent ILIKE '%Edge%' THEN
    v_result := v_result || jsonb_build_object('browser', 'edge');
  ELSE
    v_result := v_result || jsonb_build_object('browser', 'other');
  END IF;

  IF p_user_agent ILIKE '%Windows%' THEN
    v_result := v_result || jsonb_build_object('os', 'windows');
  ELSIF p_user_agent ILIKE '%Mac%' THEN
    v_result := v_result || jsonb_build_object('os', 'macos');
  ELSIF p_user_agent ILIKE '%Linux%' THEN
    v_result := v_result || jsonb_build_object('os', 'linux');
  ELSIF p_user_agent ILIKE '%Android%' THEN
    v_result := v_result || jsonb_build_object('os', 'android');
  ELSIF p_user_agent ILIKE '%iOS%' THEN
    v_result := v_result || jsonb_build_object('os', 'ios');
  ELSE
    v_result := v_result || jsonb_build_object('os', 'other');
  END IF;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql STABLE;
