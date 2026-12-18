"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  buildPatterns,
  emptyResults,
  escapeIlike,
  normalizeQuery,
  rankAndTrim,
  sanitizeQuery,
  SCORERS,
  type SearchResults,
  type SongRow,
  type ArtistRow,
  type AlbumRow,
  type MovieRow,
  type PlaylistRow,
  type VideoRow,
} from "@/lib/search/utils";
import {
  findTaxonomyMatches,
  fuzzyFallbackArtists,
  fuzzyFallbackSongs,
} from "@/lib/search/taxonomy-and-fuzzy";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const SHORT_QUERY_MIN = 2;

async function searchArtistsByName(query: string, patterns: string[]): Promise<string[]> {
  const orFilter = patterns
    .map(p => `name.ilike.${p},display_name.ilike.${p}`)
    .join(",");

  const { data } = await supabaseAdmin
    .from("artists")
    .select("id, name, display_name")
    .eq("is_active", true)
    .is("deleted_at", null)
    .or(orFilter);

  return (data ?? []).map(a => a.id);
}

async function enrichAndFilterMovies(
  movies: MovieRow[],
  query: string,
  type: string,
): Promise<MovieRow[]> {
  if (!movies || movies.length === 0) return [];

  const movieIds = movies.map((m) => m.id);

  // 1. Query verified song-to-movie relationships via movie_songs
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

  // 2. Query direct song-to-movie relationships on songs table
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

  // Count verified unique songs per movie
  const movieSongSet = new Map<string, Set<string>>();
  for (const m of movies) {
    movieSongSet.set(m.id, new Set<string>());
  }

  if (linkedMovieSongs) {
    for (const item of linkedMovieSongs) {
      if (item.movie_id && item.song_id) {
        movieSongSet.get(item.movie_id)?.add(item.song_id);
      }
    }
  }

  for (const s of directSongs) {
    if (s.movie_id && movieSongSet.has(s.movie_id)) {
      movieSongSet.get(s.movie_id)?.add(s.id);
    }
  }

  const isSoundtrackQuery =
    query.toLowerCase().includes("soundtrack") ||
    type === "soundtrack" ||
    type === "soundtracks";

  const enriched: MovieRow[] = [];

  for (const movie of movies) {
    const verifiedCount = movieSongSet.get(movie.id)?.size || 0;
    const hasSoundtrack = verifiedCount > 0;

    // Rule 1: Never turn a movie record into a soundtrack result unless backed by verified songs
    if (isSoundtrackQuery && !hasSoundtrack) {
      continue;
    }

    // Rule 2: If there is no verified matching catalogue content (no songs and no media/poster),
    // remove the false result from search
    const hasCatalogueContent =
      hasSoundtrack || Boolean(movie.poster_url || movie.banner_url || movie.director);
    if (!hasCatalogueContent) {
      continue;
    }

    enriched.push({
      ...movie,
      song_count: verifiedCount,
      has_soundtrack: hasSoundtrack,
    });
  }

  return enriched;
}

export interface SearchActionResults {
  query: string;
  results: SearchResults;
  total: number;
}

/**
 * Run a search across songs, artists, albums, playlists, movies, and videos.
 * Uses the shared `search/utils` ranking pipeline so behaviour matches
 * `/api/search` exactly.
 */
export interface SearchExtraFilters {
  language?: string;
  genre?: string;
  year?: string;
}

