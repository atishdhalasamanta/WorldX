-- ============================================================================
-- TuneX — Artist Social Links Migration
-- ============================================================================
-- This migration adds separate nullable columns for social media URLs
-- to the artists table and migrates existing JSON social_links data.
-- Run this in the Supabase Dashboard > SQL Editor.
-- ============================================================================

-- Add separate social URL columns to artists table
alter table public.artists
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists twitter_url text,
  add column if not exists threads_url text,
  add column if not exists youtube_url text;

-- Migrate existing social_links JSON data to separate columns
-- This safely extracts values from the JSONB social_links field
update public.artists
set 
  instagram_url = social_links->>'instagram',
  facebook_url = social_links->>'facebook',
  twitter_url = social_links->>'twitter',
  threads_url = social_links->>'threads',
  youtube_url = social_links->>'youtube'
where social_links is not null 
  and social_links::text <> '{}'
  and social_links::text <> 'null';

-- Add indexes for performance on social URL columns
create index if not exists artists_instagram_url_idx on public.artists (instagram_url) where instagram_url is not null;
create index if not exists artists_facebook_url_idx on public.artists (facebook_url) where facebook_url is not null;
create index if not exists artists_twitter_url_idx on public.artists (twitter_url) where twitter_url is not null;
create index if not exists artists_threads_url_idx on public.artists (threads_url) where threads_url is not null;
create index if not exists artists_youtube_url_idx on public.artists (youtube_url) where youtube_url is not null;

-- Add comments for documentation
comment on column public.artists.instagram_url is 'Instagram profile URL';
comment on column public.artists.facebook_url is 'Facebook profile URL';
comment on column public.artists.twitter_url is 'Twitter/X profile URL';
comment on column public.artists.threads_url is 'Threads profile URL';
comment on column public.artists.youtube_url is 'YouTube channel URL';

-- Note: The old social_links JSONB column is kept for backward compatibility
-- but new code should use the separate columns. The old column can be dropped
-- in a future migration after confirming all data has been migrated successfully.