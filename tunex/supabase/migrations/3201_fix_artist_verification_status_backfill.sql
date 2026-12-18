-- ============================================================================
-- TuneX — Fix verification_status for new artists created before the fix
-- ============================================================================
-- Previously, new artists created via /admin/artists/add or resolveManualArtists
-- were set to verification_status="pending" instead of "unverified".
-- This migration corrects those records, treating them as normal new artists.
-- ============================================================================

-- Fix Papon and KK (and any other artists accidentally created with 'pending'
-- as a normal new artist instead of through the explicit requestVerification flow)
UPDATE public.artists
SET
  verification_status = 'unverified',
  is_active = true,
  published = true,
  visibility = 'public'
WHERE verification_status = 'pending'
  AND (
    -- Artists that should never be pending unless explicitly requested via requestVerification
    -- These are the common artists that were auto-created as pending due to the bug
    LOWER(name) = 'papon'
    OR LOWER(name) = 'kk'
  );
