import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";

export async function GET() {
  try {
    const authenticatedUserId = await getAuthenticatedPlaybackUserId();
    const [songsRes, artistsRes, moviesRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("id,title,artist,album,movie_name,cover_url,audio_url,plays,likes")
        .eq("status", "active")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("artists")
        .select("id,name,display_name,photo_url,genres,is_verified,is_trending,plays,followers")
        .eq("is_active", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(8),

      supabaseAdmin
        .from("movies")
        .select("id,name,slug,poster_url,banner_url,release_year,genre,director,cast")
        .eq("is_active", true)
        .eq("published", true)
        .order("release_year", { ascending: false })
        .limit(6),
    ]);

    const rawMovies = moviesRes.data || [];
    const movieIds = rawMovies.map((m) => m.id);

    // Verify actual catalogue relationships for movies
    const { data: linkedMovieSongs } = await supabaseAdmin
      .from("movie_songs")
      .select(`
        movie_id,
        song_id,
        songs!inner (
          id,
          published,
          deleted_at,
          status
        )
      `)
      .in("movie_id", movieIds)
      .eq("songs.published", true)
      .is("songs.deleted_at", null);

    let directSongs: Array<{ id: string; movie_id: string | null }> = [];
    if (movieIds.length > 0) {
      const { data } = await supabaseAdmin
        .from("songs")
        .select("id, movie_id")
        .in("movie_id", movieIds)
        .eq("published", true)
        .is("deleted_at", null);
      if (data) directSongs = data;
    }

    const movieSongCount = new Map<string, number>();
    if (linkedMovieSongs) {
      for (const item of linkedMovieSongs) {
        if (item.movie_id) {
          movieSongCount.set(item.movie_id, (movieSongCount.get(item.movie_id) || 0) + 1);
        }
      }
    }
    for (const s of directSongs) {
      if (s.movie_id) {
        movieSongCount.set(s.movie_id, (movieSongCount.get(s.movie_id) || 0) + 1);
      }
    }

    // Trending soundtrack highlights must be backed by verified playable songs
    const verifiedMovies = rawMovies
      .map((m) => ({
        ...m,
        song_count: movieSongCount.get(m.id) || 0,
        has_soundtrack: (movieSongCount.get(m.id) || 0) > 0,
      }))
      .filter((m) => m.has_soundtrack && (m.poster_url || m.banner_url));

    const safeSongs = authenticatedUserId
      ? (songsRes.data || [])
      : (songsRes.data || []).map((row) => redactSongMediaForGuest(row as Record<string, unknown>));

    return NextResponse.json({
      songs: safeSongs,
      artists: artistsRes.data || [],
      movies: verifiedMovies,
    });
  } catch (error) {
    console.error("Trending API error:", error);
    return NextResponse.json({ error: "Failed to load trending", songs: [], artists: [], movies: [] }, { status: 500 });
  }
}
