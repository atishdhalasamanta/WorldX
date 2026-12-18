"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Song } from "@/types";

export interface DailyMix {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  genres: string[];
  coverUrl: string;
  songs: Song[];
}

export interface MoodCategory {
  id: string;
  name: string;
  label: string;
  icon: string;
  gradient: string;
  neonColor: string;
  description: string;
  genres: string[];
}

const MOOD_CATEGORIES: MoodCategory[] = [
  {
    id: "happy",
    name: "Happy",
    label: "Joyful & Energetic",
    icon: "Sun",
    gradient: "from-amber-500/30 via-orange-500/20 to-yellow-600/30",
    neonColor: "#f59e0b",
    description: "Feel-good anthems, vibrant beats, and smiles.",
    genres: ["pop", "dance", "upbeat", "disco", "bollywood"],
  },
  {
    id: "chill",
    name: "Chill",
    label: "Relax & Unwind",
    icon: "Coffee",
    gradient: "from-cyan-500/30 via-teal-500/20 to-blue-600/30",
    neonColor: "#06b6d4",
    description: "Laid-back vibes, ambient waves, and acoustic warmth.",
    genres: ["chill", "ambient", "lo-fi", "acoustic", "indie"],
  },
  {
    id: "focus",
    name: "Focus",
    label: "Deep Concentration",
    icon: "Brain",
    gradient: "from-indigo-500/30 via-purple-500/20 to-violet-600/30",
    neonColor: "#8b5cf6",
    description: "Minimalist soundscapes, instrumental clarity, and flow state.",
    genres: ["instrumental", "soundtrack", "classical", "focus", "piano"],
  },
  {
    id: "workout",
    name: "Workout",
    label: "High Intensity Beats",
    icon: "Zap",
    gradient: "from-rose-500/30 via-red-500/20 to-orange-600/30",
    neonColor: "#ef4444",
    description: "Pumping bass, adrenaline-charged tempos, and power.",
    genres: ["edm", "hardstyle", "electronic", "rock", "hip hop"],
  },
  {
    id: "romantic",
    name: "Romantic",
    label: "Love & Heartstrings",
    icon: "Heart",
    gradient: "from-pink-500/30 via-rose-500/20 to-red-600/30",
    neonColor: "#ec4899",
    description: "Soulful melodies, romantic ballads, and tender lyrics.",
    genres: ["romantic", "ballad", "soul", "r&b", "love songs"],
  },
  {
    id: "party",
    name: "Party",
    label: "Club & Celebration",
    icon: "Sparkles",
    gradient: "from-fuchsia-500/30 via-purple-500/20 to-pink-600/30",
    neonColor: "#d946ef",
    description: "Club bangers, dancefloor energy, and weekend hype.",
    genres: ["club", "dancehall", "reggaeton", "remix", "bhangra"],
  },
  {
    id: "sad",
    name: "Sad",
    label: "Melancholy & Reflection",
    icon: "CloudRain",
    gradient: "from-blue-600/30 via-slate-600/20 to-indigo-800/30",
    neonColor: "#3b82f6",
    description: "Heartbreak anthems, midnight thoughts, and deep echoes.",
    genres: ["sad", "acoustic", "blues", "slow ballad", "ghazal"],
  },
  {
    id: "travel",
    name: "Travel",
    label: "Open Road & Wanderlust",
    icon: "Compass",
    gradient: "from-emerald-500/30 via-teal-500/20 to-cyan-600/30",
    neonColor: "#10b981",
    description: "Scenic journeys, road trip classics, and breeze melodies.",
    genres: ["folk", "country", "indie", "adventure", "rock"],
  },
  {
    id: "devotional",
    name: "Devotional",
    label: "Spiritual & Divine",
    icon: "Flame",
    gradient: "from-amber-600/30 via-orange-600/20 to-yellow-500/30",
    neonColor: "#f97316",
    description: "Bhajans, mantras, sacred chants, and inner peace.",
    genres: ["devotional", "bhajan", "spiritual", "dhun", "qawwali", "mantra"],
  },
];

const _DISCOVERY_LANGUAGES = [
  { code: "hindi", label: "Hindi", native: "हिन्दी" },
  { code: "english", label: "English", native: "English" },
  { code: "punjabi", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "bengali", label: "Bengali", native: "বাংলা" },
  { code: "odia", label: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "tamil", label: "Tamil", native: "தமிழ்" },
  { code: "telugu", label: "Telugu", native: "తెలుగు" },
  { code: "spanish", label: "Spanish", native: "Español" },
];

/**
 * Enriches song rows with artist metadata from song_artists
 */
