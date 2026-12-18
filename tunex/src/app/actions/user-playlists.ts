"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendUserNotification } from "@/lib/server/notifications";
import type { Song } from "@/types";

export interface UserPlaylist {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  visibility: "public" | "private";
  song_count: number;
  user_id: string;
  is_owner?: boolean;
  created_at: string;
  updated_at: string;
  songs?: Song[];
}

export interface CreatePlaylistPayload {
  title: string;
  description?: string;
  coverUrl?: string;
  visibility?: "public" | "private";
}

export interface UpdatePlaylistPayload {
  title?: string;
  description?: string;
  coverUrl?: string;
  visibility?: "public" | "private";
}

/**
 * Resolve Clerk user ID ('user_xxx') to Supabase profile UUID
 */
async function resolveProfileId(userId: string): Promise<string> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (isUuid) return userId;

  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    return data?.id || userId;
  } catch {
    return userId;
  }
}

/**
 * Resolve all possible user ID aliases (both Clerk user_... and Supabase UUID)
 */
export async function resolveUserIds(userId: string): Promise<string[]> {
  const ids = [userId];
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    if (isUuid) {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("clerk_user_id")
        .eq("id", userId)
        .maybeSingle();
      if (data?.clerk_user_id) ids.push(data.clerk_user_id);
    } else {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("clerk_user_id", userId)
        .maybeSingle();
      if (data?.id) ids.push(data.id);
    }
  } catch {
    // fallback
  }
  return Array.from(new Set(ids));
}

export interface PlaylistPermissionResult {
  allowed: boolean;
  isOwner: boolean;
  role: "owner" | "collaborator" | "viewer" | null;
  playlist: { id: string; user_id: string; title: string } | null;
}

/**
 * Server-side verified permission check:
 * Returns whether user is owner or authorized collaborator (with edit/view rights).
 */
export async function checkPlaylistPermission(
  playlistId: string,
  userId: string
): Promise<PlaylistPermissionResult> {
  if (!playlistId || !userId) {
    return { allowed: false, isOwner: false, role: null, playlist: null };
  }

  try {
    const userIds = await resolveUserIds(userId);
    const idFilters = userIds.map((id) => `user_id.eq.${id}`).join(",");

    // 1. Check if user is the playlist owner
    const { data: ownerPlaylist } = await supabaseAdmin
      .from("playlists")
      .select("id, user_id, title")
      .eq("id", playlistId)
      .or(idFilters)
      .is("deleted_at", null)
      .maybeSingle();

    if (ownerPlaylist) {
      return { allowed: true, isOwner: true, role: "owner", playlist: ownerPlaylist };
    }

    // 2. Fetch base playlist
    const { data: basePlaylist } = await supabaseAdmin
      .from("playlists")
      .select("id, user_id, title")
      .eq("id", playlistId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!basePlaylist) {
      return { allowed: false, isOwner: false, role: null, playlist: null };
    }

    // 3. Check playlist_collaborators
    const { data: collab } = await supabaseAdmin
      .from("playlist_collaborators")
      .select("id, role")
      .eq("playlist_id", playlistId)
      .or(idFilters)
      .maybeSingle();

    if (collab) {
      const roleStr = collab.role?.toLowerCase();
      if (roleStr === "owner" || roleStr === "collaborator" || roleStr === "editor") {
        return { allowed: true, isOwner: false, role: "collaborator", playlist: basePlaylist };
      }
      return { allowed: false, isOwner: false, role: "viewer", playlist: basePlaylist };
    }

    return { allowed: false, isOwner: false, role: null, playlist: basePlaylist };
  } catch (err) {
    console.error("[UserPlaylists] checkPlaylistPermission error:", err);
    return { allowed: false, isOwner: false, role: null, playlist: null };
  }
}

/**
 * Get all playlists created by the user
 */
export async function getUserPlaylists(userId: string): Promise<UserPlaylist[]> {
  if (!userId) return [];
  try {
    const profileUuid = await resolveProfileId(userId);

    const { data: playlists, error } = await supabaseAdmin
      .from("playlists")
      .select("id, title, description, cover_url, visibility, user_id, created_at, updated_at")
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error || !playlists) return [];

    // Calculate song counts per playlist
    const playlistIds = playlists.map((p) => p.id);
    const countMap = new Map<string, number>();

    if (playlistIds.length > 0) {
      const { data: songCounts } = await supabaseAdmin
        .from("playlist_songs")
        .select("playlist_id")
        .in("playlist_id", playlistIds);

      (songCounts || []).forEach((sc) => {
        countMap.set(sc.playlist_id, (countMap.get(sc.playlist_id) || 0) + 1);
      });
    }

    return playlists.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description || undefined,
      cover_url: p.cover_url || undefined,
      visibility: (p.visibility as "public" | "private") || "public",
      song_count: countMap.get(p.id) || 0,
      user_id: p.user_id,
      is_owner: true,
      created_at: p.created_at,
      updated_at: p.updated_at,
    }));
  } catch (error) {
    console.error("[UserPlaylists] getUserPlaylists error:", error);
    return [];
  }
}

