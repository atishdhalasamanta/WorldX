alter table public.songs
  add column if not exists audio_public_id text,
  add column if not exists video_public_id text,
  add column if not exists cover_public_id text;

alter table public.artists
  add column if not exists photo_public_id text,
  add column if not exists banner_public_id text;

alter table public.albums
  add column if not exists cover_public_id text;

alter table public.movies
  add column if not exists poster_public_id text,
  add column if not exists banner_public_id text;
