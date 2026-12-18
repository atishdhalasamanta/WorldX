import { NextRequest, NextResponse } from "next/server";

import { getUserPlaylists, getPublicPlaylists, createPlaylist } from "@/lib/playlists/repository";
import { uploadCoverFile, validateImageFile, deleteFile } from "@/lib/playlists/storage";
import { auth } from "@clerk/nextjs/server";
import { getUserIdFromRequest } from "@/lib/auth/redirect";

export const runtime = "nodejs";

async function getCurrentUser(req?: NextRequest) {
  const { userId } = await auth();
  if (userId) return { id: userId };
  if (req) {
    const fallbackId = getUserIdFromRequest(req);
    if (fallbackId) return { id: fallbackId };
  }
  return null;
}

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const visibility = searchParams.get("visibility") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    let userPlaylists = user ? await getUserPlaylists(user.id) : [];
    let publicPlaylists = await getPublicPlaylists();

    if (search) {
      const lowerSearch = search.toLowerCase();
      userPlaylists = userPlaylists.filter(
        (p) => p.title.toLowerCase().includes(lowerSearch) || (p.description?.toLowerCase().includes(lowerSearch))
      );
      publicPlaylists = publicPlaylists.filter(
        (p) => p.title.toLowerCase().includes(lowerSearch) || (p.description?.toLowerCase().includes(lowerSearch))
      );
    }

    if (visibility) {
      userPlaylists = userPlaylists.filter((p) => p.visibility === visibility);
      publicPlaylists = publicPlaylists.filter((p) => p.visibility === visibility);
    }

    const combined = [
      ...userPlaylists.map((p) => ({ ...p, _type: "user" })),
      ...publicPlaylists.map((p) => ({ ...p, _type: "public" })),
    ];

    const from = (page - 1) * limit;
    const paginated = combined.slice(from, from + limit);

    return ok({
      userPlaylists: user ? userPlaylists : [],
      publicPlaylists,
      pagination: {
        page,
        limit,
        total: combined.length,
        totalPages: Math.ceil(combined.length / limit),
      },
      data: paginated,
    });
  } catch (err) {
    console.error("[api/playlists] GET error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) return fail("Unauthorized.", 401);

    let title: string | undefined;
    let description: string | undefined;
    let visibility: string = "private";
    let coverUrl: string | undefined;
    let coverFile: File | null = null;
    let songIds: string[] = [];

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await req.json().catch(() => ({}));
      title = json.title?.trim();
      description = json.description?.trim();
      visibility = json.visibility || "private";
      coverUrl = json.coverUrl?.trim() || json.cover_url?.trim();
      if (Array.isArray(json.songIds || json.song_ids)) {
        songIds = (json.songIds || json.song_ids).map(String).filter(Boolean);
      }
    } else {
      const formData = await req.formData();
      title = (formData.get("title") as string | null)?.trim() || undefined;
      description = (formData.get("description") as string | null)?.trim() || undefined;
      visibility = (formData.get("visibility") as string | null) || "private";
      coverFile = formData.get("coverFile") as File | null;
      coverUrl = (formData.get("coverUrl") as string | null)?.trim() || undefined;
      const songIdsRaw = formData.get("songIds") || formData.get("song_ids");
      if (typeof songIdsRaw === "string" && songIdsRaw.trim()) {
        try {
          const parsed = JSON.parse(songIdsRaw);
          if (Array.isArray(parsed)) songIds = parsed.map(String).filter(Boolean);
        } catch {
          songIds = songIdsRaw.split(",").map((s) => s.trim()).filter(Boolean);
        }
      }
    }

    if (!title) {
      return fail("Playlist title is required.");
    }

    let finalCoverUrl: string | undefined;
    let coverPublicId: string | undefined;

    if (coverFile && coverFile.size > 0) {
      const coverValidation = validateImageFile(coverFile);
      if (coverValidation) return fail(coverValidation);
      const uploadResult = await uploadCoverFile(coverFile, user.id);
      if (uploadResult.error) return fail(`Cover upload failed: ${uploadResult.error}`);
      coverPublicId = uploadResult.publicId || undefined;
      finalCoverUrl = uploadResult.url || undefined;
    } else if (coverUrl) {
      finalCoverUrl = coverUrl;
    }

    const result = await createPlaylist(user.id, {
      title,
      description,
      cover_url: finalCoverUrl,
      cover_storage_path: coverPublicId || undefined,
      cover_public_id: coverPublicId || undefined,
      visibility: visibility as "public" | "private",
    });

    if (result.error) {
      if (coverPublicId) await deleteFile(coverPublicId).catch(() => {});
      return fail(result.error);
    }

    if (result.playlist && songIds.length > 0) {
      const { addSongToPlaylist } = await import("@/lib/playlists/repository");
      for (let i = 0; i < songIds.length; i++) {
        await addSongToPlaylist(result.playlist.id, songIds[i], i).catch((err) => {
          console.error(`[api/playlists] Failed to add song ${songIds[i]} to playlist:`, err);
        });
      }
    }

    return ok(result.playlist, 201);
  } catch (err) {
    console.error("[api/playlists] POST error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}
