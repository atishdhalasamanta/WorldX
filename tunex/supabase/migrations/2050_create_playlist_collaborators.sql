-- ============================================================================
-- TuneX — Playlist Collaborators Table
-- ============================================================================

create table if not exists public.playlist_collaborators (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  user_id text not null,
  role text not null default 'collaborator' check (role in ('owner', 'collaborator', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint playlist_collaborators_unique unique (playlist_id, user_id)
);

create index if not exists playlist_collaborators_playlist_id_idx on public.playlist_collaborators (playlist_id);
create index if not exists playlist_collaborators_user_id_idx on public.playlist_collaborators (user_id);

alter table public.playlist_collaborators enable row level security;

create policy "users_can_view_collaborators"
  on public.playlist_collaborators for select
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and (playlists.user_id = (auth.jwt() ->> 'sub') or playlists.visibility = 'public')
    )
  );

create policy "owners_can_manage_collaborators"
  on public.playlist_collaborators for all
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

alter publication supabase_realtime add table public.playlist_collaborators;

drop trigger if exists playlist_collaborators_touch_updated_at on public.playlist_collaborators;
create trigger playlist_collaborators_touch_updated_at
  before update on public.playlist_collaborators
  for each row execute function public.touch_updated_at();
