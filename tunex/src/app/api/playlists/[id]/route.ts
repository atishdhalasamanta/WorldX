import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import { getPlaylistById, updatePlaylist, deletePlaylist, extractStoragePath } from "@/lib/playlists/repository";
import { uploadCoverFile, validateImageFile, deleteFile } from "@/lib/playlists/storage";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { checkPlaylistPermission } from "@/app/actions/user-playlists";
import type { UpdatePlaylistPayload } from "@/lib/playlists/repository";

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

    return ok(playlist);
  } catch (err) {
    console.error("[api/playlists/[id]] GET error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized.", 401);

    const { id } = await params;
    const playlist = await getPlaylistById(id);

    if (!playlist) return fail("Playlist not found.", 404);

    const permission = await checkPlaylistPermission(id, user.id);
    if (!permission.allowed) {
      return fail("Forbidden. You can only edit your own playlists.", 403);
    }

    const updates: UpdatePlaylistPayload = {};

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      const title = (formData.get("title") as string | null)?.trim() || undefined;
      const description = (formData.get("description") as string | null)?.trim() || undefined;
      const visibility = (formData.get("visibility") as string | null) || undefined;
      const coverFile = formData.get("coverFile") as File | null;
      const removeCover = formData.get("removeCover") === "true";

      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description || undefined;
      if (visibility !== undefined && (visibility === "public" || visibility === "private")) {
        updates.visibility = visibility;
      }

      let newCoverPublicId: string | null = null;

      if (coverFile && coverFile.size > 0) {
        const coverValidation = validateImageFile(coverFile);
        if (coverValidation) return fail(coverValidation);

        const uploadResult = await uploadCoverFile(coverFile, user.id);
        if (uploadResult.error) return fail(`Cover upload failed: ${uploadResult.error}`);
        newCoverPublicId = uploadResult.publicId;

        if (playlist.cover_url) {
          const oldPath = extractStoragePath(playlist.cover_url);
          if (oldPath) await deleteFile(oldPath).catch(() => {});
        }

        updates.cover_url = uploadResult.url || undefined;
        updates.cover_storage_path = newCoverPublicId || undefined;
      } else if (removeCover) {
        if (playlist.cover_url) {
          const oldPath = extractStoragePath(playlist.cover_url);
          if (oldPath) await deleteFile(oldPath).catch(() => {});
        }
        updates.cover_url = null;
        updates.cover_storage_path = null;
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object") {
        return fail("Invalid request body.", 400);
      }

      if ("title" in body && typeof body.title === "string") updates.title = body.title;
      if ("description" in body && typeof body.description === "string") updates.description = body.description;
      if ("cover_url" in body && typeof body.cover_url === "string") updates.cover_url = body.cover_url;
      if ("visibility" in body && (body.visibility === "public" || body.visibility === "private")) {
        updates.visibility = body.visibility;
      }
    }

    const result = await updatePlaylist(id, updates);
    if (result.error) return fail(result.error);

    const updated = await getPlaylistById(id);
    return ok(updated);
  } catch (err) {
    console.error("[api/playlists/[id]] PATCH error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return fail("Unauthorized.", 401);

    const { id } = await params;
    const playlist = await getPlaylistById(id);

    if (!playlist) return fail("Playlist not found.", 404);

    const permission = await checkPlaylistPermission(id, user.id);
    if (!permission.isOwner) {
      return fail("Forbidden. You can only delete your own playlists.", 403);
    }

    const result = await deletePlaylist(id);
    if (result.error) return fail(result.error);

    return ok({ deleted: true, permanent: true });
  } catch (err) {
    console.error("[api/playlists/[id]] DELETE error:", err);
    return fail("An unexpected error occurred.", 500);
  }
}
