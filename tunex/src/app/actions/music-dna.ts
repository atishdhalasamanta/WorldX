"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createUserPlaylist, batchAddSongsToPlaylist } from "@/app/actions/user-playlists";
import type { Song } from "@/lib/playerStore";

// ============================================================================
// Types
// ============================================================================

export interface DnaGenre {
  name: string;
  weight: number; // Percentage 0 - 100
  trackCount: number;
  gradient: string;
  glowColor: string;
}

export interface DnaArtist {
  id: string;
  name: string;
  photoUrl?: string;
  genres: string[];
  followers: number;
  affinityScore: number; // 0 - 100
  isFollowed: boolean;
  songCount: number;
}

export interface DnaLanguage {
  name: string;
  count: number;
  percentage: number;
}

export interface DnaSonicArchetype {
  title: string;
  subtitle: string;
  description: string;
  badgeGradient: string;
  iconName: string;
}

export interface DnaVitals {
  totalMinutesListened: number;
  listeningStreakDays: number;
  lastListenedAt: string | null;
  likedTracksCount: number;
  followedArtistsCount: number;
  playlistsCreatedCount: number;
  libraryTracksCount: number;
  diversityScore: number; // 0 - 100
  dominantGenre: string;
  sonicArchetype: DnaSonicArchetype;
}

export interface MusicDnaProfile {
  isAuthenticated: boolean;
  hasSufficientData: boolean;
  genres: DnaGenre[];
  topArtists: DnaArtist[];
  languages: DnaLanguage[];
  favoriteTracks: Song[];
  vitals: DnaVitals;
  userSummary: {
    name?: string;
    avatarUrl?: string;
    username?: string;
  };
}

export interface DnaRecommendationSong extends Song {
  dnaReason: string;
  dnaAffinity: number;
  matchType: "familiar_artist" | "top_genre" | "discovery_pick" | "trending_cross";
}

export interface DnaPlaylistTrack {
  id: string;
  title: string;
  artist: string;
  duration?: number;
  coverUrl?: string;
  audioUrl?: string;
  genre?: string;
  language?: string;
  isFamiliar: boolean;
  explanation: string;
}

// Visual color palette presets for futuristic TuneX DNA visualizer
const GENRE_PALETTE = [
  { gradient: "from-cyan-500 via-blue-600 to-indigo-600", glowColor: "#06b6d4" },
  { gradient: "from-violet-500 via-purple-600 to-fuchsia-600", glowColor: "#a855f7" },
  { gradient: "from-fuchsia-500 via-pink-600 to-rose-600", glowColor: "#d946ef" },
  { gradient: "from-blue-500 via-indigo-600 to-violet-600", glowColor: "#3b82f6" },
  { gradient: "from-emerald-400 via-teal-500 to-cyan-600", glowColor: "#10b981" },
  { gradient: "from-amber-400 via-orange-500 to-red-600", glowColor: "#f59e0b" },
];

/**
 * Normalizes raw song row from database to PlayerStore Song format
 */
function normalizeSong(raw: Record<string, unknown>): Song {
  const coverUrl =
    (raw.cover_url as string) ||
    (raw.image_url as string) ||
    (raw.thumbnail_url as string) ||
    "/placeholder-album.png";

  const audioUrl = (raw.audio_url as string) || "";

  return {
    id: String(raw.id),
    title: String(raw.title || "Untitled Track"),
    artist: String(raw.artist || "Unknown Artist"),
    image: coverUrl,
    audio: audioUrl,
    album: (raw.album as string) || undefined,
    genre: (raw.genre as string) || undefined,
    duration: typeof raw.duration === "number" ? raw.duration : 0,
    cover_url: coverUrl,
    audio_url: audioUrl,
    plays: typeof raw.plays === "number" ? raw.plays : typeof raw.play_count === "number" ? (raw.play_count as number) : 0,
    artist_id: (raw.artist_id as string) || undefined,
    movie_id: (raw.movie_id as string) || undefined,
  };
}

/**
 * Determines sonic archetype based on user's primary genres and diversity score
 */
