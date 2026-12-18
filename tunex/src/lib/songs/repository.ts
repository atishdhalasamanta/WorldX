import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  resolveAndLinkSongArtists,
  loadArtistIndexSnapshot,
} from "@/lib/artists/auto-detect";
import { splitArtistSegment, type ArtistRole } from "@/lib/artists/normalization";

const TABLE = "songs";
const SONG_ARTISTS_TABLE = "song_artists";

/**
 * Safely split collaboration credits on commas, ampersands, and standalone "and"
 * while preserving legitimate artist names that contain these characters.
 */
export function splitArtistCredits(artistString: string): string[] {
  if (!artistString || typeof artistString !== "string") {
    return [];
  }
  const parts = splitArtistSegment(artistString);
  return Array.from(new Set(parts));
}

export async function resolveManualArtists(
  manualNames: string[],
): Promise<string[]> {
  const normalized = manualNames
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  if (normalized.length === 0) return [];

  const snapshot = await loadArtistIndexSnapshot();
  const result = await resolveAndLinkSongArtists({
    manual_artists: normalized,
    source: "manual",
    enrichInBackground: true,
    indexSnapshot: snapshot,
  });

  return result.artistIds;
}

function normalizeDuration(value: unknown): number | null {
  const raw = Number(value);
  if (!Number.isFinite(raw) || raw < 0) return null;
  return Math.round(raw);
}

export type SongArtist = {
  id?: string;
  song_id: string;
  artist_id: string;
  position: number;
  created_at: string;
  artists: Array<{
    id: string;
    name: string;
    slug: string;
    photo_url?: string;
  }>;
};

export type Song = {
  id: string;
  title: string;
  artist: string; // legacy field, kept for backward compatibility
  artist_id?: string; // legacy field, kept for backward compatibility (primary artist)
  artist_ids?: string[]; // new: all artist IDs
  artists?: Array<{
    id: string;
    name: string;
    slug: string;
    photo_url?: string;
  }>; // new: flat artist list for UI
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  movie_name?: string | null;
  genre: string;
  language?: string;
  mood?: string;
  tags?: string[];
  duration?: number;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  audio_public_id?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  video_public_id?: string | null;
  has_video?: boolean;
  video_thumbnail?: string | null;
  video_duration?: number;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string | null;
  thumbnail?: string | null;
  thumbnail_url?: string | null;
  thumbnail_storage_path?: string | null;
  image_url?: string | null;
  cover_url?: string | null;
  cover_storage_path?: string | null;
  cover_public_id?: string | null;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  status: "active" | "inactive" | "draft" | "pending" | "approved" | "rejected";
  featured: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string;
  deleted_at?: string;
  plays: number;
  likes: number;
  release_date?: string;
  metadata?: Record<string, unknown>;
  explicit?: boolean;
  theme_color?: string;
  created_at: string;
  updated_at: string;
};

export type CreateSongPayload = {
  title: string;
  artist: string; // primary artist name (legacy)
  artist_id?: string; // primary artist ID (legacy)
  artist_ids?: string[]; // new: all artist IDs
  manual_artists?: string[]; // manual artist names to resolve/create
  featured_artists?: string; // legacy comma-separated featured artists
  composer?: string;
  producer?: string;
  lyricist?: string;
  credits?: Array<{ role?: string; name?: string }>;
  album?: string;
  genre: string;
  language: string;
  mood?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  description?: string;
  cover_url?: string | null;
  audio_url?: string | null;
  cover_storage_path?: string | null;
  audio_storage_path?: string | null;
  cover_public_id?: string | null;
  audio_public_id?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  video_public_id?: string | null;
  video_thumbnail?: string | null;
  has_video?: boolean;
  video_duration?: number | null;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string | null;
  duration?: number | null;
  explicit?: boolean;
  movie_id?: string | null;
  created_by?: string | null;
  theme_color?: string;
  custom_theme?: Record<string, unknown> | null;
};

