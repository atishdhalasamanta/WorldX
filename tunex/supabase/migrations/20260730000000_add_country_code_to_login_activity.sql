-- Add country_code and location_source fields to login_activity table
-- country_code stores the ISO country code (e.g., "US", "IN", "GB") for better data consistency
-- location_source indicates whether location data came from browser geolocation or IP-based lookup

ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS country_code TEXT;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS location_source TEXT CHECK (location_source IN ('browser', 'ip', 'unknown'));
-- Add index for country_code for better query performance
CREATE INDEX IF NOT EXISTS idx_login_activity_country_code ON login_activity(country_code);
-- Add comments for documentation
COMMENT ON COLUMN login_activity.country_code IS 'ISO country code (e.g., US, IN, GB) for the login location';
COMMENT ON COLUMN login_activity.location_source IS 'Source of location data: browser (GPS), ip (IP geolocation), or unknown';