function calculateSonicArchetype(
  dominantGenre: string,
  diversityScore: number,
  genreCount: number
): DnaSonicArchetype {
  const clean = dominantGenre.toLowerCase();

  if (diversityScore >= 75 && genreCount >= 3) {
    return {
      title: "Cosmic Multiverse Traveler",
      subtitle: "Boundless Acoustic Explorer",
      description:
        "Your musical curiosity traverses multiple dimensions. You effortlessly transition across diverse frequencies and styles with zero sonic boundaries.",
      badgeGradient: "from-cyan-400 via-fuchsia-500 to-violet-600",
      iconName: "Orbit",
    };
  }

  if (clean.includes("electronic") || clean.includes("dance") || clean.includes("edm") || clean.includes("synth")) {
    return {
      title: "Neon Pulse Architect",
      subtitle: "High-Frequency Kinetic Devotee",
      description:
        "You gravitate toward relentless rhythmic precision, synthetic basslines, and euphoric festival drops that resonate in your pulse.",
      badgeGradient: "from-cyan-400 via-blue-500 to-indigo-600",
      iconName: "Zap",
    };
  }

  if (clean.includes("bollywood") || clean.includes("filmi") || clean.includes("cinematic") || clean.includes("action pop")) {
    return {
      title: "Cinematic Soul Narrative",
      subtitle: "Orchestral Emotion & Vocal Drama",
      description:
        "You live for soaring vocal crescendos, rich orchestration, and panoramic musical storytelling that evokes cinematic grandeur.",
      badgeGradient: "from-violet-500 via-fuchsia-500 to-pink-500",
      iconName: "Sparkles",
    };
  }

  if (clean.includes("classical") || clean.includes("ghazal") || clean.includes("sufi") || clean.includes("acoustic")) {
    return {
      title: "Timeless Acoustic Purist",
      subtitle: "Harmonic Microtones & Soulful Mastery",
      description:
        "You appreciate genuine artisanal instrumentation, nuanced vocal embellishments, and evocative melodies refined across generations.",
      badgeGradient: "from-amber-400 via-orange-500 to-rose-600",
      iconName: "Flame",
    };
  }

  if (clean.includes("rock") || clean.includes("metal") || clean.includes("indie")) {
    return {
      title: "Electric Vanguard",
      subtitle: "Distortion & Raw Harmonic Drive",
      description:
        "Visceral overdrive, gritty guitars, and relentless percussive force define your musical core. You demand passion and authentic edge.",
      badgeGradient: "from-red-500 via-rose-600 to-purple-600",
      iconName: "Activity",
    };
  }

  return {
    title: "Harmonic Alchemist",
    subtitle: "Curated Taste & Melody Architect",
    description:
      "A tailored balance of infectious melodic hooks, resonant vocals, and contemporary sound design that flows effortlessly through your day.",
    badgeGradient: "from-cyan-500 via-violet-500 to-fuchsia-500",
    iconName: "Dna",
  };
}

// ============================================================================
// Main Action: Fetch User Music DNA Profile
// ============================================================================

