import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";

interface SongArtistJoin {
  artist_id: string | null;
  artists: { id: string; name: string } | null;
}

interface SongSearchRow {
  id: string;
  title: string;
  artist: string | null;
  artist_id: string | null;
  album: string | null;
  genre: string | null;
  language: string | null;
  duration: number | null;
  cover_url: string | null;
  thumbnail: string | null;
  audio_url: string | null;
  audio_public_id: string | null;
  video_url: string | null;
  video_public_id: string | null;
  has_video: boolean | null;
  lyrics: string | null;
  created_at: string;
  song_artists: SongArtistJoin[] | null;
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 50);
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const genre = searchParams.get("genre")?.trim() || "";
    const language = searchParams.get("language")?.trim() || "";
    const sortBy = searchParams.get("sortBy") || "created_at";
    const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";

    let dbQuery = supabaseAdmin
      .from("songs")
      .select(
        "id, title, artist, artist_id, album, genre, language, duration, cover_url, cover_public_id, thumbnail, audio_url, audio_public_id, video_url, video_public_id, has_video, lyrics, published, status, created_at, song_artists(artist_id, artists(id, name))"
      )
      .is("deleted_at", null)
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(offset, offset + limit - 1);

    if (query) {
      dbQuery = dbQuery.or(
        `title.ilike.%${query}%,artist.ilike.%${query}%,album.ilike.%${query}%,genre.ilike.%${query}%,language.ilike.%${query}%`
      );
    }

    if (genre) {
      dbQuery = dbQuery.eq("genre", genre);
    }

    if (language) {
      dbQuery = dbQuery.eq("language", language);
    }

    const { data, error, count } = await dbQuery;

    if (error) throw error;

    const rows = (data || []) as unknown as SongSearchRow[];

    const songs = rows.map((song) => {
      const joinedArtists = (song.song_artists || [])
        .map((sa) => sa.artists?.name)
        .filter((name): name is string => Boolean(name));
      const joinedArtistIds = (song.song_artists || [])
        .map((sa) => sa.artists?.id)
        .filter((id): id is string => Boolean(id));

      return {
        id: song.id,
        title: song.title,
        artist: song.artist ?? "",
        artist_ids: joinedArtistIds,
        artists: joinedArtists.length > 0 ? joinedArtists : song.artist ? [song.artist] : [],
        album: song.album,
        genre: song.genre ?? "",
        language: song.language ?? "",
        duration: song.duration,
        cover_public_id: null as string | null,
        cover_url: song.cover_url,
        thumbnail: song.thumbnail,
        audio_url: song.audio_url,
        audio_public_id: song.audio_public_id,
        video_url: song.video_url,
        video_public_id: song.video_public_id,
        has_video: Boolean(song.has_video),
        has_audio: Boolean(song.audio_url || song.audio_public_id),
        has_cover: Boolean(song.cover_url),
        has_lyrics: Boolean(song.lyrics),
        created_at: song.created_at,
      };
    });

    return NextResponse.json({
      success: true,
      data: songs,
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error("[song-search] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to search songs" },
      { status: 500 }
    );
  }
}
