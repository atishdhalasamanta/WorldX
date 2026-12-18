-- ============================================================================
-- TuneX — Fix playlist songs loading for public playlists
-- ============================================================================

-- Allow anonymous and authenticated users to view playlist songs
-- for published, active playlists
create policy "public_can_view_playlist_songs"
  on public.playlist_songs
  for select
  to public
using (
  exists (
    select 1
    from public.playlists
    where playlists.id = playlist_songs.playlist_id
      and playlists.published = true
      and playlists.is_active = true
      and playlists.deleted_at is null
  )
);

-- Allow authenticated users to view playlist songs for their own
-- or public playlists
create policy "users_can_view_playlist_songs"
  on public.playlist_songs
  for select
  to authenticated
using (
  exists (
    select 1
    from public.playlists p
    where p.id = playlist_songs.playlist_id
      and (p.user_id = auth.uid()::text or p.visibility = 'public')
  )
);
