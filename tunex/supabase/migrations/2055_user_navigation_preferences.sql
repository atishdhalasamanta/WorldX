-- 2055_user_navigation_preferences.sql
-- User sidebar navigation customization preferences

CREATE TABLE IF NOT EXISTS user_navigation_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  sidebar_collapsed BOOLEAN DEFAULT false NOT NULL,
  pinned_items TEXT[] DEFAULT '{}'::text[],
  hidden_items TEXT[] DEFAULT '{}'::text[],
  item_order TEXT[] DEFAULT '{}'::text[],
  recent_items JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_nav_prefs_user_id ON user_navigation_preferences(user_id);

ALTER TABLE user_navigation_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own nav preferences"
  ON user_navigation_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own nav preferences"
  ON user_navigation_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own nav preferences"
  ON user_navigation_preferences FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own nav preferences"
  ON user_navigation_preferences FOR DELETE
  USING (auth.uid() = user_id);