/**
 * Create a new user playlist
 */
export async function createUserPlaylist(
  userId: string,
  payload: CreatePlaylistPayload
): Promise<{ success: boolean; playlist?: UserPlaylist; error?: string }> {
  try {
    if (!userId) return { success: false, error: "Authentication required" };
    if (!payload.title?.trim()) return { success: false, error: "Playlist title is required" };

    const profileUuid = await resolveProfileId(userId);
    const targetUserId = profileUuid || userId;

    const { data, error } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: targetUserId,
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        cover_url: payload.coverUrl || null,
        visibility: payload.visibility || "public",
      })
      .select()
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to create playlist" };
    }

    return {
      success: true,
      playlist: {
        id: data.id,
        title: data.title,
        description: data.description || undefined,
        cover_url: data.cover_url || undefined,
        visibility: data.visibility as "public" | "private",
        song_count: 0,
        user_id: data.user_id,
        is_owner: true,
        created_at: data.created_at,
        updated_at: data.updated_at,
      },
    };
  } catch (err) {
    console.error("[UserPlaylists] createUserPlaylist error:", err);
    return { success: false, error: "Internal server error" };
  }
}

/**
 * Update an existing user playlist
 */
export async function updateUserPlaylist(
  playlistId: string,
  userId: string,
  payload: UpdatePlaylistPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!playlistId || !userId) return { success: false, error: "Invalid parameters" };

    const profileUuid = await resolveProfileId(userId);

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.title !== undefined) updatePayload.title = payload.title.trim();
    if (payload.description !== undefined) updatePayload.description = payload.description?.trim() || null;
    if (payload.coverUrl !== undefined) updatePayload.cover_url = payload.coverUrl || null;
    if (payload.visibility !== undefined) updatePayload.visibility = payload.visibility;

    const { error } = await supabaseAdmin
      .from("playlists")
      .update(updatePayload)
      .eq("id", playlistId)
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    console.error("[UserPlaylists] updateUserPlaylist error:", err);
    return { success: false, error: "Internal server error" };
  }
}

/**
 * Delete a user playlist
 */
export async function deleteUserPlaylist(
  playlistId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!playlistId || !userId) return { success: false, error: "Invalid parameters" };

    const profileUuid = await resolveProfileId(userId);

    // Soft delete or cascade delete
    const { error } = await supabaseAdmin
      .from("playlists")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", playlistId)
      .or(`user_id.eq.${profileUuid},user_id.eq.${userId}`);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    console.error("[UserPlaylists] deleteUserPlaylist error:", err);
    return { success: false, error: "Internal server error" };
  }
}

/**
 * Duplicate a playlist for the user
 */
export async function duplicatePlaylist(
  playlistId: string,
  userId: string
): Promise<{ success: boolean; newPlaylistId?: string; playlist?: UserPlaylist; error?: string }> {
  try {
    if (!playlistId || !userId) return { success: false, error: "Invalid parameters" };

    const profileUuid = await resolveProfileId(userId);
    const targetUserId = profileUuid || userId;

    // 1. Fetch source playlist
    const { data: source } = await supabaseAdmin
      .from("playlists")
      .select("*")
      .eq("id", playlistId)
      .single();

    if (!source) return { success: false, error: "Source playlist not found" };

    // 2. Create new duplicated playlist
    const { data: created, error: createErr } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: targetUserId,
        title: `${source.title} (Copy)`,
        description: source.description || null,
        cover_url: source.cover_url || null,
        visibility: "private",
      })
      .select()
      .single();

    if (createErr || !created) {
      return { success: false, error: createErr?.message || "Failed to create copy" };
    }

    // 3. Copy playlist songs
    const { data: songs } = await supabaseAdmin
      .from("playlist_songs")
      .select("song_id, position")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: true });

    if (songs && songs.length > 0) {
      const copyPayload = songs.map((s, idx) => ({
        playlist_id: created.id,
        song_id: s.song_id,
        position: idx,
      }));
      await supabaseAdmin.from("playlist_songs").insert(copyPayload);
    }

    const playlistObject: UserPlaylist = {
      id: created.id,
      title: created.title,
      description: created.description || undefined,
      cover_url: created.cover_url || undefined,
      visibility: created.visibility as "public" | "private",
      song_count: songs?.length || 0,
      user_id: created.user_id,
      is_owner: true,
      created_at: created.created_at,
      updated_at: created.updated_at,
    };

    return { success: true, newPlaylistId: created.id, playlist: playlistObject };
  } catch (err) {
    console.error("[UserPlaylists] duplicatePlaylist error:", err);
    return { success: false, error: "Internal server error" };
  }
}

