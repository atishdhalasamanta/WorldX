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

export async function POST(req: NextRequest) {
  try {
    const user = await getClerkUser(req);
    if (!user) return fail("Unauthorized. Please sign in.", 401);

    const supabase = await createClerkSupabaseClient();

    const body = (await req.json()) as {
      name?: string;
      description?: string;
      cover_url?: string;
      fusion_type?: string;
      match_score?: number;
      is_dynamic?: boolean;
      song_ids?: string[];
    };

    const { name, description, cover_url, fusion_type, match_score, is_dynamic, song_ids } = body;

    if (!name || !fusion_type) {
      return fail("Missing required fields: name, fusion_type");
    }

    const validTypes = ["duo", "group", "artist", "movie", "mood", "genre"];
    if (!validTypes.includes(fusion_type)) {
      return fail("Invalid fusion_type");
    }

    const { data: fusion, error } = await supabase
      .from("fusions")
      .insert({
        name,
        description: description?.trim() || null,
        cover_url: cover_url?.trim() || null,
        fusion_type,
        match_score: Math.min(100, Math.max(0, match_score || 0)),
        is_dynamic: is_dynamic !== false,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error("[api/fusion] POST error:", error);
      return fail("Failed to create fusion.", 500);
    }

    if (fusion && song_ids && song_ids.length > 0) {
      const tracks = song_ids.map((song_id, index) => ({
        fusion_id: fusion.id,
        song_id,
        section: "both_love",
        position: index,
      }));

      const { error: tracksError } = await supabase
        .from("fusion_tracks")
        .insert(tracks);

      if (tracksError) {
        console.error("[api/fusion] tracks insert error:", tracksError);
      }
    }

    if (fusion) {
      await supabase
        .from("fusion_members")
        .insert({
          fusion_id: fusion.id,
          user_id: user.id,
          role: "owner",
        });
    }

    return ok({ fusion }, 201);
  } catch (error) {
    console.error("[api/fusion] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