export type UpdateSongPayload = {
  title?: string;
  artist?: string;
  artist_id?: string;
  artist_ids?: string[];
  manual_artists?: string[];
  featured_artists?: string;
  composer?: string;
  producer?: string;
  lyricist?: string;
  credits?: Array<{ role?: string; name?: string }>;
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  genre?: string;
  language?: string;
  mood?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  description?: string;
  cover_url?: string | null;
  image_url?: string | null;
  thumbnail?: string | null;
  thumbnail_url?: string | null;
  audio_url?: string | null;
  cover_storage_path?: string | null;
  audio_storage_path?: string | null;
  cover_public_id?: string | null;
  audio_public_id?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  video_public_id?: string | null;
  video_thumbnail?: string | null;
  has_video?: boolean;
  video_duration?: number | null;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string | null;
  duration?: number | null;
  explicit?: boolean;
  theme_color?: string;
  custom_theme?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
};

// ---------------------------------------------------------------------------
// Helper: Get artist associations for a song
// ---------------------------------------------------------------------------
export async function getSongArtists(songId: string): Promise<SongArtist[]> {
  const { data, error } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .select(
      `
      song_id,
      artist_id,
      position,
      role,
      roles,
      created_at,
      artists!inner (
        id,
        name,
        slug,
        photo_url
      )
    `,
    )
    .eq("song_id", songId)
    .order("position", { ascending: true });

  if (error) {
    console.error("[songs] getSongArtists error:", error);
    return [];
  }

  return (data as unknown as SongArtist[]) ?? [];
}

// ---------------------------------------------------------------------------
// Helper: Sync artist associations for a song
// ---------------------------------------------------------------------------
export async function syncSongArtists(
  songId: string,
  artistIds: string[],
  primaryArtistId?: string,
  roleMap?: Map<string, { role: ArtistRole; roles: ArtistRole[] }>,
): Promise<{ error: string | null }> {
  const uniqueArtistIds = [...new Set(artistIds)];
  const orderedArtistIds =
    primaryArtistId && uniqueArtistIds.includes(primaryArtistId)
      ? [
          primaryArtistId,
          ...uniqueArtistIds.filter((id) => id !== primaryArtistId),
        ]
      : uniqueArtistIds;

  const links = orderedArtistIds.map((artistId, index) => {
    const entry = roleMap?.get(artistId);
    const defaultRole: ArtistRole = index === 0 ? "primary" : "collaborator";
    return {
      artist_id: artistId,
      position: index,
      role: entry?.role || defaultRole,
      roles: entry?.roles || [entry?.role || defaultRole],
    };
  });

  const { error: rpcError } = await supabaseAdmin.rpc("sync_song_artists_atomic", {
    p_song_id: songId,
    p_links: links,
  });

  if (!rpcError) {
    return { error: null };
  }

  // Fallback for environments where RPC hasn't propagated yet
  if (orderedArtistIds.length === 0) {
    const { error } = await supabaseAdmin
      .from(SONG_ARTISTS_TABLE)
      .delete()
      .eq("song_id", songId);
    return { error: error?.message ?? null };
  }

  const { error: delError } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .delete()
    .eq("song_id", songId)
    .not("artist_id", "in", `(${orderedArtistIds.map((id) => `"${id}"`).join(",")})`);

  if (delError) {
    return { error: delError.message };
  }

  const { error: upsertError } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .upsert(
      links.map((l) => ({
        song_id: songId,
        artist_id: l.artist_id,
        position: l.position,
        role: l.role,
        roles: l.roles,
      })),
      { onConflict: "song_id,artist_id" },
    );

  return { error: upsertError?.message ?? null };
}

