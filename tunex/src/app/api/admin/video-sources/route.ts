import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import {
  createSongVideoSource,
  getSongVideoSources,
  deleteSongVideoSource,
} from "@/app/admin/actions/songs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const songId = request.nextUrl.searchParams.get("songId");
    if (!songId) {
      return NextResponse.json({ success: false, error: "songId is required" }, { status: 400 });
    }

    const sources = await getSongVideoSources(songId);
    return NextResponse.json({ success: true, sources });
  } catch (error) {
    console.error("[Admin VideoSources] GET failed:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch video sources" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { songId, quality, video_url, cloudinary_public_id, format, width, height, bitrate, is_default } = body;

    if (!quality || !video_url) {
      return NextResponse.json(
        { success: false, error: "quality and video_url are required" },
        { status: 400 }
      );
    }

    const targetSongId = songId || body.song_id;
    if (!targetSongId) {
      return NextResponse.json(
        { success: false, error: "songId is required" },
        { status: 400 }
      );
    }

    const result = await createSongVideoSource({
      song_id: targetSongId,
      quality,
      video_url,
      cloudinary_public_id: cloudinary_public_id || null,
      format: format || null,
      width: width || null,
      height: height || null,
      bitrate: bitrate || null,
      is_default: Boolean(is_default),
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (error) {
    console.error("[Admin VideoSources] POST failed:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create video source" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
    }

    const result = await deleteSongVideoSource(id);
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Admin VideoSources] DELETE failed:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete video source" },
      { status: 500 }
    );
  }
}