export async function getMusicDnaProfile(overrideUserId?: string): Promise<MusicDnaProfile> {
  try {
    let userId: string | null = null;

    if (overrideUserId) {
      userId = overrideUserId;
    } else {
      const authResult = await auth();
      userId = authResult.userId;
    }

    if (!userId) {
      return {
        isAuthenticated: false,
        hasSufficientData: false,
        genres: [],
        topArtists: [],
        languages: [],
        favoriteTracks: [],
        vitals: {
          totalMinutesListened: 0,
          listeningStreakDays: 0,
          lastListenedAt: null,
          likedTracksCount: 0,
          followedArtistsCount: 0,
          playlistsCreatedCount: 0,
          libraryTracksCount: 0,
          diversityScore: 0,
          dominantGenre: "None",
          sonicArchetype: {
            title: "Guest Listener",
            subtitle: "Unmapped Sound Frequency",
            description: "Sign in to generate and track your personal TuneX Music DNA taste map.",
            badgeGradient: "from-cyan-500 to-violet-500",
            iconName: "Dna",
          },
        },
        userSummary: {},
      };
    }

    // 1. Fetch user's likes, artist follows, playlists, listening stats, and profile in parallel
    const [
      likesRes,
      followsRes,
      playlistsRes,
      listeningStatsRes,
      profileRes,
      allArtistsRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("likes")
        .select("song_id, created_at, songs(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),

      supabaseAdmin
        .from("artist_follows")
        .select("artist_id, created_at, artists(*)")
        .eq("user_id", userId),

      supabaseAdmin
        .from("playlists")
        .select(`
          id,
          title,
          cover_url,
          playlist_songs (
            song_id,
            position,
            songs (*)
          )
        `)
        .eq("user_id", userId)
        .is("deleted_at", null),

      supabaseAdmin
        .from("user_listening_stats")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),

      supabaseAdmin
        .from("profiles")
        .select("full_name, avatar_url, username, email")
        .eq("clerk_user_id", userId)
        .maybeSingle(),

      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(100),

      supabaseAdmin
        .from("artists")
        .select("id, name, genres, photo_url, followers, is_featured")
        .eq("is_active", true)
        .eq("visibility", "public")
        .is("deleted_at", null),
    ]);

    const likes = likesRes.data || [];
    const follows = followsRes.data || [];
    const playlists = playlistsRes.data || [];
    const listeningStats = listeningStatsRes.data;
    const profile = profileRes.data;
    const catalogueArtists = allArtistsRes.data || [];

    // Map liked songs
    const likedSongs: Song[] = [];
    const likedSongIds = new Set<string>();

    likes.forEach((item) => {
      if (item.songs && typeof item.songs === "object") {
        const raw = (Array.isArray(item.songs) ? item.songs[0] : item.songs) as unknown as Record<string, unknown>;
        if (raw) {
          const normalized = normalizeSong(raw);
          likedSongs.push(normalized);
          likedSongIds.add(normalized.id);
        }
      }
    });

    // Map playlist songs
    const playlistSongs: Song[] = [];
    playlists.forEach((p) => {
      const pSongs = p.playlist_songs || [];
      pSongs.forEach((ps) => {
        if (ps.songs && typeof ps.songs === "object") {
          const raw = (Array.isArray(ps.songs) ? ps.songs[0] : ps.songs) as unknown as Record<string, unknown>;
          if (raw) {
            playlistSongs.push(normalizeSong(raw));
          }
        }
      });
    });

    // Determine if user has sufficient data
    const totalListeningSeconds = listeningStats?.total_listening_time || 0;
    const hasSufficientData =
      likedSongs.length > 0 ||
      follows.length > 0 ||
      playlistSongs.length > 0 ||
      totalListeningSeconds > 0;

    // 2. Compute Real Genre Distribution
    const genreCounts = new Map<string, number>();

    // Weight from liked tracks (+4 points per track)
    likedSongs.forEach((s) => {
      if (s.genre) {
        s.genre.split(",").forEach((g) => {
          const clean = g.trim();
          if (clean) genreCounts.set(clean, (genreCounts.get(clean) || 0) + 4);
        });
      }
    });

    // Weight from followed artists (+6 points per artist genre)
    follows.forEach((f) => {
      const art = f.artists as { genres?: string[] } | null;
      if (art?.genres && Array.isArray(art.genres)) {
        art.genres.forEach((g) => {
          const clean = g.trim();
          if (clean) genreCounts.set(clean, (genreCounts.get(clean) || 0) + 6);
        });
      }
    });

    // Weight from user playlists (+2 points per track)
    playlistSongs.forEach((s) => {
      if (s.genre) {
        s.genre.split(",").forEach((g) => {
          const clean = g.trim();
          if (clean) genreCounts.set(clean, (genreCounts.get(clean) || 0) + 2);
        });
      }
    });

    // Bonus for top_genre in user_listening_stats (+10 points)
    if (listeningStats?.top_genre) {
      const tg = listeningStats.top_genre.trim();
      genreCounts.set(tg, (genreCounts.get(tg) || 0) + 10);
    }

    const totalGenreScore = Array.from(genreCounts.values()).reduce((a, b) => a + b, 0);
    const sortedGenres = Array.from(genreCounts.entries())
      .map(([name, count], index) => {
        const weight = totalGenreScore > 0 ? Math.round((count / totalGenreScore) * 100) : 0;
        const palette = GENRE_PALETTE[index % GENRE_PALETTE.length];
        return {
          name,
          weight: Math.max(1, weight),
          trackCount: count,
          gradient: palette.gradient,
          glowColor: palette.glowColor,
        };
      })
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 8);

    // 3. Compute Top Artists Affinity
    const followedArtistIds = new Set(follows.map((f) => f.artist_id));
    const artistScores = new Map<
      string,
      { artist: Record<string, unknown>; score: number; songCount: number }
    >();

    // Score from followed artists
    follows.forEach((f) => {
      if (f.artists && typeof f.artists === "object") {
        const a = (Array.isArray(f.artists) ? f.artists[0] : f.artists) as unknown as Record<string, unknown>;
        if (a && a.id) {
          artistScores.set(String(a.id), {
            artist: a,
            score: 40,
            songCount: 0,
          });
        }
      }
    });

    // Score from liked songs (+20 per song)
    likedSongs.forEach((s) => {
      if (s.artist_id) {
        const existing = artistScores.get(s.artist_id);
        if (existing) {
          existing.score += 20;
          existing.songCount += 1;
        } else {
          const matchedArtist = catalogueArtists.find((ca) => ca.id === s.artist_id);
          if (matchedArtist) {
            artistScores.set(s.artist_id, {
              artist: matchedArtist,
              score: 20,
              songCount: 1,
            });
          }
        }
      }
    });

    // Normalize artist scores and compile top artists
    const maxArtistScore = Math.max(1, ...Array.from(artistScores.values()).map((v) => v.score));
    const topArtists: DnaArtist[] = Array.from(artistScores.values())
      .map(({ artist, score, songCount }) => {
        const affinity = Math.min(100, Math.round((score / maxArtistScore) * 100));
        const artId = String(artist.id);
        const genres = Array.isArray(artist.genres) ? (artist.genres as string[]) : [];

        return {
          id: artId,
          name: String(artist.name || "Artist"),
          photoUrl: (artist.photo_url as string) || undefined,
          genres,
          followers: typeof artist.followers === "number" ? artist.followers : 0,
          affinityScore: affinity,
          isFollowed: followedArtistIds.has(artId),
          songCount,
        };
      })
      .sort((a, b) => b.affinityScore - a.affinityScore)
      .slice(0, 10);

    // 4. Compute Languages Breakdown
    const languageCounts = new Map<string, number>();
    likedSongs.concat(playlistSongs).forEach((s) => {
      const rawLang = (s as unknown as Record<string, unknown>).language as string | undefined;
      const lang = rawLang?.trim() || "Hindi"; // Default catalogue language in TuneX
      languageCounts.set(lang, (languageCounts.get(lang) || 0) + 1);
    });

    const totalLangTracks = Array.from(languageCounts.values()).reduce((a, b) => a + b, 0);
    const languages: DnaLanguage[] = Array.from(languageCounts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalLangTracks > 0 ? Math.round((count / totalLangTracks) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // 5. Diversity Score Calculation (Entropy spread across genres)
    let diversityScore = 20;
    if (sortedGenres.length > 0) {
      const numGenres = sortedGenres.length;
      const spreadFactor = Math.min(1, numGenres / 5);
      const topDominance = sortedGenres[0].weight / 100;
      // Higher spread and lower single-genre dominance gives higher diversity score
      diversityScore = Math.round(spreadFactor * 60 + (1 - topDominance) * 40);
      diversityScore = Math.max(15, Math.min(99, diversityScore));
    }

    const dominantGenre = sortedGenres[0]?.name || "Diverse";
    const sonicArchetype = calculateSonicArchetype(dominantGenre, diversityScore, sortedGenres.length);

    const vitals: DnaVitals = {
      totalMinutesListened: Math.round(totalListeningSeconds / 60),
      listeningStreakDays: listeningStats?.listening_streak || (hasSufficientData ? 1 : 0),
      lastListenedAt: listeningStats?.last_listened_at || null,
      likedTracksCount: likedSongs.length,
      followedArtistsCount: follows.length,
      playlistsCreatedCount: playlists.length,
      libraryTracksCount: likedSongs.length + playlistSongs.length,
      diversityScore,
      dominantGenre,
      sonicArchetype,
    };

    return {
      isAuthenticated: true,
      hasSufficientData,
      genres: sortedGenres,
      topArtists,
      languages,
      favoriteTracks: likedSongs.slice(0, 12),
      vitals,
      userSummary: {
        name: profile?.full_name || "TuneX Listener",
        avatarUrl: profile?.avatar_url || undefined,
        username: profile?.username || undefined,
      },
    };
  } catch (error) {
    console.error("[MusicDNA] getMusicDnaProfile error:", error);
    return {
      isAuthenticated: false,
      hasSufficientData: false,
      genres: [],
      topArtists: [],
      languages: [],
      favoriteTracks: [],
      vitals: {
        totalMinutesListened: 0,
        listeningStreakDays: 0,
        lastListenedAt: null,
        likedTracksCount: 0,
        followedArtistsCount: 0,
        playlistsCreatedCount: 0,
        libraryTracksCount: 0,
        diversityScore: 0,
        dominantGenre: "None",
        sonicArchetype: {
          title: "Sonic Voyager",
          subtitle: "Loading Acoustic Map",
          description: "Analyzing your TuneX sound imprint.",
          badgeGradient: "from-cyan-500 to-violet-500",
          iconName: "Dna",
        },
      },
      userSummary: {},
    };
  }
}

