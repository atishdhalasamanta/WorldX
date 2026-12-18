"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";

export type LibrarySong = {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  cover_url?: string;
  audio_url?: string;
  video_url?: string | null;
  video_thumbnail?: string | null;
  duration?: number;
  video_duration?: number;
  has_video?: boolean;
  has_lyrics?: boolean;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  genre?: string;
  mood?: string;
  language?: string;
  explicit?: boolean;
  plays?: number;
  likes?: number;
  is_featured?: boolean;
  is_trending?: boolean;
  is_new?: boolean;
  is_discover?: boolean;
  is_fusion?: boolean;
  is_verified?: boolean;
  release_date?: string | null;
  status?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  cover_storage_path?: string;
  audio_storage_path?: string;
  video_storage_path?: string | null;
};

export type LibraryData = {
  likedSongs: LibrarySong[];
  playlists: {
    id: string;
    title: string;
    description: string;
    cover_url: string;
    song_count: number;
  }[];
  recentlyPlayed: LibrarySong[];
  favorites: LibrarySong[];
  history: LibrarySong[];
};

export async function getLibraryData(userId: string) {
  try {
    const { textIds, uuidIds } = await resolveUserIdentity(userId);

    const likedSongsPromise = textIds.length > 0
      ? supabaseAdmin
          .from("likes")
          .select(`
            *,
            songs (*)
          `)
          .in("user_id", textIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null });

    const userPlaylistsPromise = textIds.length > 0
      ? supabaseAdmin
          .from("playlists")
          .select("*")
          .in("user_id", textIds)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null });

    const recentlyPlayedPromise = uuidIds.length > 0
      ? supabaseAdmin
          .from("recently_played")
          .select(`
            *,
            songs (*)
          `)
          .in("user_id", uuidIds)
          .order("played_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [], error: null });

    const favoritesPromise = uuidIds.length > 0
      ? supabaseAdmin
          .from("favorites")
          .select(`
            *,
            songs (*)
          `)
          .in("user_id", uuidIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null });

    const historyPromise = uuidIds.length > 0
      ? supabaseAdmin
          .from("history")
          .select(`
            *,
            songs (*),
            video_songs (*)
          `)
          .in("user_id", uuidIds)
          .order("played_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [], error: null });

    const [likedSongs, userPlaylists, recentlyPlayed, favorites, history] = await Promise.all([
      likedSongsPromise,
      userPlaylistsPromise,
      recentlyPlayedPromise,
      favoritesPromise,
      historyPromise,
    ]);

    const mapSongs = (data: Array<{ songs?: LibrarySong; video_songs?: LibrarySong }> | null) =>
      (data || [])
        .map((item) => item.songs || item.video_songs)
        .filter((s): s is LibrarySong => Boolean(s));

    return {
      likedSongs: mapSongs(likedSongs.data),
      playlists: userPlaylists.data || [],
      recentlyPlayed: mapSongs(recentlyPlayed.data),
      favorites: mapSongs(favorites.data),
      history: mapSongs(history.data),
    };
  } catch (error) {
    console.error("Failed to fetch library data:", error);
    return {
      likedSongs: [],
      playlists: [],
      recentlyPlayed: [],
      favorites: [],
      history: [],
    };
  }
}

export async function getUserStats(userId: string) {
  try {
    const { textIds, uuidIds } = await resolveUserIdentity(userId);

    const [likedCount, playlistCount, recentCount, favoritesCount] = await Promise.all([
      textIds.length > 0
        ? supabaseAdmin
            .from("likes")
            .select("*", { count: "exact", head: true })
            .in("user_id", textIds)
        : Promise.resolve({ count: 0, error: null }),

      textIds.length > 0
        ? supabaseAdmin
            .from("playlists")
            .select("*", { count: "exact", head: true })
            .in("user_id", textIds)
            .is("deleted_at", null)
        : Promise.resolve({ count: 0, error: null }),

      uuidIds.length > 0
        ? supabaseAdmin
            .from("recently_played")
            .select("*", { count: "exact", head: true })
            .in("user_id", uuidIds)
        : Promise.resolve({ count: 0, error: null }),

      uuidIds.length > 0
        ? supabaseAdmin
            .from("favorites")
            .select("*", { count: "exact", head: true })
            .in("user_id", uuidIds)
        : Promise.resolve({ count: 0, error: null }),
    ]);

    return {
      likedSongs: likedCount.count || 0,
      playlists: playlistCount.count || 0,
      recentlyPlayed: recentCount.count || 0,
      favorites: favoritesCount.count || 0,
    };
  } catch (error) {
    console.error("Failed to fetch user stats:", error);
    return {
      likedSongs: 0,
      playlists: 0,
      recentlyPlayed: 0,
      favorites: 0,
    };
  }
}
