-- ============================================================================
-- TuneX — Ensure artists.verification_status defaults to 'unverified'
-- ============================================================================
ALTER TABLE public.artists
  ALTER COLUMN verification_status SET DEFAULT 'unverified';
