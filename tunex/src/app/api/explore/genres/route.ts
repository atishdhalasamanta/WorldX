import { NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await getServerSupabaseClient();

    const { data: genres, error: genresError } = await supabase
      .from("genres")
      .select("id,name,slug,description,icon,color,gradient_from,gradient_to,cover_url,song_count,is_featured")
      .eq("status", "active")
      .order("priority", { ascending: false })
      .order("name");

    if (genresError) throw genresError;

    return NextResponse.json(genres || []);
  } catch (error) {
    console.error("Genres API error:", error);
    return NextResponse.json({ error: "Failed to load genres" }, { status: 500 });
  }
}
