-- Add session_id column to login_activity table for unique session identification
-- This ensures heartbeat updates the correct session and prevents conflicts

-- Add session_id column
ALTER TABLE login_activity 
ADD COLUMN IF NOT EXISTS session_id TEXT UNIQUE;
-- Create index on session_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_login_activity_session_id ON login_activity(session_id);
-- Add comment
COMMENT ON COLUMN login_activity.session_id IS 'Unique session identifier for tracking individual login sessions';
