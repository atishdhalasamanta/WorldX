"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";
import { uploadCoverFile, deleteFile } from "@/lib/playlists/storage";
import {
  resolveEntityImageCreate,
  resolveEntityImageUpdate,
  safeDeleteCloudinaryAsset,
} from "@/lib/cloudinary/image-service.server";
import {
  COVER_ALLOWED_TYPES,
  COVER_MAX_BYTES,
  PLAYLIST_MAX_SONGS,
  PLAYLIST_TYPES,
  findInvalidThemeColor,
  isUuid,
  normalizePlaylistName,
  validateCoverUrl,
  validatePlaylistDescription,
  validatePlaylistName,
  type StudioFieldErrors,
  type StudioPayload,
  type StudioResult,
} from "@/lib/playlists/studio";



export type Playlist = {
  id: string;
  user_id?: string;
  title: string;
  slug?: string;
  description?: string;
  cover_url?: string;
  cover_storage_path?: string;
  cover_public_id?: string | null;
  visibility: "public" | "private";
  is_official: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  display_order: number;
  published: boolean;
  is_active: boolean;
  published_at?: string;
  deleted_at?: string;
  followers: number;
  tags?: string[];
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  song_count?: number;
}

export type PlaylistFilters = {
  search?: string;
  is_official?: boolean;
  is_featured?: boolean;
  published?: boolean;
  is_active?: boolean;
  user_id?: string;
};

// ==============================
// HELPERS
// ==============================

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

async function ensureUniqueSlug(slug: string, excludeId?: string): Promise<string> {
  let finalSlug = slug;
  let counter = 1;

  while (true) {
    let query = supabaseAdmin
      .from("playlists")
      .select("id")
      .eq("slug", finalSlug);

    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data, error } = await query.single();

    if (error || !data) {
      return finalSlug;
    }

    finalSlug = `${slug}-${counter}`;
    counter++;
  }
}

export async function getPlaylists(filters: PlaylistFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("playlists")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    if (filters.is_official !== undefined) {
      query = query.eq("is_official", filters.is_official);
    }

    if (filters.is_featured !== undefined) {
      query = query.eq("is_featured", filters.is_featured);
    }

    if (filters.published !== undefined) {
      query = query.eq("published", filters.published);
    }

    if (filters.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active);
    }

    if (filters.user_id) {
      query = query.eq("user_id", filters.user_id);
    }

    const { data, error } = await query;

    if (error) throw error;

    const playlists = (data || []) as Playlist[];

    if (playlists.length === 0) {
      return playlists;
    }

    const playlistIds = playlists.map((p) => p.id);
    const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
      .from("playlist_songs")
      .select("playlist_id")
      .in("playlist_id", playlistIds)
      .not("song_id", "is", null);

    if (playlistSongsError) {
      console.error("[playlists] getPlaylists playlist_songs count query failed", {
        playlistIds,
        error: playlistSongsError,
      });
    }

    const counts: Record<string, number> = {};

    if (playlistSongRows) {
      for (const item of playlistSongRows) {
        counts[item.playlist_id] = (counts[item.playlist_id] || 0) + 1;
      }
    }

    return playlists.map((p) => ({
      ...p,
      song_count: counts[p.id] ?? p.song_count ?? 0,
    }));
  } catch (error) {
    console.error("Failed to fetch playlists:", error);
    throw error;
  }
}

export async function getPlaylistById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Playlist;
  } catch (error) {
    console.error("Failed to fetch playlist:", error);
    throw error;
  }
}

export async function getPlaylistBySlug(slug: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .select("*")
      .eq("slug", slug)
      .single();

    if (error) throw error;

    return data as Playlist;
  } catch (error) {
    console.error("Failed to fetch playlist by slug:", error);
    throw error;
  }
}

export async function createPlaylist(playlist: Partial<Playlist>) {
  try {
    const slugInput = playlist.slug || generateSlug(playlist.title || "");
    const slug = await ensureUniqueSlug(slugInput);

    const admin = await getServerAdmin();
    const userId = admin?.supabase_user_id || null;
    const user_id = playlist.user_id || userId;

    if (!user_id) {
      throw new Error("User ID is required to create a playlist");
    }

    const { data, error } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id,
        title: playlist.title,
        slug,
        description: playlist.description,
        cover_url: playlist.cover_url,
        cover_storage_path: playlist.cover_storage_path,
        cover_public_id: playlist.cover_public_id,
        visibility: playlist.visibility || "private",
        is_official: playlist.is_official || false,
        is_featured: playlist.is_featured || false,
        is_trending: false,
        is_recommended: false,
        display_order: 0,
        published: playlist.published || false,
        is_active: playlist.is_active !== false,
        followers: 0,
        tags: playlist.tags || [],
        metadata: playlist.metadata || {},
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return data as Playlist;
  } catch (error) {
    console.error("Failed to create playlist:", error);
    throw error;
  }
}

export async function createPlaylistWithFormData(formData: FormData) {
  try {
    const title = (formData.get("title") as string)?.trim();
    const slug = (formData.get("slug") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const visibility = (formData.get("visibility") as "public" | "private") || "private";
    const published = formData.get("published") === "true";
    const is_active = formData.get("is_active") !== "false";
    const is_official = formData.get("is_official") !== "false";
    const coverFile = formData.get("coverFile") as File | null;
    const coverUrlInput = (formData.get("coverUrl") as string | null)?.trim();
    const customThemeRaw = formData.get("customTheme") as string | null;

    let customTheme: Record<string, unknown> | null = null;
    if (customThemeRaw) {
      try {
        customTheme = JSON.parse(customThemeRaw);
      } catch {
        customTheme = null;
      }
    }

    if (!title) {
      return { success: false, error: "Playlist title is required" };
    }

    const admin = await getServerAdmin();
    const userId = admin?.supabase_user_id || null;
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    const imageRes = await resolveEntityImageCreate({
      file: coverFile,
      rawUrl: coverUrlInput,
      folder: "tunex/playlists/covers",
    });
    const coverUrl = imageRes.url;
    const coverPublicId = imageRes.publicId;

    const slugInput = slug || generateSlug(title);
    const finalSlug = await ensureUniqueSlug(slugInput);

    const { data, error } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: userId,
        title,
        slug: finalSlug,
        description: description || null,
        cover_url: coverUrl || null,
        cover_storage_path: coverPublicId || null,
        cover_public_id: coverPublicId || null,
        visibility,
        is_official,
        is_featured: false,
        is_trending: false,
        is_recommended: false,
        display_order: 0,
        published,
        is_active,
        followers: 0,
        tags: [],
        metadata: {},
        custom_theme: customTheme,
      })
      .select()
      .single();

    if (error) {
      if (coverPublicId) {
        await safeDeleteCloudinaryAsset(coverPublicId);
      }
      throw error;
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true, data: data as Playlist };
  } catch (error) {
    console.error("Failed to create playlist with form data:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to create playlist" };
  }
}

