import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST() {
  try {
    const movieId = "76738f6e-780c-40db-a32f-207d5630e91f";
    
    const { data, error } = await supabaseAdmin
      .from("songs")
      .insert({
        title: "Test Song",
        artist: "Test Artist",
        movie_id: movieId,
        genre: "Other",
        language: "Unknown",
        audio_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        image_url: "https://picsum.photos/seed/test/300/300",
        duration: 240,
        status: "active",
        published: true,
        visibility: "public",
        display_order: 0,
        plays: 0,
        likes: 0,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message, details: error }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ error: String(error), stack: (error as Error).stack }, { status: 500 });
  }
}
