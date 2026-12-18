"use server";

import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Song } from "@/lib/playerStore";
import { splitArtistCredits } from "@/lib/song-dna/artist-utils";
import {
  analyzeCatalogueDna,
} from "@/lib/song-dna/algorithm";
import { buildSongDnaGraph } from "@/lib/song-dna/graph-builder";
import type {
  ArtistCollaborator,
  SongDnaAnalysis,
} from "@/lib/song-dna/types";

// Raw database song row representation
interface DbSongRow {
  id: string | number;
  title: string;
  artist?: string | null;
  artist_id?: string | null;
  album?: string | null;
  album_id?: string | null;
  movie_id?: string | null;
  movie_name?: string | null;
  genre?: string | null;
  language?: string | null;
  mood?: string | null;
  duration?: number | null;
  audio_url?: string | null;
  cover_url?: string | null;
  image_url?: string | null;
  thumbnail_url?: string | null;
  lyrics?: string | null;
  lyrics_type?: "plain" | "lrc" | null;
  plays?: number | null;
  likes?: number | null;
  release_date?: string | null;
  created_at?: string | null;
  theme_color?: string | null;
}

/**
 * Normalizes a database song row into a complete, safe Song object.
 */
function normalizeSongRow(raw: DbSongRow): Song {
  const coverUrl =
    raw.cover_url ||
    raw.image_url ||
    raw.thumbnail_url ||
    "/placeholder-album.png";
  const audioUrl = raw.audio_url || "";

  return {
    id: String(raw.id),
    title: String(raw.title || "Untitled Track"),
    artist: String(raw.artist || "Unknown Artist"),
    artist_id: raw.artist_id ? String(raw.artist_id) : undefined,
    image: coverUrl,
    cover_url: coverUrl,
    audio: audioUrl,
    audio_url: audioUrl,
    album: raw.album || undefined,
    album_id: raw.album_id ? String(raw.album_id) : undefined,
    movie_id: raw.movie_id ? String(raw.movie_id) : undefined,
    movie_name: raw.movie_name || undefined,
    genre: raw.genre || undefined,
    language: raw.language || undefined,
    mood: raw.mood || undefined,
    duration: typeof raw.duration === "number" ? raw.duration : undefined,
    lyrics: raw.lyrics || undefined,
    lyricsType: raw.lyrics_type || undefined,
    plays: typeof raw.plays === "number" ? raw.plays : undefined,
    release_date: raw.release_date || undefined,
    created_at: raw.created_at || undefined,
    themeColor: raw.theme_color || undefined,
  };
}

/**
 * Retrieves the full TuneX Song DNA analysis for a given track.
 */
