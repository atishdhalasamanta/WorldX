"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { type Song } from "./songs";

export type SongVersion = {
  id: string;
  song_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  changed_fields: string[];
  changed_by: string | null;
  change_reason: string | null;
  created_at: string;
};

export async function getSongVersions(songId: string): Promise<SongVersion[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("song_versions")
      .select("*")
      .eq("song_id", songId)
      .order("version_number", { ascending: false });

    if (error) throw error;

    return (data || []) as SongVersion[];
  } catch (error) {
    logSupabaseError({
      table: "song_versions",
      operation: "getSongVersions",
      query: `select where song_id=${songId}`,
      error,
    });
    return [];
  }
}

export async function getSongVersion(songId: string, versionId: string): Promise<SongVersion | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("song_versions")
      .select("*")
      .eq("song_id", songId)
      .eq("id", versionId)
      .single();

    if (error) throw error;

    return (data || null) as SongVersion | null;
  } catch (error) {
    logSupabaseError({
      table: "song_versions",
      operation: "getSongVersion",
      query: `select where song_id=${songId} and id=${versionId}`,
      error,
    });
    return null;
  }
}

export async function saveSongVersion(
  songId: string,
  changedBy: string | null,
  changeReason?: string | null
): Promise<SongVersion | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("create_song_version", {
      p_song_id: songId,
      p_changed_by: changedBy || null,
      p_change_reason: changeReason || null,
    });

    if (error) throw error;

    const versionId = data as string;

    const { data: version, error: fetchError } = await supabaseAdmin
      .from("song_versions")
      .select("*")
      .eq("id", versionId)
      .single();

    if (fetchError) throw fetchError;

    return (version || null) as SongVersion | null;
  } catch (error) {
    logSupabaseError({
      table: "song_versions",
      operation: "saveSongVersion",
      query: `rpc create_song_version for song_id=${songId}`,
      error,
    });
    return null;
  }
}

export async function restoreSongVersion(songId: string, versionId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const version = await getSongVersion(songId, versionId);
    if (!version) {
      return { success: false, error: "Version not found" };
    }

    const snapshot = version.snapshot;

    const updates: Record<string, unknown> = {};
    const updatableFields = [
      "title", "artist", "artist_id", "album", "album_id",
      "genre", "language", "mood", "tags", "duration",
      "audio_url", "audio_storage_path", "audio_public_id",
      "video_url", "video_storage_path", "video_public_id",
      "has_video", "video_thumbnail",
      "thumbnail", "thumbnail_storage_path", "thumbnail_public_id",
      "cover_url", "cover_storage_path", "cover_public_id",
      "lyrics", "lyrics_type", "description",
      "status", "featured", "is_featured", "is_trending",
      "is_recommended", "published", "visibility",
      "display_order", "published_at", "deleted_at",
      "release_date", "metadata", "explicit",
      "theme_color", "custom_theme",
    ];

    for (const field of updatableFields) {
      if (field in snapshot) {
        updates[field] = snapshot[field];
      }
    }

    const { error } = await supabaseAdmin
      .from("songs")
      .update(updates)
      .eq("id", songId);

    if (error) throw error;

    await saveSongVersion(songId, null, `Restored to version ${version.version_number}`);

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "song_versions",
      operation: "restoreSongVersion",
      query: `restore version ${versionId} for song ${songId}`,
      error,
    });
    return { success: false, error: "Failed to restore version" };
  }
}

export async function getSongWithVersions(songId: string): Promise<{ song: Song; versions: SongVersion[] } | null> {
  try {
    const [songResult, versionsResult] = await Promise.allSettled([
      supabaseAdmin.from("songs").select("*").eq("id", songId).single(),
      supabaseAdmin.from("song_versions").select("*").eq("song_id", songId).order("version_number", { ascending: false }),
    ]);

    let song: Song | null = null;
    if (songResult.status === "fulfilled") {
      const { data, error } = songResult.value;
      if (!error && data) {
        song = data as Song;
      }
    }

    let versions: SongVersion[] = [];
    if (versionsResult.status === "fulfilled") {
      const { data, error } = versionsResult.value;
      if (!error && data) {
        versions = data as SongVersion[];
      }
    }

    if (!song) return null;

    return { song, versions };
  } catch (error) {
    console.error("Failed to fetch song with versions:", error);
    return null;
  }
}
