"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";

export type Artist = {
  id: string;
  name: string;
  slug?: string | null;
  display_name?: string | null;
  photo_url?: string | null;
  bio?: string | null;
  country?: string | null;
  genres?: string[];
  followers: number;
  is_featured: boolean;
};

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

async function getPopularArtists(limit = 12): Promise<Artist[]> {
  try {
    const { data, error } = await supabaseAdmin.rpc("get_popular_artists", {
      p_limit: limit,
    });

    if (error) throw error;

    return (data || []).map((artist: Record<string, unknown>) => ({
      id: artist.id as string,
      name: artist.name as string,
      slug: generateSlug(artist.name as string),
      display_name: (artist.display_name as string | null) || null,
      photo_url: (artist.photo_url as string | null) || null,
      bio: (artist.bio as string | null) || null,
      country: (artist.country as string | null) || null,
      genres: (artist.genres as string[]) || [],
      followers: (artist.followers as number) || 0,
      is_featured: (artist.is_featured as boolean) || false,
    }));
  } catch (error) {
    console.error("Failed to fetch popular artists via RPC:", error);
    const { data, error: fallbackError } = await supabaseAdmin
      .from("artists")
      .select("id, name, display_name, photo_url, bio, country, genres, followers, is_featured")
      .eq("published", true)
      .eq("is_active", true)
      .eq("visibility", "public")
      .is("deleted_at", null)
      .order("is_featured", { ascending: false })
      .order("followers", { ascending: false })
      .limit(limit);

    if (fallbackError) {
      console.error("Failed to fetch popular artists via fallback query:", fallbackError);
      throw fallbackError;
    }

    return (data || []).map((artist) => ({
      ...artist,
      slug: generateSlug(artist.name),
    }));
  }
}

