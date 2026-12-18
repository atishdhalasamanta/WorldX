-- Add location_source field to track whether location came from browser or IP
ALTER TABLE login_activity 
ADD COLUMN IF NOT EXISTS location_source TEXT 
CHECK (location_source IN ('browser', 'ip', 'unknown'));
-- Update existing records to have 'ip' as the source (since they were IP-based)
UPDATE login_activity 
SET location_source = 'ip' 
WHERE location_source IS NULL;
-- Add comment
COMMENT ON COLUMN login_activity.location_source IS 'Source of location data: browser (GPS), ip (IP geolocation), or unknown';
