import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { deleteFile } from "./storage";

export interface Playlist {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  cover_url?: string;
  visibility: 'public' | 'private';
  is_admin_playlist?: boolean;
  followers?: number;
  is_featured?: boolean;
  song_count?: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface PlaylistSong {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at?: string;
  created_at?: string;
  song?: {
    id: string;
    title: string;
    artist: string;
    album?: string | null;
    cover_url?: string | null;
    image_url?: string | null;
    duration?: number | null;
    audio_url?: string | null;
    video_url?: string | null;
    has_video?: boolean | null;
    lyrics?: string | null;
    genre?: string | null;
    language?: string | null;
  };
}

export interface CreatePlaylistPayload {
  title: string;
  description?: string;
  cover_url?: string;
  cover_storage_path?: string;
  cover_public_id?: string;
  visibility?: 'public' | 'private';
}

export interface UpdatePlaylistPayload {
  title?: string;
  description?: string | null;
  cover_url?: string | null;
  cover_storage_path?: string | null;
  cover_public_id?: string | null;
  visibility?: 'public' | 'private';
}

const PLAYLISTS_TABLE = "playlists";
const PLAYLIST_SONGS_TABLE = "playlist_songs";

export function extractStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = "/storage/v1/object/public/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length).split("/").slice(1).join("/");
}

export async function deletePlaylist(id: string): Promise<{ error: string | null }> {
  const { data: playlist, error: fetchError } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .select("cover_url")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }

  if (playlist?.cover_url) {
    const path = extractStoragePath(playlist.cover_url);
    if (path) {
      const { error: storageError } = await deleteFile(path);
      if (storageError) {
        console.error("[playlists] deletePlaylist cover cleanup error:", storageError);
      }
    }
  }

  const { error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .delete()
    .eq("id", id);

  return { error: error?.message ?? null };
}

export async function getUserPlaylists(userId: string): Promise<Playlist[]> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[playlists] getUserPlaylists error:", error);
    return [];
  }
  return (data as Playlist[]) ?? [];
}

export async function getPublicPlaylists(): Promise<Playlist[]> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .select("*")
    .eq("visibility", "public")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[playlists] getPublicPlaylists error:", error);
    return [];
  }
  return (data as Playlist[]) ?? [];
}

export async function getPlaylistById(id: string): Promise<(Playlist & { songs: PlaylistSong[] }) | null> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[playlists] getPlaylistById error:", error);
    return null;
  }
  if (!data) return null;

  const songs = await getPlaylistSongs(id);
  return { ...(data as Playlist), songs };
}

export async function createPlaylist(userId: string, payload: CreatePlaylistPayload): Promise<{ playlist: Playlist | null; error: string | null }> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      cover_url: payload.cover_url || null,
      cover_storage_path: payload.cover_storage_path || null,
      cover_public_id: payload.cover_public_id || null,
      visibility: payload.visibility || "private",
    })
    .select("*")
    .single();

  if (error) {
    return { playlist: null, error: error.message };
  }
  return { playlist: data as Playlist, error: null };
}

export async function updatePlaylist(id: string, updates: UpdatePlaylistPayload): Promise<{ error: string | null }> {
  const cleanUpdates: Record<string, unknown> = {};

  if (updates.title !== undefined) cleanUpdates.title = updates.title.trim();
  if (updates.description !== undefined) cleanUpdates.description = updates.description?.trim() || null;
  if (updates.cover_url !== undefined) cleanUpdates.cover_url = updates.cover_url;
  if (updates.cover_storage_path !== undefined) cleanUpdates.cover_storage_path = updates.cover_storage_path;
  if (updates.cover_public_id !== undefined) cleanUpdates.cover_public_id = updates.cover_public_id;
  if (updates.visibility !== undefined) cleanUpdates.visibility = updates.visibility;

  const { error } = await supabaseAdmin
    .from(PLAYLISTS_TABLE)
    .update(cleanUpdates)
    .eq("id", id);

  return { error: error?.message ?? null };
}

// ---------------------------------------------------------------------------
// Playlist Songs
// ---------------------------------------------------------------------------

export async function addSongToPlaylist(playlistId: string, songId: string, position: number = 0): Promise<{ playlistSong: PlaylistSong | null; error: string | null }> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLIST_SONGS_TABLE)
    .insert({
      playlist_id: playlistId,
      song_id: songId,
      position,
    })
    .select("*")
    .single();

  if (error) {
    return { playlistSong: null, error: error.message };
  }
  return { playlistSong: data as PlaylistSong, error: null };
}

export async function removeSongFromPlaylist(playlistId: string, songId: string): Promise<{ error: string | null }> {
  const { error } = await supabaseAdmin
    .from(PLAYLIST_SONGS_TABLE)
    .delete()
    .eq("playlist_id", playlistId)
    .eq("song_id", songId)
    .not("song_id", "is", null);

  return { error: error?.message ?? null };
}

export async function getPlaylistSongs(playlistId: string): Promise<PlaylistSong[]> {
  const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
    .from(PLAYLIST_SONGS_TABLE)
    .select("id, playlist_id, song_id, position, added_at")
    .eq("playlist_id", playlistId)
    .not("song_id", "is", null)
    .order("position", { ascending: true });

  if (playlistSongsError) {
    console.error("[playlists] playlist_songs query failed", {
      playlistId,
      error: playlistSongsError,
    });
    throw playlistSongsError;
  }

  const songIds = playlistSongRows
    .map((row) => row.song_id)
    .filter(Boolean);

  if (songIds.length === 0) {
    return [];
  }

  const { data: songsData, error: songsError } = await supabaseAdmin
    .from("songs")
    .select("*")
    .in("id", songIds);

  if (songsError) {
    console.error("[playlists] songs query failed", {
      songIds,
      error: songsError,
    });
    throw songsError;
  }

  const songMap = new Map(
    (songsData ?? []).map((song) => [song.id, song])
  );

  return playlistSongRows
    .map((row) => ({
      ...row,
      song: songMap.get(row.song_id),
    }))
    .filter((row) => row.song != null);
}

export async function isSongInPlaylist(playlistId: string, songId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from(PLAYLIST_SONGS_TABLE)
    .select("id")
    .eq("playlist_id", playlistId)
    .eq("song_id", songId)
    .maybeSingle();

  if (error) {
    console.error("[playlists] isSongInPlaylist error:", error);
    return false;
  }

  return Boolean(data);
}