export async function updatePlaylistWithFormData(id: string, formData: FormData) {
  try {
    const title = (formData.get("title") as string)?.trim();
    const slug = (formData.get("slug") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const visibility = (formData.get("visibility") as "public" | "private") || "private";
    const published = formData.get("published") === "true";
    const is_active = formData.get("is_active") !== "false";
    const coverFile = formData.get("coverFile") as File | null;
    const coverUrl = (formData.get("coverUrl") as string | null)?.trim() || null;
    const removeCover = formData.get("removeCover") === "true";
    const customThemeRaw = formData.get("customTheme") as string | null;

    let customTheme: Record<string, unknown> | null = null;
    if (customThemeRaw) {
      try {
        customTheme = JSON.parse(customThemeRaw);
      } catch {
        customTheme = null;
      }
    }

    const { data: existing } = await supabaseAdmin
      .from("playlists")
      .select("cover_url, cover_public_id, cover_storage_path")
      .eq("id", id)
      .single();

    const imageRes = await resolveEntityImageUpdate({
      existingUrl: existing?.cover_url,
      existingPublicId: existing?.cover_public_id || existing?.cover_storage_path,
      file: coverFile,
      rawUrl: coverUrl,
      remove: removeCover,
      folder: "tunex/playlists/covers",
    });

    const updateData: Record<string, unknown> = {
      title,
      description: description || null,
      visibility,
      published,
      is_active,
      custom_theme: customTheme,
      cover_url: imageRes.url,
      cover_storage_path: imageRes.publicId,
      cover_public_id: imageRes.publicId,
    };

    if (slug) {
      updateData.slug = await ensureUniqueSlug(slug, id);
    }

    const { data, error } = await supabaseAdmin
      .from("playlists")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Safely delete old asset only AFTER database update succeeds
    if (imageRes.oldPublicIdToCleanup) {
      await safeDeleteCloudinaryAsset(imageRes.oldPublicIdToCleanup, { table: "playlists", id });
    }

    revalidatePath("/admin/playlists");
    revalidatePath(`/admin/playlists/${id}`);
    revalidatePath(`/admin/playlists/${id}/edit`);
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${id}`);

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Updated playlist "${data.title}"`,
        metadata: { id: data.id, name: data.title },
      });
    }

    return { success: true, data: data as Playlist };
  } catch (error) {
    console.error("Failed to update playlist with form data:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to update playlist" };
  }
}