async function getUserArtistAffinity(userId: string): Promise<{
  artistScores: Map<string, { score: number; reason: string }>;
  followedArtistIds: Set<string>;
  userGenres: string[];
  interactedArtistIds: string[];
}> {
  const artistScores = new Map<string, { score: number; reason: string }>();
  const followedArtistIds = new Set<string>();
  const userGenres = new Set<string>();
  const interactedArtistIds = new Set<string>();

  try {
    const { textIds, uuidIds } = await resolveUserIdentity(userId);

    const historyPromise = uuidIds.length > 0
      ? supabaseAdmin
          .from("history")
          .select("song_id, played_at")
          .in("user_id", uuidIds)
          .order("played_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [], error: null });

    const likesPromise = textIds.length > 0
      ? supabaseAdmin
          .from("likes")
          .select("song_id")
          .in("user_id", textIds)
          .limit(50)
      : Promise.resolve({ data: [], error: null });

    const favoritesPromise = uuidIds.length > 0
      ? supabaseAdmin
          .from("favorites")
          .select("song_id")
          .in("user_id", uuidIds)
          .limit(50)
      : Promise.resolve({ data: [], error: null });

    const followsPromise = textIds.length > 0
      ? supabaseAdmin
          .from("artist_follows")
          .select("artist_id")
          .in("user_id", textIds)
          .limit(50)
      : Promise.resolve({ data: [], error: null });

    const [
      historyRes,
      likesRes,
      favoritesRes,
      followsRes,
    ] = await Promise.all([
      historyPromise,
      likesPromise,
      favoritesPromise,
      followsPromise,
    ]);

    if (historyRes.error) console.error("History fetch error:", historyRes.error);
    if (likesRes.error) console.error("Likes fetch error:", likesRes.error);
    if (favoritesRes.error) console.error("Favorites fetch error:", favoritesRes.error);
    if (followsRes.error) console.error("Follows fetch error:", followsRes.error);

    const historyData = historyRes.data || [];
    const likesData = likesRes.data || [];
    const favoritesData = favoritesRes.data || [];
    const followsData = followsRes.data || [];

    const allSongIds = [
      ...new Set([
        ...historyData.map((h) => h.song_id),
        ...likesData.map((l) => l.song_id),
        ...favoritesData.map((f) => f.song_id),
      ]),
    ];

    if (allSongIds.length === 0 && followsData.length === 0) {
      return { artistScores, followedArtistIds, userGenres: Array.from(userGenres), interactedArtistIds: Array.from(interactedArtistIds) };
    }

    const songsMap = new Map<string, { artist_id: string; genre?: string }>();

    if (allSongIds.length > 0) {
      const { data: songsData, error: songsError } = await supabaseAdmin
        .from("songs")
        .select("id, artist_id, genre")
        .in("id", allSongIds)
        .eq("published", true)
        .is("deleted_at", null);

      if (songsError) {
        console.error("Songs fetch error:", songsError);
      } else {
        songsData?.forEach((s) => {
          songsMap.set(s.id, { artist_id: s.artist_id, genre: s.genre });
          if (s.genre) userGenres.add(s.genre);
        });
      }
    }

    // Score from listening history (frequency-based)
    const historyArtistCounts = new Map<string, number>();
    historyData.forEach((h) => {
      const song = songsMap.get(h.song_id);
      if (song?.artist_id) {
        historyArtistCounts.set(
          song.artist_id,
          (historyArtistCounts.get(song.artist_id) || 0) + 1
        );
      }
    });

    historyArtistCounts.forEach((count, artistId) => {
      const current = artistScores.get(artistId) || { score: 0, reason: "" };
      current.score += count * 10;
      current.reason = current.reason ? `${current.reason},listened` : "listened";
      artistScores.set(artistId, current);
      interactedArtistIds.add(artistId);
    });

    // Score from likes
    likesData.forEach((l) => {
      const song = songsMap.get(l.song_id);
      if (song?.artist_id) {
        const current = artistScores.get(song.artist_id) || {
          score: 0,
          reason: "",
        };
        current.score += 8;
        current.reason = current.reason
          ? `${current.reason},liked`
          : "liked";
        artistScores.set(song.artist_id, current);
        interactedArtistIds.add(song.artist_id);
      }
    });

    // Score from favorites
    favoritesData.forEach((f) => {
      const song = songsMap.get(f.song_id);
      if (song?.artist_id) {
        const current = artistScores.get(song.artist_id) || {
          score: 0,
          reason: "",
        };
        current.score += 8;
        current.reason = current.reason
          ? `${current.reason},favorited`
          : "favorited";
        artistScores.set(song.artist_id, current);
        interactedArtistIds.add(song.artist_id);
      }
    });

    // Score from follows
    followsData.forEach((f) => {
      const current = artistScores.get(f.artist_id) || {
        score: 0,
        reason: "",
      };
      current.score += 9;
      current.reason = current.reason
        ? `${current.reason},followed`
        : "followed";
      artistScores.set(f.artist_id, current);
      followedArtistIds.add(f.artist_id);
      interactedArtistIds.add(f.artist_id);
    });

    // Get genres from interacted artists
    if (interactedArtistIds.size > 0) {
      const { data: interactedArtists, error: artistsError } = await supabaseAdmin
        .from("artists")
        .select("genres")
        .in("id", Array.from(interactedArtistIds))
        .eq("published", true)
        .eq("is_active", true)
        .is("deleted_at", null);

      if (artistsError) {
        console.error("Interacted artists fetch error:", artistsError);
      } else {
        interactedArtists?.forEach((a) => {
          if (Array.isArray(a.genres)) {
            a.genres.forEach((g: string) => userGenres.add(g));
          }
        });
      }
    }

    return {
      artistScores,
      followedArtistIds,
      userGenres: Array.from(userGenres),
      interactedArtistIds: Array.from(interactedArtistIds),
    };
  } catch (error) {
    console.error("Failed to compute user artist affinity:", error);
    return { artistScores, followedArtistIds, userGenres: Array.from(userGenres), interactedArtistIds: Array.from(interactedArtistIds) };
  }
}

async function getSimilarArtists(
  userGenres: string[],
  excludeIds: Set<string>,
  limit = 30
): Promise<Artist[]> {
  if (userGenres.length === 0) return [];

  try {
    const primaryGenre = userGenres[0];
    let query = supabaseAdmin
      .from("artists")
      .select("id, name, display_name, photo_url, bio, country, genres, followers, is_featured")
      .eq("published", true)
      .eq("is_active", true)
      .eq("visibility", "public")
      .is("deleted_at", null)
      .overlaps("genres", [primaryGenre]);

    if (excludeIds.size > 0) {
      query = query.not("id", "in", `(${Array.from(excludeIds).map((id) => `"${id}"`).join(",")})`);
    }

    const { data, error } = await query.limit(limit);

    if (error) {
      console.error("Failed to fetch similar artists:", error);
      return [];
    }

    return (data || []).map((artist) => ({
      ...artist,
      slug: generateSlug(artist.name),
    }));
  } catch (error) {
    console.error("Failed to fetch similar artists:", error);
    return [];
  }
}

export async function getRecommendedArtists(
  userId: string | null,
  limit = 12,
  excludeArtistIds: string[] = []
): Promise<Artist[]> {
  const excludeSet = new Set(excludeArtistIds);

  if (!userId) {
    return getPopularArtists(limit);
  }

  try {
    const {
      artistScores,
      followedArtistIds,
      userGenres,
    } = await getUserArtistAffinity(userId);

    if (artistScores.size === 0 && followedArtistIds.size === 0) {
      return getPopularArtists(limit);
    }

    // Get similar artists by genre
    const similarArtists = await getSimilarArtists(
      userGenres,
      new Set([...excludeSet, ...Array.from(artistScores.keys()), ...Array.from(followedArtistIds)]),
      30
    );

    // Score similar artists
    similarArtists.forEach((artist) => {
      if (!artistScores.has(artist.id)) {
        const overlapCount = (artist.genres || []).filter((g) =>
          userGenres.includes(g)
        ).length;
        artistScores.set(artist.id, {
          score: 3 + overlapCount * 2,
          reason: "similar_genre",
        });
      }
    });

    // If still not enough, fall back to popular artists
    if (artistScores.size === 0) {
      return getPopularArtists(limit);
    }

    // Sort by score descending
    const sortedArtistIds = Array.from(artistScores.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, limit * 2)
      .map(([id]) => id);

    // Fetch artist details
    const { data: artistsData, error } = await supabaseAdmin
      .from("artists")
      .select(
        "id, name, display_name, photo_url, bio, country, genres, followers, is_featured"
      )
      .in("id", sortedArtistIds)
      .eq("published", true)
      .eq("is_active", true)
      .eq("visibility", "public")
      .is("deleted_at", null);

    if (error) {
      console.error("Failed to fetch recommended artists details:", error);
      return getPopularArtists(limit);
    }

    const artistsMap = new Map(
      (artistsData || []).map((a) => [a.id, { ...a, slug: generateSlug(a.name) }])
    );
    const result = sortedArtistIds
      .map((id) => artistsMap.get(id))
      .filter(Boolean)
      .slice(0, limit) as Artist[];

    return result;
  } catch (error) {
    console.error("Failed to fetch recommended artists:", error);
    return getPopularArtists(limit);
  }
}

export async function getPopularArtistsForHomepage(limit = 12): Promise<Artist[]> {
  return getPopularArtists(limit);
}

export interface RecommendedSong {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  album?: string;
  album_id?: string;
  genre?: string;
  language?: string;
  mood?: string;
  cover_url?: string;
  image?: string;
  audio_url?: string;
  audio?: string;
  duration?: number;
  plays?: number;
  is_verified?: boolean;
  is_featured?: boolean;
  artists?: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
  explanation: {
    reason: string;
    matchType: "artist" | "genre" | "language" | "mood" | "trending";
    matchedValue?: string;
  };
}

export async function getRecommendedSongs(
  userId: string | null,
  limit = 12,
  excludeSongIds: string[] = []
): Promise<RecommendedSong[]> {
  const excludeSet = new Set(excludeSongIds.map((id) => String(id).trim()));
  const candidateSongs = new Map<string, { song: Record<string, unknown>; score: number; explanation: RecommendedSong["explanation"] }>();

  try {
    const { textIds, uuidIds } = await resolveUserIdentity(userId);

    if (textIds.length > 0 || uuidIds.length > 0) {
      // Fetch user listening history, likes, and favorites safely
      const [historyRes, likesRes, favoritesRes, followsRes] = await Promise.all([
        uuidIds.length > 0
          ? supabaseAdmin
              .from("history")
              .select("song_id, played_at")
              .in("user_id", uuidIds)
              .order("played_at", { ascending: false })
              .limit(40)
          : Promise.resolve({ data: [], error: null }),
        textIds.length > 0
          ? supabaseAdmin
              .from("likes")
              .select("song_id")
              .in("user_id", textIds)
              .limit(40)
          : Promise.resolve({ data: [], error: null }),
        uuidIds.length > 0
          ? supabaseAdmin
              .from("favorites")
              .select("song_id")
              .in("user_id", uuidIds)
              .limit(40)
          : Promise.resolve({ data: [], error: null }),
        textIds.length > 0
          ? supabaseAdmin
              .from("artist_follows")
              .select("artist_id")
              .in("user_id", textIds)
              .limit(30)
          : Promise.resolve({ data: [], error: null }),
      ]);

      const listenedSongIds = new Set<string>();
      (historyRes.data || []).forEach((h) => {
        if (h.song_id) listenedSongIds.add(String(h.song_id));
      });

      const userSongIds = Array.from(
        new Set([
          ...Array.from(listenedSongIds),
          ...(likesRes.data || []).map((l) => String(l.song_id)),
          ...(favoritesRes.data || []).map((f) => String(f.song_id)),
        ])
      ).filter(Boolean);

      // Extract affinity metadata (genres, artists, languages)
      const topGenres = new Map<string, number>();
      const topArtistIds = new Map<string, number>();
      const topLanguages = new Map<string, number>();

      if (userSongIds.length > 0) {
        const { data: userSongs } = await supabaseAdmin
          .from("songs")
          .select("id, artist_id, genre, language")
          .in("id", userSongIds)
          .eq("published", true)
          .is("deleted_at", null);

        userSongs?.forEach((s) => {
          if (s.artist_id) {
            topArtistIds.set(s.artist_id, (topArtistIds.get(s.artist_id) || 0) + 3);
          }
          if (s.genre) {
            s.genre.split(",").forEach((g: string) => {
              const cleanG = g.trim();
              if (cleanG) topGenres.set(cleanG, (topGenres.get(cleanG) || 0) + 2);
            });
          }
          if (s.language) {
            topLanguages.set(s.language, (topLanguages.get(s.language) || 0) + 1);
          }
        });
      }

      // Add followed artists to top artists
      (followsRes.data || []).forEach((f) => {
        if (f.artist_id) {
          topArtistIds.set(f.artist_id, (topArtistIds.get(f.artist_id) || 0) + 5);
        }
      });

      // Query songs from favorite artists
      if (topArtistIds.size > 0) {
        const sortedArtistIds = Array.from(topArtistIds.keys()).slice(0, 5);
        const { data: artistSongs } = await supabaseAdmin
          .from("songs")
          .select("*")
          .in("artist_id", sortedArtistIds)
          .eq("published", true)
          .is("deleted_at", null)
          .not("audio_url", "is", null)
          .order("plays", { ascending: false })
          .limit(limit);

        artistSongs?.forEach((song) => {
          const id = String(song.id);
          if (excludeSet.has(id)) return;
          const artistName = (song.artist as string) || "an artist you like";
          candidateSongs.set(id, {
            song,
            score: (topArtistIds.get(song.artist_id as string) || 5) * 4 + (listenedSongIds.has(id) ? -10 : 15),
            explanation: {
              reason: `Because you enjoy ${artistName}`,
              matchType: "artist",
              matchedValue: artistName,
            },
          });
        });
      }

      // Query songs from favorite genres
      if (topGenres.size > 0 && candidateSongs.size < limit * 2) {
        const sortedGenres = Array.from(topGenres.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([g]) => g);

        for (const genre of sortedGenres) {
          const { data: genreSongs } = await supabaseAdmin
            .from("songs")
            .select("*")
            .ilike("genre", `%${genre}%`)
            .eq("published", true)
            .is("deleted_at", null)
            .not("audio_url", "is", null)
            .order("plays", { ascending: false })
            .limit(limit);

          genreSongs?.forEach((song) => {
            const id = String(song.id);
            if (excludeSet.has(id)) return;
            if (!candidateSongs.has(id)) {
              candidateSongs.set(id, {
                song,
                score: (topGenres.get(genre) || 3) * 3 + (listenedSongIds.has(id) ? -10 : 12),
                explanation: {
                  reason: `Based on your love for ${genre}`,
                  matchType: "genre",
                  matchedValue: genre,
                },
              });
            }
          });
        }
      }
    }

    // Fallback/Trending discovery if candidates are fewer than limit
    if (candidateSongs.size < limit) {
      const { data: trendingSongs } = await supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .not("audio_url", "is", null)
        .order("plays", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit * 2);

      trendingSongs?.forEach((song) => {
        const id = String(song.id);
        if (excludeSet.has(id) || candidateSongs.has(id)) return;
        candidateSongs.set(id, {
          song,
          score: 1,
          explanation: {
            reason: song.is_trending ? "Trending on TuneX" : "Editor's Pick",
            matchType: "trending",
          },
        });
      });
    }

    // Sort by score and take up to limit
    const sortedCandidates = Array.from(candidateSongs.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // Batch enrich with song_artists
    const songIds = sortedCandidates.map((c) => String(c.song.id));
    const artistsMap = new Map<string, Array<{ id: string; name: string; slug: string; photo_url?: string }>>();

    if (songIds.length > 0) {
      const { data: saData } = await supabaseAdmin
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

      saData?.forEach((sa) => {
        if (!sa.song_id || !sa.artists) return;
        const rawA = Array.isArray(sa.artists) ? sa.artists[0] : sa.artists;
        if (rawA && rawA.id && rawA.name) {
          const list = artistsMap.get(sa.song_id) || [];
          if (!list.some((a) => a.id === rawA.id)) {
            list.push({
              id: rawA.id,
              name: rawA.name,
              slug: rawA.slug || rawA.id,
              photo_url: rawA.photo_url || undefined,
            });
          }
          artistsMap.set(sa.song_id, list);
        }
      });
    }

    const authenticatedUserId = await getAuthenticatedPlaybackUserId();

    return sortedCandidates.map(({ song, explanation }) => {
      const id = String(song.id);
      const enrichedArtists = artistsMap.get(id) || [];
      const cover =
        (song.cover_url as string | undefined) ||
        (song.image_url as string | undefined) ||
        (song.thumbnail as string | undefined) ||
        "/covers/default.png";
      const audio = (song.audio_url as string | undefined) || (song.audio as string | undefined) || "";

      const item = {
        id,
        title: (song.title as string) || "Untitled Track",
        artist:
          enrichedArtists.length > 0
            ? enrichedArtists.map((a) => a.name).join(", ")
            : (song.artist as string) || "Unknown Artist",
        artist_id: (song.artist_id as string) || undefined,
        album: (song.album as string) || undefined,
        album_id: (song.album_id as string) || undefined,
        genre: (song.genre as string) || undefined,
        language: (song.language as string) || undefined,
        mood: (song.mood as string) || undefined,
        cover_url: cover,
        image: cover,
        audio_url: audio,
        audio,
        duration: typeof song.duration === "number" ? song.duration : 0,
        plays: typeof song.plays === "number" ? song.plays : 0,
        is_verified: Boolean(song.is_verified),
        is_featured: Boolean(song.is_featured),
        artists: enrichedArtists,
        explanation,
      };

      return authenticatedUserId
        ? item
        : (redactSongMediaForGuest(item as unknown as Record<string, unknown>) as unknown as typeof item);
    });
  } catch (err) {
    console.error("Failed to compute recommended songs:", err);
    return [];
  }
}
