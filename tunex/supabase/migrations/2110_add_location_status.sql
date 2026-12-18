-- Add location_status to login_locations for permission tracking
ALTER TABLE public.login_locations
  ADD COLUMN IF NOT EXISTS location_status TEXT 
    CHECK (location_status IN ('granted', 'denied', 'unavailable', 'pending'))
    DEFAULT 'pending';

COMMENT ON COLUMN public.login_locations.location_status IS 'Browser geolocation permission status: granted, denied, unavailable, pending';

CREATE INDEX IF NOT EXISTS idx_login_locations_location_status ON public.login_locations(location_status);