// ---------------------------------------------------------------------------
// Get all songs with artist associations
// ---------------------------------------------------------------------------
export async function getAllSongs(): Promise<Song[]> {
  const { data: songs, error } = await supabaseAdmin
    .from(TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[songs] getAllSongs error:", error);
    return [];
  }

  const songList = (songs as Song[]) ?? [];
  if (songList.length === 0) return [];

  // Fetch artist associations for all songs
  const songIds = songList.map((s) => s.id);
  const { data: associations } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .select(
      `
      song_id,
      artist_id,
      position,
      created_at,
      artists!inner (
        id,
        name,
        slug,
        photo_url
      )
    `,
    )
    .in("song_id", songIds)
    .order("position", { ascending: true });

  // Group by song_id
  const associationsBySong = new Map<string, SongArtist[]>();
  (associations ?? []).forEach((a) => {
    const songId = a.song_id;
    if (!associationsBySong.has(songId)) {
      associationsBySong.set(songId, []);
    }
    associationsBySong.get(songId)!.push(a as unknown as SongArtist);
  });

  // Merge into songs
  return songList.map((song) => ({
    ...song,
    artist_ids:
      associationsBySong.get(song.id)?.map((a) => a.artist_id) ??
      (song.artist_id ? [song.artist_id] : []),
    artists:
      associationsBySong
        .get(song.id)
        ?.map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as SongArtist["artists"][number])))
        .filter(Boolean) ?? [],
  }));
}

// ---------------------------------------------------------------------------
// Get song by ID with artist associations
// ---------------------------------------------------------------------------
export async function getSongById(id: string): Promise<Song | null> {
  const { data: song, error } = await supabaseAdmin
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !song) {
    return null;
  }

  const songArtists = await getSongArtists(id);

  return {
    ...(song as Song),
    artist_ids: songArtists.map((a) => a.artist_id),
    artists: songArtists
      .map((a) => (Array.isArray(a.artists) ? a.artists[0] : (a.artists as unknown as SongArtist["artists"][number])))
      .filter(Boolean),
  };
}

// ---------------------------------------------------------------------------
// Create song with multi-artist auto-detection & linking
// ---------------------------------------------------------------------------
export async function createSong(
  payload: CreateSongPayload,
): Promise<{ song: Song | null; error: string | null }> {
  const detection = await resolveAndLinkSongArtists({
    artist: payload.artist,
    artist_id: payload.artist_id,
    artist_ids: payload.artist_ids,
    manual_artists: payload.manual_artists,
    featured_artists: payload.featured_artists,
    composer: payload.composer,
    producer: payload.producer,
    lyricist: payload.lyricist,
    credits: payload.credits,
    source: "song_upload",
    adminId: payload.created_by || null,
    enrichInBackground: true,
  });

  const allArtistIds = detection.artistIds;

  if (allArtistIds.length === 0) {
    return { song: null, error: "At least one artist is required" };
  }

  // Primary artist is the first resolved primary/lead artist
  const primaryArtistId = detection.primaryArtistId || allArtistIds[0];

  const { data: song, error } = await supabaseAdmin
    .from(TABLE)
    .insert({
      title: payload.title.trim(),
      artist: payload.artist.trim() || detection.primaryArtistName || "Unknown Artist", // legacy: primary artist name
      artist_id: primaryArtistId, // legacy: primary artist ID
      featured_artists: payload.featured_artists?.trim() || null,
      composer: payload.composer?.trim() || null,
      lyricist: payload.lyricist?.trim() || null,
      album: payload.album?.trim() || null,
      genre: payload.genre.trim(),
      language: payload.language.trim(),
      mood: payload.mood?.trim() || null,
      lyrics: payload.lyrics?.trim() || null,
      lyrics_type: payload.lyrics_type || "plain",
      description: payload.description?.trim() || null,
      cover_url: payload.cover_url || null,
      image_url: payload.cover_url || null,
      thumbnail: payload.cover_url || null,
      thumbnail_url: payload.cover_url || null,
      audio_url: payload.audio_url || "",
      cover_storage_path: payload.cover_storage_path || null,
      thumbnail_storage_path: payload.cover_storage_path || null,
      audio_storage_path: payload.audio_storage_path || null,
      cover_public_id: payload.cover_public_id || null,
      audio_public_id: payload.audio_public_id || null,
      video_url: payload.video_url || null,
      video_storage_path: payload.video_storage_path || null,
      video_public_id: payload.video_public_id || null,
      video_thumbnail: payload.video_thumbnail || null,
      has_video: payload.has_video ?? false,
      video_duration: normalizeDuration(payload.video_duration),
      video_source_type: payload.video_source_type || "upload",
      youtube_video_id: payload.youtube_video_id || null,
      duration: normalizeDuration(payload.duration),
      explicit: payload.explicit ?? false,
      movie_id: payload.movie_id || null,
      created_by: payload.created_by || null,
      theme_color: payload.theme_color || "rose",
      custom_theme: payload.custom_theme || null,
      metadata: payload.producer ? { producer: payload.producer.trim() } : {},
    })
    .select("*")
    .single();

  if (error) {
    return { song: null, error: error.message };
  }

  // Create artist associations with roles atomically
  const roleMap = new Map(
    detection.links.map((l) => [l.artist_id, { role: l.role, roles: l.roles }]),
  );
  const syncResult = await syncSongArtists(
    song.id,
    allArtistIds,
    primaryArtistId,
    roleMap,
  );
  if (syncResult.error) {
    console.error(
      "[songs] Failed to sync artists for new song:",
      syncResult.error,
    );
  }

  // Return song with associations
  const songWithArtists = await getSongById(song.id);
  return { song: songWithArtists, error: null };
}

