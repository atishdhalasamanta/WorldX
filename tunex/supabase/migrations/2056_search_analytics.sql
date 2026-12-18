-- 2056_search_analytics.sql
-- Search analytics for admin dashboard

CREATE TABLE IF NOT EXISTS search_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  query TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  result_count INTEGER DEFAULT 0 NOT NULL,
  filters JSONB DEFAULT '{}'::jsonb,
  result_types JSONB DEFAULT '[]'::jsonb,
  is_no_result BOOLEAN DEFAULT false NOT NULL,
  clicked_result_type TEXT,
  clicked_result_id UUID,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_search_analytics_query ON search_analytics(query);
CREATE INDEX IF NOT EXISTS idx_search_analytics_created_at ON search_analytics(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_analytics_is_no_result ON search_analytics(is_no_result);

ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view search analytics"
  ON search_analytics FOR SELECT
  USING (public.is_admin_user());

CREATE POLICY "Users can insert own search analytics"
  ON search_analytics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can insert search analytics"
  ON search_analytics FOR INSERT
  WITH CHECK (auth.role() = 'service_role');
