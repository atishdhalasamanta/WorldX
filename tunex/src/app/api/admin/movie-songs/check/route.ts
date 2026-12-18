import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get("movieId");
    const songId = searchParams.get("songId");

    if (!movieId || !songId) {
      return NextResponse.json(
        { success: false, error: "movieId and songId are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("movie_songs")
      .select("id, position, featured, status")
      .eq("movie_id", movieId)
      .eq("song_id", songId)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      exists: Boolean(data),
      relationship: data ?? null,
    });
  } catch (error) {
    console.error("[movie-songs-check] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check movie song relationship" },
      { status: 500 }
    );
  }
}