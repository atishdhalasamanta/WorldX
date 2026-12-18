-- ============================================================================
-- TuneX — Restore cover_url compatibility for songs table
-- ============================================================================
-- The remote database dropped cover_url from songs and replaced it with
-- image_url (not null). The application code still references cover_url
-- extensively, so this migration restores compatibility.
-- ============================================================================

-- 1. Add cover_url back if missing
alter table public.songs
  add column if not exists cover_url text;

-- 2. Make image_url nullable so inserts that only provide cover_url still work
alter table public.songs
  alter column image_url drop not null;

-- 3. Backfill cover_url from image_url for existing rows
update public.songs
set cover_url = image_url
where cover_url is null
  and image_url is not null;

-- 4. Keep cover_url and image_url in sync
create or replace function sync_song_cover_url()
returns trigger
language plpgsql
as $$
begin
  if new.cover_url is distinct from old.cover_url then
    new.image_url := new.cover_url;
  elsif new.image_url is distinct from old.image_url then
    new.cover_url := new.image_url;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_song_cover_url on public.songs;
create trigger sync_song_cover_url
  before insert or update on public.songs
  for each row execute function sync_song_cover_url();