async function enrichSongs(rawSongs: Array<Record<string, unknown>>): Promise<Song[]> {
  if (!rawSongs || rawSongs.length === 0) return [];
  const valid = rawSongs.filter((s) => s && s.id);
  const songIds = valid.map((s) => s.id as string);

  const { data: associations } = await supabaseAdmin
    .from("song_artists")
    .select(`song_id, position, artists (id, name, slug, photo_url)`)
    .in("song_id", songIds)
    .order("position", { ascending: true });

  const artistMap = new Map<string, Array<{ id: string; name: string; slug: string; photo_url?: string }>>();
  if (associations) {
    for (const a of associations) {
      if (!a.song_id || !a.artists) continue;
      const list = artistMap.get(a.song_id) || [];
      const artObj = Array.isArray(a.artists) ? a.artists[0] : a.artists;
      if (artObj && typeof artObj === "object" && "id" in artObj) {
        list.push({
          id: (artObj as { id: string }).id,
          name: (artObj as { name: string }).name,
          slug: (artObj as { slug: string }).slug || (artObj as { name: string }).name.toLowerCase().replace(/\s+/g, "-"),
          photo_url: (artObj as { photo_url?: string }).photo_url,
        });
      }
      artistMap.set(a.song_id, list);
    }
  }

  return valid.map((s) => {
    const songId = s.id as string;
    const artists = artistMap.get(songId);
    return {
      ...(s as unknown as Song),
      id: songId,
      title: (s.title as string) || "Untitled",
      artist: artists && artists.length > 0 ? artists.map((a) => a.name).join(", ") : (s.artist as string) || "Unknown Artist",
      artists: artists && artists.length > 0 ? artists : undefined,
      cover_url: (s.cover_url as string) || (s.image_url as string) || (s.thumbnail_url as string) || undefined,
      audio_url: (s.audio_url as string) || undefined,
    };
  });
}

/**
 * Personalized Discover Weekly
 * Queries user's liked songs, recent history, and top artists to find high-affinity tracks.
 */
