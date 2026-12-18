"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import {
  uploadAudioFile,
  uploadCoverFile,
  uploadVideoFile,
  uploadVideoThumbnailFile,
  deleteFile,
  getAudioDuration,
} from "@/lib/songs/storage.server";
import {
  validateAudioFile,
  validateImageFile,
  validateVideoFile,
} from "@/lib/songs/storage";
import { deleteMovieImage } from "@/lib/movies/storage";
import {
  resolveEntityImageCreate,
  resolveEntityImageUpdate,
  safeDeleteCloudinaryAsset,
} from "@/lib/cloudinary/image-service.server";
import { getSongArtists } from "@/lib/songs/repository";
import { resolveAndLinkSongArtists } from "@/lib/artists/auto-detect";


// ==============================
// TYPES
// ==============================

export type MovieGroup = {
  movie_name: string;
  song_count: number;
  artists: string[];
  first_cover_url?: string | null;
  first_thumbnail_url?: string | null;
};

export type MovieSong = {
  id: string;
  title: string;
  artist: string;
  artist_id?: string | null;
  artist_ids?: string[];
  artists?: Array<{
    id: string;
    name: string;
    slug: string;
    photo_url?: string;
  }>;
  album?: string | null;
  album_id?: string | null;
  movie_id?: string | null;
  movie_name?: string | null;
  genre: string;
  language?: string | null;
  mood?: string | null;
  tags?: string[];
  duration?: number | null;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  has_video?: boolean;
  video_thumbnail?: string | null;
  video_duration?: number | null;
  thumbnail?: string | null;
  thumbnail_storage_path?: string | null;
  cover_url?: string | null;
  theme_color?: string | null;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  status: "active" | "inactive" | "draft" | "pending" | "approved" | "rejected";
  featured: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  published: boolean;
  visibility: "public" | "private" | "unlisted";
  display_order: number;
  published_at?: string | null;
  deleted_at?: string | null;
  plays: number;
  likes: number;
  release_date?: string | null;
  metadata?: Record<string, unknown>;
  explicit?: boolean;
  created_at: string;
  updated_at: string;
  description?: string | null;
  featured_artists?: string | null;
  composer?: string | null;
  lyricist?: string | null;
};

export type MovieSongWithStats = MovieSong & {
  movies?: {
    id: string;
    name: string;
    poster_url?: string | null;
    release_year?: number | null;
    language?: string | null;
  } | null;
};

export type MovieSongFilters = {
  search?: string;
  movie_name?: string;
  artist?: string;
  language?: string;
  genre?: string;
  status?: string;
  featured?: boolean;
  release_date?: string;
};

export type MovieSongPagination = {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

// ==============================
// MOVIE NAME AUTOCOMPLETE
// ==============================

export async function getUniqueMovieNames(search?: string): Promise<string[]> {
  try {
    let query = supabaseAdmin
      .from("songs")
      .select("movie_name")
      .not("movie_name", "is", null)
      .neq("movie_name", "")
      .is("deleted_at", null);

    if (search) {
      query = query.ilike("movie_name", `%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    const uniqueNames = Array.from(
      new Set((data || []).map((s) => s.movie_name).filter(Boolean))
    ).sort();

    return uniqueNames;
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getUniqueMovieNames",
      query: `select distinct movie_name${search ? ` where movie_name ilike '%${search}%'` : ""}`,
      error,
    });
    return [];
  }
}

export async function searchMovies(search: string): Promise<{ success: boolean; data?: Movie[]; error?: string }> {
  try {
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("id, name, slug, poster_url, release_year, language, genre, published, is_active")
      .or(`name.ilike.%${search}%,genre.ilike.%${search}%,language.ilike.%${search}%`)
      .eq("published", true)
      .eq("is_active", true)
      .order("name", { ascending: true })
      .limit(20);

    if (error) throw error;

    return { success: true, data: (data || []) as Movie[] };
  } catch (error) {
    logSupabaseError({
      table: "movies",
      operation: "searchMovies",
      query: `select * where name ilike '%${search}%'`,
      error,
    });
    return { success: false, error: "Failed to search movies" };
  }
}

// ==============================
// MOVIE GROUPS (MOVIE-WISE GROUPING)
// ==============================

export async function getMovieGroups(): Promise<{ success: boolean; data: MovieGroup[]; error?: string }> {
  try {
    const { data: rows, error } = await supabaseAdmin
      .from("movie_songs")
      .select(`
        movie_id,
        songs!inner (
          movie_name,
          cover_url,
          thumbnail,
          thumbnail_storage_path,
          artist,
          duration,
          deleted_at
        )
      `);

    if (error) throw error;

    const groupsMap = new Map<string, MovieGroup>();

    for (const row of rows || []) {
      const song = row.songs as { movie_name?: string | null; cover_url?: string | null; thumbnail?: string | null; thumbnail_storage_path?: string | null; artist?: string | null; duration?: number | null; deleted_at?: string | null } | null;
      if (!song || song.deleted_at) continue;

      const name = song.movie_name;
      if (!name || name === "") continue;

      if (!groupsMap.has(name)) {
        groupsMap.set(name, {
          movie_name: name,
          song_count: 0,
          artists: [],
          first_cover_url: song.cover_url || song.thumbnail || null,
          first_thumbnail_url: song.thumbnail || null,
        });
      }

      const group = groupsMap.get(name)!;
      group.song_count += 1;

      if (song.artist && !group.artists.includes(song.artist)) {
        group.artists.push(song.artist);
      }

      if (!group.first_cover_url && !group.first_thumbnail_url) {
        group.first_cover_url = song.cover_url || song.thumbnail || null;
        group.first_thumbnail_url = song.thumbnail || null;
      }
    }

    const data = Array.from(groupsMap.values()).sort((a, b) =>
      a.movie_name.localeCompare(b.movie_name)
    );

    return { success: true, data };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getMovieGroups",
      query: "select and group by movie_name",
      error,
    });
    return { success: false, error: "Failed to fetch movie groups", data: [] };
  }
}

export async function getMovieGroupStats() {
  try {
    const songsResult = await supabaseAdmin
      .from("movie_songs")
      .select(`
        movie_id,
        songs!inner (
          artist,
          created_at,
          movie_name,
          deleted_at
        )
      `);

    if (songsResult.error) throw songsResult.error;

    const songRows = songsResult.data || [];
    const songs = songRows.flatMap((row) => {
      const s = row.songs as { artist?: string | null; created_at?: string | null; movie_name?: string | null; deleted_at?: string | null } | null;
      if (!s || s.deleted_at || !s.movie_name || s.movie_name === "") return [];
      return [s];
    });

    const uniqueArtists = new Set(songs.map((s) => s.artist).filter(Boolean));
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const recentlyAdded = songs.filter((s) => s.created_at && s.created_at >= oneWeekAgo).length;

    return {
      success: true,
      data: {
        totalMovieSongs: songs.length,
        movieGroups: new Set(songRows.map((row) => row.movie_id).filter(Boolean)).size,
        totalArtists: uniqueArtists.size,
        recentlyAdded,
      },
    };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getMovieGroupStats",
      query: "count movie groups, songs, artists, recently added",
      error,
    });
    return {
      success: false,
      error: "Failed to fetch movie group stats",
      data: { totalMovieSongs: 0, movieGroups: 0, totalArtists: 0, recentlyAdded: 0 },
    };
  }
}

export async function getAllMovies(): Promise<{ success: boolean; data: Movie[]; error?: string }> {
  try {
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const movies = (data || []) as Movie[];

    const songCounts = await Promise.all(
      movies.map(async (movie) => {
        const { count, error: countError } = await supabaseAdmin
          .from("movie_songs")
          .select("*", { count: "exact", head: true })
          .eq("movie_id", movie.id);

        if (countError) {
          logSupabaseError({
            table: "movie_songs",
            operation: "getAllMovies (song count)",
            query: `select count(*) where movie_id = '${movie.id}'`,
            error: countError,
          });
          return { id: movie.id, songCount: 0 };
        }
        return { id: movie.id, songCount: count || 0 };
      })
    );

    const countMap = new Map(songCounts.map((c) => [c.id, c.songCount]));

    return {
      success: true,
      data: movies.map((movie) => ({
        ...movie,
        song_count: countMap.get(movie.id) || 0,
      })),
    };
  } catch (error) {
    logSupabaseError({
      table: "movies",
      operation: "getAllMovies",
      query: "select * order by created_at desc",
      error,
    });
    return { success: false, error: "Failed to fetch movies", data: [] };
  }
}

export async function getPublishedMovies(limit = 12): Promise<{ success: boolean; data: Movie[]; error?: string }> {
  try {
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("*")
      .eq("published", true)
      .eq("is_active", true)
      .order("release_year", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    return { success: true, data: (data || []) as Movie[] };
  } catch (error) {
    logSupabaseError({
      table: "movies",
      operation: "getPublishedMovies",
      query: "select published movies",
      error,
    });
    return { success: false, error: "Failed to fetch movies", data: [] };
  }
}

export async function getPublishedMoviesWithCounts(limit = 12): Promise<{ success: boolean; data: Array<Movie & { song_count: number }>; error?: string }> {
  try {
    const moviesResult = await getPublishedMovies(limit);
    if (!moviesResult.success || !moviesResult.data) {
      return { success: false, error: moviesResult.error || "Failed to fetch movies", data: [] };
    }

    const movieIds = moviesResult.data.map((m) => m.id);
    const countMap = new Map<string, number>();

    if (movieIds.length > 0) {
      const { data: movieSongRows, error: countError } = await supabaseAdmin
        .from("movie_songs")
        .select("movie_id")
        .in("movie_id", movieIds);

      if (countError) {
        logSupabaseError({
          table: "movie_songs",
          operation: "getPublishedMoviesWithCounts (song count)",
          query: `select movie_id where movie_id in (${movieIds.join(",")})`,
          error: countError,
        });
      } else if (movieSongRows) {
        for (const row of movieSongRows) {
          if (row.movie_id) {
            countMap.set(row.movie_id, (countMap.get(row.movie_id) || 0) + 1);
          }
        }
      }
    }

    const data = moviesResult.data.map((movie) => ({
      ...movie,
      song_count: countMap.get(movie.id) || 0,
    }));

    return { success: true, data };
  } catch (error) {
    logSupabaseError({
      table: "movies",
      operation: "getPublishedMoviesWithCounts",
      query: "select published movies with song counts",
      error,
    });
    return { success: false, error: "Failed to fetch movies", data: [] };
  }
}

// ==============================
// MOVIE SONGS BY MOVIE NAME
// ==============================

export async function getMovieSongsByMovieName(movieName: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("movie_name", movieName)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getMovieSongsByMovieName",
      query: `select * where movie_name = '${movieName}'`,
      error,
    });
    return { success: false, error: "Failed to fetch movie songs" };
  }
}

export async function getMovieSongs(filters: MovieSongFilters = {}, pagination: MovieSongPagination = { page: 1, pageSize: 20 }) {
  try {
    const sortBy = pagination.sortBy || "created_at";
    const sortOrder = pagination.sortOrder || "desc";
    let query = supabaseAdmin
      .from("songs")
      .select("*", { count: "exact" })
      .not("movie_name", "is", null)
      .neq("movie_name", "")
      .is("deleted_at", null)
      .order(sortBy, { ascending: sortOrder === "asc" });

    if (filters.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,artist.ilike.%${filters.search}%,movie_name.ilike.%${filters.search}%`
      );
    }

    if (filters.movie_name) {
      query = query.eq("movie_name", filters.movie_name);
    }

    if (filters.artist) {
      query = query.ilike("artist", `%${filters.artist}%`);
    }

    if (filters.language) {
      query = query.eq("language", filters.language);
    }

    if (filters.genre) {
      query = query.eq("genre", filters.genre);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.featured !== undefined) {
      query = query.eq("featured", filters.featured);
    }

    if (filters.release_date) {
      query = query.eq("release_date", filters.release_date);
    }

    const from = (pagination.page - 1) * pagination.pageSize;
    const to = from + pagination.pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      success: true,
      data: (data || []) as MovieSong[],
      total: count || 0,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil((count || 0) / pagination.pageSize),
    };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getMovieSongs",
      query: "select * with movie_name filters",
      error,
    });
    return { success: false, error: "Failed to fetch movie songs", data: [] as MovieSong[], total: 0, page: pagination.page, pageSize: pagination.pageSize, totalPages: 0 };
  }
}

