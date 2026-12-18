-- 2054_moods_table.sql
-- Standalone moods lookup table

CREATE TABLE IF NOT EXISTS moods (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  color TEXT DEFAULT '#f43f5e',
  gradient_from TEXT DEFAULT '#f43f5e',
  gradient_to TEXT DEFAULT '#7c3aed',
  cover_url TEXT,
  song_count INTEGER DEFAULT 0 NOT NULL,
  is_featured BOOLEAN DEFAULT false NOT NULL,
  priority INTEGER DEFAULT 0 NOT NULL,
  status TEXT DEFAULT 'active' NOT NULL CHECK (status IN ('active','inactive')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

INSERT INTO moods (name, slug, description, icon, color, gradient_from, gradient_to, priority, is_featured) VALUES
  ('Chill', 'chill', 'Relaxed vibes and smooth rhythms', 'Wind', '#06b6d4', '#06b6d4', '#3b82f6', 10, true),
  ('Focus', 'focus', 'Concentration and deep work', 'Brain', '#8b5cf6', '#8b5cf6', '#6366f1', 9, true),
  ('Party', 'party', 'High energy dance tracks', 'Music', '#f43f5e', '#f43f5e', '#f97316', 8, true),
  ('Workout', 'workout', 'Power through your exercise', 'Dumbbell', '#f97316', '#f97316', '#ef4444', 7, true),
  ('Travel', 'travel', 'Road trips and wanderlust', 'MapPin', '#10b981', '#10b981', '#06b6d4', 6, true),
  ('Night Drive', 'night-drive', 'Late night cruising', 'Car', '#6366f1', '#6366f1', '#8b5cf6', 5, true),
  ('Relax', 'relax', 'Calm and peaceful moments', 'Heart', '#14b8a6', '#14b8a6', '#06b6d4', 4, true),
  ('Happy', 'happy', 'Uplifting cheerful tunes', 'Smile', '#fbbf24', '#fbbf24', '#f59e0b', 3, true),
  ('Energetic', 'energetic', 'High tempo motivation', 'Zap', '#ef4444', '#ef4444', '#f97316', 2, true),
  ('Romantic', 'romantic', 'Love songs and ballads', 'Heart', '#ec4899', '#ec4899', '#f43f5e', 1, true)
ON CONFLICT (name) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_moods_slug ON moods(slug);
CREATE INDEX IF NOT EXISTS idx_moods_status_priority ON moods(status, priority DESC);

ALTER TABLE moods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active moods"
  ON moods FOR SELECT
  USING (status = 'active');

CREATE POLICY "Admins can manage moods"
  ON moods FOR ALL
  USING (public.is_admin_user());
