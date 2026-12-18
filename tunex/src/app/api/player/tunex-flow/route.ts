import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId } from "@/lib/playback/server-auth";

export const runtime = "nodejs";

export interface RecommendationExplanation {
  reason: string;
  matchType: "artist" | "genre" | "language" | "album" | "mood" | "similar" | "trending";
  matchedValue?: string;
}

export interface SongWithExplanation {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  artist_ids?: string[];
  artists?: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
  album?: string;
  album_id?: string;
  genre?: string;
  language?: string;
  mood?: string;
  movie_id?: string;
  cover_url?: string;
  image?: string;
  audio?: string;
  thumbnail?: string;
  thumbnail_url?: string;
  audio_url?: string;
  video_url?: string;
  videoUrl?: string;
  video_thumbnail?: string;
  videoThumbnail?: string;
  has_video?: boolean;
  hasVideo?: boolean;
  video_public_id?: string;
  videoPublicId?: string;
  video_duration?: number;
  videoDuration?: number;
  video_source_type?: "upload" | "youtube";
  youtube_video_id?: string;
  has_lyrics?: boolean;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  duration?: number;
  is_verified?: boolean;
  plays?: number;
  theme_color?: string;
  explanation?: RecommendationExplanation;
}

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } as { success: true; data: T }, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message } as { success: false; error: string }, { status });
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

type RawSongRecord = Record<string, unknown> & {
  id?: string | number;
  title?: string;
  artist?: string;
  artist_id?: string;
  album?: string;
  album_id?: string;
  genre?: string;
  language?: string;
  mood?: string;
  cover_url?: string;
  audio_url?: string;
  audio?: string;
  image?: string;
  duration?: number;
  plays?: number;
};

/**
 * Normalizes raw song row into a clean, typed song object
 */
function normalizeSong(raw: RawSongRecord, explanation?: RecommendationExplanation): SongWithExplanation {
  const canonicalId = String(raw.id || "").trim();
  const cover =
    (raw.cover_url as string | undefined) ||
    (raw.image_url as string | undefined) ||
    (raw.thumbnail as string | undefined) ||
    (raw.thumbnail_url as string | undefined) ||
    "/covers/default.png";
  const audio = (raw.audio_url as string | undefined) || (raw.audio as string | undefined) || "";

  return {
    ...raw,
    id: canonicalId,
    title: (raw.title as string | undefined) || "Untitled",
    artist: (raw.artist as string | undefined) || "Unknown Artist",
    artist_id: (raw.artist_id as string | undefined) || undefined,
    album: (raw.album as string | undefined) || undefined,
    album_id: (raw.album_id as string | undefined) || undefined,
    genre: (raw.genre as string | undefined) || undefined,
    language: (raw.language as string | undefined) || undefined,
    mood: (raw.mood as string | undefined) || undefined,
    movie_id: (raw.movie_id as string | undefined) || undefined,
    cover_url: cover,
    image: cover,
    audio_url: audio,
    audio,
    videoUrl: (raw.video_url as string | undefined) || undefined,
    video_url: (raw.video_url as string | undefined) || undefined,
    videoThumbnail: (raw.video_thumbnail as string | undefined) || cover,
    video_thumbnail: (raw.video_thumbnail as string | undefined) || cover,
    hasVideo: Boolean(raw.has_video || raw.video_url || raw.video_public_id || raw.youtube_video_id),
    has_video: Boolean(raw.has_video || raw.video_url || raw.video_public_id || raw.youtube_video_id),
    videoPublicId: (raw.video_public_id as string | undefined) || undefined,
    video_public_id: (raw.video_public_id as string | undefined) || undefined,
    videoDuration: typeof raw.video_duration === "number" ? raw.video_duration : undefined,
    video_duration: typeof raw.video_duration === "number" ? raw.video_duration : undefined,
    video_source_type: (raw.video_source_type as "upload" | "youtube" | undefined) || undefined,
    youtube_video_id: (raw.youtube_video_id as string | undefined) || undefined,
    has_lyrics: Boolean(raw.has_lyrics),
    lyrics: (raw.lyrics as string | undefined) || undefined,
    lyrics_type: (raw.lyrics_type as "plain" | "lrc" | undefined) || undefined,
    duration: typeof raw.duration === "number" ? raw.duration : 0,
    is_verified: Boolean(raw.is_verified),
    plays: typeof raw.plays === "number" ? raw.plays : 0,
    theme_color: (raw.theme_color as string | undefined) || undefined,
    explanation,
  };
}

/**
 * Builds explanation text for a recommendation
 */