export async function getSongsByMovieId(movieId: string): Promise<{ success: boolean; data: MovieSong[]; error?: string }> {
  try {
    const { data, error } = await supabaseAdmin
      .from("movie_songs")
      .select(`
        song_id,
        position,
        songs!inner (
          id,
          title,
          artist,
          artist_id,
          album,
          album_id,
          movie_id,
          movie_name,
          genre,
          language,
          mood,
          tags,
          duration,
          audio_url,
          audio_storage_path,
          video_url,
          video_storage_path,
          has_video,
          video_thumbnail,
          video_duration,
          thumbnail,
          thumbnail_storage_path,
          cover_url,
          lyrics,
          lyrics_type,
          status,
          featured,
          is_featured,
          is_trending,
          is_recommended,
          published,
          visibility,
          display_order,
          published_at,
          deleted_at,
          plays,
          likes,
          release_date,
          metadata,
          explicit,
          created_at,
          updated_at,
          description,
          featured_artists,
          composer,
          lyricist,
          theme_color
        )
      `)
      .eq("movie_id", movieId)
      .order("position", { ascending: true });

    if (error) {
      console.error(`[getSongsByMovieId] query failed for movieId=${movieId}:`, error);
      throw error;
    }

    const songs = (data || []).flatMap((row) => {
      const s = row.songs as unknown as MovieSong | null;
      if (!s) return [];
      return [{
        ...s,
        display_order: row.position ?? s.display_order,
      }];
    });

    return { success: true, data: songs };
  } catch (error) {
    logSupabaseError({
      table: "movie_songs",
      operation: "getSongsByMovieId",
      query: `select songs join where movie_id = '${movieId}'`,
      error,
    });
    const message = error instanceof Error ? error.message : "Failed to fetch movie songs";
    return { success: false, error: message, data: [] };
  }
}

// ==============================
// MOVIE SONG CRUD
// ==============================

