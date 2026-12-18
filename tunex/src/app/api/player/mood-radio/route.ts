import { NextRequest, NextResponse } from "next/server";

import { getServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthenticatedPlaybackUserId } from "@/lib/playback/server-auth";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      mood?: string;
      limit?: number;
    };

    const { mood, limit = 20 } = body;

    if (!mood) {
      return fail("Missing required field: mood");
    }

    const supabase = await getServerSupabaseClient();

    const { data: moodSongs, error } = await supabase
      .from("songs")
      .select("*")
      .ilike("mood", mood)
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    let songs = moodSongs || [];

    if (songs.length < limit) {
      const songIds = songs.map((s) => s.id);
      const { data: fallbackSongs } = await supabase
        .from("songs")
        .select("*")
        .not("id", "in", songIds)
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(limit - songs.length);

      if (fallbackSongs) {
        songs = [...songs, ...fallbackSongs];
      }
    }

    return ok({ songs });
  } catch (error) {
    console.error("[api/player/mood-radio] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
