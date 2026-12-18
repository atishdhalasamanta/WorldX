-- ============================================================================
-- TuneX — Login Events Table
-- ============================================================================
-- Lightweight historical login event log.
-- Complements login_locations (current state) and login_activity (detailed sessions).

CREATE TABLE IF NOT EXISTS public.login_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  country TEXT,
  country_code TEXT,
  region TEXT,
  city TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  timezone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_login_events_user_id ON public.login_events(user_id);
CREATE INDEX IF NOT EXISTS idx_login_events_role ON public.login_events(role);
CREATE INDEX IF NOT EXISTS idx_login_events_country_code ON public.login_events(country_code);
CREATE INDEX IF NOT EXISTS idx_login_events_created_at ON public.login_events(created_at DESC);

-- Row Level Security
ALTER TABLE public.login_events ENABLE ROW LEVEL SECURITY;

-- Admins can read all login events for the dashboard
CREATE POLICY "Admins can read all login events"
  ON public.login_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_accounts
      WHERE admin_accounts.supabase_user_id = auth.uid()
      AND admin_accounts.status = 'approved'
      AND admin_accounts.account_status = 'active'
    )
  );

-- Service role can insert/read (server-side operations)
CREATE POLICY "Service role can insert login events"
  ON public.login_events FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can read login events"
  ON public.login_events FOR SELECT
  TO service_role
  USING (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.login_events;

-- Comments
COMMENT ON TABLE public.login_events IS 'Historical login event log for the admin dashboard';
COMMENT ON COLUMN public.login_events.user_id IS 'Clerk user ID or admin supabase_user_id';
COMMENT ON COLUMN public.login_events.role IS 'Role: user or admin';
