import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function resolveUserIds(): Promise<string[] | null> {
  const { userId } = await auth();
  if (userId) {
    try {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("clerk_user_id", userId)
        .maybeSingle();

      const profileId = data?.id;
      return Array.from(new Set([userId, profileId].filter(Boolean))) as string[];
    } catch {
      return [userId];
    }
  }

  // Supabase auth fallback
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) return [user.id];
  } catch {
    // ignore
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const userIds = await resolveUserIds();

    if (!userIds || userIds.length === 0) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const unreadOnly = request.nextUrl.searchParams.get("unread") === "true";
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "20"), 50);

    let query = supabaseAdmin
      .from("notifications")
      .select("*")
      .in("user_id", userIds)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (unreadOnly) {
      query = query.eq("is_read", false);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Notifications API error:", error);
    return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const userIds = await resolveUserIds();

    if (!userIds || userIds.length === 0) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { user_id, title, message, type, data, action_url, action_text } = body;

    const targetUserId = user_id || userIds[0];

    if (!targetUserId || !title || !message) {
      return NextResponse.json({ error: "user_id, title and message are required" }, { status: 400 });
    }

    const { data: notif, error } = await supabaseAdmin
      .from("notifications")
      .insert({
        user_id: targetUserId,
        title,
        message,
        type: type || "info",
        data: data || {},
        action_url,
        action_text,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(notif, { status: 201 });
  } catch (error) {
    console.error("Create notification error:", error);
    return NextResponse.json({ error: "Failed to create notification" }, { status: 500 });
  }
}
