-- ============================================================================
-- TuneX — Fix admin-avatars Storage RLS policies
-- ============================================================================
-- The existing policies use storage.foldername(name) to validate the upload
-- path, which is fragile and can fail depending on Supabase version behavior.
-- This migration replaces it with split_part(name, '/', 1) for reliable
-- first-segment extraction, and adds explicit WITH CHECK clauses for UPDATE.
-- ============================================================================

-- Drop existing admin-avatars policies (idempotent)
drop policy if exists "admin_avatars_service_role_all" on storage.objects;
drop policy if exists "admin_avatars_delete_own" on storage.objects;
drop policy if exists "admin_avatars_update_own" on storage.objects;
drop policy if exists "admin_avatars_upload_own" on storage.objects;
drop policy if exists "admin_avatars_public_read" on storage.objects;

-- Public read access (bucket is public)
create policy "admin_avatars_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'admin-avatars');

-- Upload: authenticated users can upload to their own user-ID folder
create policy "admin_avatars_upload_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'admin-avatars' and
    split_part(name, '/', 1) = auth.uid()::text
  );

-- Update (used by upsert: true): authenticated users can update objects in their own folder
create policy "admin_avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'admin-avatars' and
    split_part(name, '/', 1) = auth.uid()::text
  )
  with check (
    bucket_id = 'admin-avatars' and
    split_part(name, '/', 1) = auth.uid()::text
  );

-- Delete: authenticated users can delete objects in their own folder
create policy "admin_avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'admin-avatars' and
    split_part(name, '/', 1) = auth.uid()::text
  );

-- Service role bypass (server-side only)
create policy "admin_avatars_service_role_all"
  on storage.objects for all
  to service_role
  using (bucket_id = 'admin-avatars')
  with check (bucket_id = 'admin-avatars');
