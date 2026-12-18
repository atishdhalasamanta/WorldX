import { NextRequest, NextResponse } from "next/server";
import { getPlaylists, createPlaylist } from "@/app/admin/actions/playlists";
import { withAdminAuth, withRateLimit, handleApiError } from "@/lib/api/middleware";
import { logAdminActivity } from "@/lib/admin-activity";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 100 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const searchParams = request.nextUrl.searchParams;
    const filters = {
      search: searchParams.get("search") || undefined,
      is_official: searchParams.get("is_official") === "true" ? true : searchParams.get("is_official") === "false" ? false : undefined,
      is_featured: searchParams.get("is_featured") === "true" ? true : undefined,
      published: searchParams.get("published") === "true" ? true : searchParams.get("published") === "false" ? false : undefined,
      is_active: searchParams.get("is_active") === "true" ? true : searchParams.get("is_active") === "false" ? false : undefined,
    };

    const playlists = await getPlaylists(filters);
    return NextResponse.json({ success: true, data: playlists });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json();
    const { title, slug, description, visibility, published, is_active, is_official } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, error: "Playlist title is required" },
        { status: 400 }
      );
    }

    const playlist = await createPlaylist({
      title,
      slug,
      description,
      visibility: visibility || "private",
      published: published || false,
      is_active: is_active !== false,
      is_official: is_official || false,
    });

    if (authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "playlist_created",
        description: `Created playlist "${playlist.title}"`,
        metadata: { playlist_id: playlist.id, name: playlist.title },
      });
    }

    return NextResponse.json({ success: true, data: playlist }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
