-- ============================================================================
-- TuneX — Add discovery_priority column to artists table
-- ============================================================================
-- Adds a discovery_priority field to control how strongly an artist is
-- prioritized in TuneX discovery surfaces.
-- Values: 'normal' | 'high' | 'priority'
-- Default: 'normal'
-- ============================================================================

ALTER TABLE public.artists
  ADD COLUMN IF NOT EXISTS discovery_priority text NOT NULL DEFAULT 'normal'
  CHECK (discovery_priority IN ('normal', 'high', 'priority'));

-- Add index for filtering
CREATE INDEX IF NOT EXISTS artists_discovery_priority_idx
  ON public.artists (discovery_priority)
  WHERE is_active = true AND published = true AND deleted_at IS NULL;
