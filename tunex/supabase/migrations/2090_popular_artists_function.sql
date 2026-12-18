-- ============================================================================
-- TuneX — Popular Artists Database Function
-- ============================================================================
-- Computes platform-wide artist popularity from real engagement data
-- (plays, likes, favorites, follows, active songs).
-- ============================================================================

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
      s.artist_id,
      COUNT(*) AS song_count,
      COALESCE(SUM(s.plays), 0) AS total_plays
    FROM public.songs s
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  like_stats AS (
    SELECT
      s.artist_id,
      COUNT(*) AS total_likes
    FROM public.likes l
    JOIN public.songs s ON s.id = l.song_id
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  favorite_stats AS (
    SELECT
      s.artist_id,
      COUNT(*) AS total_favorites
    FROM public.favorites f
    JOIN public.songs s ON s.id = f.song_id
    WHERE s.published = true
      AND s.deleted_at IS NULL
    GROUP BY s.artist_id
  ),
  follow_stats AS (
    SELECT
      af.artist_id,
      COUNT(*) AS total_follows
    FROM public.artist_follows af
    GROUP BY af.artist_id
  ),
  history_stats AS (
    SELECT
      s.artist_id,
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to authenticated and anon roles
GRANT EXECUTE ON FUNCTION public.get_popular_artists TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_popular_artists TO anon;
