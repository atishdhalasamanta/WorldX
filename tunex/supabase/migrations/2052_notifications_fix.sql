-- 2052_notifications_fix.sql
-- User-facing notifications table (conflict resolution)

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info' NOT NULL CHECK (type IN ('info','warning','success','error','promotion','system')),
  data JSONB DEFAULT '{}'::jsonb,
  action_url TEXT,
  action_text TEXT,
  is_read BOOLEAN DEFAULT false NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'user_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_notifications_created_at_idx ON notifications(created_at DESC);

    ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

    CREATE POLICY "Users can view own notifications"
      ON notifications FOR SELECT
      USING (auth.uid() = user_id);

    CREATE POLICY "Users can update own notifications"
      ON notifications FOR UPDATE
      USING (auth.uid() = user_id);

    CREATE POLICY "Admins can insert notifications"
      ON notifications FOR INSERT
      WITH CHECK (auth.uid() IS NOT NULL);

    CREATE POLICY "Service role can manage notifications"
      ON notifications FOR ALL
      USING (auth.role() = 'service_role');
  END IF;
END $$;