export async function createMovieSong(formData: FormData) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }
    const userId = admin.id;

    const title = (formData.get("title") as string | null)?.trim();
    const artistRaw = (formData.get("artist") as string | null)?.trim();
    const artist = artistRaw ?? "";
    const artist_id = (formData.get("artist_id") as string | null)?.trim() || null;
    const artist_ids_raw = formData.get("artist_ids");
    let artist_ids: string[] = [];
    if (artist_ids_raw) {
      try {
        artist_ids = JSON.parse(artist_ids_raw as string);
      } catch {
        artist_ids = [];
      }
    }
    const album = (formData.get("album") as string | null)?.trim() || null;
    const album_id = (formData.get("album_id") as string | null)?.trim() || null;
    const movie_id = (formData.get("movie_id") as string | null)?.trim() || null;
    const movie_name_input = (formData.get("movie_name") as string | null)?.trim() || null;
    const genre = (formData.get("genre") as string | null)?.trim() || "Other";
    const language = (formData.get("language") as string | null)?.trim() || "Unknown";
    const mood = (formData.get("mood") as string | null)?.trim() || null;
    const lyrics = (formData.get("lyrics") as string | null)?.trim() || null;
    const lyrics_type = (formData.get("lyrics_type") as string | null)?.trim() || "plain";
    const description = (formData.get("description") as string | null)?.trim() || null;
    const featured_artists = (formData.get("featured_artists") as string | null)?.trim() || null;
    const composer = (formData.get("composer") as string | null)?.trim() || null;
    const lyricist = (formData.get("lyricist") as string | null)?.trim() || null;
    const releaseDate = (formData.get("releaseDate") as string | null)?.trim() || null;
    const trackNumberRaw = formData.get("trackNumber");
    const display_order = trackNumberRaw ? parseInt(trackNumberRaw as string, 10) : 0;
    const durationRaw = formData.get("duration");
    const duration = durationRaw ? parseInt(durationRaw as string, 10) : null;
    const explicit = formData.get("explicit") === "true";
    const featured = formData.get("featured") === "true";
    const published = formData.get("published") !== "false";
    const status = (formData.get("status") as string | null)?.trim() || "active";
    const customThemeRaw = formData.get("custom_theme") as string | null;
    let customTheme: Record<string, unknown> = {};
    if (customThemeRaw) {
      try {
        customTheme = JSON.parse(customThemeRaw);
      } catch {
        customTheme = {};
      }
    }

    if (!title) {
      return { success: false, error: "Song title is required" };
    }
    if (!artist && artist_ids.length === 0) {
      return { success: false, error: "Artist / Singer is required" };
    }

    let resolvedMovieId = movie_id;
    let resolvedMovieName = movie_name_input;

    if (resolvedMovieId && !resolvedMovieName) {
      const { data: movie, error: movieError } = await supabaseAdmin
        .from("movies")
        .select("name")
        .eq("id", resolvedMovieId)
        .single();

      if (movieError || !movie) {
        return { success: false, error: "Selected movie not found" };
      }
      resolvedMovieName = movie.name;
    } else if (!resolvedMovieId && resolvedMovieName) {
      const { data: movie, error: movieError } = await supabaseAdmin
        .from("movies")
        .select("id")
        .ilike("name", resolvedMovieName)
        .eq("published", true)
        .eq("is_active", true)
        .single();

      if (!movieError && movie) {
        resolvedMovieId = movie.id;
      }
    }

    if (!resolvedMovieName) {
      return { success: false, error: "Movie Name is required" };
    }

    const audioRaw = formData.get("audioFile") as File | null;
    const coverRaw = formData.get("coverFile") as File | null;
    const audioUrlInput = (formData.get("audioUrl") as string | null)?.trim() || null;
    const coverUrlInput = (formData.get("coverUrl") as string | null)?.trim() || null;

    const hasAudio =
      (audioRaw && audioRaw.size > 0) || (audioUrlInput != null && audioUrlInput.length > 0);
    if (!hasAudio) {
      return { success: false, error: "Audio file or audio URL is required" };
    }

    const hasCover =
      (coverRaw && coverRaw.size > 0) || (coverUrlInput != null && coverUrlInput.length > 0);
    if (!hasCover) {
      return { success: false, error: "Cover image or cover URL is required" };
    }

    let coverPublicId: string | undefined;
    let audioPublicId: string | undefined;
    let videoPublicId: string | undefined;
    let coverUrl: string | undefined;
    let audioUrl: string | undefined;
    let videoUrl: string | undefined;

    if (audioRaw && audioRaw.size > 0) {
      const validation = validateAudioFile(audioRaw);
      if (validation) return { success: false, error: validation };
      const uploadResult = await uploadAudioFile(audioRaw, userId);
      if (uploadResult.error) {
        if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: `Audio upload failed: ${uploadResult.error}` };
      }
      audioPublicId = uploadResult.publicId || undefined;
      audioUrl = uploadResult.url || undefined;
    } else if (audioUrlInput) {
      audioUrl = audioUrlInput;
    }

    if (coverRaw && coverRaw.size > 0) {
      const validation = validateImageFile(coverRaw);
      if (validation) return { success: false, error: validation };
      const uploadResult = await uploadCoverFile(coverRaw, userId);
      if (uploadResult.error) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        return { success: false, error: `Cover upload failed: ${uploadResult.error}` };
      }
      coverPublicId = uploadResult.publicId || undefined;
      coverUrl = uploadResult.url || undefined;
    } else if (coverUrlInput) {
      coverUrl = coverUrlInput;
    }

    const videoRaw = formData.get("videoFile") as File | null;
    const videoUrlInput = (formData.get("videoUrl") as string | null)?.trim() || null;

    if (videoRaw && videoRaw.size > 0) {
      const validation = validateVideoFile(videoRaw);
      if (validation) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: validation };
      }
      const uploadResult = await uploadVideoFile(videoRaw, userId);
      if (uploadResult.error) {
        if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
        if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: `Video upload failed: ${uploadResult.error}` };
      }
      videoPublicId = uploadResult.publicId || undefined;
      videoUrl = uploadResult.url || undefined;
    } else if (videoUrlInput) {
      videoUrl = videoUrlInput;
    }

    const hasVideo = Boolean(videoUrl);

    let finalDuration = duration;
    if (!finalDuration && audioRaw && audioRaw.size > 0) {
      finalDuration = await getAudioDuration(audioRaw);
    }

    const metadata: Record<string, unknown> = {};
    if (composer) metadata.composer = composer;
    if (lyricist) metadata.lyricist = lyricist;

    const { data, error } = await supabaseAdmin
      .from("songs")
      .insert({
        title: title.trim(),
        artist: (artist_ids[0] ? artist : artist).trim(), // primary artist name
        artist_id: artist_ids[0] || artist_id, // primary artist ID
        featured_artists,
        album,
        album_id,
        movie_id: resolvedMovieId,
        movie_name: resolvedMovieName,
        genre: genre.trim(),
        language: language.trim(),
        mood,
        tags: [],
        duration: finalDuration,
        audio_url: audioUrl || null,
        audio_public_id: audioPublicId || null,
        thumbnail: coverUrl || null,
        thumbnail_storage_path: null,
        cover_url: coverUrl || null,
        cover_public_id: coverPublicId || null,
        lyrics,
        lyrics_type: lyrics_type as "plain" | "lrc",
        description,
        explicit,
        featured,
        is_featured: featured,
        is_trending: false,
        is_recommended: false,
        published,
        visibility: "public",
        display_order: display_order,
        plays: 0,
        likes: 0,
        release_date: releaseDate,
        metadata,
        created_by: userId,
        status: status as MovieSong["status"],
        video_url: videoUrl || null,
        video_public_id: videoPublicId || null,
        has_video: hasVideo,
        custom_theme: customTheme,
      })
      .select("*")
      .single();

    if (error) throw error;

    // Auto-detect, create missing artists, and sync multi-artist relationships
    const detection = await resolveAndLinkSongArtists({
      songId: data.id,
      artist,
      artist_id,
      artist_ids,
      featured_artists,
      composer,
      lyricist,
      source: "movie_song",
      adminId: admin.id,
      enrichInBackground: true,
    });

    if (detection.primaryArtistId && detection.primaryArtistId !== data.artist_id) {
      await supabaseAdmin
        .from("songs")
        .update({ artist_id: detection.primaryArtistId })
        .eq("id", data.id);
    }

    // Create movie_songs junction entry when the song belongs to a movie
    if (resolvedMovieId) {
      const { error: linkError } = await supabaseAdmin
        .from("movie_songs")
        .insert({
          movie_id: resolvedMovieId,
          song_id: data.id,
          position: display_order,
          featured,
          status: published ? "published" : "draft",
        })
        .select("*")
        .single();
      if (linkError) {
        console.error("[createMovieSong] Failed to create movie_songs link:", linkError);
      }
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_created",
      description: `Created movie song "${title}" in "${resolvedMovieName}"`,
      metadata: { song_id: data.id, title, movie_name: resolvedMovieName, movie_id: resolvedMovieId },
    });

    revalidatePath("/");
    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, data: data as MovieSong };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "createMovieSong",
      query: "insert with uploads",
      error,
    });
    return { success: false, error: "Failed to create movie song" };
  }
}

