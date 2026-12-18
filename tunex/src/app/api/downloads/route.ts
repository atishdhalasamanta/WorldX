import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = request.nextUrl.searchParams.get("status");
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "50"), 100);

    let query = supabase
      .from("download_history")
      .select("*, songs(id,title,artist,album,cover_url,duration,has_video,video_url)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (status && status !== "all") query = query.eq("status", status);

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Downloads API error:", error);
    return NextResponse.json({ error: "Failed to load downloads" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { song_id, download_type, file_url, file_name, file_size } = body;

    if (!song_id || !download_type) {
      return NextResponse.json({ error: "song_id and download_type are required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("download_history")
      .insert({
        user_id: user.id,
        song_id,
        download_type,
        file_url: file_url || null,
        file_name: file_name || null,
        file_size: file_size || null,
        status: "downloading",
      })
      .select("*, songs(id,title,artist,album,cover_url,duration,has_video,video_url)")
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Download record error:", error);
    return NextResponse.json({ error: "Failed to record download" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get("id");
    const clearCompleted = request.nextUrl.searchParams.get("clear_completed") === "true";

    if (clearCompleted) {
      await supabase.from("download_history").delete().eq("user_id", user.id).eq("status", "completed");
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const { error } = await supabase
      .from("download_history")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Download delete error:", error);
    return NextResponse.json({ error: "Failed to remove download" }, { status: 500 });
  }
}
