-- Remove song/content approval workflow tables and their dependent objects

-- Drop CMS song submissions table (used for admin song approval workflow)
DROP TABLE IF EXISTS public.song_submissions CASCADE;

-- Drop user song submissions table (used for user-submitted song approval workflow)
DROP TABLE IF EXISTS public.user_song_submissions CASCADE;