export async function updateMovieSong(songId: string, updates: {
  title?: string;
  artist?: string;
  artist_id?: string;
  artist_ids?: string[];
  album?: string;
  album_id?: string;
  movie_name?: string | null;
  genre?: string;
  language?: string;
  mood?: string;
  lyrics?: string;
  lyrics_type?: string;
  description?: string;
  duration?: number;
  video_duration?: number;
  explicit?: boolean;
  published?: boolean;
  featured?: boolean;
  is_featured?: boolean;
  cover_url?: string;
  cover_public_id?: string;
  audio_url?: string;
  audio_public_id?: string;
  video_url?: string;
  video_public_id?: string;
  video_thumbnail?: string;
  has_video?: boolean;
}) {
  try {
    const cleanUpdates: Record<string, unknown> = {};

    if (updates.title !== undefined) cleanUpdates.title = updates.title.trim();
    if (updates.artist !== undefined) cleanUpdates.artist = updates.artist.trim();
    if (updates.artist_ids !== undefined || updates.artist_id !== undefined || updates.artist !== undefined) {
      const detection = await resolveAndLinkSongArtists({
        songId,
        artist: updates.artist,
        artist_id: updates.artist_id,
        artist_ids: updates.artist_ids,
        source: "movie_song",
        enrichInBackground: true,
      });
      if (detection.primaryArtistId) {
        cleanUpdates.artist_id = detection.primaryArtistId;
      }
      if (!updates.artist && detection.primaryArtistName) {
        cleanUpdates.artist = detection.primaryArtistName;
      }
    }
    if (updates.album !== undefined) cleanUpdates.album = updates.album?.trim() || null;
    if (updates.album_id !== undefined) cleanUpdates.album_id = updates.album_id?.trim() || null;
    if (updates.movie_name !== undefined) cleanUpdates.movie_name = updates.movie_name?.trim() || null;
    if (updates.genre !== undefined) cleanUpdates.genre = updates.genre.trim();
    if (updates.language !== undefined) cleanUpdates.language = updates.language.trim();
    if (updates.mood !== undefined) cleanUpdates.mood = updates.mood?.trim() || null;
    if (updates.lyrics !== undefined) cleanUpdates.lyrics = updates.lyrics?.trim() || null;
    if (updates.lyrics_type !== undefined) cleanUpdates.lyrics_type = updates.lyrics_type;
    if (updates.description !== undefined) cleanUpdates.description = updates.description?.trim() || null;
    if (updates.duration !== undefined) cleanUpdates.duration = updates.duration;
    if (updates.video_duration !== undefined) cleanUpdates.video_duration = updates.video_duration;
    if (updates.explicit !== undefined) cleanUpdates.explicit = updates.explicit;
    if (updates.published !== undefined) cleanUpdates.published = updates.published;
    if (updates.featured !== undefined) cleanUpdates.featured = updates.featured;
    if (updates.is_featured !== undefined) cleanUpdates.is_featured = updates.is_featured;
    if (updates.cover_url !== undefined) cleanUpdates.cover_url = updates.cover_url;
    if (updates.cover_public_id !== undefined) cleanUpdates.cover_public_id = updates.cover_public_id;
    if (updates.audio_url !== undefined) cleanUpdates.audio_url = updates.audio_url;
    if (updates.audio_public_id !== undefined) cleanUpdates.audio_public_id = updates.audio_public_id;
    if (updates.video_url !== undefined) cleanUpdates.video_url = updates.video_url;
    if (updates.video_public_id !== undefined) cleanUpdates.video_public_id = updates.video_public_id;
    if (updates.video_thumbnail !== undefined) cleanUpdates.video_thumbnail = updates.video_thumbnail;
    if (updates.has_video !== undefined) cleanUpdates.has_video = updates.has_video;

    const { data, error } = await supabaseAdmin
      .from("songs")
      .update(cleanUpdates)
      .eq("id", songId)
      .select("*")
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "movie_song_updated",
        description: `Updated movie song "${data.title}"`,
        metadata: { song_id: songId, title: data.title, movie_name: data.movie_name },
      });
    }

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, data: data as MovieSong };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "updateMovieSong",
      query: `update where id = ${songId}`,
      error,
    });
    return { success: false, error: "Failed to update song" };
  }
}

export async function deleteMovieSong(songId: string) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("songs")
      .select("title, audio_public_id, video_public_id, cover_public_id, audio_storage_path, video_storage_path, cover_storage_path, video_thumbnail, movie_name")
      .eq("id", songId)
      .single();

    if (fetchError) throw fetchError;

    const pathsToDelete: string[] = [];
    if (existing.audio_public_id) pathsToDelete.push(existing.audio_public_id);
    if (existing.video_public_id) pathsToDelete.push(existing.video_public_id);
    if (existing.cover_public_id) pathsToDelete.push(existing.cover_public_id);
    if (existing.audio_storage_path) pathsToDelete.push(existing.audio_storage_path);
    if (existing.video_storage_path) pathsToDelete.push(existing.video_storage_path);
    if (existing.cover_storage_path) pathsToDelete.push(existing.cover_storage_path);
    if (existing.video_thumbnail) {
      if (existing.video_thumbnail.startsWith("tunex/")) {
        pathsToDelete.push(existing.video_thumbnail);
      } else if (existing.video_thumbnail.startsWith("covers/")) {
        pathsToDelete.push(existing.video_thumbnail);
      }
    }

    for (const path of pathsToDelete) {
      try {
        await deleteFile("songs", path);
      } catch {
        // Continue cleanup even if individual file deletion fails
      }
    }

    const { error } = await supabaseAdmin
      .from("songs")
      .delete()
      .eq("id", songId);

    if (error) throw error;

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_deleted",
      description: `Deleted movie song "${existing.title}"`,
      metadata: { song_id: songId, title: existing.title, movie_name: existing.movie_name },
    });

    revalidatePath("/");
    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "deleteMovieSong",
      query: `delete where id = ${songId}`,
      error,
    });
    return { success: false, error: "Failed to delete song" };
  }
}

export async function getMovieSongById(songId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("id", songId)
      .single();

    if (error) throw error;

    // Load artist relationships from song_artists table
    const songArtists = await getSongArtists(songId);

    return {
      success: true,
      data: {
        ...(data as MovieSong),
        artist_ids: songArtists.map((a) => a.artist_id),
        artists: songArtists.map((a) => a.artists[0]).filter(Boolean),
      } as MovieSong,
    };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "getMovieSongById",
      query: `select * where id = ${songId}`,
      error,
    });
    return { success: false, error: "Failed to fetch song" };
  }
}