export async function getSongDnaAnalysis(
  songId?: string | null
): Promise<SongDnaAnalysis | null> {
  try {
    let sourceRaw: DbSongRow | null = null;

    // 1. Fetch Source Track
    if (songId) {
      const { data, error } = await supabaseAdmin
        .from("songs")
        .select("*")
        .eq("id", songId)
        .eq("published", true)
        .is("deleted_at", null)
        .maybeSingle();

      if (!error && data) {
        sourceRaw = data as DbSongRow;
      }
    }

    // Fallback: If no songId or not found, pick the most popular published track
    if (!sourceRaw) {
      const { data, error } = await supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) {
        console.error("[SongDNA] Failed to retrieve default source track:", error);
        return null;
      }
      sourceRaw = data as DbSongRow;
    }

    const sourceSong = normalizeSongRow(sourceRaw);

    // 2. Fetch Candidate Songs Pool (up to 80 candidate tracks for comprehensive matching)
    // We fetch candidate tracks in two sets:
    // a. Contextual candidates: matching artist, genre, movie, or album
    // b. General catalogue candidates: popular and recent tracks
    const sArtists = splitArtistCredits(sourceSong.artist || "").map((a) => a.trim());
    const contextualConditions = [
      sourceSong.genre ? `genre.eq.${sourceSong.genre}` : null,
      sourceSong.artist ? `artist.ilike.%${sArtists[0] || sourceSong.artist}%` : null,
      sourceSong.movie_name ? `movie_name.eq.${sourceSong.movie_name}` : null,
      sourceSong.album ? `album.eq.${sourceSong.album}` : null,
    ].filter(Boolean) as string[];

    const candidateRows: DbSongRow[] = [];

    if (contextualConditions.length > 0) {
      const { data: contextualData } = await supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .neq("id", sourceSong.id)
        .or(contextualConditions.join(","))
        .limit(60);

      if (contextualData) {
        candidateRows.push(...(contextualData as DbSongRow[]));
      }
    }

    // Always fetch diverse catalogue tracks to ensure broad serendipity & cross-genre candidates
    const { data: diverseData } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .neq("id", sourceSong.id)
      .order("plays", { ascending: false })
      .limit(60);

    if (diverseData) {
      candidateRows.push(...(diverseData as DbSongRow[]));
    }

    // Deduplicate candidate rows by ID
    const uniqueMap = new Map<string, DbSongRow>();
    for (const row of candidateRows) {
      const id = String(row.id);
      if (id !== String(sourceSong.id) && !uniqueMap.has(id)) {
        uniqueMap.set(id, row);
      }
    }

    const candidateSongs = Array.from(uniqueMap.values()).map(normalizeSongRow);

    // 3. Run Transparent Weighted Similarity Algorithm
    const {
      closestMatches,
      artistKinship,
      genreAndLanguageKinship,
      serendipityMatches,
      allScored,
    } = analyzeCatalogueDna(sourceSong, candidateSongs);

    // 4. Extract Artist Collaborators
    const collaboratorsMap = new Map<string, ArtistCollaborator>();
    const artistsInSource = splitArtistCredits(sourceSong.artist || "");

    for (const name of artistsInSource) {
      const cleanName = name.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!collaboratorsMap.has(key)) {
        collaboratorsMap.set(key, {
          id: key,
          name: cleanName,
          slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          role: "Primary / Featured Artist",
          sharedTracksCount: artistKinship.length + 1,
        });
      }
    }

    // Fetch artist photos from artists table if available
    if (collaboratorsMap.size > 0) {
      const namesList = Array.from(collaboratorsMap.values()).map((c) => c.name);
      try {
        const { data: dbArtists } = await supabaseAdmin
          .from("artists")
          .select("id, name, slug, photo_url")
          .or(namesList.map((n) => `name.ilike.%${n}%`).join(","));

        if (dbArtists) {
          for (const a of dbArtists) {
            const key = a.name.toLowerCase().trim();
            for (const [collabKey, collab] of collaboratorsMap.entries()) {
              if (key.includes(collabKey) || collabKey.includes(key)) {
                collab.photoUrl = a.photo_url || undefined;
                collab.slug = a.slug || collab.slug;
                collab.id = String(a.id);
              }
            }
          }
        }
      } catch (err) {
        console.warn("[SongDNA] Non-fatal error retrieving artist images:", err);
      }
    }

    // 5. Build Dynamic Connection Graph Data
    const graphData = buildSongDnaGraph(sourceSong, allScored, 15);

    // 6. Calculate Catalogue Discovery Stats
    const genreMatches = allScored.filter((s) => s.dna.dimensions.genre.score > 0).length;
    const artistMatches = allScored.filter((s) => s.dna.dimensions.artist.score > 0).length;
    const soundtrackMatches = allScored.filter((s) => s.dna.dimensions.project.score > 0).length;

    return {
      sourceSong,
      closestMatches,
      artistKinship,
      genreAndLanguageKinship,
      serendipityMatches,
      graphData,
      collaborators: Array.from(collaboratorsMap.values()),
      catalogueStats: {
        totalAnalyzed: candidateSongs.length,
        genreMatchCount: genreMatches,
        artistMatchCount: artistMatches,
        soundtrackMatchCount: soundtrackMatches,
      },
    };
  } catch (err) {
    console.error("[SongDNA] Unhandled error during DNA analysis:", err);
    return null;
  }
}

/**
 * Searches the TuneX songs catalogue for the track picker in Song DNA.
 */
export async function searchSongsForDna(query: string): Promise<Song[]> {
  try {
    if (!query || query.trim().length === 0) return [];

    const cleanQuery = query.trim();

    const { data, error } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .or(`title.ilike.%${cleanQuery}%,artist.ilike.%${cleanQuery}%`)
      .order("plays", { ascending: false })
      .limit(8);

    if (error || !data) return [];
    return (data as DbSongRow[]).map(normalizeSongRow);
  } catch (err) {
    console.error("[SongDNA] searchSongsForDna error:", err);
    return [];
  }
}

/**
 * Retrieves quick-pick tracks (e.g. user recently played or trending) for quick discovery jumping.
 */
export async function getQuickPickSongsForDna(): Promise<{
  trending: Song[];
  recent: Song[];
}> {
  try {
    const { userId } = await auth();

    // 1. Trending
    const { data: trendingData } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(6);

    const trending = (trendingData || []).map((row) =>
      normalizeSongRow(row as DbSongRow)
    );

    // 2. User Recently Played (if authenticated)
    let recent: Song[] = [];
    if (userId) {
      try {
        const { data: recentRows } = await supabaseAdmin
          .from("recently_played")
          .select("songs (*)")
          .eq("user_id", userId)
          .order("played_at", { ascending: false })
          .limit(6);

        if (recentRows) {
          recent = recentRows
            .map((r: { songs: unknown }) => r.songs)
            .filter(Boolean)
            .map((row) => normalizeSongRow(row as DbSongRow));
        }
      } catch (err) {
        console.warn("[SongDNA] Unable to fetch user recently played:", err);
      }
    }

    return {
      trending,
      recent,
    };
  } catch (err) {
    console.error("[SongDNA] getQuickPickSongsForDna error:", err);
    return { trending: [], recent: [] };
  }
}
