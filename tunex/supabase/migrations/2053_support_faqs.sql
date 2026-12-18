-- 2053_support_faqs.sql
-- Support FAQ system managed by admin

CREATE TABLE IF NOT EXISTS support_faqs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT DEFAULT 'General' NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  is_published BOOLEAN DEFAULT false NOT NULL,
  priority INTEGER DEFAULT 0 NOT NULL,
  view_count INTEGER DEFAULT 0 NOT NULL,
  helpful_count INTEGER DEFAULT 0 NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_support_faqs_category ON support_faqs(category);
CREATE INDEX IF NOT EXISTS idx_support_faqs_published ON support_faqs(is_published, priority DESC);
CREATE INDEX IF NOT EXISTS idx_support_faqs_created_at ON support_faqs(created_at DESC);

ALTER TABLE support_faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published FAQs"
  ON support_faqs FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can view all FAQs"
  ON support_faqs FOR SELECT
  USING (public.is_admin_user());

CREATE POLICY "Admins can insert FAQs"
  ON support_faqs FOR INSERT
  WITH CHECK (public.is_admin_user());

CREATE POLICY "Admins can update FAQs"
  ON support_faqs FOR UPDATE
  USING (public.is_admin_user());

CREATE POLICY "Admins can delete FAQs"
  ON support_faqs FOR DELETE
  USING (public.is_admin_user());