function generateExplanation(
  sourceSong: RawSongRecord | null,
  matchType: RecommendationExplanation["matchType"],
  matchedValue?: string
): RecommendationExplanation {
  switch (matchType) {
    case "artist":
      return {
        reason: matchedValue ? `Because you enjoy ${matchedValue}` : `More by ${sourceSong?.artist || "the same artist"}`,
        matchType,
        matchedValue,
      };
    case "album":
      return {
        reason: matchedValue ? `From the album "${matchedValue}"` : `From the same album`,
        matchType,
        matchedValue,
      };
    case "genre":
      return {
        reason: matchedValue ? `Shares ${matchedValue} style & energy` : `Similar genre and vibe`,
        matchType,
        matchedValue,
      };
    case "language":
      return {
        reason: matchedValue ? `More music in ${matchedValue}` : `Same language track`,
        matchType,
        matchedValue,
      };
    case "mood":
      return {
        reason: matchedValue ? `Matches the ${matchedValue} mood` : `Matches the current vibe`,
        matchType,
        matchedValue,
      };
    case "similar":
      return {
        reason: matchedValue ? `Tuned to your listening preference for ${matchedValue}` : `Tuned to your listening preference`,
        matchType,
        matchedValue,
      };
    case "trending":
    default:
      return {
        reason: "Trending hit on TuneX Flow",
        matchType: "trending",
        matchedValue,
      };
  }
}

/**
 * Batch-enriches songs with their artist relations from song_artists junction
 */
async function batchEnrichArtists(songs: SongWithExplanation[]): Promise<SongWithExplanation[]> {
  if (songs.length === 0) return [];

  const songIds = songs.map((s) => s.id).filter(isValidUuid);
  if (songIds.length === 0) return songs;

  try {
    const { data: associations, error } = await supabaseAdmin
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

    if (error) {
      console.warn("[TuneX Flow] Failed to fetch artist associations:", error.message);
      return songs;
    }

    const artistsBySong = new Map<string, Array<{ id: string; name: string; slug: string; photo_url?: string }>>();

    if (associations) {
      for (const a of associations) {
        if (!a.song_id || !a.artists) continue;
        const songId = String(a.song_id).trim();
        if (!artistsBySong.has(songId)) {
          artistsBySong.set(songId, []);
        }
        const rawArtist = Array.isArray(a.artists) ? a.artists[0] : a.artists;
        if (rawArtist && rawArtist.id && rawArtist.name) {
          const list = artistsBySong.get(songId)!;
          if (!list.some((existing) => existing.id === rawArtist.id)) {
            list.push({
              id: rawArtist.id,
              name: rawArtist.name,
              slug: rawArtist.slug || rawArtist.id,
              photo_url: rawArtist.photo_url || undefined,
            });
          }
        }
      }
    }

    return songs.map((song) => {
      const arts = artistsBySong.get(song.id) || [];
      const formattedArtist =
        arts.length > 0 ? arts.map((a) => a.name).join(", ") : song.artist || "Unknown Artist";

      return {
        ...song,
        artist: formattedArtist,
        artists: arts,
        artist_ids: arts.map((a) => a.id),
      };
    });
  } catch (err) {
    console.error("[TuneX Flow] batchEnrichArtists error:", err);
    return songs;
  }
}

/**
 * POST /api/player/tunex-flow
 * Generates smart recommendations based on real Supabase song and artist records
 */
