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
      .select("id")
      .eq("id", id)
      .single();

    if (fusionError || !fusion) {
      return fail("Fusion not found.", 404);
    }

    const { data: member } = await supabase
      .from("fusion_members")
      .select("id")
      .eq("fusion_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!member) {
      return fail("You must be a member to react.", 403);
    }

    const body = (await req.json()) as {
      song_id?: string;
      reaction_type?: string;
    };

    const { song_id, reaction_type } = body;

    if (!song_id || !reaction_type) {
      return fail("Missing required fields: song_id, reaction_type");
    }

    const validReactions = ["love", "fire", "nice", "fun", "replay", "not_for_me"];
    if (!validReactions.includes(reaction_type)) {
      return fail("Invalid reaction_type");
    }

    const { data: existingReaction } = await supabase
      .from("fusion_reactions")
      .select("id, reaction_type")
      .eq("fusion_id", id)
      .eq("song_id", song_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingReaction) {
      if (existingReaction.reaction_type === reaction_type) {
        const { error: deleteError } = await supabase
          .from("fusion_reactions")
          .delete()
          .eq("id", existingReaction.id);

        if (deleteError) {
          console.error("[api/fusion/[id]/react] DELETE error:", deleteError);
          return fail("Failed to remove reaction.", 500);
        }
        return ok({ removed: true });
      }

      const { error: updateError } = await supabase
        .from("fusion_reactions")
        .update({ reaction_type })
        .eq("id", existingReaction.id);

      if (updateError) {
        console.error("[api/fusion/[id]/react] UPDATE error:", updateError);
        return fail("Failed to update reaction.", 500);
      }
      return ok({ updated: true });
    }

    const { error: insertError } = await supabase
      .from("fusion_reactions")
      .insert({
        fusion_id: id,
        song_id,
        user_id: user.id,
        reaction_type,
      });

    if (insertError) {
      console.error("[api/fusion/[id]/react] INSERT error:", insertError);
      return fail("Failed to add reaction.", 500);
    }

    return ok({ added: true }, 201);
  } catch (error) {
    console.error("[api/fusion/[id]/react] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