export async function updatePlaylist(id: string, playlist: Partial<Playlist>) {
  try {
    const existing = await getPlaylistById(id);

    const updateData: Record<string, unknown> = {
      title: playlist.title,
      description: playlist.description,
      visibility: playlist.visibility,
      is_official: playlist.is_official,
      is_featured: playlist.is_featured,
      is_trending: playlist.is_trending,
      is_recommended: playlist.is_recommended,
      display_order: playlist.display_order,
      published: playlist.published,
      is_active: playlist.is_active,
      published_at: playlist.published_at,
      deleted_at: playlist.deleted_at,
      tags: playlist.tags,
      metadata: playlist.metadata,
    };

    let oldPublicIdToCleanup: string | null = null;
    if (playlist.cover_url !== undefined) {
      const removeCover = playlist.cover_url === null;
      const imageRes = await resolveEntityImageUpdate({
        existingUrl: existing?.cover_url,
        existingPublicId: existing?.cover_public_id || existing?.cover_storage_path,
        rawUrl: playlist.cover_url,
        remove: removeCover,
        folder: "tunex/playlists/covers",
      });

      updateData.cover_url = imageRes.url;
      updateData.cover_storage_path = imageRes.publicId;
      updateData.cover_public_id = imageRes.publicId;
      oldPublicIdToCleanup = imageRes.oldPublicIdToCleanup;
    }

    // Update slug if provided
    if (playlist.slug) {
      updateData.slug = await ensureUniqueSlug(playlist.slug, id);
    }

    const { data, error } = await supabaseAdmin
      .from("playlists")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (oldPublicIdToCleanup) {
      await safeDeleteCloudinaryAsset(oldPublicIdToCleanup, { table: "playlists", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Updated playlist "${data.title}"`,
        metadata: { id: data.id, name: data.title },
      });
    }

    revalidatePath("/admin/playlists");
    revalidatePath(`/admin/playlists/${id}`);
    revalidatePath(`/admin/playlists/${id}/edit`);
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${id}`);

    return data as Playlist;
  } catch (error) {
    console.error("Failed to update playlist:", error);
    throw error;
  }
}

export async function deletePlaylist(id: string) {
  try {
    const { data: playlist } = await supabaseAdmin
      .from("playlists")
      .select("cover_public_id, cover_storage_path")
      .eq("id", id)
      .single();

    await supabaseAdmin
      .from("playlist_items")
      .delete()
      .eq("playlist_id", id);

    await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("playlist_id", id);

    const { error } = await supabaseAdmin
      .from("playlists")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Delete asset only after record is deleted
    const publicId = playlist?.cover_public_id || playlist?.cover_storage_path;
    if (publicId) {
      await safeDeleteCloudinaryAsset(publicId, { table: "playlists", id });
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_deleted",
        description: `Deleted playlist "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete playlist:", error);
    throw error;
  }
}

export async function bulkDeletePlaylists(ids: string[]) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .delete()
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk delete playlists:", error);
    throw error;
  }
}

export async function togglePlaylistFeatured(id: string, featured: boolean) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .update({ is_featured: featured })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_created",
        description: `Created playlist "${data.title}"`,
        metadata: { id: data.id, name: data.title },
      });
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return data as Playlist;
  } catch (error) {
    console.error("Failed to toggle playlist featured:", error);
    throw error;
  }
}

export async function duplicatePlaylist(id: string, newName: string) {
  try {
    const admin = await getServerAdmin();
    const userId = admin?.supabase_user_id || null;
    if (!userId) {
      throw new Error("Unauthorized");
    }

    // Get original playlist
    const original = await getPlaylistById(id);

    // Create new playlist
    const { data: newPlaylist, error: createError } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: userId,
        title: newName,
        description: original.description,
        is_official: original.is_official,
        is_featured: false,
        cover_url: original.cover_url,
        cover_storage_path: original.cover_storage_path,
        visibility: original.visibility,
        is_trending: false,
        is_recommended: false,
        display_order: 0,
        followers: 0,
        tags: original.tags,
        metadata: original.metadata,
      })
      .select()
      .single();

    if (createError) throw createError;

    // Copy playlist songs
    const { data: playlistSongItems } = await supabaseAdmin
      .from("playlist_songs")
      .select("*")
      .eq("playlist_id", id)
      .order("position", { ascending: true });

    if (playlistSongItems && playlistSongItems.length > 0) {
      await supabaseAdmin
        .from("playlist_songs")
        .insert(
          playlistSongItems.map((item: Record<string, unknown>) => ({
            playlist_id: newPlaylist.id,
            song_id: item.song_id,
            position: item.position,
          }))
        );
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return newPlaylist as Playlist;
  } catch (error) {
    console.error("Failed to duplicate playlist:", error);
    throw error;
  }
}

export async function getPlaylistSongs(playlistId: string): Promise<PlaylistSong[]> {
  const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
    .from("playlist_songs")
    .select("id, playlist_id, song_id, position, added_at")
    .eq("playlist_id", playlistId)
    .order("position", { ascending: true });

  if (playlistSongsError) {
    console.error("[PlaylistDetail] playlist_songs query failed", {
      playlistId,
      error: {
        code: playlistSongsError?.code,
        message: playlistSongsError?.message,
        details: playlistSongsError?.details,
        hint: playlistSongsError?.hint,
      },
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
    console.error("[PlaylistDetail] songs query failed", {
      songIds,
      error: {
        code: songsError?.code,
        message: songsError?.message,
        details: songsError?.details,
        hint: songsError?.hint,
      },
    });
    throw songsError;
  }

  const songMap = new Map(
    (songsData ?? []).map((song) => [song.id, song])
  );

  return playlistSongRows
    .map((row) => ({
      ...row,
      songs: songMap.get(row.song_id) ?? null,
    }))
    .filter((row) => row.songs !== null);
}

export async function addSongToPlaylist(playlistId: string, songId: string) {
  try {
    const { data: maxPos } = await supabaseAdmin
      .from("playlist_songs")
      .select("position")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const newPosition = (maxPos?.position ?? -1) + 1;

    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .insert({
        playlist_id: playlistId,
        song_id: songId,
        position: newPosition,
      });

    if (error) {
      if (error.code === "23505") {
        return { success: false as const, error: "Song already exists in this playlist" };
      }
      throw error;
    }

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Added song to playlist "${playlistId}"`,
        metadata: { playlist_id: playlistId, song_id: songId },
      });
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    const { count } = await supabaseAdmin
      .from("playlist_songs")
      .select("*", { count: "exact", head: true })
      .eq("playlist_id", playlistId);

    await supabaseAdmin
      .from("playlists")
      .update({ song_count: count || 0 })
      .eq("id", playlistId);

    return { success: true as const };
  } catch (error) {
    console.error("Failed to add song to playlist:", error);
    return { success: false as const, error: "Failed to add song to playlist" };
  }
}

export async function removeSongFromPlaylist(playlistId: string, itemId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("id", itemId)
      .eq("playlist_id", playlistId);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Removed song from playlist "${playlistId}"`,
        metadata: { playlist_id: playlistId, item_id: itemId },
      });
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    const { count } = await supabaseAdmin
      .from("playlist_songs")
      .select("*", { count: "exact", head: true })
      .eq("playlist_id", playlistId);

    await supabaseAdmin
      .from("playlists")
      .update({ song_count: Math.max(count || 0, 0) })
      .eq("id", playlistId);

    return { success: true as const };
  } catch (error) {
    console.error("Failed to remove song from playlist:", error);
    return { success: false as const, error: "Failed to remove song from playlist" };
  }
}

export async function reorderPlaylistItems(items: { id: string; position: number }[]) {
  try {
    for (const item of items) {
      await supabaseAdmin
        .from("playlist_songs")
        .update({ position: item.position })
        .eq("id", item.id);
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true as const };
  } catch (error) {
    console.error("Failed to reorder playlist items:", error);
    return { success: false as const, error: "Failed to reorder songs" };
  }
}

export async function softDeletePlaylist(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to soft delete playlist:", error);
    throw error;
  }
}

// ==============================
// ADMIN PLAYLIST SONGS (playlist_songs table — canonical)
// ==============================

export type PlaylistSong = {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at?: string;
  created_at?: string;
  songs?: {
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
  } | null;
};

export async function getAdminPlaylistSongs(playlistId: string): Promise<PlaylistSong[]> {
  const { data: playlistSongRows, error: playlistSongsError } = await supabaseAdmin
    .from("playlist_songs")
    .select("id, playlist_id, song_id, position, added_at")
    .eq("playlist_id", playlistId)
    .order("position", { ascending: true });

  if (playlistSongsError) {
    console.error("[PlaylistDetail] playlist_songs query failed", {
      playlistId,
      error: {
        code: playlistSongsError?.code,
        message: playlistSongsError?.message,
        details: playlistSongsError?.details,
        hint: playlistSongsError?.hint,
      },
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
    console.error("[PlaylistDetail] songs query failed", {
      songIds,
      error: {
        code: songsError?.code,
        message: songsError?.message,
        details: songsError?.details,
        hint: songsError?.hint,
      },
    });
    throw songsError;
  }

  const songMap = new Map(
    (songsData ?? []).map((song) => [song.id, song])
  );

  return playlistSongRows
    .map((row) => ({
      ...row,
      songs: songMap.get(row.song_id) ?? null,
    }))
    .filter((row) => row.songs !== null);
}

export async function addSongToAdminPlaylist(playlistId: string, songId: string) {
  try {
    const { data: maxPos } = await supabaseAdmin
      .from("playlist_songs")
      .select("position")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const newPosition = (maxPos?.position ?? -1) + 1;

    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .insert({
        playlist_id: playlistId,
        song_id: songId,
        position: newPosition,
      });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Song already exists in this playlist" };
      }
      throw error;
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true };
  } catch (error) {
    console.error("Failed to add song to admin playlist:", error);
    return { success: false, error: "Failed to add song to playlist" };
  }
}

export async function removeSongFromAdminPlaylist(playlistId: string, playlistSongId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("id", playlistSongId)
      .eq("playlist_id", playlistId);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true };
  } catch (error) {
    console.error("Failed to remove song from admin playlist:", error);
    return { success: false, error: "Failed to remove song from playlist" };
  }
}

export async function reorderAdminPlaylistSongs(items: { id: string; position: number }[]) {
  try {
    for (const item of items) {
      await supabaseAdmin
        .from("playlist_songs")
        .update({ position: item.position })
        .eq("id", item.id);
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true };
  } catch (error) {
    console.error("Failed to reorder admin playlist songs:", error);
    return { success: false, error: "Failed to reorder songs" };
  }
}

export async function togglePlaylistPublished(id: string, published: boolean) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .update({ published })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to toggle playlist published:", error);
    return { success: false, error: "Failed to update playlist status" };
  }
}

export async function togglePlaylistActive(id: string, isActive: boolean) {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlists")
      .update({ is_active: isActive })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    return { success: true, data };
  } catch (error) {
    console.error("Failed to toggle playlist active:", error);
    return { success: false, error: "Failed to update playlist status" };
  }
}

export async function restorePlaylist(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ deleted_at: null })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to restore playlist:", error);
    throw error;
  }
}

export async function bulkFeaturePlaylists(ids: string[], featured: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ is_featured: featured })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk feature playlists:", error);
    throw error;
  }
}

export async function bulkTrendingPlaylists(ids: string[], trending: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ is_trending: trending })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk trending playlists:", error);
    throw error;
  }
}

export async function bulkRecommendedPlaylists(ids: string[], recommended: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ is_recommended: recommended })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk recommended playlists:", error);
    throw error;
  }
}

export async function bulkPublishPlaylists(ids: string[], published: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ published })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk publish playlists:", error);
    throw error;
  }
}

export async function bulkActivePlaylists(ids: string[], active: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ is_active: active })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/playlists");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk activate/deactivate playlists:", error);
    throw error;
  }
}

export async function setPlaylistVisibility(id: string, visibility: "public" | "private") {
  return updatePlaylist(id, { visibility });
}

export async function setPlaylistDisplayOrder(id: string, order: number) {
  return updatePlaylist(id, { display_order: order });
}

// ==============================
// PLAYLIST COVER IMAGE UPLOAD
// ==============================

export async function uploadPlaylistCover(
  playlistId: string,
  file: File
): Promise<{ success: boolean; url?: string; publicId?: string; error?: string }> {
  try {
    if (!file || file.size === 0) {
      return { success: false, error: "Empty file" };
    }

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return { success: false, error: "Invalid image format. Use JPG, PNG, WebP or GIF." };
    }

    if (file.size > 10 * 1024 * 1024) {
      return { success: false, error: "Image must be under 10MB" };
    }

    const uploadResult = await uploadCoverFile(file, playlistId);
    if (uploadResult.error) {
      return { success: false, error: uploadResult.error };
    }

    const { error: updateError } = await supabaseAdmin
      .from("playlists")
      .update({
        cover_url: uploadResult.url || null,
        cover_storage_path: uploadResult.publicId || null,
        cover_public_id: uploadResult.publicId || null,
      })
      .eq("id", playlistId);

    if (updateError) {
      if (uploadResult.publicId) {
        await deleteFile(uploadResult.publicId).catch(() => {});
      }
      return { success: false, error: updateError.message || "Failed to update playlist" };
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Updated cover image for playlist "${playlistId}"`,
        metadata: { id: playlistId },
      });
    }

    return { success: true, url: uploadResult.url || undefined, publicId: uploadResult.publicId || undefined };
  } catch (error) {
    console.error("Failed to upload playlist cover:", error);
    return { success: false, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

export async function deletePlaylistCover(
  playlistId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: playlist, error: fetchError } = await supabaseAdmin
      .from("playlists")
      .select("cover_url, cover_storage_path, cover_public_id")
      .eq("id", playlistId)
      .single();

    if (fetchError) {
      return { success: false, error: "Playlist not found" };
    }

    const publicId = playlist.cover_public_id || playlist.cover_storage_path;

    if (publicId) {
      await deleteFile(publicId);
    }

    const { error: updateError } = await supabaseAdmin
      .from("playlists")
      .update({
        cover_url: null,
        cover_storage_path: null,
        cover_public_id: null,
      })
      .eq("id", playlistId);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_updated",
        description: `Removed cover image for playlist "${playlistId}"`,
        metadata: { id: playlistId },
      });
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to delete playlist cover:", error);
    return { success: false, error: error instanceof Error ? error.message : "Delete failed" };
  }
}

