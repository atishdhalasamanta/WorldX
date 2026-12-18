-- ============================================================================
-- TuneX / WorldX — Enhance login_locations schema for the Global Login
-- Intelligence Dashboard.
-- ============================================================================
-- Adds columns that are required by the new analytics features but are still
-- missing from the table.  All additions use IF NOT EXISTS so this migration
-- is idempotent.

-- ---------------------------------------------------------------------------
-- Extra identity / metadata columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS email            text,
  ADD COLUMN IF NOT EXISTS full_name        text,
  ADD COLUMN IF NOT EXISTS user_agent       text,
  ADD COLUMN IF NOT EXISTS location_accuracy double precision,
  ADD COLUMN IF NOT EXISTS session_id       text,
  ADD COLUMN IF NOT EXISTS login_method     text DEFAULT 'password' CHECK (login_method IN ('password','oauth','sso','magic_link','unknown'));

-- login_at: distinct from last_login_at so we always preserve the FIRST login
-- timestamp of the current session / record.
ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS login_at timestamptz;

-- Backfill login_at from last_login_at where missing
UPDATE public.login_locations
   SET login_at = last_login_at
 WHERE login_at IS NULL;

-- ---------------------------------------------------------------------------
-- Indexes for the new columns and common query patterns
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_login_locations_email
  ON public.login_locations(email);

CREATE INDEX IF NOT EXISTS idx_login_locations_full_name
  ON public.login_locations(full_name);

CREATE INDEX IF NOT EXISTS idx_login_locations_city
  ON public.login_locations(city);

CREATE INDEX IF NOT EXISTS idx_login_locations_login_at
  ON public.login_locations(login_at DESC);

CREATE INDEX IF NOT EXISTS idx_login_locations_login_method
  ON public.login_locations(login_method);

-- Composite index for common dashboard queries
CREATE INDEX IF NOT EXISTS idx_login_locations_role_last_login
  ON public.login_locations(role, last_login_at DESC);

-- ---------------------------------------------------------------------------
-- Enable Realtime on login_locations so the dashboard can subscribe to
-- postgres_changes without polling.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND tablename = 'login_locations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.login_locations;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
COMMENT ON COLUMN public.login_locations.email           IS 'Email address of the user/admin at login time';
COMMENT ON COLUMN public.login_locations.full_name       IS 'Display name of the user/admin at login time';
COMMENT ON COLUMN public.login_locations.user_agent      IS 'Raw user-agent string from the browser';
COMMENT ON COLUMN public.login_locations.location_accuracy IS 'Browser geolocation accuracy in meters, null when unavailable';
COMMENT ON COLUMN public.login_locations.session_id      IS 'Opaque session identifier for correlation';
COMMENT ON COLUMN public.login_locations.login_method    IS 'How the user authenticated: password, oauth, sso, magic_link, unknown';
COMMENT ON COLUMN public.login_locations.login_at        IS 'Timestamp of the first login for this record';
