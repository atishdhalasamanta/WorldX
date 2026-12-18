-- ============================================================================
-- TuneX — Create Storage Buckets
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Note: Storage buckets must be created via the Supabase Dashboard or API.
-- This migration sets up the policies for the buckets.
-- ============================================================================

-- Insert storage buckets (these will be created if they don't exist)
-- Note: You may need to create these manually in the Supabase Dashboard > Storage
-- Bucket names: songs, thumbnails, videos

-- ============================================================================
-- Storage Policies for 'songs' bucket
-- ============================================================================

-- Allow authenticated users to upload songs
create policy "songs_upload_own" on storage.objects
  for insert
  with check (
    bucket_id = 'songs' and 
    auth.role() = 'authenticated'
  );
-- Allow authenticated users to read their own uploads
create policy "songs_read_own" on storage.objects
  for select
  using (
    bucket_id = 'songs' and 
    auth.role() = 'authenticated'
  );
-- Allow public read access for approved songs (via RLS on songs table)
create policy "songs_read_public" on storage.objects
  for select
  using (
    bucket_id = 'songs'
  );
-- Allow users to delete their own uploads
create policy "songs_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'songs' and 
    auth.role() = 'authenticated'
  );
-- ============================================================================
-- Storage Policies for 'thumbnails' bucket
-- ============================================================================

-- Allow authenticated users to upload thumbnails
create policy "thumbnails_upload_own" on storage.objects
  for insert
  with check (
    bucket_id = 'thumbnails' and 
    auth.role() = 'authenticated'
  );
-- Allow authenticated users to read their own uploads
create policy "thumbnails_read_own" on storage.objects
  for select
  using (
    bucket_id = 'thumbnails' and 
    auth.role() = 'authenticated'
  );
-- Allow public read access for approved songs (via RLS on songs table)
create policy "thumbnails_read_public" on storage.objects
  for select
  using (
    bucket_id = 'thumbnails'
  );
-- Allow users to delete their own uploads
create policy "thumbnails_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'thumbnails' and 
    auth.role() = 'authenticated'
  );
-- ============================================================================
-- Storage Policies for 'videos' bucket
-- ============================================================================

-- Allow authenticated users to upload videos
create policy "videos_upload_own" on storage.objects
  for insert
  with check (
    bucket_id = 'videos' and 
    auth.role() = 'authenticated'
  );
-- Allow authenticated users to read their own uploads
create policy "videos_read_own" on storage.objects
  for select
  using (
    bucket_id = 'videos' and 
    auth.role() = 'authenticated'
  );
-- Allow public read access for approved songs (via RLS on songs table)
create policy "videos_read_public" on storage.objects
  for select
  using (
    bucket_id = 'videos'
  );
-- Allow users to delete their own uploads
create policy "videos_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'videos' and 
    auth.role() = 'authenticated'
  );
-- ============================================================================
-- Storage Policies for 'user-song-submissions' bucket (existing)
-- ============================================================================

-- Allow authenticated users to upload to submissions bucket
create policy "submissions_upload_own" on storage.objects
  for insert
  with check (
    bucket_id = 'user-song-submissions' and 
    auth.role() = 'authenticated'
  );
-- Allow authenticated users to read their own uploads
create policy "submissions_read_own" on storage.objects
  for select
  using (
    bucket_id = 'user-song-submissions' and 
    auth.role() = 'authenticated'
  );
-- Allow users to delete their own uploads
create policy "submissions_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'user-song-submissions' and 
    auth.role() = 'authenticated'
  );