// ============================================================================
// Discovery Recommendations (3 Modes: Familiar, Balanced, Adventurous)
// ============================================================================

export async function getDnaRecommendations({
  userId,
  mode = "balanced",
  genre,
  language,
  limit = 12,
}: {
  userId?: string | null;
  mode: "familiar" | "balanced" | "adventurous";
  genre?: string;
  language?: string;
  limit?: number;
}): Promise<DnaRecommendationSong[]> {
  try {
    // 1. Fetch available catalogue songs
    let query = supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null);

    if (genre && genre !== "All") {
      query = query.ilike("genre", `%${genre}%`);
    }

    if (language && language !== "All") {
      query = query.ilike("language", `%${language}%`);
    }

    const { data: songsData, error } = await query
      .order("plays", { ascending: false })
      .limit(60);

    if (error || !songsData || songsData.length === 0) {
      return [];
    }

    const allSongs = songsData.map(normalizeSong);

    // 2. Fetch user's preferred artists and liked songs if authenticated
    const userLikedIds = new Set<string>();
    const userFollowedArtistIds = new Set<string>();

    if (userId) {
      const [likes, follows] = await Promise.all([
        supabaseAdmin.from("likes").select("song_id").eq("user_id", userId),
        supabaseAdmin.from("artist_follows").select("artist_id").eq("user_id", userId),
      ]);
      (likes.data || []).forEach((l) => userLikedIds.add(l.song_id));
      (follows.data || []).forEach((f) => userFollowedArtistIds.add(f.artist_id));
    }

    // 3. Score and partition based on Discovery Mode
    const results: DnaRecommendationSong[] = [];

    allSongs.forEach((song) => {
      const isLiked = userLikedIds.has(song.id);
      const isFollowedArtist = song.artist_id && userFollowedArtistIds.has(song.artist_id);

      if (mode === "familiar") {
        // Familiar Favorites: High affinity (favorite artists, liked tracks, core genres)
        if (isLiked || isFollowedArtist) {
          results.push({
            ...song,
            dnaReason: isFollowedArtist
              ? `From followed artist • ${song.artist}`
              : `Matched to your liked repertoire`,
            dnaAffinity: 95,
            matchType: "familiar_artist",
          });
        } else {
          results.push({
            ...song,
            dnaReason: `Aligned with your primary vibe (${song.genre || "Pop"})`,
            dnaAffinity: 82,
            matchType: "top_genre",
          });
        }
      } else if (mode === "balanced") {
        // Balanced Discovery: Mix of familiar adjacent + new artists in favorite styles
        if (!isLiked) {
          results.push({
            ...song,
            dnaReason: isFollowedArtist
              ? `Fresh release from ${song.artist}`
              : `Fresh discovery in ${song.genre || "your top genre"}`,
            dnaAffinity: 88,
            matchType: "discovery_pick",
          });
        } else {
          results.push({
            ...song,
            dnaReason: `Harmonic anchor from your core library`,
            dnaAffinity: 91,
            matchType: "familiar_artist",
          });
        }
      } else {
        // Adventurous: Expand horizons into genres and artists outside comfort zone
        results.push({
          ...song,
          dnaReason: `Acoustic frontier expansion in ${song.genre || "New Sound"}`,
          dnaAffinity: 75,
          matchType: "trending_cross",
        });
      }
    });

    // Shuffle slightly while respecting mode sorting
    return results.slice(0, limit);
  } catch (error) {
    console.error("[MusicDNA] getDnaRecommendations error:", error);
    return [];
  }
}

