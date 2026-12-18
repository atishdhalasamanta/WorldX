import { NextRequest, NextResponse } from "next/server";
import { getPlaylistById } from "@/app/admin/actions/playlists";
import { withAdminAuth, withRateLimit, handleApiError } from "@/lib/api/middleware";

export const runtime = "nodejs";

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
      return NextResponse.json({ success: false, error: "Playlist not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: playlist });
  } catch (error) {
    return handleApiError(error);
  }
}
