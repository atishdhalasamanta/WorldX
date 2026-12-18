alter table public.songs 
  add column if not exists featured_artists text,
  add column if not exists cover_storage_path text,
  add column if not exists audio_storage_path text,
  add column if not exists explicit boolean not null default false,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists thumbnail text,
  add column if not exists thumbnail_storage_path text,
  add column if not exists composer text,
  add column if not exists lyricist text,
  add column if not exists album_id uuid references public.albums(id) on delete set null,
  add column if not exists track_number integer default 0;

create index if not exists songs_album_id_idx on public.songs (album_id);
create index if not exists songs_track_number_idx on public.songs (track_number);
create index if not exists songs_movie_id_idx on public.songs (movie_id) where movie_id is not null;