// ==============================
// AVAILABLE SONGS FOR ADD-MODAL
// ==============================

export type AvailableSong = {
  id: string;
  title: string;
  artist: string;
  cover_url?: string | null;
  duration?: number | null;
};

export interface SearchAvailableSongsResult {
  songs: AvailableSong[];
  totalSongs: number;
  error?: string;
}

export async function searchAvailableSongs(
  playlistId: string,
  query?: string,
  limit = 30
): Promise<SearchAvailableSongsResult> {
  try {
    const songIdsInPlaylist = new Set<string>();

    const { data: existingSongs, error: existingError } = await supabaseAdmin
      .from("playlist_songs")
      .select("song_id")
      .eq("playlist_id", playlistId)
      .not("song_id", "is", null);

    if (existingError) {
      console.error("[PlaylistDetail] playlist_songs query failed", {
        playlistId,
        error: {
          message: existingError?.message,
          code: existingError?.code,
          details: existingError?.details,
          hint: existingError?.hint,
        },
      });
    }

    if (existingSongs) {
      existingSongs.forEach((s: { song_id: string }) => {
        if (s.song_id) songIdsInPlaylist.add(s.song_id);
      });
    }

    const songsQueryBuilder = supabaseAdmin
      .from("songs")
      .select("id, title, artist, cover_url, duration", { count: "exact" })
      .eq("status", "active")
      .eq("published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (query && query.trim()) {
      const q = query.trim();
      songsQueryBuilder.or(`title.ilike.%${q}%,artist.ilike.%${q}%`);
    }

    const { data, error, count } = await songsQueryBuilder;

    if (error) {
      console.error("Failed to fetch available songs:", error);
      return {
        songs: [],
        totalSongs: 0,
        error: error.message || "Failed to fetch songs",
      };
    }

    let songs = (data || []) as AvailableSong[];

    if (songIdsInPlaylist.size > 0) {
      songs = songs.filter((s) => !songIdsInPlaylist.has(s.id));
    }

    return {
      songs,
      totalSongs: count || 0,
    };
  } catch (error) {
    console.error("Failed to search available songs:", error);
    return {
      songs: [],
      totalSongs: 0,
      error: error instanceof Error ? error.message : "Failed to search songs",
    };
  }
}

