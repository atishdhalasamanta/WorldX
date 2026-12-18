import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import {
  getPlaylistSongs,
  addSongToPlaylist,
  removeSongFromPlaylist,
  getPlaylistById,
} from "@/lib/playlists/repository";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { checkPlaylistPermission, reorderPlaylistSongs } from "@/app/actions/user-playlists";

export const runtime = "nodejs";

async function getAuthUser(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (userId) return { id: userId };
  } catch {
    // ignore
  }

  const supabase = await getServerSupabaseClient();
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  let token = bearer;
  if (!token) {
    const cookieHeader = req.headers.get("cookie") || "";
    const match = cookieHeader.match(/sb-[^-]+-auth-token=([^;]+)/);
    if (match) {
      try {
        token = decodeURIComponent(match[1]);
      } catch {
        token = null;
      }
    }
  }

  if (!token) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data.user) return data.user;
  } catch {
    // ignore
  }
  return null;
}

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    const { id } = await params;
    const playlist = await getPlaylistById(id);

    if (!playlist) return fail("Playlist not found.", 404);

    let isAllowed = playlist.visibility === "public";
    if (!isAllowed && user) {
      const permission = await checkPlaylistPermission(id, user.id);
      isAllowed = permission.allowed || permission.role === "viewer";
    }

    if (!isAllowed) {
      return fail("Forbidden.", 403);
    }

    const songs = await getPlaylistSongs(id);
    return ok(songs);
  } catch (err) {
    console.error("[api/playlists/[id]/songs] GET error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const permission = await checkPlaylistPermission(id, user.id);
    if (!permission.allowed) {
      return fail("Forbidden. You do not have permission to add tracks to this playlist.", 403);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || !("song_id" in body) || !body.song_id) {
      return fail("song_id is required.", 400);
    }

    const songId = String(body.song_id);

    const supabase = await getServerSupabaseClient();
    const { data: existing } = await supabase
      .from("playlist_songs")
      .select("id")
      .eq("playlist_id", id)
      .eq("song_id", songId)
      .maybeSingle();

    if (existing) {
      return ok({ added: false, alreadyExists: true });
    }

    const { data: maxPos } = await supabase
      .from("playlist_songs")
      .select("position")
      .eq("playlist_id", id)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextPosition = maxPos?.position != null ? maxPos.position + 1 : 0;

    const result = await addSongToPlaylist(id, songId, nextPosition);

    if (result.error) {
      return fail(result.error, 500);
    }

    return ok({ added: true, playlistSong: result.playlistSong }, 201);
  } catch (err) {
    console.error("[api/playlists/[id]/songs] POST error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const permission = await checkPlaylistPermission(id, user.id);
    if (!permission.allowed) {
      return fail("Forbidden. You do not have permission to reorder tracks in this playlist.", 403);
    }

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.song_ids)) {
      return fail("song_ids array is required.", 400);
    }

    const result = await reorderPlaylistSongs(id, user.id, body.song_ids);

    if (!result.success) {
      return fail(result.error || "Failed to reorder playlist songs.", 500);
    }

    return ok({ reordered: true });
  } catch (err) {
    console.error("[api/playlists/[id]/songs] PUT error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const permission = await checkPlaylistPermission(id, user.id);
    if (!permission.allowed) {
      return fail("Forbidden. You do not have permission to remove tracks from this playlist.", 403);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || !("song_id" in body) || !body.song_id) {
      return fail("song_id is required.", 400);
    }

    const songId = String(body.song_id);
    const result = await removeSongFromPlaylist(id, songId);

    if (result.error) {
      return fail(result.error, 500);
    }

    return ok({ removed: true });
  } catch (err) {
    console.error("[api/playlists/[id]/songs] DELETE error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}
