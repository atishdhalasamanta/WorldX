import { NextRequest, NextResponse } from "next/server";

import { createClerkSupabaseClient } from "@/lib/supabase/clerk-server";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

async function getClerkUser(req: NextRequest) {
  const supabase = await createClerkSupabaseClient();
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!bearer) return null;
  const { data: userData, error: authError } = await supabase.auth.getUser(bearer);
  if (authError || !userData.user) return null;
  return userData.user;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getClerkUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const supabase = await createClerkSupabaseClient();

    const { data: member } = await supabase
      .from("fusion_members")
      .select("id")
      .eq("fusion_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!member) {
      const { data: fusion } = await supabase
        .from("fusions")
        .select("id")
        .eq("id", id)
        .maybeSingle();

      if (!fusion) {
        return fail("Fusion not found.", 404);
      }
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));
    const before = searchParams.get("before") || "";

    let query = supabase
      .from("fusion_messages")
      .select("*")
      .eq("fusion_id", id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (before) {
      query = query.lt("created_at", before);
    }

    const { data, error } = await query;

    if (error) {
      console.error("[api/fusion/[id]/messages] GET error:", error);
      return fail("Failed to fetch messages.", 500);
    }

    const messages = (data || []).reverse();
    return ok({ data: messages });
  } catch (error) {
    console.error("[api/fusion/[id]/messages] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