export async function searchContent(
  rawQuery: string,
  typeFilter?: string,
  extraFilters?: SearchExtraFilters,
): Promise<SearchActionResults> {
  const query = normalizeQuery(sanitizeQuery(rawQuery));

  if (!query) {
    return { query: "", results: emptyResults(), total: 0 };
  }

  const type = (typeFilter || "all").toLowerCase();
  const limit = DEFAULT_LIMIT;
  const fetchLimit = Math.min(Math.max(limit * 2, 20), MAX_LIMIT);
  const isShort = query.length < SHORT_QUERY_MIN;
  const patterns = buildPatterns(query);

  const results: SearchResults = emptyResults();

  try {
    // ----------------------------------------------------------------- SONGS
    if (type === "all" || type === "song" || type === "songs") {
      const orFilter = patterns
        .map(
          (p) =>
            `title.ilike.${p},artist.ilike.${p},album.ilike.${p},movie_name.ilike.${p},composer.ilike.${p},lyricist.ilike.${p},featured_artists.ilike.${p},genre.ilike.${p},mood.ilike.${p}`,
        )
        .join(",");

      let q = supabaseAdmin
        .from("songs")
        .select(
          "id,title,artist,artist_id,album,album_id,movie_name,movie_id,composer,lyricist,featured_artists,genre,mood,language,cover_url,audio_url,duration,plays,likes,is_featured,is_trending,has_video,lyrics,lyrics_type,video_url,video_thumbnail",
        )
        .eq("published", true)
        .is("deleted_at", null)
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`title.ilike.${prefix},artist.ilike.${prefix}`);
      }

      if (extraFilters?.language && extraFilters.language.toLowerCase() !== "all") {
        q = q.ilike("language", `%${extraFilters.language}%`);
      }
      if (extraFilters?.genre && extraFilters.genre.toLowerCase() !== "all") {
        q = q.ilike("genre", `%${extraFilters.genre}%`);
      }
      if (extraFilters?.year && extraFilters.year.toLowerCase() !== "all") {
        q = q.gte("release_date", `${extraFilters.year}-01-01`).lte("release_date", `${extraFilters.year}-12-31`);
      }

      const { data } = await q
        .order("plays", { ascending: false })
        .limit(fetchLimit);
      
      let songResults = (data as SongRow[]) ?? [];

      // Also search through song_artists relationship for multi-artist support
      const matchingArtistIds = await searchArtistsByName(query, patterns);
      if (matchingArtistIds.length > 0) {
        const { data: saData } = await supabaseAdmin
          .from("song_artists")
          .select(`
            song_id,
            position,
            songs!inner (
              id,title,artist,artist_id,album,album_id,movie_name,movie_id,composer,lyricist,featured_artists,genre,mood,language,cover_url,audio_url,duration,plays,likes,is_featured,is_trending,has_video,lyrics,lyrics_type,video_url,video_thumbnail,status,published,deleted_at
            )
          `)
          .in("artist_id", matchingArtistIds)
          .eq("songs.published", true)
          .is("songs.deleted_at", null)
          .order("position", { ascending: true })
          .limit(fetchLimit);

        if (saData) {
          const saSongs = (saData as unknown as { song_id: string; songs: SongRow }[])
            .map(d => d.songs);
          
          // Merge and deduplicate
          const seen = new Set<string>();
          songResults = [...songResults, ...saSongs].filter(s => {
            if (seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
          });
        }
      }

      if (songResults.length > 0) {
        results.songs = rankAndTrim<SongRow>(
          songResults,
          query,
          SCORERS.song,
          limit,
        );
      }
      if (results.songs.length < 4 && query.length >= 3) {
        const fuzzySongs = await fuzzyFallbackSongs(
          query,
          new Set(results.songs.map((s) => s.id)),
          Math.max(4, limit - results.songs.length),
          extraFilters
        );
        if (fuzzySongs.length > 0) {
          results.songs = [...results.songs, ...fuzzySongs].slice(0, limit);
        }
      }
    }

    // --------------------------------------------------------------- ARTISTS
    if (type === "all" || type === "artist" || type === "artists") {
      const orFilter = patterns
        .map(
          (p) =>
            `name.ilike.${p},display_name.ilike.${p},bio.ilike.${p},country.ilike.${p}`,
        )
        .join(",");

      let q = supabaseAdmin
        .from("artists")
        .select(
          "id,name,display_name,photo_url,bio,country,genres,is_verified,is_featured,is_trending,followers,plays",
        )
        .eq("is_active", true)
        .is("deleted_at", null)
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`name.ilike.${prefix}`);
      }

      const { data } = await q
        .order("is_featured", { ascending: false })
        .order("followers", { ascending: false })
        .limit(fetchLimit);

      if (data) {
        results.artists = rankAndTrim<ArtistRow>(
          data as ArtistRow[],
          query,
          SCORERS.artist,
          limit,
        );
      }
      if (results.artists.length < 3 && query.length >= 3) {
        const fuzzyArtists = await fuzzyFallbackArtists(
          query,
          new Set(results.artists.map((a) => a.id)),
          Math.max(3, limit - results.artists.length)
        );
        if (fuzzyArtists.length > 0) {
          results.artists = [...results.artists, ...fuzzyArtists].slice(0, limit);
        }
      }
    }

    // ---------------------------------------------------------------- ALBUMS
    if (type === "all" || type === "album" || type === "albums") {
      const orFilter = patterns
        .map((p) => `name.ilike.${p},artist_name.ilike.${p}`)
        .join(",");

      let q = supabaseAdmin
        .from("albums")
        .select(
          "id,name,slug,artist_id,artist_name,cover_url,release_date,is_featured,plays",
        )
        .eq("published", true)
        .is("deleted_at", null)
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`name.ilike.${prefix}`);
      }

      const { data } = await q
        .order("is_featured", { ascending: false })
        .order("release_date", { ascending: false })
        .limit(fetchLimit);

      if (data) {
        results.albums = rankAndTrim<AlbumRow>(
          data as AlbumRow[],
          query,
          SCORERS.album,
          limit,
        );
      }
    }

    // ------------------------------------------------------------- PLAYLISTS
    if (type === "all" || type === "playlist" || type === "playlists") {
      const orFilter = patterns
        .map((p) => `title.ilike.${p},description.ilike.${p}`)
        .join(",");

      let q = supabaseAdmin
        .from("playlists")
        .select(
          "id,title,slug,description,cover_url,visibility,is_featured,is_trending,followers,user_id",
        )
        .eq("is_active", true)
        .eq("visibility", "public")
        .is("deleted_at", null)
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`title.ilike.${prefix}`);
      }

      const { data } = await q
        .order("is_featured", { ascending: false })
        .order("followers", { ascending: false })
        .limit(fetchLimit);

      if (data) {
        results.playlists = rankAndTrim<PlaylistRow>(
          data as PlaylistRow[],
          query,
          SCORERS.playlist,
          limit,
        );
      }
    }

    // ---------------------------------------------------------------- VIDEOS
    if (type === "all" || type === "video" || type === "videos") {
      const orFilter = patterns
        .map((p) => `title.ilike.${p},artist.ilike.${p},album.ilike.${p}`)
        .join(",");

      let q = supabaseAdmin
        .from("video_songs")
        .select(
          "id,title,artist,artist_id,album,thumbnail_url,video_url,duration,plays,views,is_official",
        )
        .eq("status", "active")
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`title.ilike.${prefix},artist.ilike.${prefix}`);
      }

      const { data } = await q
        .order("views", { ascending: false })
        .limit(fetchLimit);

      if (data) {
        results.videos = rankAndTrim<VideoRow>(
          data as VideoRow[],
          query,
          SCORERS.video,
          limit,
        );
      }
    }

    // ---------------------------------------------------------------- MOVIES
    if (type === "all" || type === "movie" || type === "movies") {
      const orFilter = patterns
        .map(
          (p) =>
            `name.ilike.${p},director.ilike.${p},cast.ilike.${p},genre.ilike.${p},language.ilike.${p}`,
        )
        .join(",");

      let q = supabaseAdmin
        .from("movies")
        .select(
          "id,name,slug,poster_url,banner_url,release_year,language,genre,director,cast",
        )
        .eq("is_active", true)
        .eq("published", true)
        .or(orFilter);

      if (isShort) {
        const prefix = `${escapeIlike(query)}%`;
        q = q.or(`name.ilike.${prefix}`);
      }

      const { data } = await q
        .order("release_year", { ascending: false })
        .limit(fetchLimit);

      if (data) {
        const enriched = await enrichAndFilterMovies(
          data as MovieRow[],
          query,
          type,
        );

        results.movies = rankAndTrim<MovieRow>(
          enriched,
          query,
          SCORERS.movie,
          limit,
        );
      }
    }

    const taxonomy = await findTaxonomyMatches(query);
    results.genres = taxonomy.genres;
    results.languages = taxonomy.languages;
    results.moods = taxonomy.moods;

    const total =
      results.songs.length +
      results.artists.length +
      results.albums.length +
      results.movies.length +
      results.playlists.length +
      results.videos.length;

    return { query, results, total };
  } catch (error) {
    console.error("searchContent failed:", error);
    return { query, results: emptyResults(), total: 0 };
  }
}