export async function POST(req: NextRequest) {
  try {
    const authenticatedUserId = await getAuthenticatedPlaybackUserId();
    if (!authenticatedUserId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      sourceType?: "song" | "artist" | "album" | "movie" | "playlist";
      sourceId?: string;
      currentSongId?: string;
      excludeIds?: string[];
      limit?: number;
      userId?: string;
      enablePersonalization?: boolean;
    };

    const {
      sourceType = "song",
      sourceId,
      currentSongId,
      excludeIds = [],
      limit = 20,
      userId,
      enablePersonalization = true,
    } = body;

    const effectiveSourceId = sourceId || currentSongId;
    if (!effectiveSourceId) {
      return fail("Missing required field: sourceId or currentSongId");
    }

    // Set of IDs to strictly exclude from recommendations
    const seenIds = new Set<string>();
    [...excludeIds, currentSongId, sourceId].forEach((id) => {
      if (id) seenIds.add(String(id).trim());
    });

    let sourceSong: RawSongRecord | null = null;
    let sourceArtistIds: string[] = [];
    let sourceArtistName = "";

    // 1. Fetch Source Song Details
    if (isValidUuid(effectiveSourceId)) {
      const { data: songData } = await supabaseAdmin
        .from("songs")
        .select("*")
        .eq("id", effectiveSourceId)
        .eq("published", true)
        .is("deleted_at", null)
        .single();

      if (songData) {
        sourceSong = songData;
        sourceArtistName = (songData.artist as string | undefined) || "";

        // Fetch associated artist IDs
        const { data: saData } = await supabaseAdmin
          .from("song_artists")
          .select("artist_id, artists(id, name)")
          .eq("song_id", effectiveSourceId);

        if (saData && saData.length > 0) {
          sourceArtistIds = saData
            .map((sa: { artist_id: string }) => sa.artist_id)
            .filter(isValidUuid);
          const rawArtistObj = saData[0]?.artists as { name?: string } | Array<{ name?: string }> | null;
          const firstArtist = Array.isArray(rawArtistObj) ? rawArtistObj[0] : rawArtistObj;
          if (firstArtist?.name) {
            sourceArtistName = String(firstArtist.name);
          }
        } else if (songData.artist_id && isValidUuid(songData.artist_id)) {
          sourceArtistIds = [songData.artist_id];
        }
      }
    }

    const recommendations: SongWithExplanation[] = [];

    const addSongs = (
      rawList: RawSongRecord[] | null | undefined,
      matchType: RecommendationExplanation["matchType"],
      matchedValue?: string
    ) => {
      if (!rawList) return;
      for (const raw of rawList) {
        if (!raw || !raw.id) continue;
        const id = String(raw.id).trim();
        // Skip if already in seen set or missing playable audio
        if (seenIds.has(id)) continue;
        if (!raw.audio_url && !raw.audio) continue;

        seenIds.add(id);
        const explanation = generateExplanation(sourceSong, matchType, matchedValue);
        recommendations.push(normalizeSong(raw, explanation));
        if (recommendations.length >= limit * 2) break;
      }
    };

    // ── Priority 1: Match by Artist ──────────────────────────────
    if (sourceArtistIds.length > 0 && recommendations.length < limit) {
      try {
        const { data: artistSongs } = await supabaseAdmin
          .from("song_artists")
          .select(`
            song_id,
            artists!inner (id, name),
            songs!inner (*)
          `)
          .in("artist_id", sourceArtistIds)
          .eq("songs.published", true)
          .is("songs.deleted_at", null)
          .not("songs.audio_url", "is", null)
          .order("position", { ascending: true })
          .limit(limit);

        if (artistSongs) {
          for (const item of (artistSongs as unknown as Array<{ songs?: RawSongRecord; artists?: { name?: string } }>)) {
            if (!item.songs) continue;
            const song = item.songs;
            const artistName = item.artists?.name || sourceArtistName;
            addSongs([song], "artist", artistName);
          }
        }
      } catch (err) {
        console.warn("[TuneX Flow] Priority 1 (Artist) query error:", err);
      }
    }

    // Also match legacy artist column if present and recommendations needed
    if (sourceArtistName && recommendations.length < limit) {
      try {
        const { data: legacyArtistSongs } = await supabaseAdmin
          .from("songs")
          .select("*")
          .eq("published", true)
          .is("deleted_at", null)
          .not("audio_url", "is", null)
          .ilike("artist", `%${sourceArtistName}%`)
          .order("plays", { ascending: false })
          .limit(limit);

        addSongs(legacyArtistSongs, "artist", sourceArtistName);
      } catch (err) {
        console.warn("[TuneX Flow] Priority 1b (Artist text) query error:", err);
      }
    }

    // ── Priority 2: Match by Album ───────────────────────────────
    if (sourceSong?.album_id && isValidUuid(sourceSong.album_id) && recommendations.length < limit) {
      try {
        const { data: albumSongs } = await supabaseAdmin
          .from("songs")
          .select("*")
          .eq("published", true)
          .is("deleted_at", null)
          .not("audio_url", "is", null)
          .eq("album_id", sourceSong.album_id)
          .order("plays", { ascending: false })
          .limit(limit);

        addSongs(albumSongs, "album", sourceSong.album || undefined);
      } catch (err) {
        console.warn("[TuneX Flow] Priority 2 (Album) query error:", err);
      }
    }

    // ── Priority 3: Match by Genre ───────────────────────────────
    if (sourceSong?.genre && recommendations.length < limit) {
      try {
        const genres = sourceSong.genre
          .split(",")
          .map((g: string) => g.trim())
          .filter(Boolean);

        for (const g of genres) {
          if (recommendations.length >= limit) break;
          const { data: genreSongs } = await supabaseAdmin
            .from("songs")
            .select("*")
            .eq("published", true)
            .is("deleted_at", null)
            .not("audio_url", "is", null)
            .ilike("genre", `%${g}%`)
            .order("plays", { ascending: false })
            .limit(limit);

          addSongs(genreSongs, "genre", g);
        }
      } catch (err) {
        console.warn("[TuneX Flow] Priority 3 (Genre) query error:", err);
      }
    }

    // ── Priority 4: Match by Language ────────────────────────────
    if (sourceSong?.language && recommendations.length < limit) {
      try {
        const { data: langSongs } = await supabaseAdmin
          .from("songs")
          .select("*")
          .eq("published", true)
          .is("deleted_at", null)
          .not("audio_url", "is", null)
          .ilike("language", `%${sourceSong.language}%`)
          .order("plays", { ascending: false })
          .limit(limit);

        addSongs(langSongs, "language", sourceSong.language);
      } catch (err) {
        console.warn("[TuneX Flow] Priority 4 (Language) query error:", err);
      }
    }

    // ── Priority 5: User Listening Preferences ───────────────────
    if (enablePersonalization && userId && recommendations.length < limit) {
      try {
        // Resolve both Clerk ID and Profile UUID for robust listening history
        const userIds = [userId];
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
        if (!isUuid) {
          try {
            const { data: prof } = await supabaseAdmin
              .from("profiles")
              .select("id")
              .eq("clerk_user_id", userId)
              .maybeSingle();
            if (prof?.id) userIds.push(prof.id);
          } catch {
            // Ignore
          }
        }

        // Fetch user's liked, recent, and history tracks
        const [likesRes, recentsRes, historyRes] = await Promise.all([
          supabaseAdmin
            .from("likes")
            .select("song_id, songs(genre, artist, language)")
            .in("user_id", userIds)
            .limit(30),
          supabaseAdmin
            .from("recently_played")
            .select("song_id, songs(genre, artist, language)")
            .in("user_id", userIds)
            .limit(20),
          supabaseAdmin
            .from("history")
            .select("song_id, songs(genre, artist, language)")
            .in("user_id", userIds)
            .order("played_at", { ascending: false })
            .limit(30),
        ]);

        const preferredGenres = new Set<string>();
        const preferredArtists = new Set<string>();

        const processItems = (
          items: unknown[] | null
        ) => {
          if (!items) return;
          for (const rawItem of items) {
            const item = rawItem as { songs?: { genre?: string; artist?: string } | Array<{ genre?: string; artist?: string }> | null };
            const s = Array.isArray(item.songs) ? item.songs[0] : item.songs;
            if (s?.genre) {
              s.genre.split(",").forEach((g: string) => preferredGenres.add(g.trim()));
            }
            if (s?.artist) preferredArtists.add(s.artist.trim());
          }
        };

        processItems(likesRes.data);
        processItems(recentsRes.data);
        processItems(historyRes.data);

        // Query songs matching preferred genres
        if (preferredGenres.size > 0 && recommendations.length < limit) {
          const topGenre = Array.from(preferredGenres)[0];
          const { data: userGenreSongs } = await supabaseAdmin
            .from("songs")
            .select("*")
            .eq("published", true)
            .is("deleted_at", null)
            .not("audio_url", "is", null)
            .ilike("genre", `%${topGenre}%`)
            .order("plays", { ascending: false })
            .limit(limit);

          addSongs(userGenreSongs, "similar", topGenre);
        }
      } catch (err) {
        console.warn("[TuneX Flow] Priority 5 (Personalization) query error:", err);
      }
    }

    // ── Priority 6: Fallback to Top Trending Playable Songs ───────
    if (recommendations.length < limit) {
      try {
        const { data: trendingSongs } = await supabaseAdmin
          .from("songs")
          .select("*")
          .eq("published", true)
          .is("deleted_at", null)
          .not("audio_url", "is", null)
          .order("plays", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(limit * 2);

        addSongs(trendingSongs, "trending", "TuneX Chart");
      } catch (err) {
        console.warn("[TuneX Flow] Priority 6 (Trending) query error:", err);
      }
    }

    // Slice to limit
    const trimmedRecommendations = recommendations.slice(0, limit);

    // Batch enrich with artists
    const enrichedRecommendations = await batchEnrichArtists(trimmedRecommendations);

    return ok({
      songs: enrichedRecommendations,
      source: {
        type: sourceType,
        id: effectiveSourceId,
        song: sourceSong ? normalizeSong(sourceSong) : undefined,
      },
      count: enrichedRecommendations.length,
    });
  } catch (error) {
    console.error("[api/player/tunex-flow] POST error:", error);
    return fail("An unexpected error occurred while generating flow recommendations.", 500);
  }
}
