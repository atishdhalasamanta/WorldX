-- Fix artists RLS: replace overly permissive public select with a scoped policy
-- that allows reading published, active, non-deleted artists.

-- Drop the old overly broad public select policy if it exists
DROP POLICY IF EXISTS "artists_select_all" ON public.artists;

-- Clean public SELECT policy: anonymous and authenticated users can read
-- published, active artists that are not soft-deleted.
CREATE POLICY "anon_can_read_published_active_artists"
  ON public.artists FOR SELECT
  USING (
    published = true
    AND is_active = true
    AND deleted_at IS NULL
  );

-- Ensure admin policies remain intact (they were already created in
-- 2040_enhance_artists_table.sql and 0039_rls_policies.sql).
-- No duplicate policies are added here.
