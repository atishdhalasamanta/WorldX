-- ============================================================================
-- TuneX — Fix users_can_manage_likes RLS policy for Clerk text user IDs
-- ============================================================================
-- Migration 2099 changed likes.user_id from uuid to text for Clerk
-- compatibility, but the remote database still has the legacy
-- users_can_manage_likes policy that compares user_id (now text) against
-- auth.uid() (uuid) without a cast. That comparison fails for Clerk IDs
-- like "user_xxx", causing the insert to error out.
-- ============================================================================

drop policy if exists "users_can_manage_likes" on public.likes;

create policy "users_can_manage_likes"
  on public.likes
  as permissive
  for all
  to authenticated
using (((user_id = (auth.uid())::text) OR public.is_admin()))
with check (((user_id = (auth.uid())::text) OR public.is_admin()));
