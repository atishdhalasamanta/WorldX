-- ============================================================================
-- Fix songs.artist_id to be proper foreign key to artists.id
-- ============================================================================
-- This migration safely converts the artist_id field from text to uuid
-- and establishes a proper foreign key relationship while preserving data

-- Add a temporary uuid column with foreign key constraint
alter table public.songs
  add column if not exists artist_id_new uuid references public.artists(id) on delete set null;

-- First, try to migrate valid UUIDs from the existing artist_id field
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
    and table_name = 'songs'
    and column_name = 'artist_id'
  ) then
    update public.songs
      set artist_id_new = artist_id::uuid
      where artist_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  end if;
end
$$;

-- Then, try to match songs to artists by artist name where artist_id_new is still null
-- This handles cases where artist_id contained artist names instead of UUIDs
update public.songs s
set artist_id_new = a.id
from public.artists a
where s.artist_id_new is null
  and s.artist is not null
  and lower(trim(s.artist)) = lower(trim(a.name));

-- Drop the old text column (we still have the 'artist' text column for display)
-- Drop dependent views first to avoid dependency errors
DROP VIEW IF EXISTS public.active_songs;
DROP VIEW IF EXISTS public.active_video_songs;

alter table public.songs
  drop column if exists artist_id;

-- Recreate views
create or replace view public.active_songs as
select * from public.songs
where status = 'active' and published = true and deleted_at is null
order by created_at desc;

create or replace view public.active_video_songs as
select * from public.video_songs
where status = 'active' and published = true and deleted_at is null
order by created_at desc;

-- Rename the new column to artist_id
alter table public.songs
  rename column artist_id_new to artist_id;

-- Create index for better performance
create index if not exists songs_artist_id_idx on public.songs(artist_id);

-- Add comment
comment on column public.songs.artist_id is 'Foreign key reference to artists table';