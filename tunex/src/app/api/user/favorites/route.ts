import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

async function resolveProfileId(userId: string): Promise<string | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (isUuid) return userId;

  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    return data?.id || null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get("userId");

    const currentUserId = clerkUserId || requestedUserId;
    if (!currentUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    if (clerkUserId && requestedUserId && clerkUserId !== requestedUserId) {
      return fail("Forbidden.", 403);
    }

    const profileUuid = await resolveProfileId(currentUserId);
    const userIds = Array.from(new Set([currentUserId, profileUuid].filter(Boolean))) as string[];

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Query both likes and favorites tables for maximum compatibility
    const { data, error, count } = await supabaseAdmin
      .from("likes")
      .select("*, songs(*)", { count: "exact" })
      .in("user_id", userIds)
      .not("song_id", "is", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("[api/user/favorites] GET error:", error);
      return fail("Failed to fetch favorites.", 500);
    }

    return ok({
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: count ? Math.ceil(count / limit) : 0,
      },
    });
  } catch (error) {
    console.error("[api/user/favorites] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const body = await req.json().catch(() => ({}));
    const { songId } = body as { songId?: string };

    if (!songId) {
      return fail("Missing required field: songId", 400);
    }

    const profileUuid = await resolveProfileId(clerkUserId);
    const effectiveUserId = profileUuid || clerkUserId;

    // Check if already liked
    const { data: existing } = await supabaseAdmin
      .from("likes")
      .select("id")
      .in("user_id", [clerkUserId, profileUuid].filter(Boolean))
      .eq("song_id", songId)
      .maybeSingle();

    if (existing) {
      // Unlike
      await supabaseAdmin.from("likes").delete().eq("id", existing.id);
      return ok({ liked: false, songId });
    } else {
      // Like
      await supabaseAdmin.from("likes").insert({
        user_id: effectiveUserId,
        song_id: songId,
        created_at: new Date().toISOString(),
      });
      return ok({ liked: true, songId });
    }
  } catch (error) {
    console.error("[api/user/favorites] POST error:", error);
    return fail("Failed to update favorite status.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const { searchParams } = new URL(req.url);
    const songId = searchParams.get("songId");

    if (!songId) {
      return fail("Missing songId parameter", 400);
    }

    const profileUuid = await resolveProfileId(clerkUserId);
    const userIds = [clerkUserId, profileUuid].filter(Boolean);

    await supabaseAdmin
      .from("likes")
      .delete()
      .in("user_id", userIds)
      .eq("song_id", songId);

    return ok({ success: true, songId });
  } catch (error) {
    console.error("[api/user/favorites] DELETE error:", error);
    return fail("Failed to remove favorite.", 500);
  }
}