export async function isSongInPlaylist(playlistId: string, songId: string): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin
      .from("playlist_songs")
      .select("id")
      .eq("playlist_id", playlistId)
      .eq("song_id", songId)
      .maybeSingle();

    if (error) {
      console.error("isSongInPlaylist error:", error);
      return false;
    }

    return Boolean(data);
  } catch {
    return false;
  }
}

// ==============================
// PLAYLIST CREATION STUDIO
// ==============================

function friendlyDbError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case "23505":
      return "A playlist with these details already exists.";
    case "23503":
      return "One of the selected items no longer exists. Refresh and try again.";
    case "22P02":
    case "23514":
      return "One of the values isn't supported by the playlist database.";
    case "PGRST204":
    case "PGRST205":
    case "42703":
    case "42P01":
      return "The playlist database isn't configured for this action. Contact a developer.";
    case "42501":
      return "You don't have permission to perform this action.";
    default:
      return "Something went wrong while saving the playlist. Please try again.";
  }
}

async function playlistTitleExists(title: string, excludeId?: string): Promise<boolean> {
  const escaped = title.replace(/[\\%_]/g, (m) => `\\${m}`);
  let query = supabaseAdmin
    .from("playlists")
    .select("id")
    .ilike("title", escaped)
    .is("deleted_at", null)
    .limit(1);
  if (excludeId) query = query.neq("id", excludeId);
  const { data, error } = await query;
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/** Distinct genres / languages present on real TuneX songs (used for pickers and filters). */
export async function getPlaylistStudioOptions(): Promise<{ genres: string[]; languages: string[] }> {
  try {
    const admin = await getServerAdmin();
    if (!admin) return { genres: [], languages: [] };

    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("genre, language")
      .is("deleted_at", null)
      .limit(5000);
    if (error) throw error;

    const genres = new Set<string>();
    const languages = new Set<string>();
    for (const row of data || []) {
      const g = typeof row.genre === "string" ? row.genre.trim() : "";
      const l = typeof row.language === "string" ? row.language.trim() : "";
      if (g) genres.add(g);
      if (l) languages.add(l);
    }
    const sort = (a: string, b: string) => a.localeCompare(b);
    return { genres: [...genres].sort(sort), languages: [...languages].sort(sort) };
  } catch (error) {
    console.error("[playlist-studio] option lookup failed:", error);
    return { genres: [], languages: [] };
  }
}

export async function checkPlaylistNameAvailable(
  name: string,
  excludeId?: string
): Promise<{ available: boolean; error?: string }> {
  try {
    const admin = await getServerAdmin();
    if (!admin) return { available: true, error: "Unauthorized" };
    const normalized = normalizePlaylistName(name);
    if (validatePlaylistName(normalized)) return { available: true };
    return { available: !(await playlistTitleExists(normalized, excludeId)) };
  } catch (error) {
    console.error("[playlist-studio] name check failed:", error);
    // Don't block the admin on a transient lookup failure; the create action re-checks.
    return { available: true, error: "Couldn't verify name availability." };
  }
}

/**
 * Creates (or drafts) an official playlist plus its ordered playlist_songs rows.
 * Uses compensating cleanup: if song linking fails, the playlist (and uploaded cover)
 * is removed so no orphaned/half-built records remain.
 */
export async function createPlaylistFromStudio(formData: FormData): Promise<StudioResult> {
  let uploadedPublicId: string | null = null;
  let createdPlaylistId: string | null = null;

  try {
    const admin = await getServerAdmin();
    if (!admin?.supabase_user_id) {
      return { success: false, error: "You are not authorized to create playlists." };
    }

    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string" || rawPayload.length > 200_000) {
      return { success: false, error: "Invalid request." };
    }

    let input: Partial<StudioPayload>;
    try {
      input = JSON.parse(rawPayload) as Partial<StudioPayload>;
    } catch {
      return { success: false, error: "Invalid request." };
    }

    const fieldErrors: StudioFieldErrors = {};

    const title = normalizePlaylistName(String(input.title ?? ""));
    const description = String(input.description ?? "").trim();
    const nameError = validatePlaylistName(title);
    if (nameError) fieldErrors.title = nameError;
    const descError = validatePlaylistDescription(description);
    if (descError) fieldErrors.description = descError;

    const visibility = input.visibility === "public" ? "public" : input.visibility === "private" ? "private" : null;
    if (!visibility) fieldErrors.visibility = "Choose Public or Private.";

    const typeValues: string[] = PLAYLIST_TYPES.map((t) => t.value);
    const playlistType = typeof input.playlistType === "string" && typeValues.includes(input.playlistType)
      ? input.playlistType
      : null;
    if (!playlistType) fieldErrors.metadata = "Choose a valid playlist type.";

    const clean = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 60) : "");
    const language = clean(input.language);
    const genre = clean(input.genre);
    const mood = clean(input.mood);

    // Theme
    let theme: Record<string, unknown> | null = null;
    if (input.theme != null) {
      if (typeof input.theme !== "object" || Array.isArray(input.theme) || JSON.stringify(input.theme).length > 20_000) {
        fieldErrors.theme = "Theme settings are invalid.";
      } else if (findInvalidThemeColor(input.theme)) {
        fieldErrors.theme = "One of the theme colors is not a valid color value.";
      } else {
        theme = input.theme as Record<string, unknown>;
      }
    }

    // Songs
    const songIds = Array.isArray(input.songIds) ? input.songIds : [];
    const maxSongs =
      typeof input.maxSongs === "number" && Number.isInteger(input.maxSongs) && input.maxSongs > 0
        ? Math.min(input.maxSongs, PLAYLIST_MAX_SONGS)
        : PLAYLIST_MAX_SONGS;
    if (!songIds.every(isUuid)) {
      fieldErrors.songs = "One or more selected songs are invalid.";
    } else if (new Set(songIds).size !== songIds.length) {
      fieldErrors.songs = "A song was added more than once.";
    } else if (songIds.length > maxSongs) {
      fieldErrors.songs = `This playlist is limited to ${maxSongs} songs.`;
    }

    // Artwork
    const coverFile = formData.get("coverFile");
    const hasFile = coverFile instanceof File && coverFile.size > 0;
    const coverUrlInput = typeof input.coverUrl === "string" ? input.coverUrl.trim() : "";
    if (hasFile) {
      if (!(COVER_ALLOWED_TYPES as readonly string[]).includes(coverFile.type)) {
        fieldErrors.cover = "Artwork must be a JPG, PNG, WebP or GIF image.";
      } else if (coverFile.size > COVER_MAX_BYTES) {
        fieldErrors.cover = "Artwork must be under 10MB.";
      }
    } else if (coverUrlInput) {
      const urlError = validateCoverUrl(coverUrlInput);
      if (urlError) fieldErrors.cover = urlError;
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { success: false, error: "Please fix the highlighted fields.", fieldErrors };
    }

    if (await playlistTitleExists(title)) {
      return {
        success: false,
        error: "A playlist with this name already exists.",
        fieldErrors: { title: "A playlist with this name already exists." },
      };
    }

    if (songIds.length > 0) {
      const { data: found, error: songsError } = await supabaseAdmin
        .from("songs")
        .select("id")
        .in("id", songIds);
      if (songsError) throw songsError;
      if ((found?.length ?? 0) !== songIds.length) {
        return {
          success: false,
          error: "Some selected songs no longer exist.",
          fieldErrors: { songs: "Some selected songs no longer exist. Remove them and try again." },
        };
      }
    }

    // Upload cover (after all cheap validation has passed)
    let coverUrl: string | null = null;
    if (hasFile) {
      const upload = await uploadCoverFile(coverFile, crypto.randomUUID());
      if (upload.error || !upload.url) {
        return {
          success: false,
          error: "Artwork upload failed.",
          fieldErrors: { cover: "Artwork upload failed. Try another image or use a URL." },
        };
      }
      coverUrl = upload.url;
      uploadedPublicId = upload.publicId;
    } else if (coverUrlInput) {
      coverUrl = coverUrlInput;
    }

    const publish = input.publish === true;
    const slug = await ensureUniqueSlug(generateSlug(title) || `playlist-${crypto.randomUUID().slice(0, 8)}`);

    const metadata: Record<string, unknown> = { playlist_type: playlistType };
    if (language) metadata.language = language;
    if (genre) metadata.genre = genre;
    if (mood) metadata.mood = mood;

    const tags = [genre, mood, language].filter(Boolean).map((t) => t.toLowerCase());

    const { data: created, error: insertError } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: admin.supabase_user_id,
        title,
        slug,
        description: description || null,
        cover_url: coverUrl,
        cover_storage_path: uploadedPublicId,
        cover_public_id: uploadedPublicId,
        visibility,
        is_official: input.isOfficial !== false,
        is_featured: input.isFeatured === true,
        is_trending: false,
        is_recommended: false,
        display_order: 0,
        published: publish,
        is_active: true,
        followers: 0,
        tags,
        metadata,
        custom_theme: theme,
      })
      .select()
      .single();

    if (insertError || !created) throw insertError ?? new Error("Insert returned no row");
    createdPlaylistId = created.id as string;

    if (songIds.length > 0) {
      const { error: linkError } = await supabaseAdmin.from("playlist_songs").insert(
        songIds.map((songId, index) => ({
          playlist_id: createdPlaylistId,
          song_id: songId,
          position: index,
        }))
      );

      if (linkError) {
        console.error("[playlist-studio] song link failed, rolling back:", linkError);
        const { error: rollbackError } = await supabaseAdmin
          .from("playlists")
          .delete()
          .eq("id", createdPlaylistId);
        if (rollbackError) {
          console.error("[playlist-studio] rollback failed:", rollbackError);
        }
        createdPlaylistId = null;
        if (uploadedPublicId) {
          await deleteFile(uploadedPublicId).catch(() => {});
          uploadedPublicId = null;
        }
        return {
          success: false,
          error: rollbackError
            ? "Songs couldn't be added and cleanup was incomplete. Check the playlists list before retrying."
            : "Songs couldn't be added, so nothing was created. Please try again.",
          fieldErrors: { songs: "Songs couldn't be added to the playlist." },
        };
      }
    }

    try {
      await logAdminActivity({
        adminId: admin.id,
        action: "playlist_created",
        description: `Created playlist "${title}"${publish ? "" : " (draft)"}`,
        metadata: { id: createdPlaylistId, name: title, songs: songIds.length },
      });
    } catch (logError) {
      console.error("[playlist-studio] activity log failed:", logError);
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");
    revalidatePath("/");

    return {
      success: true,
      data: {
        id: created.id as string,
        title: created.title as string,
        slug: created.slug as string | undefined,
        description: created.description as string | null,
        cover_url: created.cover_url as string | null,
        visibility: created.visibility as string | null,
        is_official: created.is_official as boolean,
        is_featured: created.is_featured as boolean,
        published: created.published as boolean,
        is_active: created.is_active as boolean,
        created_at: created.created_at as string,
        custom_theme: (created.custom_theme as Record<string, unknown> | null) ?? null,
        song_count: songIds.length,
      },
    };
  } catch (error) {
    console.error("[playlist-studio] create failed:", error);

    // Best-effort cleanup of anything created before the failure.
    if (createdPlaylistId) {
      await supabaseAdmin.from("playlists").delete().eq("id", createdPlaylistId);
    }
    if (uploadedPublicId) {
      await deleteFile(uploadedPublicId).catch(() => {});
    }

    return { success: false, error: friendlyDbError(error) };
  }
}