// ============================================================================
// DNA Playlist Generator
// ============================================================================

export async function generateDnaPlaylist({
  userId,
  mood,
  genre,
  language,
  trackCount = 15,
  durationMinutes,
  discoveryBlend = "balanced",
}: {
  userId?: string | null;
  mood?: string;
  genre?: string;
  language?: string;
  trackCount?: number;
  durationMinutes?: number;
  discoveryBlend?: "familiar" | "balanced" | "adventurous";
}): Promise<DnaPlaylistTrack[]> {
  try {
    const effectiveTrackCount = durationMinutes
      ? Math.max(4, Math.round(durationMinutes / 3.5))
      : trackCount;
    let query = supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null);

    if (mood && mood !== "All") {
      query = query.ilike("mood", `%${mood}%`);
    }

    if (genre && genre !== "All") {
      query = query.ilike("genre", `%${genre}%`);
    }

    if (language && language !== "All") {
      query = query.ilike("language", `%${language}%`);
    }

    const { data: songsData } = await query
      .order("plays", { ascending: false })
      .limit(80);

    if (!songsData || songsData.length === 0) {
      return [];
    }

    const allSongs = songsData.map(normalizeSong);

    // Identify user's liked and followed artist songs
    const userLikedIds = new Set<string>();
    const userFollowedArtistIds = new Set<string>();

    if (userId) {
      const [likes, follows] = await Promise.all([
        supabaseAdmin.from("likes").select("song_id").eq("user_id", userId),
        supabaseAdmin.from("artist_follows").select("artist_id").eq("user_id", userId),
      ]);
      (likes.data || []).forEach((l) => userLikedIds.add(l.song_id));
      (follows.data || []).forEach((f) => userFollowedArtistIds.add(f.artist_id));
    }

    // Partition into Familiar vs Discovery pools
    const familiarPool: Song[] = [];
    const discoveryPool: Song[] = [];

    allSongs.forEach((song) => {
      const isFamiliar =
        userLikedIds.has(song.id) ||
        (song.artist_id && userFollowedArtistIds.has(song.artist_id));

      if (isFamiliar) {
        familiarPool.push(song);
      } else {
        discoveryPool.push(song);
      }
    });

    // Ratio calculation
    let familiarRatio = 0.5;
    if (discoveryBlend === "familiar") familiarRatio = 0.8;
    if (discoveryBlend === "adventurous") familiarRatio = 0.2;

    const targetFamiliar = Math.round(effectiveTrackCount * familiarRatio);
    const targetDiscovery = effectiveTrackCount - targetFamiliar;

    const selectedTracks: DnaPlaylistTrack[] = [];
    const chosenIds = new Set<string>();

    // Helper to add
    const addTrack = (s: Song, isFam: boolean, exp: string) => {
      if (!chosenIds.has(s.id) && selectedTracks.length < effectiveTrackCount) {
        chosenIds.add(s.id);
        selectedTracks.push({
          id: s.id,
          title: s.title,
          artist: s.artist,
          duration: s.duration,
          coverUrl: s.cover_url,
          audioUrl: s.audio_url,
          genre: s.genre,
          language: (s as unknown as Record<string, unknown>).language as string | undefined,
          isFamiliar: isFam,
          explanation: exp,
        });
      }
    };

    // 1. Take familiar
    familiarPool.slice(0, targetFamiliar).forEach((s) => {
      addTrack(s, true, "Core favorite matching your personal taste");
    });

    // 2. Take discovery
    discoveryPool.slice(0, targetDiscovery).forEach((s) => {
      addTrack(s, false, `Curated discovery in ${s.genre || "your soundscape"}`);
    });

    // 3. Backfill if needed
    allSongs.forEach((s) => {
      if (selectedTracks.length < effectiveTrackCount) {
        addTrack(s, false, "Curated blend to complete your DNA duration");
      }
    });

    return selectedTracks;
  } catch (error) {
    console.error("[MusicDNA] generateDnaPlaylist error:", error);
    return [];
  }
}

