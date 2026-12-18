import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const authenticatedUserId = await getAuthenticatedPlaybackUserId();
    const section = request.nextUrl.searchParams.get("section") || "all";
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "20"), 50);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    let query = supabase
      .from("explore_sections")
      .select("*, explore_section_songs(*, songs(*))")
      .eq("status", "active")
      .order("priority", { ascending: false });

    if (section !== "all") {
      query = query.eq("id", section);
    }

    const { data, error } = await query.range(offset, offset + limit - 1);

    if (error) throw error;

    const safeData = authenticatedUserId
      ? (data || [])
      : (data || []).map((sec) => ({
          ...sec,
          explore_section_songs: Array.isArray(sec.explore_section_songs)
            ? sec.explore_section_songs.map((ess: Record<string, unknown>) => ({
                ...ess,
                songs: ess.songs && typeof ess.songs === "object"
                  ? redactSongMediaForGuest(ess.songs as Record<string, unknown>)
                  : ess.songs,
              }))
            : sec.explore_section_songs,
        }));

    return NextResponse.json(safeData);
  } catch (error) {
    console.error("Explore API error:", error);
    return NextResponse.json({ error: "Failed to load explore data" }, { status: 500 });
  }
}
