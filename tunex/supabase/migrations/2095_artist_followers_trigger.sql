CREATE OR REPLACE FUNCTION update_artist_followers_count()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE artists
    SET followers = GREATEST(COALESCE(followers, 0) + 1, 0)
    WHERE id = NEW.artist_id::UUID;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE artists
    SET followers = GREATEST(COALESCE(followers, 0) - 1, 0)
    WHERE id = OLD.artist_id::UUID;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_artist_followers ON artist_follows;

CREATE TRIGGER trigger_update_artist_followers
  AFTER INSERT OR DELETE ON artist_follows
  FOR EACH ROW
  EXECUTE FUNCTION update_artist_followers_count();

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON artist_follows TO authenticated;
GRANT EXECUTE ON FUNCTION update_artist_followers_count() TO anon, authenticated;