/**
 * Batch add multiple songs to a playlist
 */
export async function batchAddSongsToPlaylist(
  playlistId: string,
  userId: string,
  songIds: string[]
): Promise<{ success: boolean; addedCount: number; error?: string }> {
  try {
    if (!playlistId || !userId || !songIds.length) {
      return { success: false, addedCount: 0, error: "Invalid parameters" };
    }

    // Verify ownership or collaboration permission
    const permission = await checkPlaylistPermission(playlistId, userId);
    if (!permission.allowed) {
      return { success: false, addedCount: 0, error: "Permission denied. You do not have edit rights for this playlist." };
    }

    // Find current max position
    const { data: existingSongs } = await supabaseAdmin
      .from("playlist_songs")
      .select("position, song_id")
      .eq("playlist_id", playlistId)
      .order("position", { ascending: false });

    const existingSongIds = new Set((existingSongs || []).map((s) => s.song_id));
    let nextPosition = existingSongs && existingSongs.length > 0 ? (existingSongs[0].position || 0) + 1 : 0;

    const songsToInsert = songIds
      .filter((id) => !existingSongIds.has(id))
      .map((id) => ({
        playlist_id: playlistId,
        song_id: id,
        position: nextPosition++,
      }));

    if (songsToInsert.length === 0) {
      return { success: true, addedCount: 0 };
    }

    const { error: insErr } = await supabaseAdmin
      .from("playlist_songs")
      .insert(songsToInsert);

    if (insErr) {
      return { success: false, addedCount: 0, error: insErr.message };
    }

    return { success: true, addedCount: songsToInsert.length };
  } catch (err) {
    console.error("[UserPlaylists] batchAddSongsToPlaylist error:", err);
    return { success: false, addedCount: 0, error: "Internal error" };
  }
}

/**
 * Batch remove multiple songs from a playlist
 */
export async function batchRemoveSongsFromPlaylist(
  playlistId: string,
  userId: string,
  songIds: string[]
): Promise<{ success: boolean; removedCount: number; error?: string }> {
  try {
    if (!playlistId || !userId || !songIds.length) {
      return { success: false, removedCount: 0, error: "Invalid parameters" };
    }

    // Verify ownership or collaboration permission
    const permission = await checkPlaylistPermission(playlistId, userId);
    if (!permission.allowed) {
      return { success: false, removedCount: 0, error: "Permission denied. You do not have edit rights for this playlist." };
    }

    const { error } = await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("playlist_id", playlistId)
      .in("song_id", songIds);

    if (error) {
      return { success: false, removedCount: 0, error: error.message };
    }

    return { success: true, removedCount: songIds.length };
  } catch (err) {
    console.error("[UserPlaylists] batchRemoveSongsFromPlaylist error:", err);
    return { success: false, removedCount: 0, error: "Internal error" };
  }
}

/**
 * Fetch most played songs for user library
 */
export async function getMostPlayedSongs(userId: string, limit = 15): Promise<Song[]> {
  try {
    // Top published songs with plays > 0
    const { data: songs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(limit);

    return (songs || []) as unknown as Song[];
  } catch (error) {
    console.error("[UserPlaylists] getMostPlayedSongs error:", error);
    return [];
  }
}

/**
 * Reorder songs in a playlist
 */
export async function reorderPlaylistSongs(
  playlistId: string,
  userId: string,
  orderedSongIds: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!playlistId || !userId || !orderedSongIds.length) {
      return { success: false, error: "Invalid parameters" };
    }

    // Verify ownership or collaboration permission
    const permission = await checkPlaylistPermission(playlistId, userId);
    if (!permission.allowed) {
      return { success: false, error: "Permission denied. You do not have edit rights for this playlist." };
    }

    // Delete existing positions
    await supabaseAdmin
      .from("playlist_songs")
      .delete()
      .eq("playlist_id", playlistId);

    // Re-insert with new positions
    const rows = orderedSongIds.map((songId, index) => ({
      playlist_id: playlistId,
      song_id: songId,
      position: index,
    }));

    const { error: insError } = await supabaseAdmin
      .from("playlist_songs")
      .insert(rows);

    if (insError) {
      return { success: false, error: insError.message };
    }

    return { success: true };
  } catch (err) {
    console.error("[UserPlaylists] reorderPlaylistSongs error:", err);
    return { success: false, error: "Internal error reordering tracks" };
  }
}