/* ======================================================================== */
/* STUDIO UPDATE (Edit Playlist Studio)                                      */
/* ======================================================================== */

async function syncPlaylistSongs(
  playlistId: string,
  newSongIds: string[]
): Promise<{ error?: Error }> {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("playlist_songs")
      .select("id, song_id, position")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: true });

    if (fetchError) throw fetchError;

    const existingRows = (existing || []) as { id: string; song_id: string; position: number }[];
    const existingSongIds = new Set(existingRows.map((s) => s.song_id));
    const newSet = new Set(newSongIds);

    // Remove songs no longer in the new list
    const toRemove = existingRows.filter((s) => !newSet.has(s.song_id));
    if (toRemove.length > 0) {
      const idsToRemove = toRemove.map((s) => s.id);
      const { error: removeError } = await supabaseAdmin
        .from("playlist_songs")
        .delete()
        .in("id", idsToRemove);
      if (removeError) throw removeError;
    }

    // Add new songs
    const toAdd = newSongIds.filter((id) => !existingSongIds.has(id));
    if (toAdd.length > 0) {
      const currentCount = existingRows.length - toRemove.length;
      const { error: addError } = await supabaseAdmin
        .from("playlist_songs")
        .insert(
          toAdd.map((songId, index) => ({
            playlist_id: playlistId,
            song_id: songId,
            position: currentCount + index,
          }))
        );
      if (addError) throw addError;
    }

    // Reorder all songs to match the new order
    const { data: allRows, error: refetchError } = await supabaseAdmin
      .from("playlist_songs")
      .select("id, song_id")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: true });

    if (refetchError) throw refetchError;

    const allList = (allRows || []) as { id: string; song_id: string }[];
    const songIdToId = new Map(allList.map((s) => [s.song_id, s.id]));

    for (let i = 0; i < newSongIds.length; i++) {
      const rowId = songIdToId.get(newSongIds[i]);
      if (rowId) {
        const { error: updateError } = await supabaseAdmin
          .from("playlist_songs")
          .update({ position: i })
          .eq("id", rowId);
        if (updateError) throw updateError;
      }
    }

    return {};
  } catch (error) {
    return { error: error instanceof Error ? error : new Error("Failed to sync songs") };
  }
}

