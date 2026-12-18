import { NextRequest, NextResponse } from "next/server";
import { getPlaylistSongs, addSongToPlaylist, removeSongFromPlaylist, getPlaylistById } from "@/app/admin/actions/playlists";
import { withAdminAuth, withRateLimit, handleApiError } from "@/lib/api/middleware";
import { logAdminActivity } from "@/lib/admin-activity";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const { playlistId } = await params;
    const playlist = await getPlaylistById(playlistId);

    if (!playlist) {
      return fail("Playlist not found.", 404);
    }

    const songs = await getPlaylistSongs(playlistId);
    return ok(songs);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 30 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const { playlistId } = await params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || !("song_id" in body) || !body.song_id) {
      return fail("song_id is required.", 400);
    }

    const songId = String(body.song_id);

    const playlist = await getPlaylistById(playlistId);
    if (!playlist) {
      return fail("Playlist not found.", 404);
    }

    const result = await addSongToPlaylist(playlistId, songId);

    if (!result.success) {
      if (result.error === "Song already exists in this playlist") {
        return ok({ added: false, alreadyExists: true });
      }
      return fail(result.error, 500);
    }

    if (authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "playlist_song_added",
        description: `Added song ${songId} to playlist ${playlistId}`,
        metadata: { playlist_id: playlistId, song_id: songId },
      });
    }

    const updatedSongs = await getPlaylistSongs(playlistId);
    return ok({ added: true, songs: updatedSongs }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ playlistId: string }> }
) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 30 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const { playlistId } = await params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || !("song_id" in body) || !body.song_id) {
      return fail("song_id is required.", 400);
    }

    const songId = String(body.song_id);

    const playlist = await getPlaylistById(playlistId);
    if (!playlist) {
      return fail("Playlist not found.", 404);
    }

    const result = await removeSongFromPlaylist(playlistId, songId);

    if (!result.success) {
      return fail(result.error, 500);
    }

    if (authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "playlist_song_removed",
        description: `Removed song ${songId} from playlist ${playlistId}`,
        metadata: { playlist_id: playlistId, song_id: songId },
      });
    }

    const updatedSongs = await getPlaylistSongs(playlistId);
    return ok({ removed: true, songs: updatedSongs });
  } catch (error) {
    return handleApiError(error);
  }
}
