import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const mood = request.nextUrl.searchParams.get("mood");
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "30"), 50);

    let query = supabase
      .from("songs")
      .select("id,title,artist,album,cover_url,audio_url,genre,mood,duration,plays,has_video")
      .eq("status", "active")
      .eq("published", true)
      .order("plays", { ascending: false })
      .limit(limit);

    if (mood && mood !== "all") {
      query = query.ilike("mood", mood);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Moods API error:", error);
    return NextResponse.json({ error: "Failed to load moods" }, { status: 500 });
  }
}
