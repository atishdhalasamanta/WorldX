-- ============================================================================
-- TuneX — Movies & Playlists Enhancement
-- ============================================================================
-- Adds missing columns, movie_songs junction table, and proper RLS policies

-- ----------------------------------------------------------------------------
-- 1. Enhance movies table
-- ----------------------------------------------------------------------------
alter table public.movies
  add column if not exists slug text unique,
  add column if not exists published boolean not null default false,
  add column if not exists is_active boolean not null default true,
  add column if not exists director text,
  add column if not exists "cast" text;

create index if not exists movies_slug_idx on public.movies(slug);
create index if not exists movies_published_idx on public.movies(published);
create index if not exists movies_is_active_idx on public.movies(is_active);

-- ----------------------------------------------------------------------------
-- 2. Enhance playlists table
-- ----------------------------------------------------------------------------
alter table public.playlists
  add column if not exists slug text unique,
  add column if not exists is_active boolean not null default true;

create index if not exists playlists_slug_idx on public.playlists(slug);
create index if not exists playlists_is_active_idx on public.playlists(is_active);

-- ----------------------------------------------------------------------------
-- 3. movie_songs junction table
-- ----------------------------------------------------------------------------
create table if not exists public.movie_songs (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint movie_songs_unique unique (movie_id, song_id)
);

create index if not exists movie_songs_movie_id_idx on public.movie_songs(movie_id);
create index if not exists movie_songs_song_id_idx on public.movie_songs(song_id);
create index if not exists movie_songs_position_idx on public.movie_songs(position);

alter table public.movie_songs enable row level security;

do $$
begin
  alter publication supabase_realtime add table public.movie_songs;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. Movies RLS policies
-- ----------------------------------------------------------------------------
drop policy if exists "movies_select_all" on public.movies;

create policy "movies_select_published"
  on public.movies for select
  using (published = true and is_active = true);

create policy "admins_can_view_all_movies"
  on public.movies for select
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_insert_movies"
  on public.movies for insert
  with check (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_update_movies"
  on public.movies for update
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_delete_movies"
  on public.movies for delete
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. movie_songs RLS policies
-- ----------------------------------------------------------------------------
create policy "movie_songs_select_published"
  on public.movie_songs for select
  using (
    exists (
      select 1 from public.movies
      where movies.id = movie_songs.movie_id
      and movies.published = true
      and movies.is_active = true
    )
  );

create policy "admins_can_view_all_movie_songs"
  on public.movie_songs for select
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_insert_movie_songs"
  on public.movie_songs for insert
  with check (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_update_movie_songs"
  on public.movie_songs for update
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

create policy "admins_can_delete_movie_songs"
  on public.movie_songs for delete
  using (
    exists (
      select 1 from public.admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 6. Auto-update trigger for movies
-- ----------------------------------------------------------------------------
drop trigger if exists movies_touch_updated_at on public.movies;
create trigger movies_touch_updated_at
  before update on public.movies
  for each row execute function public.touch_updated_at();