export async function updateMovieSongForm(songId: string, formData: FormData) {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("id", songId)
      .single();

    if (fetchError || !existing) {
      return { success: false, error: "Song not found" };
    }

    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }
    const userId = admin.id;

    const title = (formData.get("title") as string | null)?.trim();
    const artist = (formData.get("artist") as string | null)?.trim();
    const artist_id = (formData.get("artist_id") as string | null)?.trim() || null;
    const artistIdsRaw = formData.get("artist_ids") as string | null;
    const manualArtistsRaw = formData.get("manual_artists") as string | null;
    const album = (formData.get("album") as string | null)?.trim() || null;
    const movie_name = (formData.get("movie_name") as string | null)?.trim() || null;
    const genre = (formData.get("genre") as string | null)?.trim() || existing.genre || "Other";
    const language = (formData.get("language") as string | null)?.trim() || existing.language || "Unknown";
    const mood = (formData.get("mood") as string | null)?.trim() || null;
    const lyrics = (formData.get("lyrics") as string | null)?.trim() || null;
    const lyrics_type = (formData.get("lyrics_type") as string | null)?.trim() || existing.lyrics_type || "plain";
    const description = (formData.get("description") as string | null)?.trim() || null;
    const durationRaw = formData.get("duration");
    const duration = durationRaw ? parseInt(durationRaw as string, 10) : existing.duration;
    const explicit = formData.get("explicit") === "true";
    const featured = formData.get("featured") === "true";
    const published = formData.get("published") !== "false";
    const status = (formData.get("status") as string | null)?.trim() || existing.status;

    // Parse artist_ids from JSON
    let artistIds: string[] = [];
    try {
      artistIds = artistIdsRaw ? JSON.parse(artistIdsRaw) : [];
    } catch {
      artistIds = [];
    }

    // Parse manual_artists from JSON and resolve/create them
    const manualNames = manualArtistsRaw ? JSON.parse(manualArtistsRaw) : [];
    const { resolveManualArtists } = await import("@/lib/songs/repository");
    const resolvedManualIds = await resolveManualArtists(
      Array.isArray(manualNames) ? manualNames.map(String) : []
    );

    // Combine all artist IDs
    const combinedArtistIds = [
      ...new Set([
        ...(artist_id ? [artist_id] : []),
        ...artistIds,
        ...resolvedManualIds,
      ]),
    ];

    const removeCover = formData.get("removeCover") === "true";
    const removeAudio = formData.get("removeAudio") === "true";
    const removeVideo = formData.get("removeVideo") === "true";

    let coverPublicId = existing.cover_public_id;
    let audioPublicId = existing.audio_public_id;
    let videoPublicId = existing.video_public_id;
    let videoThumbnailPublicId = existing.video_thumbnail?.startsWith("tunex/")
      ? existing.video_thumbnail
      : null;
    let coverUrl = existing.thumbnail || existing.cover_url;
    let audioUrl = existing.audio_url;
    let videoUrl = existing.video_url;
    let videoThumbnailUrl = existing.video_thumbnail;

    if (removeCover) {
      if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
      if (existing.cover_storage_path) await deleteFile("songs", existing.cover_storage_path).catch(() => {});
      coverUrl = null;
      coverPublicId = null;
    }

    if (removeAudio) {
      if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
      if (existing.audio_storage_path) await deleteFile("songs", existing.audio_storage_path).catch(() => {});
      audioUrl = null;
      audioPublicId = null;
    }

    if (removeVideo) {
      if (videoPublicId) await deleteFile("songs", videoPublicId).catch(() => {});
      if (existing.video_storage_path) await deleteFile("songs", existing.video_storage_path).catch(() => {});
      if (videoThumbnailPublicId) await deleteFile("songs", videoThumbnailPublicId).catch(() => {});
      videoUrl = null;
      videoPublicId = null;
      videoThumbnailUrl = null;
      videoThumbnailPublicId = null;
    }

    const coverRaw = formData.get("coverFile") as File | null;
    const audioRaw = formData.get("audioFile") as File | null;
    const videoRaw = formData.get("videoFile") as File | null;
    const videoThumbnailRaw = formData.get("videoThumbnailFile") as File | null;

    if (coverRaw && coverRaw.size > 0) {
      const validation = validateImageFile(coverRaw);
      if (validation) return { success: false, error: validation };
      if (coverPublicId) await deleteFile("songs", coverPublicId).catch(() => {});
      if (existing.cover_storage_path) await deleteFile("songs", existing.cover_storage_path).catch(() => {});
      const uploadResult = await uploadCoverFile(coverRaw, userId);
      if (uploadResult.error) return { success: false, error: `Cover upload failed: ${uploadResult.error}` };
      coverPublicId = uploadResult.publicId || undefined;
      coverUrl = uploadResult.url || undefined;
    }

    if (audioRaw && audioRaw.size > 0) {
      const validation = validateAudioFile(audioRaw);
      if (validation) return { success: false, error: validation };
      if (audioPublicId) await deleteFile("songs", audioPublicId).catch(() => {});
      if (existing.audio_storage_path) await deleteFile("songs", existing.audio_storage_path).catch(() => {});
      const uploadResult = await uploadAudioFile(audioRaw, userId);
      if (uploadResult.error) {
        if (coverPublicId && coverRaw && coverRaw.size > 0) await deleteFile("songs", coverPublicId).catch(() => {});
        return { success: false, error: `Audio upload failed: ${uploadResult.error}` };
      }
      audioPublicId = uploadResult.publicId || undefined;
      audioUrl = uploadResult.url || undefined;
    }

    if (videoRaw && videoRaw.size > 0) {
      const validation = validateVideoFile(videoRaw);
      if (validation) return { success: false, error: validation };
      if (videoPublicId) await deleteFile("songs", videoPublicId).catch(() => {});
      if (existing.video_storage_path) await deleteFile("songs", existing.video_storage_path).catch(() => {});
      const uploadResult = await uploadVideoFile(videoRaw, userId);
      if (uploadResult.error) {
        return { success: false, error: `Video upload failed: ${uploadResult.error}` };
      }
      videoPublicId = uploadResult.publicId || undefined;
      videoUrl = uploadResult.url || undefined;
    }

    if (videoThumbnailRaw && videoThumbnailRaw.size > 0) {
      const validation = validateImageFile(videoThumbnailRaw);
      if (validation) return { success: false, error: validation };
      if (videoThumbnailPublicId) await deleteFile("songs", videoThumbnailPublicId).catch(() => {});
      const uploadResult = await uploadVideoThumbnailFile(videoThumbnailRaw, userId);
      if (uploadResult.error) {
        return { success: false, error: `Video thumbnail upload failed: ${uploadResult.error}` };
      }
      videoThumbnailPublicId = uploadResult.publicId || undefined;
      videoThumbnailUrl = uploadResult.url || undefined;
    }

    const hasVideo = Boolean(videoUrl || existing.video_url);

    let finalDuration = duration;
    if (!finalDuration && audioRaw && audioRaw.size > 0) {
      finalDuration = await getAudioDuration(audioRaw);
    }

    const primaryArtistId = combinedArtistIds.length > 0 ? combinedArtistIds[0] : existing.artist_id;
    const resolvedArtist = artist?.trim() || existing.artist;

    const { data, error } = await supabaseAdmin
      .from("songs")
      .update({
        title: title?.trim() || existing.title,
        artist: resolvedArtist,
        artist_id: primaryArtistId,
        album: album ?? existing.album,
        album_id: existing.album_id,
        movie_name: movie_name ?? existing.movie_name,
        genre: genre?.trim() || existing.genre,
        language: language?.trim() || existing.language,
        mood: mood ?? existing.mood,
        duration: finalDuration,
        audio_url: audioUrl,
        audio_public_id: audioPublicId,
        video_url: videoUrl,
        video_public_id: videoPublicId,
        has_video: hasVideo,
        video_thumbnail: videoThumbnailUrl,
        thumbnail: coverUrl,
        thumbnail_storage_path: null,
        cover_url: coverUrl,
        cover_public_id: coverPublicId,
        lyrics,
        lyrics_type: lyrics_type as "plain" | "lrc",
        description,
        explicit,
        featured,
        is_featured: featured,
        published,
        status: status as MovieSong["status"],
      })
      .eq("id", songId)
      .select("*")
      .single();

    if (error) throw error;

    // Auto-detect & sync artist relationships in song_artists table
    const detection = await resolveAndLinkSongArtists({
      songId,
      artist: resolvedArtist,
      artist_id: primaryArtistId,
      artist_ids: combinedArtistIds,
      featured_artists: (formData.get("featured_artists") as string | null)?.trim() || undefined,
      composer: (formData.get("composer") as string | null)?.trim() || undefined,
      lyricist: (formData.get("lyricist") as string | null)?.trim() || undefined,
      source: "movie_song",
      adminId: admin.id,
      enrichInBackground: true,
    });
    if (detection.primaryArtistId && detection.primaryArtistId !== data.artist_id) {
      await supabaseAdmin
        .from("songs")
        .update({ artist_id: detection.primaryArtistId })
        .eq("id", songId);
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_updated",
      description: `Updated movie song "${data.title}"`,
      metadata: { song_id: songId, title: data.title, movie_name: data.movie_name },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true, data: data as MovieSong };
  } catch (error) {
    logSupabaseError({
      table: "songs",
      operation: "updateMovieSongForm",
      query: `update where id = ${songId}`,
      error,
    });
    return { success: false, error: "Failed to update song" };
  }
}

// ==============================
// PUBLIC MOVIE HELPERS
// ==============================

