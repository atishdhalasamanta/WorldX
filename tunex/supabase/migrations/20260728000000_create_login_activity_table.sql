-- Create login_activity table for tracking user and admin login sessions
-- This table stores comprehensive login data including location, device info, and session details

CREATE TABLE IF NOT EXISTS login_activity (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  full_name TEXT,
  email TEXT NOT NULL,
  profile_image TEXT,
  ip_address TEXT,
  country TEXT,
  state TEXT,
  city TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  timezone TEXT,
  isp TEXT,
  browser TEXT,
  browser_version TEXT,
  operating_system TEXT,
  device_type TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet', 'unknown')),
  screen_resolution TEXT,
  login_method TEXT DEFAULT 'password' CHECK (login_method IN ('password', 'oauth', 'sso', 'magic_link', 'unknown')),
  login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  logout_at TIMESTAMPTZ,
  last_seen TIMESTAMPTZ,
  session_duration INTEGER, -- in seconds
  is_online BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_login_activity_user_id ON login_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_login_activity_role ON login_activity(role);
CREATE INDEX IF NOT EXISTS idx_login_activity_country ON login_activity(country);
CREATE INDEX IF NOT EXISTS idx_login_activity_city ON login_activity(city);
CREATE INDEX IF NOT EXISTS idx_login_activity_login_at ON login_activity(login_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_is_online ON login_activity(is_online);
CREATE INDEX IF NOT EXISTS idx_login_activity_email ON login_activity(email);
CREATE INDEX IF NOT EXISTS idx_login_activity_device_type ON login_activity(device_type);
CREATE INDEX IF NOT EXISTS idx_login_activity_created_at ON login_activity(created_at DESC);
-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_login_activity_role_online ON login_activity(role, is_online);
CREATE INDEX IF NOT EXISTS idx_login_activity_country_login ON login_activity(country, login_at DESC);
-- Enable Row Level Security
ALTER TABLE login_activity ENABLE ROW LEVEL SECURITY;
-- RLS Policies
-- Allow admins to read all login activity
CREATE POLICY "Allow admins to read all login activity"
  ON login_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_accounts
      WHERE admin_accounts.id = auth.uid()
      AND admin_accounts.status = 'approved'
      AND admin_accounts.account_status = 'active'
    )
  );
-- Allow service role to insert login activity (for server-side tracking)
CREATE POLICY "Allow service role to insert login activity"
  ON login_activity FOR INSERT
  TO service_role
  WITH CHECK (true);
-- Allow service role to update login activity (for logout tracking)
CREATE POLICY "Allow service role to update login activity"
  ON login_activity FOR UPDATE
  TO service_role
  WITH CHECK (true);
-- Allow service role to read all login activity
CREATE POLICY "Allow service role to read all login activity"
  ON login_activity FOR SELECT
  TO service_role
  USING (true);
-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_login_activity_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Trigger to automatically update updated_at
CREATE TRIGGER trigger_update_login_activity_updated_at
  BEFORE UPDATE ON login_activity
  FOR EACH ROW
  EXECUTE FUNCTION update_login_activity_updated_at();
-- Function to automatically mark users as offline after inactivity
CREATE OR REPLACE FUNCTION mark_inactive_sessions_offline()
RETURNS void AS $$
BEGIN
  UPDATE login_activity
  SET is_online = false,
    logout_at = COALESCE(logout_at, last_seen + INTERVAL '30 minutes'),
    session_duration = COALESCE(session_duration, EXTRACT(EPOCH FROM (COALESCE(last_seen, login_at) - login_at))::INTEGER)
  WHERE is_online = true
    AND (last_seen < NOW() - INTERVAL '30 minutes' OR last_seen IS NULL)
    AND login_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;
-- Enable Realtime for login_activity
ALTER PUBLICATION supabase_realtime ADD TABLE login_activity;
-- Create a view for active sessions
CREATE OR REPLACE VIEW active_sessions AS
SELECT
  id,
  user_id,
  role,
  full_name,
  email,
  profile_image,
  country,
  city,
  browser,
  operating_system,
  device_type,
  login_at,
  last_seen,
  session_duration,
  is_online
FROM login_activity
WHERE is_online = true;
-- Grant permissions on view
GRANT SELECT ON active_sessions TO authenticated;
GRANT SELECT ON active_sessions TO service_role;
-- Create a view for login statistics
CREATE OR REPLACE VIEW login_statistics AS
SELECT
  COUNT(DISTINCT user_id) as total_unique_users,
  COUNT(DISTINCT country) as total_countries,
  COUNT(*) FILTER (WHERE role = 'user') as total_user_logins,
  COUNT(*) FILTER (WHERE role = 'admin') as total_admin_logins,
  COUNT(*) FILTER (WHERE is_online = true) as current_online_users,
  COUNT(*) FILTER (WHERE is_online = false) as offline_users,
  COUNT(*) FILTER (WHERE device_type = 'desktop') as desktop_logins,
  COUNT(*) FILTER (WHERE device_type = 'mobile') as mobile_logins,
  COUNT(*) FILTER (WHERE device_type = 'tablet') as tablet_logins,
  COUNT(*) FILTER (WHERE DATE(login_at) = CURRENT_DATE) as today_logins,
  COUNT(*) FILTER (WHERE login_at >= DATE_TRUNC('week', CURRENT_DATE)) as this_week_logins,
  COUNT(*) FILTER (WHERE login_at >= DATE_TRUNC('month', CURRENT_DATE)) as this_month_logins,
  AVG(session_duration) FILTER (WHERE session_duration IS NOT NULL) as avg_session_duration_seconds
FROM login_activity;
-- Grant permissions on statistics view
GRANT SELECT ON login_statistics TO authenticated;
GRANT SELECT ON login_statistics TO service_role;
-- Add comments for documentation
COMMENT ON TABLE login_activity IS 'Tracks all user and admin login sessions with location, device, and session information';
COMMENT ON COLUMN login_activity.id IS 'Unique identifier for the login session';
COMMENT ON COLUMN login_activity.user_id IS 'Reference to the user/admin UUID';
COMMENT ON COLUMN login_activity.role IS 'Role of the user: user or admin';
COMMENT ON COLUMN login_activity.ip_address IS 'IP address of the login (server-side detected)';
COMMENT ON COLUMN login_activity.latitude IS 'Latitude of login location';
COMMENT ON COLUMN login_activity.longitude IS 'Longitude of login location';
COMMENT ON COLUMN login_activity.session_duration IS 'Duration of session in seconds';
COMMENT ON COLUMN login_activity.is_online IS 'Whether the user is currently online';
