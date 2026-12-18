-- ============================================================================
-- TuneX — Clerk User Presence Tracking
-- ============================================================================
-- This migration creates a dedicated table for tracking currently logged-in
-- Clerk users. This is separate from login_activity which tracks admin sessions.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Create user_presence table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_presence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT NOT NULL UNIQUE,
  is_online BOOLEAN NOT NULL DEFAULT false,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  logged_in_at TIMESTAMPTZ,
  logged_out_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Create indexes for performance
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_user_presence_online ON public.user_presence(is_online);
CREATE INDEX IF NOT EXISTS idx_user_presence_clerk_user_id ON public.user_presence(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_user_presence_last_seen ON public.user_presence(last_seen_at DESC);

-- ----------------------------------------------------------------------------
-- Enable Row Level Security
-- ----------------------------------------------------------------------------
ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------

-- Allow authenticated users to read their own presence
CREATE POLICY "Users can read own presence"
  ON public.user_presence FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() ->> 'sub') = clerk_user_id
  );

-- Allow service role to do everything (needed for webhook and server operations)
CREATE POLICY "Service role full access"
  ON public.user_presence FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow approved admins to read all presence (for Admin Dashboard)
CREATE POLICY "Admins can read all presence"
  ON public.user_presence FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin
      WHERE public.admin.supabase_user_id = auth.uid()
      AND public.admin.role = 'admin'
      AND public.admin.approval_status = 'approved'
    )
  );

-- ----------------------------------------------------------------------------
-- Enable Realtime for user_presence
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_presence;

-- ----------------------------------------------------------------------------
-- Function to automatically update updated_at timestamp
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_user_presence_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- Trigger to automatically update updated_at
-- ----------------------------------------------------------------------------
CREATE TRIGGER trigger_update_user_presence_updated_at
  BEFORE UPDATE ON public.user_presence
  FOR EACH ROW
  EXECUTE FUNCTION update_user_presence_updated_at();

-- ----------------------------------------------------------------------------
-- Function to mark stale sessions offline
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION mark_stale_user_presence_offline()
RETURNS void AS $$
BEGIN
  UPDATE public.user_presence
  SET 
    is_online = false,
    logged_out_at = COALESCE(logged_out_at, now()),
    updated_at = now()
  WHERE is_online = true
    AND last_seen_at < now() - interval '2 minutes';
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- Add comments for documentation
-- ----------------------------------------------------------------------------
COMMENT ON TABLE public.user_presence IS 'Tracks currently logged-in Clerk users for real-time active user count';
COMMENT ON COLUMN public.user_presence.id IS 'Unique identifier for the presence record';
COMMENT ON COLUMN public.user_presence.clerk_user_id IS 'Clerk user ID (unique constraint prevents duplicate sessions)';
COMMENT ON COLUMN public.user_presence.is_online IS 'Whether the user is currently online';
COMMENT ON COLUMN public.user_presence.last_seen_at IS 'Last timestamp the user was active (heartbeat)';
COMMENT ON COLUMN public.user_presence.logged_in_at IS 'When the user logged in';
COMMENT ON COLUMN public.user_presence.logged_out_at IS 'When the user logged out (or marked offline by cleanup)';
