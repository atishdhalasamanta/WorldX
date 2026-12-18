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
      sourceType?: string;
      sourceId?: string;
      limit?: number;
    };

    const { sourceType, sourceId, limit = 20 } = body;

    if (!sourceType || !sourceId) {
      return fail("Missing required fields: sourceType, sourceId");
    }

    const supabase = await getServerSupabaseClient();
    let songs: Record<string, unknown>[] = [];

    switch (sourceType) {
      case "song": {
        const { data: sourceSong } = await supabase
          .from("songs")
          .select("id, title, artist, artist_id, album_id, genre, movie_id, mood, language")
          .eq("id", sourceId)
          .eq("published", true)
          .is("deleted_at", null)
          .maybeSingle();

        if (sourceSong) {
          const orClauses: string[] = [];
          if (sourceSong.artist_id) orClauses.push(`artist_id.eq.${sourceSong.artist_id}`);
          if (sourceSong.album_id) orClauses.push(`album_id.eq.${sourceSong.album_id}`);
          if (sourceSong.genre) orClauses.push(`genre.eq.${sourceSong.genre}`);
          if (sourceSong.movie_id) orClauses.push(`movie_id.eq.${sourceSong.movie_id}`);
          if (sourceSong.mood) orClauses.push(`mood.eq.${sourceSong.mood}`);

          let relatedQuery = supabase
            .from("songs")
            .select("*")
            .neq("id", sourceId)
            .eq("published", true)
            .is("deleted_at", null)
            .order("plays", { ascending: false })
            .limit(limit);

          if (orClauses.length > 0) {
            relatedQuery = relatedQuery.or(orClauses.join(","));
          }

          const { data: relatedSongs } = await relatedQuery;
          songs = relatedSongs || [];
        }
        break;
      }

      case "artist": {
        const { data: artistSongs } = await supabase
          .from("song_artists")
          .select(`
            songs!inner (*)
          `)
          .eq("artist_id", sourceId)
          .eq("songs.published", true)
          .is("songs.deleted_at", null)
          .order("songs.plays", { ascending: false })
          .limit(limit);

        const extracted = (artistSongs || []).map((row: unknown) => {
          const r = row as { songs: Record<string, unknown> | Array<Record<string, unknown>> };
          return Array.isArray(r.songs) ? r.songs[0] : r.songs;
        }).filter(Boolean) as Record<string, unknown>[];

        songs = extracted;

        const songIds = songs.map((s) => s.id as string).filter(Boolean);
        let allArtistIds: string[] = [];
        if (songIds.length > 0) {
          const { data: songArtists } = await supabase
            .from("song_artists")
            .select("artist_id")
            .in("song_id", songIds);
          allArtistIds = [...new Set((songArtists || []).map((sa: { artist_id: string }) => sa.artist_id))];
        }

        const artistIds = new Set([sourceId, ...allArtistIds]);
        const { data: similarArtists } = await supabase
          .from("song_artists")
          .select(`
            songs!inner (*)
          `)
          .in("artist_id", Array.from(artistIds))
          .neq("songs.id", sourceId)
          .eq("songs.published", true)
          .is("songs.deleted_at", null)
          .order("songs.plays", { ascending: false })
          .limit(limit);

        if (similarArtists) {
          const existingIds = new Set(songs.map((s) => String(s.id)));
          const similarSongs = (similarArtists || []).map((row: unknown) => {
            const r = row as { songs: Record<string, unknown> | Array<Record<string, unknown>> };
            return Array.isArray(r.songs) ? r.songs[0] : r.songs;
          }).filter(Boolean) as Record<string, unknown>[];

          const filtered = similarSongs.filter((s) => !existingIds.has(String(s.id)));
          songs = [...songs, ...filtered].slice(0, limit);
        }
        break;
      }

      case "genre": {
        const { data: genreSongs } = await supabase
          .from("songs")
          .select("*")
          .ilike("genre", `%${sourceId}%`)
          .eq("published", true)
          .is("deleted_at", null)
          .order("plays", { ascending: false })
          .limit(limit);

        songs = genreSongs || [];
        break;
      }

      case "mood": {
        const { data: moodSongs } = await supabase
          .from("songs")
          .select("*")
          .ilike("mood", `%${sourceId}%`)
          .eq("published", true)
          .is("deleted_at", null)
          .order("plays", { ascending: false })
          .limit(limit);

        songs = moodSongs || [];
        break;
      }

      case "album": {
        const { data: albumSongs } = await supabase
          .from("songs")
          .select("*")
          .eq("album_id", sourceId)
          .eq("published", true)
          .is("deleted_at", null)
          .order("track_number", { ascending: true })
          .limit(limit);

        songs = albumSongs || [];

        if (songs.length > 0) {
          const { data: similarAlbums } = await supabase
            .from("songs")
            .select("*")
            .neq("id", sourceId)
            .eq("published", true)
            .is("deleted_at", null)
            .order("plays", { ascending: false })
            .limit(limit);

          if (similarAlbums) {
            const existingIds = new Set(songs.map((s) => String(s.id)));
            const filtered = similarAlbums.filter((s) => !existingIds.has(String(s.id)));
            songs = [...songs, ...filtered].slice(0, limit);
          }
        }
        break;
      }

      case "movie": {
        const { data: movieSongs } = await supabase
          .from("songs")
          .select("*")
          .eq("movie_id", sourceId)
          .eq("published", true)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(limit);

        songs = movieSongs || [];

        const movieGenreIds = new Set(songs.map((s) => s.genre).filter(Boolean));
        const { data: similarMovies } = await supabase
          .from("songs")
          .select("*")
          .neq("id", sourceId)
          .in("genre", Array.from(movieGenreIds))
          .eq("published", true)
          .is("deleted_at", null)
          .order("plays", { ascending: false })
          .limit(limit);

        if (similarMovies) {
          const existingIds = new Set(songs.map((s) => String(s.id)));
          const filtered = similarMovies.filter((s) => !existingIds.has(String(s.id)));
          songs = [...songs, ...filtered].slice(0, limit);
        }
        break;
      }

      case "playlist": {
        const { data: playlistItems } = await supabase
          .from("playlist_songs")
          .select("song_id")
          .eq("playlist_id", sourceId)
          .not("song_id", "is", null)
          .order("position", { ascending: true })
          .limit(limit);

        if (playlistItems && playlistItems.length > 0) {
          const songIds = playlistItems.map((item) => item.song_id);
          const { data: playlistSongs } = await supabase
            .from("songs")
            .select("*")
            .in("id", songIds)
            .eq("published", true)
            .is("deleted_at", null);

          songs = playlistSongs || [];
        }

        const playlistGenreIds = new Set(songs.map((s) => s.genre).filter(Boolean));
        const { data: similarPlaylistSongs } = await supabase
          .from("songs")
          .select("*")
          .neq("id", sourceId)
          .in("genre", Array.from(playlistGenreIds))
          .eq("published", true)
          .is("deleted_at", null)
          .order("plays", { ascending: false })
          .limit(limit);

        if (similarPlaylistSongs) {
          const existingIds = new Set(songs.map((s) => String(s.id)));
          const filtered = similarPlaylistSongs.filter((s) => !existingIds.has(String(s.id)));
          songs = [...songs, ...filtered].slice(0, limit);
        }
        break;
      }

      default:
        return fail("Invalid sourceType");
    }

    // If fewer than limit songs were found, top up with genuine catalogue songs
    if (songs.length < limit) {
      const existingIds = new Set(songs.map((s) => String(s.id)));
      const { data: topSongs } = await supabase
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(limit);

      if (topSongs) {
        for (const s of topSongs) {
          if (!existingIds.has(String(s.id)) && songs.length < limit) {
            songs.push(s as Record<string, unknown>);
            existingIds.add(String(s.id));
          }
        }
      }
    }

    // Format tracks with normalized image and audio fields for PlayerStore
    const formatted = songs.map((s) => ({
      ...s,
      image: s.cover_url || s.image_url || "/covers/default.png",
      audio: s.audio_url || "",
      duration: Number(s.duration) || 0,
    }));

    return ok({ songs: formatted });
  } catch (error) {
    console.error("[api/player/radio] POST error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
