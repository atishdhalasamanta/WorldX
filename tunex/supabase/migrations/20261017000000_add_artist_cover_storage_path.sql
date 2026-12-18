-- Add cover_image_storage_path column to artists table
-- This allows storing Supabase Storage paths for cover images when Cloudinary is not configured

alter table public.artists
add column if not exists cover_image_storage_path text;
