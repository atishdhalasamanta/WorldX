-- ============================================================================
-- TuneX — Login Locations: Add device tracking columns
-- ============================================================================
-- Adds device_type, browser, operating_system to login_locations for
-- device-type filtering in the World admin dashboard.
-- Also enables realtime on login_events if not already present.

ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS device_type TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet', 'unknown')) DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS browser TEXT,
  ADD COLUMN IF NOT EXISTS operating_system TEXT;

CREATE INDEX IF NOT EXISTS idx_login_locations_device_type
  ON public.login_locations(device_type);

-- Enable Realtime on login_events (idempotent — use DO block to avoid duplicate errors)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'login_events'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.login_events;
    END IF;
END $$;

COMMENT ON COLUMN public.login_locations.device_type IS 'Device type: desktop, mobile, tablet, unknown';
COMMENT ON COLUMN public.login_locations.browser IS 'Browser name from user agent';
COMMENT ON COLUMN public.login_locations.operating_system IS 'Operating system from user agent';
