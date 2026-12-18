import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getPlaylistCollaborators,
  addPlaylistCollaborator,
  removePlaylistCollaborator,
  updatePlaylistCollaboratorRole,
} from "@/app/actions/user-playlists";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

async function getAuthUserId(): Promise<string | null> {
  try {
    const { userId } = await auth();
    if (userId) return userId;
  } catch {
    // fallback
  }
  return null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = await getAuthUserId();
    if (!userId) return fail("Unauthorized. Please sign in.", 401);

    const result = await getPlaylistCollaborators(id, userId);
    if (!result.success) {
      return fail(result.error || "Failed to fetch collaborators.", 400);
    }

    return ok(result);
  } catch (error) {
    console.error("[api/playlists/[id]/collaborators] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUserId();
    if (!userId) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      target?: string;
      user_id?: string;
      role?: "collaborator" | "viewer";
    };

    const target = body.target || body.user_id;
    if (!target) {
      return fail("Missing required field: target (email, username, or user_id)");
    }

    const role = body.role === "viewer" ? "viewer" : "collaborator";
    const result = await addPlaylistCollaborator(id, userId, target, role);

    if (!result.success) {
      return fail(result.error || "Failed to add collaborator.", 400);
    }

    return ok(result, 201);
  } catch (error) {
    console.error("[api/playlists/[id]/collaborators] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUserId();
    if (!userId) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      user_id?: string;
      role?: "collaborator" | "viewer";
      action?: "add" | "remove" | "update_role";
    };

    const targetUserId = body.user_id;
    if (!targetUserId) return fail("Missing user_id");

    if (body.action === "remove") {
      const result = await removePlaylistCollaborator(id, userId, targetUserId);
      if (!result.success) return fail(result.error || "Failed to remove collaborator.", 400);
      return ok({ removed: true });
    }

    const role = body.role === "viewer" ? "viewer" : "collaborator";
    const result = await updatePlaylistCollaboratorRole(id, userId, targetUserId, role);
    if (!result.success) return fail(result.error || "Failed to update collaborator role.", 400);

    return ok({ updated: true, role });
  } catch (error) {
    console.error("[api/playlists/[id]/collaborators] PATCH error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUserId();
    if (!userId) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      user_id?: string;
    };

    const targetUserId = body.user_id;
    if (!targetUserId) return fail("Missing user_id to remove");

    const result = await removePlaylistCollaborator(id, userId, targetUserId);
    if (!result.success) return fail(result.error || "Failed to remove collaborator.", 400);

    return ok({ removed: true });
  } catch (error) {
    console.error("[api/playlists/[id]/collaborators] DELETE error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