export type Movie = {
  id: string;
  name: string;
  slug: string;
  poster_url?: string | null;
  poster_public_id?: string | null;
  banner_url?: string | null;
  backdrop_url?: string | null;
  backdrop_public_id?: string | null;
  trailer_url?: string | null;
  release_year?: number | null;
  language?: string | null;
  genre?: string | null;
  description?: string | null;
  director?: string | null;
  cast?: string | null;
  published: boolean;
  is_active: boolean;
  custom_theme?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export async function createMovie(formData: FormData) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const name = (formData.get("name") as string)?.trim();
    const releaseYear = formData.get("releaseYear") ? parseInt(formData.get("releaseYear") as string, 10) : null;
    const language = (formData.get("language") as string)?.trim() || null;
    const genre = (formData.get("genre") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim() || null;
    const director = (formData.get("director") as string)?.trim() || null;
    const cast = (formData.get("cast") as string)?.trim() || null;
    const published = formData.get("published") !== "false";
    const isActive = formData.get("isActive") !== "false";
    const posterFile = formData.get("posterFile") as File | null;
    const backdropFile = formData.get("backdropFile") as File | null;
    const posterUrl = (formData.get("posterUrl") as string)?.trim() || null;
    const backdropUrl = (formData.get("backdropUrl") as string)?.trim() || null;

    if (!name) {
      return { success: false, error: "Movie name is required" };
    }

    const baseSlug = name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").trim();
    const { data: existingSlug } = await supabaseAdmin.from("movies").select("id").eq("slug", baseSlug).maybeSingle();
    const slug = existingSlug ? `${baseSlug}-${Date.now()}` : baseSlug;

    const posterRes = await resolveEntityImageCreate({
      file: posterFile,
      rawUrl: posterUrl,
      folder: "tunex/movies/posters",
    });
    const finalPosterUrl = posterRes.url;
    const finalPosterPublicId = posterRes.publicId;

    const backdropRes = await resolveEntityImageCreate({
      file: backdropFile,
      rawUrl: backdropUrl,
      folder: "tunex/movies/backdrops",
    });
    const finalBackdropUrl = backdropRes.url;
    const finalBackdropPublicId = backdropRes.publicId;

    const { data, error } = await supabaseAdmin
      .from("movies")
      .insert({
        name,
        slug,
        poster_url: finalPosterUrl,
        poster_public_id: finalPosterPublicId,
        banner_url: finalBackdropUrl,
        backdrop_url: finalBackdropUrl,
        backdrop_public_id: finalBackdropPublicId,
        release_year: releaseYear,
        language,
        genre,
        description,
        director,
        cast,
        published,
        is_active: isActive,
      })
      .select()
      .single();

    if (error) {
      if (finalPosterPublicId) await deleteMovieImage(finalPosterPublicId).catch(() => {});
      if (finalBackdropPublicId) await deleteMovieImage(finalBackdropPublicId).catch(() => {});
      throw error;
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_created",
      description: `Created movie "${name}"`,
      metadata: { movie_id: data.id, name },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/movies");
    revalidatePath("/");
    revalidatePath("/movies");

    return { success: true, data: data as Movie };
  } catch (error: unknown) {
    logSupabaseError({
      table: "movies",
      operation: "createMovie",
      query: "insert",
      error,
    });
    const message = error instanceof Error ? error.message : "Failed to create movie";
    return { success: false, error: message };
  }
}

export async function updateMovie(id: string, formData: FormData) {
  try {
    const existing = await getMovieById(id);
    if (!existing || !existing.success) {
      return { success: false, error: "Movie not found" };
    }

    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const name = (formData.get("name") as string)?.trim() || existing.data!.name;
    const releaseYear = formData.get("releaseYear") ? parseInt(formData.get("releaseYear") as string, 10) : existing.data!.release_year;
    const language = (formData.get("language") as string)?.trim() || existing.data!.language;
    const genre = (formData.get("genre") as string)?.trim() || existing.data!.genre;
    const description = (formData.get("description") as string)?.trim() || existing.data!.description;
    const director = (formData.get("director") as string)?.trim() || existing.data!.director;
    const cast = (formData.get("cast") as string)?.trim() || existing.data!.cast;
    const published = formData.get("published") !== "false";
    const isActive = formData.get("isActive") !== "false";
    const posterFile = formData.get("posterFile") as File | null;
    const backdropFile = formData.get("backdropFile") as File | null;
    const posterUrl = (formData.get("posterUrl") as string)?.trim() || null;
    const backdropUrl = (formData.get("backdropUrl") as string)?.trim() || null;
    const removePoster = formData.get("removePoster") === "true";
    const removeBackdrop = formData.get("removeBackdrop") === "true";

    const oldAssetsToCleanup: string[] = [];

    const posterRes = await resolveEntityImageUpdate({
      existingUrl: existing.data!.poster_url,
      existingPublicId: existing.data!.poster_public_id,
      file: posterFile,
      rawUrl: posterUrl,
      remove: removePoster,
      folder: "tunex/movies/posters",
    });
    if (posterRes.oldPublicIdToCleanup) oldAssetsToCleanup.push(posterRes.oldPublicIdToCleanup);

    const backdropRes = await resolveEntityImageUpdate({
      existingUrl: existing.data!.backdrop_url,
      existingPublicId: existing.data!.backdrop_public_id,
      file: backdropFile,
      rawUrl: backdropUrl,
      remove: removeBackdrop,
      folder: "tunex/movies/backdrops",
    });
    if (backdropRes.oldPublicIdToCleanup) oldAssetsToCleanup.push(backdropRes.oldPublicIdToCleanup);

    const finalPosterUrl = posterRes.url;
    const finalPosterPublicId = posterRes.publicId;
    const finalBackdropUrl = backdropRes.url;
    const finalBackdropPublicId = backdropRes.publicId;

    const { data, error } = await supabaseAdmin
      .from("movies")
      .update({
        name,
        release_year: releaseYear,
        language,
        genre,
        description,
        director,
        cast,
        published,
        is_active: isActive,
        poster_url: finalPosterUrl,
        poster_public_id: finalPosterPublicId,
        banner_url: finalBackdropUrl,
        backdrop_url: finalBackdropUrl,
        backdrop_public_id: finalBackdropPublicId,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    for (const oldId of oldAssetsToCleanup) {
      await safeDeleteCloudinaryAsset(oldId, { table: "movies", id });
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_updated",
      description: `Updated movie "${name}"`,
      metadata: { movie_id: id, name },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/movies");
    revalidatePath("/");
    revalidatePath("/movies");

    return { success: true, data: data as Movie };
  } catch (error: unknown) {
    logSupabaseError({
      table: "movies",
      operation: "updateMovie",
      query: `update where id = ${id}`,
      error,
    });
    const message = error instanceof Error ? error.message : "Failed to update movie";
    return { success: false, error: message };
  }
}

export async function deleteMovie(id: string) {
  try {
    const existing = await getMovieById(id);
    if (!existing || !existing.success) {
      return { success: false, error: "Movie not found" };
    }

    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const { error } = await supabaseAdmin
      .from("movies")
      .delete()
      .eq("id", id);

    if (error) throw error;

    if (existing.data!.poster_public_id) {
      await safeDeleteCloudinaryAsset(existing.data!.poster_public_id, { table: "movies", id });
    }
    if (existing.data!.backdrop_public_id) {
      await safeDeleteCloudinaryAsset(existing.data!.backdrop_public_id, { table: "movies", id });
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_deleted",
      description: `Deleted movie "${existing.data!.name}"`,
      metadata: { movie_id: id, name: existing.data!.name },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/movies");
    revalidatePath("/");
    revalidatePath("/movies");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "movies",
      operation: "deleteMovie",
      query: `delete where id = ${id}`,
      error,
    });
    return { success: false, error: "Failed to delete movie" };
  }
}

export async function getMovieBySlug(slug: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .eq("is_active", true)
      .single();

    if (error) throw error;
    return { success: true, data: data as Movie };
  } catch (error) {
    logSupabaseError({ table: "movies", operation: "getMovieBySlug", query: `select * where slug = ${slug}`, error });
    return { success: false, error: "Failed to fetch movie" };
  }
}

export async function getMovieById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("movies")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return { success: true, data: data as Movie };
  } catch (error) {
    logSupabaseError({ table: "movies", operation: "getMovieById", query: `select * where id = ${id}`, error });
    return { success: false, error: "Failed to fetch movie" };
  }
}

export async function getMovieStatistics(movieId: string) {
  try {
    const { data: songs, error } = await supabaseAdmin
      .from("movie_songs")
       .select(`
        position,
        songs!inner (
          id,
          plays,
          likes
        )
      `)
      .eq("movie_id", movieId);

    if (error) throw error;

    const songRows = (songs || []).flatMap((row) => {
      const s = row.songs as unknown as { id: string; plays: number | null; likes: number | null } | null;
      return s ? [s] : [];
    });

    const totalPlays = songRows.reduce((sum, s) => sum + (s.plays || 0), 0);
    const totalLikes = songRows.reduce((sum, s) => sum + (s.likes || 0), 0);
    const songCount = songRows.length;

    return {
      success: true,
      data: {
        songCount,
        totalPlays,
        totalLikes,
      },
    };
  } catch (error) {
    logSupabaseError({ table: "songs", operation: "getMovieStatistics", query: `count stats for movie ${movieId}`, error });
    return { success: false, error: "Failed to fetch movie statistics" };
  }
}

