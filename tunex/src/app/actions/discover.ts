"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Song } from "@/types";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";
import {
  getNewMusicRadar,
  getDailyMixes,
  getDiscoverWeekly,
  getTrendingArtists,
  getPopularAlbums,
} from "@/lib/services/discovery";

export interface DiscoverFilters {
  genre?: string;
  mood?: string;
  language?: string;
  sort?: string;
  
  search?: string;
  page?: number;
  limit?: number;
}

export interface DiscoverGenre {
  id: string;
  name: string;
  count?: number;
}

export interface DiscoverDataResult {
  songs: Song[];
  genres: DiscoverGenre[];
  moods: string[];
  languages: string[];
  total: number;
  page: number;
  totalPages: number;
}

export interface DailyMixItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  genres: string[];
  coverUrl: string;
  songs: Song[];
}

export interface FeaturedSectionsResult {
  featuredSongs: Song[];
  trendingSongs: Song[];
  newReleases: Song[];
  newMusicRadar?: Song[];
  dailyMixes?: DailyMixItem[];
  discoverWeekly?: Song[];
  trendingArtists?: Array<{ id: string; name: string; slug?: string; photo_url?: string; monthly_listeners?: number }>;
  popularAlbums?: Array<{ id: string; title: string; cover_url?: string; artist_name?: string }>;
}

const SUPPORTED_MOODS = [
  "Happy",
  "Chill",
  "Focus",
  "Workout",
  "Romantic",
  "Party",
  "Sad",
  "Travel",
  "Devotional",
];

function buildMoodOrFilter(mood: string): string {
  const clean = mood.trim().toLowerCase();
  switch (clean) {
    case "happy":
      return "mood.ilike.Happy,genre.ilike.%happy%,genre.ilike.%pop%,genre.ilike.%uplifting%";
    case "chill":
      return "mood.ilike.Chill,genre.ilike.%chill%,genre.ilike.%ambient%,genre.ilike.%relax%,genre.ilike.%peace%";
    case "focus":
      return "mood.ilike.Focus,genre.ilike.%focus%,genre.ilike.%soundtrack%,genre.ilike.%theme%,genre.ilike.%orchestral%";
    case "workout":
      return "mood.ilike.Workout,genre.ilike.%workout%,genre.ilike.%edm%,genre.ilike.%dance%,genre.ilike.%rock%,genre.ilike.%electronic%";
    case "romantic":
      return "mood.ilike.Romantic,genre.ilike.%romantic%,genre.ilike.%ballad%,genre.ilike.%soulful%,genre.ilike.%love%";
    case "party":
      return "mood.ilike.Party,genre.ilike.%party%,genre.ilike.%club%,genre.ilike.%dancehall%,genre.ilike.%remix%,genre.ilike.%bhangra%";
    case "sad":
      return "mood.ilike.Sad,genre.ilike.%sad%,genre.ilike.%acoustic%,genre.ilike.%melancholy%,genre.ilike.%ghazal%";
    case "travel":
      return "mood.ilike.Travel,genre.ilike.%travel%,genre.ilike.%road trip%,genre.ilike.%indie%,genre.ilike.%folk%";
    case "devotional":
      return "mood.ilike.Devotional,genre.ilike.%devotional%,genre.ilike.%bhajan%,genre.ilike.%spiritual%,genre.ilike.%dhun%,genre.ilike.%chant%";
    default:
      return `mood.ilike.${clean},genre.ilike.%${clean}%`;
  }
}

/**
 * Enriches raw song rows with artist relations from `song_artists`,
 * formats artist names, and deduplicates strictly by canonical song ID.
 */
