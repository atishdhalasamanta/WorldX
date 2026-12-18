-- Add missing location_source and accuracy fields to login_locations
-- These fields are referenced in the code but were missing from the original table

ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS location_source TEXT CHECK (location_source IN ('browser', 'ip', 'unknown')) DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS accuracy DOUBLE PRECISION;

-- Add index for location_source for filtering
CREATE INDEX IF NOT EXISTS idx_login_locations_location_source ON public.login_locations(location_source);

COMMENT ON COLUMN public.login_locations.location_source IS 'Source of location data: browser (GPS), ip (IP-based), or unknown';
COMMENT ON COLUMN public.login_locations.accuracy IS 'Location accuracy in meters (for browser GPS), null for IP-based';