// ============================================================================
// Save DNA Playlist to User Library
// ============================================================================

export async function saveDnaPlaylist({
  title,
  description,
  songIds,
}: {
  title: string;
  description?: string;
  songIds: string[];
}): Promise<{ success: boolean; playlistId?: string; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Please sign in to save this playlist to your library." };
    }

    if (!songIds || songIds.length === 0) {
      return { success: false, error: "Cannot create an empty playlist." };
    }

    // 1. Create playlist
    const createRes = await createUserPlaylist(userId, {
      title: title.trim(),
      description:
        description?.trim() ||
        "Generated by TuneX Music DNA — Personal Taste Map • Powered by WorldX Team",
      visibility: "public",
    });

    if (!createRes.success || !createRes.playlist) {
      return { success: false, error: createRes.error || "Failed to create playlist record." };
    }

    const newPlaylistId = createRes.playlist.id;

    // 2. Batch add songs
    const addRes = await batchAddSongsToPlaylist(newPlaylistId, userId, songIds);
    if (!addRes.success) {
      return { success: false, error: addRes.error || "Failed to link songs to playlist." };
    }

    // Revalidate library and playlists
    revalidatePath("/library");
    revalidatePath("/playlists");
    revalidatePath("/music-dna");

    return { success: true, playlistId: newPlaylistId };
  } catch (error: unknown) {
    console.error("[MusicDNA] saveDnaPlaylist error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to save playlist",
    };
  }
}