async function enrichAndDeduplicateSongs(rawSongs: Array<Record<string, unknown>>): Promise<Song[]> {
  if (!rawSongs || !rawSongs.length) return [];

  // Filter out any invalid items
  const validSongs = rawSongs.filter((s) => s && s.id);
  if (!validSongs.length) return [];

  // Deduplicate initial candidates by canonical song ID
  const initialMap = new Map<string, Record<string, unknown>>();
  for (const s of validSongs) {
    const canonicalId = String(s.id).trim();
    if (!initialMap.has(canonicalId)) {
      initialMap.set(canonicalId, { ...s, id: canonicalId });
    }
  }

  const uniqueCandidates = Array.from(initialMap.values());
  const songIds = uniqueCandidates.map((s) => s.id);

  // Batch-fetch artist associations without N+1 queries
  const { data: associations, error: assocError } = await supabaseAdmin
    .from("song_artists")
    .select(`
      song_id,
      position,
      artists (
        id,
        name,
        slug,
        photo_url
      )
    `)
    .in("song_id", songIds)
    .order("position", { ascending: true });

  if (assocError) {
    console.warn("[Discover] Failed to fetch artist associations:", assocError.message);
  }

  const artistsBySong = new Map<
    string,
    Array<{ id: string; name: string; slug: string; photo_url?: string }>
  >();

  if (associations) {
    for (const a of associations) {
      if (!a.song_id || !a.artists) continue;
      const songId = String(a.song_id).trim();
      if (!artistsBySong.has(songId)) {
        artistsBySong.set(songId, []);
      }
      const rawArtist = Array.isArray(a.artists) ? a.artists[0] : a.artists;
      if (rawArtist && rawArtist.id && rawArtist.name) {
        // Prevent duplicate artist entries within the same song
        const existingArtists = artistsBySong.get(songId)!;
        if (!existingArtists.some((art) => art.id === rawArtist.id)) {
          existingArtists.push({
            id: rawArtist.id,
            name: rawArtist.name,
            slug: rawArtist.slug || rawArtist.id,
            photo_url: rawArtist.photo_url || undefined,
          });
        }
      }
    }
  }

  const authenticatedUserId = await getAuthenticatedPlaybackUserId();

  // Final transformation: build canonical Song objects
  return uniqueCandidates.map((song) => {
    const canonicalId = String(song.id).trim();
    const artists = artistsBySong.get(canonicalId) || [];
    const formattedArtist =
      artists.length > 0
        ? artists.map((art) => art.name).join(", ")
        : song.artist || "Unknown Artist";

    const mapped = {
      ...song,
      id: canonicalId,
      artist: formattedArtist,
      artists,
      artist_ids: artists.map((a) => a.id),
    } as Song;

    return authenticatedUserId
      ? mapped
      : (redactSongMediaForGuest(mapped as unknown as Record<string, unknown>) as unknown as Song);
  });
}

/**
 * Fetch discover data with deduplication, mood filtering, search, and pagination.
 */
export async function getDiscoverData(filters: DiscoverFilters): Promise<DiscoverDataResult> {
  try {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 20));
    const offset = (page - 1) * limit;

    // Build base queries
    let songsQuery = supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null);

    let countQuery = supabaseAdmin
      .from("songs")
      .select("id", { count: "exact", head: true })
      .eq("published", true)
      .is("deleted_at", null);

    // 1. Mood filter (case-insensitive & semantic genre fallback)
    if (filters.mood && filters.mood.trim() !== "" && filters.mood.toLowerCase() !== "all") {
      const moodFilter = buildMoodOrFilter(filters.mood);
      songsQuery = songsQuery.or(moodFilter);
      countQuery = countQuery.or(moodFilter);
    }

    // 2. Genre filter
    if (filters.genre && filters.genre.trim() !== "" && filters.genre.toLowerCase() !== "all") {
      songsQuery = songsQuery.ilike("genre", `%${filters.genre.trim()}%`);
      countQuery = countQuery.ilike("genre", `%${filters.genre.trim()}%`);
    }

    // 3. Language filter
    if (filters.language && filters.language.trim() !== "" && filters.language.toLowerCase() !== "all") {
      songsQuery = songsQuery.ilike("language", filters.language.trim());
      countQuery = countQuery.ilike("language", filters.language.trim());
    }

    // 4. Search query
    if (filters.search && filters.search.trim() !== "") {
      const s = filters.search.trim();
      const searchFilter = `title.ilike.%${s}%,artist.ilike.%${s}%,album.ilike.%${s}%,genre.ilike.%${s}%`;
      songsQuery = songsQuery.or(searchFilter);
      countQuery = countQuery.or(searchFilter);
    }

    // 5. Sorting
    if (filters.sort === "plays") {
      songsQuery = songsQuery.order("plays", { ascending: false });
    } else if (filters.sort === "likes") {
      songsQuery = songsQuery.order("likes", { ascending: false });
    } else if (filters.sort === "title") {
      songsQuery = songsQuery.order("title", { ascending: true });
    } else {
      songsQuery = songsQuery.order("created_at", { ascending: false });
    }

    // Fetch total count and paginated songs
    const [{ data: rawSongs, error: songsError }, { count, error: countError }] =
      await Promise.all([
        songsQuery.range(offset, offset + limit - 1),
        countQuery,
      ]);

    if (songsError) {
      console.error("[Discover] songs query error:", songsError.message);
    }
    if (countError) {
      console.error("[Discover] count query error:", countError.message);
    }

    // Enrich and deduplicate songs
    const songs = await enrichAndDeduplicateSongs(rawSongs || []);

    // Also fetch genres and languages available in DB for filters
    const { data: dbGenres } = await supabaseAdmin
      .from("genres")
      .select("id, name")
      .eq("status", "active")
      .order("priority", { ascending: true });

    const totalCount = count || songs.length;

    // Available languages
    const languages = [
      "Hindi",
      "English",
      "Punjabi",
      "Bengali",
      "Odia",
      "Tamil",
      "Telugu",
      "Spanish",
      "French",
      "Japanese",
      "Korean",
    ];

    // Curated genres fallback if table is empty
    const genres: DiscoverGenre[] =
      dbGenres && dbGenres.length > 0
        ? dbGenres
        : [
            { id: "bollywood-pop", name: "Indian Film Pop" },
            { id: "devotional", name: "Devotional" },
            { id: "romantic-ballad", name: "Romantic Ballad" },
            { id: "dance-pop", name: "Dance Pop" },
            { id: "soundtrack", name: "Soundtrack" },
          ];

    return {
      songs,
      genres,
      moods: SUPPORTED_MOODS,
      languages,
      total: totalCount,
      page,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
    };
  } catch (error) {
    console.error("[Discover] getDiscoverData failed:", error);
    return {
      songs: [],
      genres: [],
      moods: SUPPORTED_MOODS,
      languages: [],
      total: 0,
      page: 1,
      totalPages: 0,
    };
  }
}