// ---------------------------------------------------------------------------
// Update song with multi-artist support
// ---------------------------------------------------------------------------
export async function updateSong(
  id: string,
  updates: UpdateSongPayload,
): Promise<{ error: string | null }> {
  const cleanUpdates: Record<string, unknown> = {};

  if (updates.title !== undefined) cleanUpdates.title = updates.title.trim();
  if (updates.artist !== undefined) cleanUpdates.artist = updates.artist.trim();
  if (updates.artist_id !== undefined)
    cleanUpdates.artist_id = updates.artist_id?.trim() || null;
  if (updates.featured_artists !== undefined)
    cleanUpdates.featured_artists = updates.featured_artists?.trim() || null;
  if (updates.album !== undefined)
    cleanUpdates.album = updates.album?.trim() || null;
  if (updates.album_id !== undefined)
    cleanUpdates.album_id = updates.album_id?.trim() || null;
  if (updates.movie_id !== undefined) cleanUpdates.movie_id = updates.movie_id;
  if (updates.genre !== undefined) cleanUpdates.genre = updates.genre.trim();
  if (updates.language !== undefined)
    cleanUpdates.language = updates.language.trim();
  if (updates.mood !== undefined)
    cleanUpdates.mood = updates.mood?.trim() || null;
  if (updates.lyrics !== undefined)
    cleanUpdates.lyrics = updates.lyrics?.trim() || null;
  if (updates.lyrics_type !== undefined)
    cleanUpdates.lyrics_type = updates.lyrics_type;
  if (updates.description !== undefined)
    cleanUpdates.description = updates.description?.trim() || null;
  if (updates.cover_url !== undefined) {
    cleanUpdates.cover_url = updates.cover_url;
    cleanUpdates.image_url = updates.cover_url;
    if (updates.cover_url === null) {
      cleanUpdates.thumbnail = null;
      cleanUpdates.thumbnail_url = null;
      cleanUpdates.thumbnail_storage_path = null;
      cleanUpdates.cover_public_id = null;
      cleanUpdates.cover_storage_path = null;
    }
  }
  if ((updates as Record<string, unknown>).image_url !== undefined) {
    cleanUpdates.image_url = (updates as Record<string, unknown>).image_url;
  }
  if (updates.audio_url !== undefined)
    cleanUpdates.audio_url = updates.audio_url;
  if (updates.cover_storage_path !== undefined)
    cleanUpdates.cover_storage_path = updates.cover_storage_path;
  if (updates.audio_storage_path !== undefined)
    cleanUpdates.audio_storage_path = updates.audio_storage_path;
  if (updates.cover_public_id !== undefined)
    cleanUpdates.cover_public_id = updates.cover_public_id;
  if (updates.audio_public_id !== undefined)
    cleanUpdates.audio_public_id = updates.audio_public_id;
  if (updates.video_url !== undefined)
    cleanUpdates.video_url = updates.video_url;
  if (updates.video_storage_path !== undefined)
    cleanUpdates.video_storage_path = updates.video_storage_path;
  if (updates.video_public_id !== undefined)
    cleanUpdates.video_public_id = updates.video_public_id;
  if (updates.video_thumbnail !== undefined)
    cleanUpdates.video_thumbnail = updates.video_thumbnail;
  if (updates.has_video !== undefined)
    cleanUpdates.has_video = updates.has_video;
  if (updates.video_duration !== undefined)
    cleanUpdates.video_duration = normalizeDuration(updates.video_duration);
  if (updates.video_source_type !== undefined)
    cleanUpdates.video_source_type = updates.video_source_type;
  if (updates.youtube_video_id !== undefined)
    cleanUpdates.youtube_video_id = updates.youtube_video_id;
  if (updates.duration !== undefined)
    cleanUpdates.duration = normalizeDuration(updates.duration);
  if (updates.explicit !== undefined) cleanUpdates.explicit = updates.explicit;
  if (updates.theme_color !== undefined)
    cleanUpdates.theme_color = updates.theme_color;
  if (updates.custom_theme !== undefined)
    cleanUpdates.custom_theme = updates.custom_theme;
  if (updates.metadata !== undefined) cleanUpdates.metadata = updates.metadata;

  // Update the song
  const { error } = await supabaseAdmin
    .from(TABLE)
    .update(cleanUpdates)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  // Sync artist associations if artist fields are provided
  if (
    updates.artist_ids !== undefined ||
    updates.artist_id !== undefined ||
    updates.manual_artists !== undefined ||
    updates.featured_artists !== undefined ||
    updates.composer !== undefined ||
    updates.producer !== undefined ||
    updates.lyricist !== undefined ||
    updates.artist !== undefined
  ) {
    const detection = await resolveAndLinkSongArtists({
      songId: id,
      artist: updates.artist,
      artist_id: updates.artist_id,
      artist_ids: updates.artist_ids,
      manual_artists: updates.manual_artists,
      featured_artists: updates.featured_artists,
      composer: updates.composer,
      producer: updates.producer,
      lyricist: updates.lyricist,
      credits: updates.credits,
      source: "song_edit",
      enrichInBackground: true,
    });
    if (detection.primaryArtistId && !cleanUpdates.artist_id) {
      await supabaseAdmin
        .from(TABLE)
        .update({ artist_id: detection.primaryArtistId })
        .eq("id", id);
    }
  }

  return { error: null };
}

