-- Enhance login_activity table for premium World Dashboard features
-- This migration adds optimizations for performance, security, and new features

-- Add missing columns for enhanced tracking
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS screen_width INTEGER;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS screen_height INTEGER;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS country_code TEXT;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS location_source TEXT CHECK (location_source IN ('browser', 'ip', 'unknown'));
-- Add column for VPN/proxy detection
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS is_vpn BOOLEAN DEFAULT false;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS is_proxy BOOLEAN DEFAULT false;
-- Add column for session termination
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS terminated_by UUID;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS terminated_at TIMESTAMPTZ;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS termination_reason TEXT;
-- Add column for suspicious activity flag
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS is_suspicious BOOLEAN DEFAULT false;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS suspicious_reason TEXT;
-- Add index for new columns
CREATE INDEX IF NOT EXISTS idx_login_activity_language ON login_activity(language);
CREATE INDEX IF NOT EXISTS idx_login_activity_screen_resolution ON login_activity(screen_width, screen_height);
CREATE INDEX IF NOT EXISTS idx_login_activity_country_code ON login_activity(country_code);
CREATE INDEX IF NOT EXISTS idx_login_activity_location_source ON login_activity(location_source);
CREATE INDEX IF NOT EXISTS idx_login_activity_is_vpn ON login_activity(is_vpn);
CREATE INDEX IF NOT EXISTS idx_login_activity_is_suspicious ON login_activity(is_suspicious);
CREATE INDEX IF NOT EXISTS idx_login_activity_terminated_by ON login_activity(terminated_by);
-- Composite indexes for common filter combinations
CREATE INDEX IF NOT EXISTS idx_login_activity_country_city ON login_activity(country, city);
CREATE INDEX IF NOT EXISTS idx_login_activity_browser_os ON login_activity(browser, operating_system);
CREATE INDEX IF NOT EXISTS idx_login_activity_device_online ON login_activity(device_type, is_online);
CREATE INDEX IF NOT EXISTS idx_login_activity_role_country ON login_activity(role, country);
-- Add foreign key constraint for terminated_by (references admin_accounts)
ALTER TABLE login_activity 
  ADD CONSTRAINT fk_login_activity_terminated_by 
  FOREIGN KEY (terminated_by) 
  REFERENCES admin_accounts(supabase_user_id) 
  ON DELETE SET NULL;
-- Ensure Realtime is enabled (skip if already enabled)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'login_activity'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE login_activity;
  END IF;
END $$;
-- Create function to detect impossible travel and flag suspicious activity
CREATE OR REPLACE FUNCTION detect_impossible_travel()
RETURNS TRIGGER AS $$
DECLARE
  distance_km FLOAT;
  time_diff_hours FLOAT;
  previous_login RECORD;
BEGIN
  -- Only check for INSERT or UPDATE of location
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND (NEW.latitude IS DISTINCT FROM OLD.latitude OR NEW.longitude IS DISTINCT FROM OLD.longitude)) THEN
    -- Find previous login for this user within last 24 hours
    SELECT * INTO previous_login
    FROM login_activity
    WHERE user_id = NEW.user_id
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND latitude IS NOT NULL
      AND longitude IS NOT NULL
      AND login_at > NOW() - INTERVAL '24 hours'
    ORDER BY login_at DESC
    LIMIT 1;

    IF previous_login IS NOT NULL AND NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      -- Calculate distance using Haversine formula
      distance_km := earth_distance(
        ll_to_earth(previous_login.latitude, previous_login.longitude),
        ll_to_earth(NEW.latitude, NEW.longitude)
      ) / 1000.0;

      -- Calculate time difference
      time_diff_hours := EXTRACT(EPOCH FROM (NEW.login_at - previous_login.login_at)) / 3600.0;

      -- Flag as suspicious if distance > 1000km and time < 2 hours (impossible travel)
      IF distance_km > 1000 AND time_diff_hours < 2 THEN
        NEW.is_suspicious := true;
        NEW.suspicious_reason := 'Impossible travel: ' || ROUND(distance_km) || 'km in ' || ROUND(time_diff_hours * 60) || ' minutes';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Create trigger for impossible travel detection
DROP TRIGGER IF EXISTS trigger_detect_impossible_travel ON login_activity;
CREATE TRIGGER trigger_detect_impossible_travel
  BEFORE INSERT OR UPDATE ON login_activity
  FOR EACH ROW
  EXECUTE FUNCTION detect_impossible_travel();
-- Create function to update online status based on last_seen
CREATE OR REPLACE FUNCTION update_online_status()
RETURNS void AS $$
BEGIN
  -- Mark users as offline if last_seen is more than 30 minutes ago
  UPDATE login_activity
  SET is_online = false,
      logout_at = COALESCE(logout_at, last_seen + INTERVAL '30 minutes'),
      session_duration = COALESCE(session_duration, EXTRACT(EPOCH FROM (COALESCE(last_seen, login_at) - login_at))::INTEGER)
  WHERE is_online = true
    AND (last_seen < NOW() - INTERVAL '30 minutes' OR last_seen IS NULL)
    AND login_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;
