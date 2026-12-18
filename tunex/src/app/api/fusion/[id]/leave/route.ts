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

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getClerkUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const { id } = await params;
    const supabase = await createClerkSupabaseClient();

    const { data: member, error: memberError } = await supabase
      .from("fusion_members")
      .select("id, role")
      .eq("fusion_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (memberError || !member) {
      return fail("You are not a member of this fusion.", 404);
    }

    if (member.role === "owner") {
      return fail("Owner cannot leave the fusion. Transfer ownership first.", 403);
    }

    const { error: deleteError } = await supabase
      .from("fusion_members")
      .delete()
      .eq("fusion_id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      console.error("[api/fusion/[id]/leave] POST error:", deleteError);
      return fail("Failed to leave fusion.", 500);
    }

    return ok({ left: true });
  } catch (error) {
    console.error("[api/fusion/[id]/leave] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
