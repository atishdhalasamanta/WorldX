-- ============================================================================
-- Add RLS policy for authenticated admins to update their own login_activity
-- ============================================================================
-- This allows client-side heartbeat updates from the admin dashboard to keep
-- last_seen current. Previously only service_role could update login_activity.
-- ============================================================================

-- Allow admins to update their own login_activity sessions (for heartbeat)
CREATE POLICY "Allow admins to update own login_activity"
  ON login_activity FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()::text
    AND role = 'admin'
  )
  WITH CHECK (
    user_id = auth.uid()::text
    AND role = 'admin'
  );

-- Allow admins to insert their own login_activity sessions
CREATE POLICY "Allow admins to insert own login_activity"
  ON login_activity FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()::text
    AND role = 'admin'
  );
