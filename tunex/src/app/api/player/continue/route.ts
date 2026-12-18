import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId } from "@/lib/playback/server-auth";

interface SongRow {
  id: string;
  title: string;
  artist?: string;
  artist_name?: string;
  cover_url?: string | null;
  thumbnail?: string | null;
  thumbnail_url?: string | null;
  audio_url?: string | null;
  video_url?: string | null;
  video_thumbnail?: string | null;
  has_video?: boolean | null;
  video_duration?: number | null;
  has_lyrics?: boolean | null;
  lyrics?: string | null;
  lyrics_type?: "plain" | "lrc" | null;
  album?: string | null;
  genre?: string | null;
  language?: string | null;
  mood?: string | null;
  duration?: number | null;
  is_verified?: boolean | null;
  play_count?: number | null;
  plays?: number | null;
  theme_color?: string | null;
  [key: string]: unknown;
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", code: "UNAUTHORIZED", songs: [] },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 50);
    const genre = searchParams.get("genre");
    const artist = searchParams.get("artist");
    const album = searchParams.get("album");
    const excludeParam = searchParams.get("exclude") || "";
    const excludeIds = excludeParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let data: SongRow[] = [];

    const contextualConditions = [
      genre ? `genre.eq.${genre}` : null,
      artist ? `artist.eq.${artist}` : null,
      album ? `album.eq.${album}` : null,
    ].filter(Boolean) as string[];

    if (contextualConditions.length > 0) {
      let q = supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .or(contextualConditions.join(","));

      if (excludeIds.length > 0) {
        q = q.not("id", "in", `(${excludeIds.join(",")})`);
      }

      const result = await q
        .limit(limit * 3)
        .order("plays", { ascending: false });

      if (result.error) {
        console.error("[api/player/continue] query error:", result.error.message);
      }
      data = result.data || [];
    }

    if (data.length < limit) {
      let fallback = supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null);

      if (excludeIds.length > 0) {
        fallback = fallback.not("id", "in", `(${excludeIds.join(",")})`);
      }

      const result = await fallback
        .limit(limit * 2)
        .order("plays", { ascending: false });

      if (result.error) {
        console.error("[api/player/continue] fallback query error:", result.error.message);
      }
      data = [...data, ...(result.data || [])];
    }

    const uniqueById = new Map<string, SongRow>();
    for (const song of data) {
      if (song && song.id && !uniqueById.has(String(song.id))) {
        uniqueById.set(String(song.id), song);
      }
    }

    const songs = Array.from(uniqueById.values()).slice(0, limit).map((s) => ({
      id: String(s.id),
      title: s.title || "",
      artist: s.artist || s.artist_name || "Unknown Artist",
      image: s.cover_url || s.thumbnail || s.thumbnail_url || "/covers/default.png",
      audio: s.audio_url || "",
      album: s.album || undefined,
      genre: s.genre || undefined,
      duration: s.duration ?? undefined,
      videoUrl: (s.video_url as string | undefined) || undefined,
      videoThumbnail: (s.video_thumbnail as string | undefined) || (s.cover_url as string | undefined) || undefined,
      hasVideo: Boolean(s.has_video || s.video_url || s.video_public_id || s.youtube_video_id),
      videoDuration: typeof s.video_duration === "number" ? s.video_duration : undefined,
      videoPublicId: (s.video_public_id as string | undefined) || undefined,
      video_source_type: (s.video_source_type as "upload" | "youtube" | undefined) || undefined,
      youtube_video_id: (s.youtube_video_id as string | undefined) || undefined,
      lyrics: s.lyrics || undefined,
      isVerified: Boolean(s.is_verified),
      plays: Number(s.plays || s.play_count || 0),
      themeColor: s.theme_color || undefined,
    }));

    return NextResponse.json({ songs });
  } catch (error) {
    console.error("[api/player/continue] error:", error);
    return NextResponse.json({ songs: [] });
  }
}
