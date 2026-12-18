-- ============================================================================
-- TuneX — Fix support_faqs RLS grants
-- ============================================================================
-- Ensures the support_faqs table is accessible to the intended roles
-- without weakening INSERT/UPDATE/DELETE protections.
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename = 'support_faqs'
  ) THEN
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    GRANT SELECT ON public.support_faqs TO anon;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_faqs TO authenticated;
  END IF;
END;
$$;