// ---------------------------------------------------------------------------
// Delete song (cascades to song_artists via FK)
// ---------------------------------------------------------------------------
export async function deleteSong(
  id: string,
): Promise<{ error: string | null }> {
  // song_artists has ON DELETE CASCADE, so associations are auto-deleted
  const { error } = await supabaseAdmin.from(TABLE).delete().eq("id", id);

  return { error: error?.message ?? null };
}

// ---------------------------------------------------------------------------
// Get songs by artist ID (using song_artists relationship)
// ---------------------------------------------------------------------------
export async function getSongsByArtistId(artistId: string): Promise<Song[]> {
  const { data, error } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .select(
      `
      song_id,
      position,
      songs!inner (*)
    `,
    )
    .eq("artist_id", artistId)
    .eq("songs.published", true)
    .is("songs.deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    console.error("[songs] getSongsByArtistId error:", error);
    return [];
  }

  return (
    (
      data as unknown as { song_id: string; position: number; songs: Song }[]
    ).map((d) => d.songs) ?? []
  );
}

// ---------------------------------------------------------------------------
// Get songs by multiple artist IDs (for search/filtering)
// ---------------------------------------------------------------------------
export async function getSongsByArtistIds(
  artistIds: string[],
): Promise<Song[]> {
  if (artistIds.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from(SONG_ARTISTS_TABLE)
    .select(
      `
      song_id,
      position,
      songs!inner (*)
    `,
    )
    .in("artist_id", artistIds)
    .eq("songs.published", true)
    .is("songs.deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    console.error("[songs] getSongsByArtistIds error:", error);
    return [];
  }

  // Deduplicate by song_id
  const seen = new Set<string>();
  return (
    data as unknown as { song_id: string; position: number; songs: Song }[]
  )
    .filter((d) => {
      if (seen.has(d.song_id)) return false;
      seen.add(d.song_id);
      return true;
    })
    .map((d) => d.songs);
}
