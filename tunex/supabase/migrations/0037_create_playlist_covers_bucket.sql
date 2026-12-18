-- ============================================================================
-- TuneX — Create Playlist Covers Storage Bucket
-- ============================================================================

-- Storage bucket: playlist-covers
-- This bucket stores cover images for official playlists.
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- ============================================================================

-- ============================================================================
-- Storage Policies for 'playlist-covers' bucket
-- ============================================================================

-- Allow public read access for playlist covers
create policy "playlist_covers_read_public" on storage.objects
  for select
  using (
    bucket_id = 'playlist-covers'
  );

-- Allow authenticated admins to upload playlist covers
create policy "playlist_covers_upload_admin" on storage.objects
  for insert
  with check (
    bucket_id = 'playlist-covers' and 
    auth.role() = 'authenticated'
  );

-- Allow authenticated admins to update playlist covers
create policy "playlist_covers_update_admin" on storage.objects
  for update
  using (
    bucket_id = 'playlist-covers' and 
    auth.role() = 'authenticated'
  );

-- Allow authenticated admins to delete playlist covers
create policy "playlist_covers_delete_admin" on storage.objects
  for delete
  using (
    bucket_id = 'playlist-covers' and 
    auth.role() = 'authenticated'
  );
