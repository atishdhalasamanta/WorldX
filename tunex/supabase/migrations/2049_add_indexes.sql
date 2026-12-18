-- ============================================================================
-- TuneX — Database Indexes for Performance
-- ============================================================================
-- Adds indexes for frequently queried columns to improve query performance.
-- ============================================================================

-- songs
create index if not exists songs_status_idx on public.songs (status) where deleted_at is null;
create index if not exists songs_published_idx on public.songs (published) where deleted_at is null;
create index if not exists songs_deleted_at_idx on public.songs (deleted_at);

-- artists
create index if not exists artists_published_idx on public.artists (published) where deleted_at is null;
create index if not exists artists_deleted_at_idx on public.artists (deleted_at);

-- albums
create index if not exists albums_published_idx on public.albums (published) where deleted_at is null;
create index if not exists albums_deleted_at_idx on public.albums (deleted_at);

-- playlists
create index if not exists playlists_visibility_idx on public.playlists (visibility);
create index if not exists playlists_user_id_idx on public.playlists (user_id);
create index if not exists playlists_deleted_at_idx on public.playlists (deleted_at);

-- movies
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'movies' AND column_name = 'deleted_at'
  ) THEN
    create index if not exists movies_deleted_at_idx on public.movies (deleted_at);
  END IF;
END $$;

-- playlist_items (canonical table)
create index if not exists playlist_items_playlist_id_idx on public.playlist_items (playlist_id);
create index if not exists playlist_items_song_id_idx on public.playlist_items (song_id) where song_id is not null;
create index if not exists playlist_items_user_id_idx on public.playlist_items (user_id);

-- playlist_songs (admin playlists)
create index if not exists playlist_songs_playlist_id_idx on public.playlist_songs (playlist_id);
create index if not exists playlist_songs_song_id_idx on public.playlist_songs (song_id);

-- likes
create index if not exists likes_user_id_idx on public.likes (user_id);
create index if not exists likes_song_id_idx on public.likes (song_id) where song_id is not null;

-- favorites
create index if not exists favorites_user_id_idx on public.favorites (user_id);
create index if not exists favorites_song_id_idx on public.favorites (song_id) where song_id is not null;

-- history
create index if not exists history_user_id_idx on public.history (user_id);
create index if not exists history_song_id_idx on public.history (song_id) where song_id is not null;

-- recently_played
create index if not exists recently_played_user_id_idx on public.recently_played (user_id);

-- artist_follows
create index if not exists artist_follows_user_id_idx on public.artist_follows (user_id);
create index if not exists artist_follows_artist_id_idx on public.artist_follows (artist_id);

-- fusions
create index if not exists fusions_created_by_idx on public.fusions (created_by);
create index if not exists fusions_type_idx on public.fusions (fusion_type);
create index if not exists fusions_created_at_idx on public.fusions (created_at desc);

-- fusion_members
create index if not exists fusion_members_fusion_id_idx on public.fusion_members (fusion_id);
create index if not exists fusion_members_user_id_idx on public.fusion_members (user_id);

-- fusion_tracks
create index if not exists fusion_tracks_fusion_id_idx on public.fusion_tracks (fusion_id);
create index if not exists fusion_tracks_song_id_idx on public.fusion_tracks (song_id);

-- fusion_reactions
create index if not exists fusion_reactions_fusion_id_idx on public.fusion_reactions (fusion_id);
create index if not exists fusion_reactions_user_id_idx on public.fusion_reactions (user_id);

-- fusion_messages
create index if not exists fusion_messages_fusion_id_idx on public.fusion_messages (fusion_id);
create index if not exists fusion_messages_created_at_idx on public.fusion_messages (created_at desc);

-- user_listening_stats
create index if not exists user_listening_stats_user_id_idx on public.user_listening_stats (user_id);

-- content_reports
create index if not exists content_reports_status_idx on public.content_reports (status);
create index if not exists content_reports_created_at_idx on public.content_reports (created_at desc);