export interface SearchSuggestionsResult {
  suggestions: string[];
  songs: Array<{ id: string; title: string; artist: string; cover_url?: string }>;
  artists: Array<{ id: string; name: string; photo_url?: string }>;
}

export async function getSearchSuggestions(rawQuery: string): Promise<SearchSuggestionsResult> {
  const query = rawQuery.trim();
  if (!query || query.length < 2) {
    return { suggestions: [], songs: [], artists: [] };
  }

  try {
    const pattern = `%${escapeIlike(query)}%`;

    const [songsRes, artistsRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("id, title, artist, cover_url")
        .eq("published", true)
        .is("deleted_at", null)
        .or(`title.ilike.${pattern},artist.ilike.${pattern}`)
        .order("plays", { ascending: false })
        .limit(5),

      supabaseAdmin
        .from("artists")
        .select("id, name, photo_url")
        .eq("is_active", true)
        .is("deleted_at", null)
        .ilike("name", pattern)
        .limit(3),
    ]);

    const titleSet = new Set<string>();
    (songsRes.data || []).forEach((s) => titleSet.add(s.title));
    (artistsRes.data || []).forEach((a) => titleSet.add(a.name));

    return {
      suggestions: Array.from(titleSet).slice(0, 6),
      songs: songsRes.data || [],
      artists: artistsRes.data || [],
    };
  } catch (err) {
    console.error("getSearchSuggestions error:", err);
    return { suggestions: [], songs: [], artists: [] };
  }
}