/**
 * Fetch featured sections (Featured, Trending, New Releases)
 * with strict cross-section deduplication so that no song is repeated.
 */
export async function getFeaturedSections(
  currentMood?: string,
  userId?: string
): Promise<FeaturedSectionsResult> {
  try {
    // If a specific mood is active (e.g. Chill), do not render unrelated generic sections
    if (currentMood && currentMood.trim() !== "" && currentMood.toLowerCase() !== "all") {
      return {
        featuredSongs: [],
        trendingSongs: [],
        newReleases: [],
        newMusicRadar: [],
        dailyMixes: [],
        discoverWeekly: [],
        trendingArtists: [],
        popularAlbums: [],
      };
    }

    const [
      featuredRaw,
      trendingRaw,
      newRaw,
      radarSongs,
      mixes,
      weeklySongs,
      topArtists,
      topAlbums,
    ] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .eq("is_featured", true)
        .is("deleted_at", null)
        .order("display_order", { ascending: true })
        .limit(10),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .eq("is_trending", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(10),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(12),

      getNewMusicRadar(10).catch(() => []),
      getDailyMixes(userId).catch(() => []),
      getDiscoverWeekly(userId).catch(() => []),
      getTrendingArtists(8).catch(() => []),
      getPopularAlbums(8).catch(() => []),
    ]);

    // Enrich all candidate lists
    const [enrichedFeatured, enrichedTrending, enrichedNew] = await Promise.all([
      enrichAndDeduplicateSongs(featuredRaw.data || []),
      enrichAndDeduplicateSongs(trendingRaw.data || []),
      enrichAndDeduplicateSongs(newRaw.data || []),
    ]);

    // Cross-section deduplication using canonical song ID
    const seenSongIds = new Set<string>();

    const featuredSongs: Song[] = [];
    for (const song of enrichedFeatured) {
      if (!seenSongIds.has(song.id)) {
        seenSongIds.add(song.id);
        featuredSongs.push(song);
      }
    }

    const trendingSongs: Song[] = [];
    for (const song of enrichedTrending) {
      if (!seenSongIds.has(song.id)) {
        seenSongIds.add(song.id);
        trendingSongs.push(song);
      }
    }

    const newReleases: Song[] = [];
    for (const song of enrichedNew) {
      if (!seenSongIds.has(song.id)) {
        seenSongIds.add(song.id);
        newReleases.push(song);
      }
    }

    return {
      featuredSongs,
      trendingSongs,
      newReleases,
      newMusicRadar: radarSongs,
      dailyMixes: mixes,
      discoverWeekly: weeklySongs,
      trendingArtists: topArtists,
      popularAlbums: topAlbums,
    };
  } catch (error) {
    console.error("[Discover] getFeaturedSections failed:", error);
    return {
      featuredSongs: [],
      trendingSongs: [],
      newReleases: [],
      newMusicRadar: [],
      dailyMixes: [],
      discoverWeekly: [],
      trendingArtists: [],
      popularAlbums: [],
    };
  }
}
