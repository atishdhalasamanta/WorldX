import { NextResponse } from "next/server";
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

  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) return [user.id];
  } catch {
    // ignore
  }

  return null;
}

export async function POST() {
  try {
    const userIds = await resolveUserIds();

    if (!userIds || userIds.length === 0) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await supabaseAdmin
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .in("user_id", userIds)
      .eq("is_read", false);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Mark read error:", error);
    return NextResponse.json({ error: "Failed to mark as read" }, { status: 500 });
  }
}
