-- ============================================================================
-- TuneX — Fix likes.user_id type and RLS policies for Clerk authentication
-- ============================================================================
-- Clerk user IDs are text strings like "user_xxx", but likes.user_id was UUID.
-- This migration:
--   1. Drops old RLS policies (required before altering column type)
--   2. Drops the likes_user_id_fkey (Clerk IDs are not Supabase auth.users UUIDs)
--   3. Converts user_id from UUID to TEXT, preserving existing values
--   4. Recreates RLS policies using Clerk JWT sub (text) comparison
-- ============================================================================

-- 1. Drop old RLS policies first (PostgreSQL blocks column type changes
--    while policies reference the column)
DROP POLICY IF EXISTS "likes_select_own" ON public.likes;
DROP POLICY IF EXISTS "likes_insert_own" ON public.likes;
DROP POLICY IF EXISTS "likes_update_own" ON public.likes;
DROP POLICY IF EXISTS "likes_delete_own" ON public.likes;
DROP POLICY IF EXISTS "users_can_manage_likes" ON public.likes;

-- 2. Drop the foreign key constraint referencing auth.users
ALTER TABLE public.likes
  DROP CONSTRAINT IF EXISTS likes_user_id_fkey;

-- 3. Convert user_id from UUID to TEXT
--    All existing UUID values are preserved via explicit cast.
ALTER TABLE public.likes
  ALTER COLUMN user_id TYPE text USING user_id::text;

-- 4. Recreate Clerk-compatible RLS policies
CREATE POLICY "likes_select_own"
  ON public.likes
  FOR SELECT
  USING ((auth.jwt() ->> 'sub') = user_id);

CREATE POLICY "likes_insert_own"
  ON public.likes
  FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'sub') = user_id);

CREATE POLICY "likes_delete_own"
  ON public.likes
  FOR DELETE
  USING ((auth.jwt() ->> 'sub') = user_id);