// ============================================================================
// Onboarding Starter Data (for new users with 0 history)
// ============================================================================

export async function getOnboardingStarterData(): Promise<{
  starterSongs: Song[];
  starterArtists: DnaArtist[];
}> {
  try {
    const [songsRes, artistsRes] = await Promise.all([
      supabaseAdmin
        .from("songs")
        .select("*")
        .eq("published", true)
        .is("deleted_at", null)
        .order("plays", { ascending: false })
        .limit(8),

      supabaseAdmin
        .from("artists")
        .select("id, name, genres, photo_url, followers")
        .eq("is_active", true)
        .eq("visibility", "public")
        .is("deleted_at", null)
        .order("followers", { ascending: false })
        .limit(6),
    ]);

    const starterSongs = (songsRes.data || []).map(normalizeSong);
    const starterArtists: DnaArtist[] = (artistsRes.data || []).map((a) => ({
      id: a.id,
      name: a.name,
      photoUrl: a.photo_url || undefined,
      genres: Array.isArray(a.genres) ? a.genres : [],
      followers: a.followers || 0,
      affinityScore: 90,
      isFollowed: false,
      songCount: 1,
    }));

    return { starterSongs, starterArtists };
  } catch (err) {
    console.error("[MusicDNA] getOnboardingStarterData error:", err);
    return { starterSongs: [], starterArtists: [] };
  }
}