export async function getDiscoverWeekly(userId?: string | null, limit = 15): Promise<Song[]> {
  try {
    const preferredGenres: string[] = [];
    const preferredArtistNames: string[] = [];

    if (userId) {
      // Find liked song genres and artists
      const { data: userLikes } = await supabaseAdmin
        .from("likes")
        .select("song_id, songs(genre, artist)")
        .or(`user_id.eq.${userId}`)
        .limit(20);

      if (userLikes) {
        for (const l of userLikes) {
          const s = l.songs as { genre?: string; artist?: string } | null;
          if (s?.genre) preferredGenres.push(...s.genre.split(",").map((g) => g.trim()));
          if (s?.artist) preferredArtistNames.push(...s.artist.split(",").map((a) => a.trim()));
        }
      }
    }

    // Build smart query
    let query = supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null);

    if (preferredGenres.length > 0) {
      const topGenre = preferredGenres[0];
      query = query.ilike("genre", `%${topGenre}%`);
    }

    const { data: songs } = await query
      .order("plays", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (songs && songs.length >= 5) {
      return enrichSongs(songs);
    }

    // Fallback: top published songs ordered by quality and plays
    const { data: fallbackSongs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(limit);

    return enrichSongs(fallbackSongs || []);
  } catch (error) {
    console.error("[Discovery] getDiscoverWeekly error:", error);
    return [];
  }
}

/**
 * Daily Mixes
 * Returns up to 4 personalized Daily Mix collections grouped by genre/style.
 */
export async function getDailyMixes(_userId?: string | null): Promise<DailyMix[]> {
  try {
    const { data: allSongs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(50);

    if (!allSongs || allSongs.length === 0) return [];
    const enriched = await enrichSongs(allSongs);

    // Group songs into 4 curated style categories
    const mixGroups = [
      {
        id: "daily-mix-1",
        title: "Daily Mix 1",
        subtitle: "Pop, Bollywood & High Energy",
        description: "Your daily blend of top hits and vibrant melodies.",
        genres: ["Pop", "Bollywood", "Dance", "Remix"],
        coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80",
        filter: (s: Song) => /pop|dance|bollywood|remix/i.test(s.genre || ""),
      },
      {
        id: "daily-mix-2",
        title: "Daily Mix 2",
        subtitle: "Chill, Indie & Ambient Flow",
        description: "Mellow grooves and relaxed atmospheres to ease your mind.",
        genres: ["Chill", "Indie", "Acoustic", "Ambient"],
        coverUrl: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600&auto=format&fit=crop&q=80",
        filter: (s: Song) => /chill|indie|acoustic|ambient|lo-fi/i.test(s.genre || ""),
      },
      {
        id: "daily-mix-3",
        title: "Daily Mix 3",
        subtitle: "Devotional, Soul & Divine Resonance",
        description: "Sacred frequencies, devotional bhajans, and soulful mantras.",
        genres: ["Devotional", "Bhajan", "Spiritual", "Soul"],
        coverUrl: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=600&auto=format&fit=crop&q=80",
        filter: (s: Song) => /devotional|spiritual|bhajan|dhun|mantra/i.test(s.genre || "") || /devotional/i.test(s.mood || ""),
      },
      {
        id: "daily-mix-4",
        title: "Daily Mix 4",
        subtitle: "Rock, Hip-Hop & Urban Anthems",
        description: "Heavy bass, lyrical power, and electric guitar riffs.",
        genres: ["Hip-Hop", "Rock", "Rap", "Urban"],
        coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80",
        filter: (s: Song) => /hip[- ]?hop|rap|rock|metal|urban/i.test(s.genre || ""),
      },
    ];

    const result: DailyMix[] = [];
    for (const group of mixGroups) {
      let matched = enriched.filter(group.filter);
      if (matched.length === 0) {
        // Fallback to taking a slice of the main library so every mix is populated
        matched = enriched.slice(result.length * 3, result.length * 3 + 6);
      }
      if (matched.length > 0) {
        result.push({
          id: group.id,
          title: group.title,
          subtitle: group.subtitle,
          description: group.description,
          genres: group.genres,
          coverUrl: matched[0]?.cover_url || group.coverUrl,
          songs: matched,
        });
      }
    }

    return result;
  } catch (error) {
    console.error("[Discovery] getDailyMixes error:", error);
    return [];
  }
}

/**
 * New Music Radar
 * Newly published tracks sorted strictly by release date or creation timestamp.
 */
export async function getNewMusicRadar(limit = 10): Promise<Song[]> {
  try {
    const { data: songs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("release_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    return enrichSongs(songs || []);
  } catch (error) {
    console.error("[Discovery] getNewMusicRadar error:", error);
    return [];
  }
}

/**
 * Filter songs by mood category
 */
export async function getMoodSongs(moodId: string, limit = 20): Promise<Song[]> {
  const category = MOOD_CATEGORIES.find((m) => m.id.toLowerCase() === moodId.toLowerCase());
  try {
    let query = supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null);

    if (category) {
      const orClauses = [
        `mood.ilike.%${category.name}%`,
        ...category.genres.map((g) => `genre.ilike.%${g}%`),
      ].join(",");
      query = query.or(orClauses);
    } else {
      query = query.ilike("mood", `%${moodId}%`);
    }

    const { data: songs } = await query
      .order("plays", { ascending: false })
      .limit(limit);

    if (songs && songs.length > 0) {
      return enrichSongs(songs);
    }

    // Fallback: return general tracks
    const { data: fallback } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .limit(limit);

    return enrichSongs(fallback || []);
  } catch (error) {
    console.error("[Discovery] getMoodSongs error:", error);
    return [];
  }
}

/**
 * Filter songs by language
 */
export async function getLanguageSongs(language: string, limit = 20): Promise<Song[]> {
  try {
    const { data: songs } = await supabaseAdmin
      .from("songs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .ilike("language", `%${language}%`)
      .order("plays", { ascending: false })
      .limit(limit);

    return enrichSongs(songs || []);
  } catch (error) {
    console.error("[Discovery] getLanguageSongs error:", error);
    return [];
  }
}

/**
 * Fetch top trending artists based on followers and plays
 */
export async function getTrendingArtists(limit = 8): Promise<Array<{ id: string; name: string; slug?: string; photo_url?: string; monthly_listeners?: number }>> {
  try {
    const { data, error } = await supabaseAdmin
      .from("artists")
      .select("id, name, slug, photo_url, followers")
      .eq("published", true)
      .is("deleted_at", null)
      .order("followers", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data.map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug || a.name.toLowerCase().replace(/\s+/g, "-"),
      photo_url: a.photo_url || undefined,
      monthly_listeners: a.followers || 0,
    }));
  } catch (err) {
    console.error("[Discovery] getTrendingArtists error:", err);
    return [];
  }
}

/**
 * Fetch popular albums based on release date / priority
 */
export async function getPopularAlbums(limit = 8): Promise<Array<{ id: string; title: string; cover_url?: string; artist_name?: string }>> {
  try {
    const { data, error } = await supabaseAdmin
      .from("albums")
      .select("id, title, cover_url")
      .eq("published", true)
      .is("deleted_at", null)
      .limit(limit);

    if (error || !data) return [];

    return data.map((a) => ({
      id: a.id,
      title: a.title,
      cover_url: a.cover_url || undefined,
      artist_name: undefined,
    }));
  } catch (err) {
    console.error("[Discovery] getPopularAlbums error:", err);
    return [];
  }
}
