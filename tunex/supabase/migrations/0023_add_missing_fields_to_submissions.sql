-- ============================================================================
-- TuneX — Add Missing Fields to user_song_submissions
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- ============================================================================

-- Add missing fields to user_song_submissions table
alter table public.user_song_submissions
  add column if not exists tags text[] default '{}',
  add column if not exists release_date date,
  add column if not exists theme_color text default 'rose',
  add column if not exists video_storage_path text,
  add column if not exists duration integer,
  add column if not exists uploader_email text,
  add column if not exists uploader_name text,
  add column if not exists play_count integer not null default 0,
  add column if not exists views integer not null default 0,
  add column if not exists likes integer not null default 0,
  add column if not exists downloads integer not null default 0,
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_verified boolean not null default false;
-- Add index for theme_color for faster queries
create index if not exists user_song_submissions_theme_color_idx 
  on public.user_song_submissions (theme_color);
-- Add index for release_date
create index if not exists user_song_submissions_release_date_idx 
  on public.user_song_submissions (release_date desc);
-- Add index for tags (using GIN for array)
create index if not exists user_song_submissions_tags_idx 
  on public.user_song_submissions using gin (tags);
-- Add check constraint for theme_color to ensure valid values
alter table public.user_song_submissions
  drop constraint if exists user_song_submissions_theme_color_check;
alter table public.user_song_submissions
  add constraint user_song_submissions_theme_color_check
  check (theme_color in (
    'red', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky',
    'cyan', 'teal', 'emerald', 'green', 'lime', 'yellow', 'amber', 'orange',
    'slate', 'gray', 'zinc', 'neutral', 'stone', 'black', 'white'
  ));