// ==============================
// HELPERS
// ==============================

/**
 * Checks whether the movie_songs table has the `featured` and `status`
 * columns that were added by migration 20261009000002.
 *
 * Older deployments may not have these columns yet. This helper lets the
 * insert/update code degrade gracefully instead of crashing with a
 * column-not-found error.
 */
let movieSongsExtraColumnsCache: boolean | null = null;

export async function hasMovieSongExtraColumns(): Promise<boolean> {
  if (movieSongsExtraColumnsCache !== null) {
    return movieSongsExtraColumnsCache;
  }
  try {
    const { error } = await supabaseAdmin
      .from("movie_songs")
      .select("featured")
      .limit(0);
    // If the column exists, error will be null (or a harmless empty result error)
    // If it doesn't exist, we get a PGRST209 error
    const hasColumns = !error || error.code !== "PGRST209";
    movieSongsExtraColumnsCache = hasColumns;
    return hasColumns;
  } catch {
    movieSongsExtraColumnsCache = false;
    return false;
  }
}

export async function linkExistingSongToMovie(
  movieId: string,
  songId: string,
  options?: { displayOrder?: number; featured?: boolean; status?: "published" | "draft" }
) {
  const displayOrder = options?.displayOrder;
  const featured = options?.featured ?? false;
  const status = options?.status ?? "published";

  console.log(`[linkExistingSongToMovie] Starting: movieId=${movieId}, songId=${songId}, options=`, options);

  try {
    const admin = await getServerAdmin();
    if (!admin) {
      console.error(`[linkExistingSongToMovie] Unauthorized: No admin session`);
      return { success: false, error: "Unauthorized: admin access required" };
    }

    // Verify movie exists
    const { data: movie, error: movieError } = await supabaseAdmin
      .from("movies")
      .select("id, name")
      .eq("id", movieId)
      .single();

    if (movieError) {
      console.error(`[linkExistingSongToMovie] Movie lookup failed:`, movieError);
      return { success: false, error: `Movie lookup failed: ${movieError.message}` };
    }
    if (!movie) {
      console.error(`[linkExistingSongToMovie] Movie not found: movieId=${movieId}`);
      return { success: false, error: "Movie not found" };
    }

    // Verify song exists
    const { data: song, error: songError } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, movie_id, movie_name")
      .eq("id", songId)
      .is("deleted_at", null)
      .single();

    if (songError) {
      console.error(`[linkExistingSongToMovie] Song lookup failed:`, songError);
      return { success: false, error: `Song lookup failed: ${songError.message}` };
    }
    if (!song) {
      console.error(`[linkExistingSongToMovie] Song not found: songId=${songId}`);
      return { success: false, error: "Song not found" };
    }

    console.log(`[linkExistingSongToMovie] Verified: movie="${movie.name}" (${movieId}), song="${song.title}" (${songId})`);

    // Check if the movie_songs table has featured/status columns (may not exist
    // on older deployments that haven't applied migration 20261009000002).
    const hasFeaturedStatusColumns = await hasMovieSongExtraColumns();

    // Check if relationship already exists
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("movie_songs")
      .select("*")
      .eq("movie_id", movieId)
      .eq("song_id", songId)
      .maybeSingle();

    if (existingError) {
      console.error(`[linkExistingSongToMovie] Failed to check existing relationship:`, existingError);
      throw existingError;
    }

    // Determine display order
    let order = displayOrder ?? 0;
    if (order <= 0) {
      const { data: maxOrder } = await supabaseAdmin
        .from("movie_songs")
        .select("position")
        .eq("movie_id", movieId)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      order = (maxOrder?.position ?? -1) + 1;
    }

    let data;

    if (existing) {
      console.log(`[linkExistingSongToMovie] Relationship exists, updating: position=${order}, featured=${featured}, status=${status}`);
      // Update existing relationship — try with featured/status, fall back without
      const updatePayload: Record<string, unknown> = { position: order };
      if (hasFeaturedStatusColumns) {
        updatePayload.featured = featured;
        updatePayload.status = status;
      }

      const { data: updated, error: updateError } = await supabaseAdmin
        .from("movie_songs")
        .update(updatePayload)
        .eq("id", existing.id)
        .select("*")
        .single();

      if (updateError) {
        console.error(`[linkExistingSongToMovie] Failed to update relationship:`, updateError);
        throw updateError;
      }
      data = updated;
    } else {
      console.log(`[linkExistingSongToMovie] Creating new relationship: position=${order}, featured=${featured}, status=${status}`);
      // Create the relationship — NO media is uploaded or duplicated here.
      // Try with featured/status columns; fall back to minimal insert if they don't exist yet.
      const insertPayload: Record<string, unknown> = {
        movie_id: movieId,
        song_id: songId,
        position: order,
      };
      if (hasFeaturedStatusColumns) {
        insertPayload.featured = featured;
        insertPayload.status = status;
      }

      const { data: inserted, error: insertError } = await supabaseAdmin
        .from("movie_songs")
        .insert(insertPayload)
        .select("*")
        .single();

      if (insertError) {
        console.error(`[linkExistingSongToMovie] Failed to insert relationship:`, insertError);
        throw insertError;
      }
      data = inserted;
    }

    console.log(`[linkExistingSongToMovie] Relationship saved successfully, mirroring to songs table`);

    // Mirror the association onto the song for backward compatibility with
    // the existing song-centric queries (songs.movie_id / songs.movie_name).
    const { error: mirrorError } = await supabaseAdmin
      .from("songs")
      .update({ movie_id: movieId, movie_name: movie.name })
      .eq("id", songId);

    if (mirrorError) {
      console.error(`[linkExistingSongToMovie] Failed to mirror relationship to songs table:`, mirrorError);
      // Don't throw - the relationship was created successfully
      console.warn(`[linkExistingSongToMovie] Continuing despite mirror failure`);
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_linked",
      description: `Linked existing song "${song.title}" to movie "${movie.name}"`,
      metadata: { song_id: songId, movie_id: movieId, title: song.title, movie_name: movie.name },
    });

    revalidatePath("/");
    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    console.log(`[linkExistingSongToMovie] SUCCESS: song="${song.title}" linked to movie="${movie.name}"`);
    return { success: true, data };
  } catch (error: unknown) {
    const errorDetails = error instanceof Error ? {
      message: error.message,
      name: error.name,
      stack: error.stack,
    } : { error };
    console.error(`[linkExistingSongToMovie] EXCEPTION:`, errorDetails);
    logSupabaseError({
      table: "movie_songs",
      operation: "linkExistingSongToMovie",
      query: `insert movie_id=${movieId} song_id=${songId}`,
      error,
      context: { movieId, songId, displayOrder, featured, status },
    });
    const message = error instanceof Error ? error.message : "Failed to link song to movie";
    return { success: false, error: message };
  }
}

/**
 * Batch link multiple songs to a movie in a single operation
 * This is more efficient than calling linkExistingSongToMovie for each song
 * and provides better error handling for partial failures
 */