-- Create improved statistics view with additional metrics
DROP VIEW IF EXISTS login_statistics;
CREATE VIEW login_statistics AS
SELECT
  COUNT(DISTINCT user_id) as total_unique_users,
  COUNT(DISTINCT country) as total_countries,
  COUNT(DISTINCT country_code) as total_country_codes,
  COUNT(DISTINCT city) as total_cities,
  COUNT(*) FILTER (WHERE role = 'user') as total_user_logins,
  COUNT(*) FILTER (WHERE role = 'admin') as total_admin_logins,
  COUNT(*) FILTER (WHERE is_online = true) as current_online_users,
  COUNT(*) FILTER (WHERE is_online = true AND role = 'admin') as current_online_admins,
  COUNT(*) FILTER (WHERE is_online = false) as offline_users,
  COUNT(*) FILTER (WHERE device_type = 'desktop') as desktop_logins,
  COUNT(*) FILTER (WHERE device_type = 'mobile') as mobile_logins,
  COUNT(*) FILTER (WHERE device_type = 'tablet') as tablet_logins,
  COUNT(*) FILTER (WHERE DATE(login_at) = CURRENT_DATE) as today_logins,
  COUNT(*) FILTER (WHERE login_at >= DATE_TRUNC('week', CURRENT_DATE)) as this_week_logins,
  COUNT(*) FILTER (WHERE login_at >= DATE_TRUNC('month', CURRENT_DATE)) as this_month_logins,
  AVG(session_duration) FILTER (WHERE session_duration IS NOT NULL) as avg_session_duration_seconds,
  COUNT(*) FILTER (WHERE is_suspicious = true) as suspicious_logins,
  COUNT(*) FILTER (WHERE is_vpn = true) as vpn_logins,
  -- Most active country
  (SELECT country FROM login_activity WHERE country IS NOT NULL GROUP BY country ORDER BY COUNT(*) DESC LIMIT 1) as most_active_country,
  -- Most active city
  (SELECT city FROM login_activity WHERE city IS NOT NULL GROUP BY city ORDER BY COUNT(*) DESC LIMIT 1) as most_active_city,
  -- Peak concurrent users (approximate)
  (SELECT MAX(concurrent_count) FROM (
    SELECT COUNT(*) as concurrent_count
    FROM login_activity
    WHERE is_online = true
    GROUP BY DATE_TRUNC('hour', login_at)
  ) peak) as peak_concurrent_users
FROM login_activity;
-- Grant permissions on updated view
GRANT SELECT ON login_statistics TO authenticated;
GRANT SELECT ON login_statistics TO service_role;
-- Add comments for documentation
COMMENT ON COLUMN login_activity.language IS 'Browser language preference (e.g., en-US, en-GB)';
COMMENT ON COLUMN login_activity.screen_width IS 'Screen width in pixels';
COMMENT ON COLUMN login_activity.screen_height IS 'Screen height in pixels';
COMMENT ON COLUMN login_activity.is_vpn IS 'Whether the login appears to be from a VPN/proxy';
COMMENT ON COLUMN login_activity.is_proxy IS 'Whether the login appears to be from a proxy server';
COMMENT ON COLUMN login_activity.terminated_by IS 'Admin UUID who terminated the session (if applicable)';
COMMENT ON COLUMN login_activity.terminated_at IS 'Timestamp when session was terminated';
COMMENT ON COLUMN login_activity.termination_reason IS 'Reason for session termination';
COMMENT ON COLUMN login_activity.is_suspicious IS 'Whether the login was flagged as suspicious';
COMMENT ON COLUMN login_activity.suspicious_reason IS 'Reason why the login was flagged as suspicious';
-- Create function to safely terminate a user session
CREATE OR REPLACE FUNCTION terminate_user_session(
  session_id UUID,
  admin_id UUID,
  reason TEXT DEFAULT 'Terminated by admin'
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE login_activity
  SET is_online = false,
      logout_at = NOW(),
      terminated_by = admin_id,
      terminated_at = NOW(),
      termination_reason = reason,
      session_duration = EXTRACT(EPOCH FROM (NOW() - login_at))::INTEGER
  WHERE id = session_id
    AND is_online = true;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Grant execute permission on terminate function
GRANT EXECUTE ON FUNCTION terminate_user_session TO authenticated;
-- Create function to force logout all sessions for a user
CREATE OR REPLACE FUNCTION force_logout_user(
  target_user_id UUID,
  admin_id UUID,
  reason TEXT DEFAULT 'Force logout by admin'
)
RETURNS INTEGER AS $$
DECLARE
  terminated_count INTEGER;
BEGIN
  UPDATE login_activity
  SET is_online = false,
      logout_at = NOW(),
      terminated_by = admin_id,
      terminated_at = NOW(),
      termination_reason = reason,
      session_duration = EXTRACT(EPOCH FROM (NOW() - login_at))::INTEGER
  WHERE user_id = target_user_id
    AND is_online = true;
  
  GET DIAGNOSTICS terminated_count = ROW_COUNT;
  RETURN terminated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- Grant execute permission on force logout function
GRANT EXECUTE ON FUNCTION force_logout_user TO authenticated;
