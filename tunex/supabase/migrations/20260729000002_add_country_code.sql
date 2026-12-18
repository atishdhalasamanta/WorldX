-- Add country_code field to login_activity table for better location tracking
ALTER TABLE login_activity 
ADD COLUMN IF NOT EXISTS country_code TEXT;
-- Add comment
COMMENT ON COLUMN login_activity.country_code IS 'ISO 3166-1 alpha-2 country code (e.g., US, GB, IN)';
-- Create index for faster filtering by country code
CREATE INDEX IF NOT EXISTS idx_login_activity_country_code ON login_activity(country_code);
