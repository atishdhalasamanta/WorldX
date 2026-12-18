-- ============================================================================
-- TuneX Admin Profile Center — Storage Buckets
-- ============================================================================
-- This migration creates the necessary storage buckets for admin profile
-- images (avatars and cover images).
--
-- NOTE: Storage buckets must be created via the Supabase Dashboard or API.
-- This SQL provides the structure and policies for the buckets.
--
-- To create buckets manually in Supabase Dashboard:
-- 1. Go to Storage > Create a new bucket
-- 2. Name: admin-avatars
-- 3. Make public: Yes (for profile pictures)
-- 4. Allowed MIME types: image/jpeg, image/png, image/webp, image/gif
-- 5. File size limit: 5MB
--
-- Repeat for admin-covers bucket with 10MB limit
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Storage Bucket: admin-avatars
-- ----------------------------------------------------------------------------
-- This bucket stores admin profile pictures/avatars
--
-- Bucket name: admin-avatars
-- Public: Yes
-- Allowed MIME types: image/jpeg, image/png, image/webp, image/gif
-- File size limit: 5MB
--
-- RLS Policies:
-- - Admins can upload their own avatar
-- - Admins can read all avatars (public)
-- - Service role can do everything
-- ----------------------------------------------------------------------------

-- Insert storage bucket (if storage extension is available)
-- Note: This may need to be run via Supabase Dashboard Storage UI
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'admin-avatars',
  'admin-avatars',
  true,
  5242880, -- 5MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- RLS Policies for admin-avatars bucket
-- Note: storage.objects RLS is typically already enabled by Supabase
do $$
begin
  -- Try to enable RLS, but don't fail if it's already enabled or permission denied
  begin
    alter table storage.objects enable row level security;
  exception when others then
    -- RLS might already be enabled or permission denied, continue
    null;
  end;
end $$;

-- Allow public read access to avatars
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_avatars_public_read'
  ) then
    create policy "admin_avatars_public_read"
      on storage.objects for select
      to anon, authenticated
      using (bucket_id = 'admin-avatars');
  end if;
end $$;

-- Allow admins to upload their own avatar
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_avatars_upload_own'
  ) then
    create policy "admin_avatars_upload_own"
      on storage.objects for insert
      to authenticated
      with check (
        bucket_id = 'admin-avatars' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to update their own avatar
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_avatars_update_own'
  ) then
    create policy "admin_avatars_update_own"
      on storage.objects for update
      to authenticated
      using (
        bucket_id = 'admin-avatars' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to delete their own avatar
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_avatars_delete_own'
  ) then
    create policy "admin_avatars_delete_own"
      on storage.objects for delete
      to authenticated
      using (
        bucket_id = 'admin-avatars' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Service role can do everything
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_avatars_service_role_all'
  ) then
    create policy "admin_avatars_service_role_all"
      on storage.objects for all
      to service_role
      using (bucket_id = 'admin-avatars')
      with check (bucket_id = 'admin-avatars');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- Storage Bucket: admin-covers
-- ----------------------------------------------------------------------------
-- This bucket stores admin cover/banner images
--
-- Bucket name: admin-covers
-- Public: Yes
-- Allowed MIME types: image/jpeg, image/png, image/webp
-- File size limit: 10MB
--
-- RLS Policies:
-- - Admins can upload their own cover
-- - Admins can read all covers (public)
-- - Service role can do everything
-- ----------------------------------------------------------------------------

-- Insert storage bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'admin-covers',
  'admin-covers',
  true,
  10485760, -- 10MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
-- RLS Policies for admin-covers bucket

-- Allow public read access to covers
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_covers_public_read'
  ) then
    create policy "admin_covers_public_read"
      on storage.objects for select
      to anon, authenticated
      using (bucket_id = 'admin-covers');
  end if;
end $$;

-- Allow admins to upload their own cover
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_covers_upload_own'
  ) then
    create policy "admin_covers_upload_own"
      on storage.objects for insert
      to authenticated
      with check (
        bucket_id = 'admin-covers' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to update their own cover
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_covers_update_own'
  ) then
    create policy "admin_covers_update_own"
      on storage.objects for update
      to authenticated
      using (
        bucket_id = 'admin-covers' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to delete their own cover
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_covers_delete_own'
  ) then
    create policy "admin_covers_delete_own"
      on storage.objects for delete
      to authenticated
      using (
        bucket_id = 'admin-covers' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Service role can do everything
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_covers_service_role_all'
  ) then
    create policy "admin_covers_service_role_all"
      on storage.objects for all
      to service_role
      using (bucket_id = 'admin-covers')
      with check (bucket_id = 'admin-covers');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- Storage Bucket: admin-documents (optional, for documents)
-- ----------------------------------------------------------------------------
-- This bucket stores admin-related documents
--
-- Bucket name: admin-documents
-- Public: No
-- Allowed MIME types: application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document
-- File size limit: 25MB
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'admin-documents',
  'admin-documents',
  false,
  26214400, -- 25MB in bytes
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;
-- RLS Policies for admin-documents bucket

-- Allow admins to upload their own documents
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_documents_upload_own'
  ) then
    create policy "admin_documents_upload_own"
      on storage.objects for insert
      to authenticated
      with check (
        bucket_id = 'admin-documents' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to read their own documents
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_documents_read_own'
  ) then
    create policy "admin_documents_read_own"
      on storage.objects for select
      to authenticated
      using (
        bucket_id = 'admin-documents' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to update their own documents
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_documents_update_own'
  ) then
    create policy "admin_documents_update_own"
      on storage.objects for update
      to authenticated
      using (
        bucket_id = 'admin-documents' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Allow admins to delete their own documents
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_documents_delete_own'
  ) then
    create policy "admin_documents_delete_own"
      on storage.objects for delete
      to authenticated
      using (
        bucket_id = 'admin-documents' and
        (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;

-- Service role can do everything
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'objects' and schemaname = 'storage' and policyname = 'admin_documents_service_role_all'
  ) then
    create policy "admin_documents_service_role_all"
      on storage.objects for all
      to service_role
      using (bucket_id = 'admin-documents')
      with check (bucket_id = 'admin-documents');
  end if;
end $$;
-- ----------------------------------------------------------------------------
-- Add comments for documentation
-- ----------------------------------------------------------------------------
-- Skip commenting on storage.buckets as it requires owner permissions
-- comment on table storage.buckets is 'Storage buckets for admin profile images and documents';;
