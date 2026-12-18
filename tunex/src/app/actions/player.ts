"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getSongById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("id", id)
      .eq("published", true)
      .is("deleted_at", null)
      .single();

    if (error) throw error;

    return data;
  } catch (error) {
    console.error("Failed to fetch song:", error);
    throw error;
  }
}

export async function incrementSongPlayCount(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("songs")
      .select("plays")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("songs")
        .update({ plays: (current.plays || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment song play count:", error);
  }
}

export async function getSongQueue(songIds: string[]) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .in("id", songIds)
      .eq("published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error("Failed to fetch song queue:", error);
    return [];
  }
}

export async function getPlaylistSongs(playlistId: string) {
  try {
    const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
      .from("playlist_songs")
      .select("id, playlist_id, song_id, position, added_at")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    if (playlistSongsError) throw playlistSongsError;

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

    if (songsError) throw songsError;

    return songsData || [];
  } catch (error) {
    console.error("Failed to fetch playlist songs:", error);
    return [];
  }
}

export async function getAlbumSongs(albumId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("album_id", albumId)
      .eq("published", true)
      .is("deleted_at", null)
      .order("track_number", { ascending: true });

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error("Failed to fetch album songs:", error);
    return [];
  }
}

export async function getArtistSongs(artistId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("song_artists")
      .select(`
        songs!inner (*)
      `)
      .eq("artist_id", artistId)
      .eq("songs.published", true)
      .is("songs.deleted_at", null)
      .order("songs.created_at", { ascending: false });

    if (error) throw error;

    return (data as Array<{ songs: Array<Record<string, unknown>> }>)?.map(d => d.songs[0]).filter(Boolean) || [];
  } catch (error) {
    console.error("Failed to fetch artist songs:", error);
    return [];
  }
}

export async function addToRecentlyPlayed(userId: string, songId: string) {
  try {
    // Check if already exists
    const { data: existing } = await supabaseAdmin
      .from("recently_played")
      .select("*")
      .eq("user_id", userId)
      .eq("song_id", songId)
      .single();

    if (existing) {
      // Update timestamp
      await supabaseAdmin
        .from("recently_played")
        .update({ played_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      // Insert new
      await supabaseAdmin
        .from("recently_played")
        .insert({
          user_id: userId,
          song_id: songId,
          played_at: new Date().toISOString(),
        });
    }
  } catch (error) {
    console.error("Failed to add to recently played:", error);
  }
}