export async function updatePlaylistFromStudio(formData: FormData): Promise<StudioResult> {
  let uploadedPublicId: string | null = null;

  try {
    const admin = await getServerAdmin();
    if (!admin?.supabase_user_id) {
      return { success: false, error: "You are not authorized to edit playlists." };
    }

    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string" || rawPayload.length > 200_000) {
      return { success: false, error: "Invalid request." };
    }

    let input: Partial<StudioPayload & { id: string; isActive: boolean; removeCover?: boolean; slug?: string }>;
    try {
      input = JSON.parse(rawPayload);
    } catch {
      return { success: false, error: "Invalid request." };
    }

    const fieldErrors: StudioFieldErrors = {};

    const id = String(input.id ?? "");
    if (!isUuid(id)) {
      return { success: false, error: "Invalid playlist ID.", fieldErrors: { title: "Invalid playlist ID." } };
    }

    // Load existing playlist
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("playlists")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return { success: false, error: "Playlist not found." };
    }

    // Validate title (allow keeping same title)
    const title = normalizePlaylistName(String(input.title ?? ""));
    const nameError = validatePlaylistName(title);
    if (nameError) fieldErrors.title = nameError;

    const description = String(input.description ?? "").trim();
    const descError = validatePlaylistDescription(description);
    if (descError) fieldErrors.description = descError;

    const visibility = input.visibility === "public" ? "public" : input.visibility === "private" ? "private" : null;
    if (!visibility) fieldErrors.visibility = "Choose Public or Private.";

    const typeValues: string[] = PLAYLIST_TYPES.map((t) => t.value);
    const playlistType = typeof input.playlistType === "string" && typeValues.includes(input.playlistType)
      ? input.playlistType
      : null;
    if (!playlistType) fieldErrors.metadata = "Choose a valid playlist type.";

    const clean = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 60) : "");
    const language = clean(input.language);
    const genre = clean(input.genre);
    const mood = clean(input.mood);

    let theme: Record<string, unknown> | null = null;
    if (input.theme != null) {
      if (typeof input.theme !== "object" || Array.isArray(input.theme) || JSON.stringify(input.theme).length > 20_000) {
        fieldErrors.theme = "Theme settings are invalid.";
      } else if (findInvalidThemeColor(input.theme)) {
        fieldErrors.theme = "One of the theme colors is not a valid color value.";
      } else {
        theme = input.theme as Record<string, unknown>;
      }
    }

    const songIds = Array.isArray(input.songIds) ? input.songIds : [];
    const maxSongs =
      typeof input.maxSongs === "number" && Number.isInteger(input.maxSongs) && input.maxSongs > 0
        ? Math.min(input.maxSongs, PLAYLIST_MAX_SONGS)
        : PLAYLIST_MAX_SONGS;
    if (!songIds.every(isUuid)) {
      fieldErrors.songs = "One or more selected songs are invalid.";
    } else if (new Set(songIds).size !== songIds.length) {
      fieldErrors.songs = "A song was added more than once.";
    } else if (songIds.length > maxSongs) {
      fieldErrors.songs = `This playlist is limited to ${maxSongs} songs.`;
    }

    // Artwork
    const coverFile = formData.get("coverFile");
    const hasFile = coverFile instanceof File && coverFile.size > 0;
    const coverUrlInput = typeof input.coverUrl === "string" ? input.coverUrl.trim() : "";
    if (hasFile) {
      if (!(COVER_ALLOWED_TYPES as readonly string[]).includes(coverFile.type)) {
        fieldErrors.cover = "Artwork must be a JPG, PNG, WebP or GIF image.";
      } else if (coverFile.size > COVER_MAX_BYTES) {
        fieldErrors.cover = "Artwork must be under 10MB.";
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { success: false, error: "Please fix the highlighted fields.", fieldErrors };
    }

    // Check title uniqueness if changed
    if (title.toLowerCase() !== existing.title.toLowerCase()) {
      if (await playlistTitleExists(title, id)) {
        return {
          success: false,
          error: "A playlist with this name already exists.",
          fieldErrors: { title: "A playlist with this name already exists." },
        };
      }
    }

    // Verify all songs exist
    if (songIds.length > 0) {
      const { data: found, error: songsError } = await supabaseAdmin
        .from("songs")
        .select("id")
        .in("id", songIds);
      if (songsError) throw songsError;
      if ((found?.length ?? 0) !== songIds.length) {
        return {
          success: false,
          error: "Some selected songs no longer exist.",
          fieldErrors: { songs: "Some selected songs no longer exist. Remove them and try again." },
        };
      }
    }

    // Handle cover
    let coverUrl: string | null = existing.cover_url;
    const oldPublicId: string | null = existing.cover_public_id || existing.cover_storage_path || null;

    if (hasFile) {
      const upload = await uploadCoverFile(coverFile, id);
      if (upload.error || !upload.url) {
        return {
          success: false,
          error: "Artwork upload failed.",
          fieldErrors: { cover: "Artwork upload failed. Try another image or use a URL." },
        };
      }
      coverUrl = upload.url;
      uploadedPublicId = upload.publicId;
    } else if (coverUrlInput && !input.removeCover) {
      coverUrl = coverUrlInput;
    } else if (input.removeCover) {
      coverUrl = null;
    }

    // Build update payload
    const isActive = typeof input.isActive === "boolean" ? input.isActive : existing.is_active;
    const publish = input.publish === true;

    const metadata: Record<string, unknown> = { ...(existing.metadata || {}), playlist_type: playlistType };
    if (language) metadata.language = language;
    if (genre) metadata.genre = genre;
    if (mood) metadata.mood = mood;
    // Clean out empty values
    if (!language) delete (metadata as Record<string, unknown>).language;
    if (!genre) delete (metadata as Record<string, unknown>).genre;
    if (!mood) delete (metadata as Record<string, unknown>).mood;

    const tags = [genre, mood, language].filter(Boolean).map((t) => t.toLowerCase());

    const updateData: Record<string, unknown> = {
      title,
      description: description || null,
      visibility,
      is_official: input.isOfficial !== false,
      is_featured: input.isFeatured === true,
      published: publish,
      is_active: isActive,
      metadata,
      tags,
    };

    if (hasFile) {
      updateData.cover_url = coverUrl;
      updateData.cover_storage_path = uploadedPublicId;
      updateData.cover_public_id = uploadedPublicId;
    } else if (input.removeCover) {
      updateData.cover_url = null;
      updateData.cover_storage_path = null;
      updateData.cover_public_id = null;
    }

    if (theme) {
      updateData.custom_theme = theme;
    } else if (input.theme === null) {
      updateData.custom_theme = null;
    }

    const slug = typeof input.slug === "string" && input.slug.trim() ? input.slug.trim() : undefined;
    if (slug && slug !== existing.slug) {
      updateData.slug = await ensureUniqueSlug(slug, id);
    }

    // Step 1: Update metadata
    const { data: updated, error: updateError } = await supabaseAdmin
      .from("playlists")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (updateError) throw updateError;

    // Step 2: Sync songs
    const songSync = await syncPlaylistSongs(id, songIds);
    if (songSync.error) {
      // Metadata was updated but songs couldn't sync. Report partial failure.
      return {
        success: false,
        error: "Playlist details saved, but songs couldn't be synced. Please refresh and check.",
        fieldErrors: { songs: songSync.error.message },
      };
    }

    // Step 3: Cleanup old cover if replaced
    if (hasFile && oldPublicId && oldPublicId !== uploadedPublicId) {
      await deleteFile(oldPublicId).catch(() => {});
    } else if (input.removeCover && oldPublicId) {
      await deleteFile(oldPublicId).catch(() => {});
    }

    revalidatePath("/admin/playlists");
    revalidatePath("/playlists");
    revalidatePath("/");

    const updatedAdmin = await getServerAdmin();
    if (updatedAdmin) {
      try {
        await logAdminActivity({
          adminId: updatedAdmin.id,
          action: "playlist_updated",
          description: `Updated playlist "${title}"`,
          metadata: { id, name: title, songs: songIds.length },
        });
      } catch {
        // Activity logging failure shouldn't block the save.
      }
    }

    return {
      success: true,
      data: {
        id: updated.id as string,
        title: updated.title as string,
        slug: (updated.slug as string | undefined) ?? undefined,
        description: (updated.description as string | null) ?? null,
        cover_url: (updated.cover_url as string | null) ?? null,
        visibility: (updated.visibility as string | null) ?? null,
        is_official: updated.is_official as boolean,
        is_featured: updated.is_featured as boolean,
        published: updated.published as boolean,
        is_active: updated.is_active as boolean,
        created_at: updated.created_at as string,
        custom_theme: ((updated as Record<string, unknown>).custom_theme as Record<string, unknown> | null) ?? null,
        song_count: songIds.length,
      },
    };
  } catch (error) {
    console.error("[playlist-studio] update failed:", error);

    if (uploadedPublicId) {
      await deleteFile(uploadedPublicId).catch(() => {});
    }

    return { success: false, error: friendlyDbError(error) };
  }
}