/* ========================================================================= */
/* Collaborative Playlist Management Actions                                 */
/* ========================================================================= */

export interface PlaylistCollaborator {
  id: string;
  playlist_id: string;
  user_id: string;
  role: "collaborator" | "viewer";
  created_at: string;
  profile?: {
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
    username: string | null;
  } | null;
}

export async function getPlaylistCollaborators(
  playlistId: string,
  userId: string
): Promise<{
  success: boolean;
  collaborators: PlaylistCollaborator[];
  isOwner: boolean;
  userRole: "owner" | "collaborator" | "viewer" | null;
  error?: string;
}> {
  try {
    const permission = await checkPlaylistPermission(playlistId, userId);
    if (!permission.playlist) {
      return { success: false, collaborators: [], isOwner: false, userRole: null, error: "Playlist not found" };
    }

    const { data: collabRows, error: cErr } = await supabaseAdmin
      .from("playlist_collaborators")
      .select("id, playlist_id, user_id, role, created_at")
      .eq("playlist_id", playlistId)
      .order("created_at", { ascending: true });

    if (cErr) {
      return {
        success: false,
        collaborators: [],
        isOwner: permission.isOwner,
        userRole: permission.role,
        error: cErr.message,
      };
    }

    if (!collabRows || collabRows.length === 0) {
      return { success: true, collaborators: [], isOwner: permission.isOwner, userRole: permission.role };
    }

    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("id, clerk_user_id, full_name, email, avatar_url, username");

    const profileMap = new Map<string, { full_name: string | null; email: string | null; avatar_url: string | null; username: string | null }>();
    (profiles || []).forEach((p) => {
      const item = { full_name: p.full_name, email: p.email, avatar_url: p.avatar_url, username: p.username };
      if (p.id) profileMap.set(p.id, item);
      if (p.clerk_user_id) profileMap.set(p.clerk_user_id, item);
    });

    const collaborators: PlaylistCollaborator[] = collabRows.map((r) => ({
      id: r.id,
      playlist_id: r.playlist_id,
      user_id: r.user_id,
      role: (r.role === "viewer" ? "viewer" : "collaborator") as "collaborator" | "viewer",
      created_at: r.created_at,
      profile: profileMap.get(r.user_id) || null,
    }));

    return { success: true, collaborators, isOwner: permission.isOwner, userRole: permission.role };
  } catch (err) {
    console.error("[UserPlaylists] getPlaylistCollaborators error:", err);
    return { success: false, collaborators: [], isOwner: false, userRole: null, error: "Internal server error" };
  }
}

