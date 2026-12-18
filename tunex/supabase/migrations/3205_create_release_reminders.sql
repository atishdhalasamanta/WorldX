-- ============================================================================
-- TuneX Release Radar — Release Reminders Table Migration
-- Migration: 3205_create_release_reminders.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.release_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  release_id TEXT NOT NULL,
  release_type TEXT NOT NULL CHECK (release_type IN ('single', 'album', 'ep')),
  title TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  release_date DATE NOT NULL,
  cover_url TEXT,
  timing TEXT NOT NULL DEFAULT 'on_release' CHECK (timing IN ('on_release', 'one_day_before')),
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, release_id)
);

CREATE INDEX IF NOT EXISTS release_reminders_user_id_idx ON public.release_reminders(user_id);
CREATE INDEX IF NOT EXISTS release_reminders_release_date_idx ON public.release_reminders(release_date);
CREATE INDEX IF NOT EXISTS release_reminders_user_release_idx ON public.release_reminders(user_id, release_id);

ALTER TABLE public.release_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "release_reminders_select_own" ON public.release_reminders;
CREATE POLICY "release_reminders_select_own"
  ON public.release_reminders FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "release_reminders_insert_own" ON public.release_reminders;
CREATE POLICY "release_reminders_insert_own"
  ON public.release_reminders FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "release_reminders_update_own" ON public.release_reminders;
CREATE POLICY "release_reminders_update_own"
  ON public.release_reminders FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "release_reminders_delete_own" ON public.release_reminders;
CREATE POLICY "release_reminders_delete_own"
  ON public.release_reminders FOR DELETE
  USING (true);
