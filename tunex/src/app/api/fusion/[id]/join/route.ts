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

    const { data: fusion, error: fusionError } = await supabase
      .from("fusions")
      .select("id, fusion_type, created_by")
      .eq("id", id)
      .single();

    if (fusionError || !fusion) {
      return fail("Fusion not found.", 404);
    }

    const { data: existingMember } = await supabase
      .from("fusion_members")
      .select("id")
      .eq("fusion_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingMember) {
      return fail("You are already a member of this fusion.", 409);
    }

    const { error: memberError } = await supabase
      .from("fusion_members")
      .insert({
        fusion_id: id,
        user_id: user.id,
        role: "member",
      });

    if (memberError) {
      console.error("[api/fusion/[id]/join] POST error:", memberError);
      return fail("Failed to join fusion.", 500);
    }

    return ok({ joined: true });
  } catch (error) {
    console.error("[api/fusion/[id]/join] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
