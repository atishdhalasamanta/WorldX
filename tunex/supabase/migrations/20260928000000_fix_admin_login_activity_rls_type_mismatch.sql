-- ============================================================================
-- Fix RLS Policy Type Mismatch for admin login_activity
-- ============================================================================
-- The previous RLS policy used auth.uid()::text to compare with user_id (UUID),
-- which caused heartbeat updates to fail with 500 error.
-- This fixes the type mismatch by comparing UUID to UUID.
-- ============================================================================

-- Drop the old incorrect policies
DROP POLICY IF EXISTS "Allow admins to update own login_activity" ON login_activity;
DROP POLICY IF EXISTS "Allow admins to insert own login_activity" ON login_activity;

-- Create corrected policies with proper UUID comparison
CREATE POLICY "Allow admins to update own login_activity"
  ON login_activity FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    AND role = 'admin'
  )
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'admin'
  );

CREATE POLICY "Allow admins to insert own login_activity"
  ON login_activity FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'admin'
  );

COMMENT ON POLICY "Allow admins to update own login_activity" ON login_activity IS 
  'Allows authenticated admins to update their own login_activity sessions for heartbeat';
COMMENT ON POLICY "Allow admins to insert own login_activity" ON login_activity IS 
  'Allows authenticated admins to insert their own login_activity sessions';
