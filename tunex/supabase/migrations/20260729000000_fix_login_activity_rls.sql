-- Fix login_activity RLS policy and add missing fields

-- Fix RLS policy: use supabase_user_id instead of id
DROP POLICY IF EXISTS "Allow admins to read all login activity" ON login_activity;
CREATE POLICY "Allow admins to read all login activity"
  ON login_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_accounts
      WHERE admin_accounts.supabase_user_id = auth.uid()
      AND admin_accounts.status = 'approved'
      AND admin_accounts.account_status = 'active'
    )
  );
-- Add missing columns
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS screen_width INTEGER;
ALTER TABLE login_activity ADD COLUMN IF NOT EXISTS screen_height INTEGER;
-- Function to update last_seen on heartbeat
CREATE OR REPLACE FUNCTION update_last_seen()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_seen = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Trigger for updating last_seen (optional, we'll also do it via API)
-- DROP TRIGGER IF EXISTS trigger_update_last_seen ON login_activity;
-- CREATE TRIGGER trigger_update_last_seen
--   BEFORE UPDATE ON login_activity
--   FOR EACH ROW
--   EXECUTE FUNCTION update_last_seen();

-- Update updated_at trigger to also update last_seen when explicitly provided
CREATE OR REPLACE FUNCTION update_login_activity_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.last_seen IS DISTINCT FROM OLD.last_seen THEN
    NEW.last_seen = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- Recreate trigger
DROP TRIGGER IF EXISTS trigger_update_login_activity_updated_at ON login_activity;
CREATE TRIGGER trigger_update_login_activity_updated_at
  BEFORE UPDATE ON login_activity
  FOR EACH ROW
  EXECUTE FUNCTION update_login_activity_updated_at();
-- Add index for last_seen queries
CREATE INDEX IF NOT EXISTS idx_login_activity_last_seen ON login_activity(last_seen);
