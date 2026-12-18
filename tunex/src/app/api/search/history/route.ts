import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

async function resolveProfileIds(userId: string): Promise<string[]> {
  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();
    return Array.from(new Set([userId, ...(data?.id ? [String(data.id)] : [])]));
  } catch {
    return [userId];
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json([]);
    }

    const targetIds = await resolveProfileIds(userId);

    const limit = Math.min(
      parseInt(request.nextUrl.searchParams.get("limit") || `${DEFAULT_LIMIT}`, 10) || DEFAULT_LIMIT,
      MAX_LIMIT
    );

    const { data, error } = await supabaseAdmin
      .from("search_history")
      .select("id,query,created_at")
      .in("user_id", targetIds)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Search history API error:", error);
    return NextResponse.json([]);
  }
}

export async function DELETE() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const targetIds = await resolveProfileIds(userId);

    await supabaseAdmin.from("search_history").delete().in("user_id", targetIds);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Search history delete error:", error);
    return NextResponse.json({ error: "Failed to clear history" }, { status: 500 });
  }
}