export async function addPlaylistCollaborator(
  playlistId: string,
  ownerUserId: string,
  targetIdentifier: string,
  role: "collaborator" | "viewer" = "collaborator"
): Promise<{ success: boolean; collaborator?: PlaylistCollaborator; error?: string }> {
  try {
    const permission = await checkPlaylistPermission(playlistId, ownerUserId);
    if (!permission.isOwner) {
      return { success: false, error: "Forbidden. Only the playlist owner can invite collaborators." };
    }

    const cleanTarget = targetIdentifier.trim();
    if (!cleanTarget) {
      return { success: false, error: "Please enter an email, username, or user ID." };
    }

    // Look up target profile
    let targetProfile = null;
    const { data: byEmail } = await supabaseAdmin
      .from("profiles")
      .select("id, clerk_user_id, full_name, email, avatar_url, username")
      .ilike("email", cleanTarget)
      .maybeSingle();

    if (byEmail) {
      targetProfile = byEmail;
    } else {
      const { data: byUsername } = await supabaseAdmin
        .from("profiles")
        .select("id, clerk_user_id, full_name, email, avatar_url, username")
        .ilike("username", cleanTarget)
        .maybeSingle();
      if (byUsername) {
        targetProfile = byUsername;
      } else {
        const { data: byClerk } = await supabaseAdmin
          .from("profiles")
          .select("id, clerk_user_id, full_name, email, avatar_url, username")
          .or(`clerk_user_id.eq.${cleanTarget},id.eq.${cleanTarget.includes("-") ? cleanTarget : "00000000-0000-0000-0000-000000000000"}`)
          .maybeSingle();
        targetProfile = byClerk;
      }
    }

    if (!targetProfile) {
      return { success: false, error: `User "${cleanTarget}" not found in TuneX.` };
    }

    const ownerIds = await resolveUserIds(ownerUserId);
    if (ownerIds.includes(targetProfile.id) || (targetProfile.clerk_user_id && ownerIds.includes(targetProfile.clerk_user_id))) {
      return { success: false, error: "You are already the owner of this playlist." };
    }

    const targetUserId = targetProfile.id || targetProfile.clerk_user_id;

    // Check if already a collaborator
    const { data: existing } = await supabaseAdmin
      .from("playlist_collaborators")
      .select("id")
      .eq("playlist_id", playlistId)
      .or(`user_id.eq.${targetProfile.id},user_id.eq.${targetProfile.clerk_user_id}`)
      .maybeSingle();

    if (existing) {
      const { error: updErr } = await supabaseAdmin
        .from("playlist_collaborators")
        .update({ role, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      if (updErr) return { success: false, error: updErr.message };
    } else {
      const { error: insErr } = await supabaseAdmin
        .from("playlist_collaborators")
        .insert({
          playlist_id: playlistId,
          user_id: targetUserId,
          role,
        });
      if (insErr) return { success: false, error: insErr.message };
    }

    // Deliver playlist invite notification (respects user preferences)
    try {
      const { data: plMeta } = await supabaseAdmin
        .from("playlists")
        .select("title")
        .eq("id", playlistId)
        .maybeSingle();
      await sendUserNotification({
        targetUserId,
        targetClerkUserId: targetProfile.clerk_user_id,
        title: "Playlist Collaboration Invite",
        message: `You were added as a ${role} on "${plMeta?.title || "a TuneX playlist"}".`,
        type: "playlist",
        actionUrl: `/playlists/${playlistId}`,
        actionText: "Open Playlist",
        preferenceKey: "playlistInvites",
        data: { playlistId, role },
      });
    } catch {
      // non-fatal
    }

    return {
      success: true,
      collaborator: {
        id: existing?.id || targetUserId,
        playlist_id: playlistId,
        user_id: targetUserId,
        role,
        created_at: new Date().toISOString(),
        profile: {
          full_name: targetProfile.full_name,
          email: targetProfile.email,
          avatar_url: targetProfile.avatar_url,
          username: targetProfile.username,
        },
      },
    };
  } catch (err) {
    console.error("[UserPlaylists] addPlaylistCollaborator error:", err);
    return { success: false, error: "Failed to add collaborator." };
  }
}

export async function removePlaylistCollaborator(
  playlistId: string,
  requestingUserId: string,
  collaboratorUserId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const permission = await checkPlaylistPermission(playlistId, requestingUserId);
    const reqIds = await resolveUserIds(requestingUserId);
    const isRemovingSelf = reqIds.includes(collaboratorUserId);

    if (!permission.isOwner && !isRemovingSelf) {
      return { success: false, error: "Forbidden. You cannot remove this collaborator." };
    }

    const targetIds = await resolveUserIds(collaboratorUserId);
    const targetFilter = targetIds.map((id) => `user_id.eq.${id}`).join(",");

    const { error: delErr } = await supabaseAdmin
      .from("playlist_collaborators")
      .delete()
      .eq("playlist_id", playlistId)
      .or(targetFilter);

    if (delErr) {
      return { success: false, error: delErr.message };
    }

    return { success: true };
  } catch (err) {
    console.error("[UserPlaylists] removePlaylistCollaborator error:", err);
    return { success: false, error: "Failed to remove collaborator." };
  }
}

export async function updatePlaylistCollaboratorRole(
  playlistId: string,
  ownerUserId: string,
  collaboratorUserId: string,
  role: "collaborator" | "viewer"
): Promise<{ success: boolean; error?: string }> {
  try {
    const permission = await checkPlaylistPermission(playlistId, ownerUserId);
    if (!permission.isOwner) {
      return { success: false, error: "Forbidden. Only the owner can change collaborator roles." };
    }

    const targetIds = await resolveUserIds(collaboratorUserId);
    const targetFilter = targetIds.map((id) => `user_id.eq.${id}`).join(",");

    const { error: updErr } = await supabaseAdmin
      .from("playlist_collaborators")
      .update({ role, updated_at: new Date().toISOString() })
      .eq("playlist_id", playlistId)
      .or(targetFilter);

    if (updErr) {
      return { success: false, error: updErr.message };
    }

    return { success: true };
  } catch (err) {
    console.error("[UserPlaylists] updatePlaylistCollaboratorRole error:", err);
    return { success: false, error: "Failed to update role." };
  }
}
