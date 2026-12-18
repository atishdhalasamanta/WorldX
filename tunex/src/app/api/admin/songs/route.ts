import { NextRequest, NextResponse } from "next/server";
import { getSongs, createSong, updateSong, deleteSong } from "@/app/admin/actions/songs";
import { withAdminAuth, withRateLimit, handleApiError, validateRequired } from "@/lib/api/middleware";
import { logAdminActivity } from "@/lib/admin-activity";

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
      status: searchParams.get("status") || undefined,
      genre: searchParams.get("genre") || undefined,
      language: searchParams.get("language") || undefined,
    };

    const pagination = {
      page: parseInt(searchParams.get("page") || "1"),
      pageSize: parseInt(searchParams.get("pageSize") || "50"),
      sortBy: searchParams.get("sortBy") || undefined,
      sortOrder: (searchParams.get("sortOrder") as "asc" | "desc") || undefined,
    };

    const result = await getSongs(filters, pagination);
    return NextResponse.json(result);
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

    const validation = validateRequired(body, ["title", "artist", "genre"]);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const song = await createSong(body);

    if (song && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "song_created",
        description: `Song created: ${song.title}`,
        metadata: { song_id: song.id, title: song.title, artist: song.artist },
      });
    }

    return NextResponse.json(song, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json();

    const validation = validateRequired(body, ["id"]);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Bad Request", message: validation.error },
        { status: 400 }
      );
    }

    const { id, ...songData } = body;
    const song = await updateSong(id, songData);

    if (song && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "song_updated",
        description: `Song updated: ${song.title || id}`,
        metadata: { song_id: id, title: song.title },
      });
    }

    return NextResponse.json(song);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const rateLimitResult = withRateLimit(
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
      { windowMs: 60000, maxRequests: 20 }
    );

    if (rateLimitResult) return rateLimitResult;

    const authResult = await withAdminAuth(request);
    if (authResult instanceof NextResponse) return authResult;

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Bad Request", message: "Missing song id" },
        { status: 400 }
      );
    }

    const result = await deleteSong(id);

    if (result && authResult.admin) {
      await logAdminActivity({
        adminId: authResult.admin.id,
        action: "song_deleted",
        description: `Song deleted: ${id}`,
        metadata: { song_id: id },
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
