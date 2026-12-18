-- ============================================================================
-- TuneX — Login Locations: spec columns + heartbeat integration
-- ============================================================================
-- Adds last_seen_at and login_count to login_locations, and exposes a
-- helper RPC to update last_seen_at from the heartbeat without requiring
-- direct service-role writes from the client.

ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS login_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_login_locations_last_seen_at
  ON public.login_locations(last_seen_at DESC);

-- Heartbeat RPC: updates last_seen_at (and keeps is_online=true) for the
-- caller's record. RLS still scopes this to admins only.
CREATE OR REPLACE FUNCTION public.touch_login_location_last_seen(p_role TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.login_locations
     SET last_seen_at = NOW(),
         is_online    = TRUE
   WHERE user_id = auth.uid()
     AND role     = p_role;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_login_location_last_seen(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_login_location_last_seen(TEXT) TO authenticated;

-- Increment login_count atomically; service role / server-side only.
CREATE OR REPLACE FUNCTION public.increment_login_location_count(
  p_user_id TEXT,
  p_role    TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.login_locations
     SET login_count = login_count + 1,
         last_seen_at = NOW(),
         is_online    = TRUE
   WHERE user_id = p_user_id
     AND role     = p_role;

  IF NOT FOUND THEN
    INSERT INTO public.login_locations
      (user_id, role, login_count, last_seen_at, is_online)
    VALUES
      (p_user_id, p_role, 1, NOW(), TRUE)
    ON CONFLICT (user_id, role) DO UPDATE
      SET login_count   = login_locations.login_count + 1,
          last_seen_at  = NOW(),
          is_online     = TRUE;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_login_location_count(TEXT, TEXT) FROM PUBLIC;

COMMENT ON COLUMN public.login_locations.last_seen_at IS 'Last heartbeat/active timestamp';
COMMENT ON COLUMN public.login_locations.login_count IS 'Total login events recorded for this user/admin';