export async function batchLinkSongsToMovie(
  movieId: string,
  songLinks: Array<{ songId: string; position: number; featured: boolean }>
) {
  console.log(`[batchLinkSongsToMovie] Starting: movieId=${movieId}, songs=${songLinks.length}`);

  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    // Verify movie exists
    const { data: movie, error: movieError } = await supabaseAdmin
      .from("movies")
      .select("id, name")
      .eq("id", movieId)
      .single();

    if (movieError || !movie) {
      return { success: false, error: "Movie not found" };
    }

    console.log(`[batchLinkSongsToMovie] Movie verified: "${movie.name}" (${movieId})`);

    // Check if the movie_songs table has featured/status columns
    const hasExtraCols = await hasMovieSongExtraColumns();

    // Verify all songs exist
    const songIds = songLinks.map(s => s.songId);
    const { data: songs, error: songsError } = await supabaseAdmin
      .from("songs")
      .select("id, title")
      .in("id", songIds)
      .is("deleted_at", null);

    if (songsError) {
      console.error(`[batchLinkSongsToMovie] Failed to verify songs:`, songsError);
      return { success: false, error: `Failed to verify songs: ${songsError.message}` };
    }

    if (!songs || songs.length !== songIds.length) {
      const foundIds = new Set(songs?.map(s => s.id) || []);
      const missingIds = songIds.filter(id => !foundIds.has(id));
      console.error(`[batchLinkSongsToMovie] Some songs not found:`, missingIds);
      return { success: false, error: `${missingIds.length} song(s) not found` };
    }

    const songMap = new Map(songs.map(s => [s.id, s.title]));

    // Check existing relationships
    const { data: existingLinks, error: existingError } = await supabaseAdmin
      .from("movie_songs")
      .select("song_id, id")
      .eq("movie_id", movieId)
      .in("song_id", songIds);

    if (existingError) {
      console.error(`[batchLinkSongsToMovie] Failed to check existing relationships:`, existingError);
      throw existingError;
    }

    const existingMap = new Map(existingLinks?.map(link => [link.song_id, link.id]) || []);

    // Prepare operations
    const toInsert: typeof songLinks = [];
    const toUpdate: Array<{ id: string; position: number; featured: boolean }> = [];

    for (const link of songLinks) {
      const existingId = existingMap.get(link.songId);
      if (existingId) {
        toUpdate.push({ id: existingId, position: link.position, featured: link.featured });
      } else {
        toInsert.push(link);
      }
    }

    console.log(`[batchLinkSongsToMovie] Operations: ${toInsert.length} inserts, ${toUpdate.length} updates`);

    const results = [];

    // Perform updates
    for (const update of toUpdate) {
      const updatePayload: Record<string, unknown> = { position: update.position };
      if (hasExtraCols) {
        updatePayload.featured = update.featured;
      }

      const { data, error } = await supabaseAdmin
        .from("movie_songs")
        .update(updatePayload)
        .eq("id", update.id)
        .select("*")
        .single();

      if (error) {
        console.error(`[batchLinkSongsToMovie] Update failed for id=${update.id}:`, error);
        results.push({ success: false, error: error.message, songId: update.id });
      } else {
        results.push({ success: true, data });
      }
    }

    // Perform inserts
    for (const insert of toInsert) {
      const insertPayload: Record<string, unknown> = {
        movie_id: movieId,
        song_id: insert.songId,
        position: insert.position,
      };
      if (hasExtraCols) {
        insertPayload.featured = insert.featured;
        insertPayload.status = "published";
      }

      const { data, error } = await supabaseAdmin
        .from("movie_songs")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error) {
        console.error(`[batchLinkSongsToMovie] Insert failed for songId=${insert.songId}:`, error);
        results.push({ success: false, error: error.message, songId: insert.songId });
      } else {
        results.push({ success: true, data });
      }
    }

    // Mirror to songs table
    const { error: mirrorError } = await supabaseAdmin
      .from("songs")
      .update({ movie_id: movieId, movie_name: movie.name })
      .in("id", songIds);

    if (mirrorError) {
      console.error(`[batchLinkSongsToMovie] Failed to mirror to songs table:`, mirrorError);
      // Non-fatal - continue
    }

    const failed = results.filter(r => !r.success);
    if (failed.length > 0) {
      const failedSongs = failed.map(f => ({
        songId: f.songId,
        title: songMap.get(f.songId) || "Unknown",
        error: f.error,
      }));
      console.error(`[batchLinkSongsToMovie] ${failed.length} operations failed:`, failedSongs);
      return {
        success: false,
        error: `${failed.length} song(s) failed to link`,
        details: failedSongs,
      };
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_songs_batch_linked",
      description: `Batch linked ${songLinks.length} songs to movie "${movie.name}"`,
      metadata: { movie_id: movieId, movie_name: movie.name, song_count: songLinks.length },
    });

    revalidatePath("/");
    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    console.log(`[batchLinkSongsToMovie] SUCCESS: ${songLinks.length} songs linked`);
    return { success: true, data: results };
  } catch (error: unknown) {
    console.error(`[batchLinkSongsToMovie] EXCEPTION:`, error);
    logSupabaseError({
      table: "movie_songs",
      operation: "batchLinkSongsToMovie",
      query: `batch insert movie_id=${movieId}`,
      error,
      context: { movieId, songLinks },
    });
    const message = error instanceof Error ? error.message : "Failed to batch link songs to movie";
    return { success: false, error: message };
  }
}

export async function unlinkSongFromMovie(movieId: string, songId: string) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const { error } = await supabaseAdmin
      .from("movie_songs")
      .delete()
      .eq("movie_id", movieId)
      .eq("song_id", songId);

    if (error) throw error;

    // Clear movie_id from song if it was set to this movie
    await supabaseAdmin
      .from("songs")
      .update({ movie_id: null, movie_name: null })
      .eq("id", songId)
      .eq("movie_id", movieId);

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_unlinked",
      description: `Unlinked song from movie`,
      metadata: { song_id: songId, movie_id: movieId },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "movie_songs",
      operation: "unlinkSongFromMovie",
      query: `delete movie_id=${movieId} song_id=${songId}`,
      error,
    });
    return { success: false, error: "Failed to unlink song from movie" };
  }
}

/**
 * Removes a movie-song RELATIONSHIP only.
 *
 * IMPORTANT: This must never delete the original song or its media
 * (audio / cover / video / lyrics). The song belongs to the TuneX library
 * and is only *referenced* by the movie. Use the Song delete workflow
 * (`deleteSong`) when the song itself should be destroyed.
 */
export async function removeMovieSongRelationship(movieId: string, songId: string) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const { data: song, error: songError } = await supabaseAdmin
      .from("songs")
      .select("id, title")
      .eq("id", songId)
      .maybeSingle();

    if (songError) throw songError;

    // Remove the junction row(s). The songs record is intentionally untouched.
    const { error } = await supabaseAdmin
      .from("movie_songs")
      .delete()
      .eq("movie_id", movieId)
      .eq("song_id", songId);

    if (error) throw error;

    // Detach the denormalised movie reference on the song (kept for legacy queries).
    await supabaseAdmin
      .from("songs")
      .update({ movie_id: null, movie_name: null })
      .eq("id", songId)
      .eq("movie_id", movieId);

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_relationship_removed",
      description: `Removed movie song relationship for "${song?.title ?? songId}"`,
      metadata: { song_id: songId, movie_id: movieId, title: song?.title ?? null },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");
    revalidatePath("/admin/dashboard");

    return { success: true };
  } catch (error) {
    logSupabaseError({
      table: "movie_songs",
      operation: "removeMovieSongRelationship",
      query: `delete movie_id=${movieId} song_id=${songId}`,
      error,
    });
    return { success: false, error: "Failed to remove song from movie" };
  }
}

export async function updateMovieSongRelationship(movieSongId: string, updates: { position?: number; featured?: boolean }) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Unauthorized: admin access required" };
    }

    const hasExtraCols = await hasMovieSongExtraColumns();

    const cleanUpdates: Record<string, unknown> = {};
    if (updates.position !== undefined) cleanUpdates.position = updates.position;
    if (updates.featured !== undefined && hasExtraCols) cleanUpdates.featured = updates.featured;

    const { data, error } = await supabaseAdmin
      .from("movie_songs")
      .update(cleanUpdates)
      .eq("id", movieSongId)
      .select("*")
      .single();

    if (error) throw error;

    await logAdminActivity({
      adminId: admin.id,
      action: "movie_song_updated",
      description: `Updated movie song relationship`,
      metadata: { movie_song_id: movieSongId, updates: cleanUpdates },
    });

    revalidatePath("/admin/movie-songs");
    revalidatePath("/admin/music");

    return { success: true, data };
  } catch (error) {
    logSupabaseError({
      table: "movie_songs",
      operation: "updateMovieSongRelationship",
      query: `update where id = ${movieSongId}`,
      error,
    });
    return { success: false, error: "Failed to update movie song relationship" };
  }
}
