-- Create login_activity table for tracking user and admin login sessions
CREATE TABLE IF NOT EXISTS public.login_activity (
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
  session_duration INTEGER,
  is_online BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_activity_user_id ON public.login_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_login_activity_role ON public.login_activity(role);
CREATE INDEX IF NOT EXISTS idx_login_activity_country ON public.login_activity(country);
CREATE INDEX IF NOT EXISTS idx_login_activity_city ON public.login_activity(city);
CREATE INDEX IF NOT EXISTS idx_login_activity_login_at ON public.login_activity(login_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_is_online ON public.login_activity(is_online);
CREATE INDEX IF NOT EXISTS idx_login_activity_email ON public.login_activity(email);
CREATE INDEX IF NOT EXISTS idx_login_activity_device_type ON public.login_activity(device_type);
CREATE INDEX IF NOT EXISTS idx_login_activity_created_at ON public.login_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_role_online ON public.login_activity(role, is_online);
CREATE INDEX IF NOT EXISTS idx_login_activity_country_login ON public.login_activity(country, login_at DESC);

ALTER TABLE public.login_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow admins to read all login activity"
  ON public.login_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_accounts
      WHERE admin_accounts.id = auth.uid()
      AND admin_accounts.status = 'approved'
      AND admin_accounts.account_status = 'active'
    )
  );

CREATE POLICY "Allow service role to insert login activity"
  ON public.login_activity FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Allow service role to update login activity"
  ON public.login_activity FOR UPDATE
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Allow service role to read all login activity"
  ON public.login_activity FOR SELECT
  TO service_role
  USING (true);

CREATE OR REPLACE FUNCTION public.update_login_activity_updated_at()
RETURNS TRIGGER AS 
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
 LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_login_activity_updated_at ON public.login_activity;
CREATE TRIGGER trigger_update_login_activity_updated_at
  BEFORE UPDATE ON public.login_activity
  FOR EACH ROW
  EXECUTE FUNCTION public.update_login_activity_updated_at();

ALTER PUBLICATION supabase_realtime ADD TABLE public.login_activity;