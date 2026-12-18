"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Song } from "@/types";
import type {
  ArchitectConfig,
  ArchitectGenerationResult,
  ArchitectMetadataResponse,
  ArchitectSongMatch,
  MoodMetadata,
  SaveArchitectPlaylistPayload,
} from "@/types/playlist-architect";

// ============================================================================
// Curated Mood Definitions & Semantic Matching Keywords
// ============================================================================

const MOOD_METADATA: MoodMetadata[] = [
  {
    id: "Romantic",
    name: "Romantic",
    tagline: "Heartfelt melodies, sweet acoustics & love frequencies",
    neonColor: "from-rose-500 to-pink-600",
    gradient: "linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)",
    keywords: [
      "romantic",
      "ballad",
      "love",
      "soulful",
      "dil",
      "ishq",
      "pyaar",
      "prem",
      "heart",
      "romance",
      "acoustic",
    ],
  },
  {
    id: "Chill",
    name: "Chill",
    tagline: "Atmospheric, soothing waves & effortless low-tempo flow",
    neonColor: "from-cyan-400 to-blue-500",
    gradient: "linear-gradient(135deg, #22d3ee 0%, #3b82f6 100%)",
    keywords: [
      "chill",
      "ambient",
      "relax",
      "peace",
      "calm",
      "lo-fi",
      "acoustic",
      "soft",
      "slow",
      "serene",
    ],
  },
  {
    id: "Happy",
    name: "Happy",
    tagline: "Uplifting rhythms, bright harmonies & instant dopamine",
    neonColor: "from-amber-400 to-yellow-500",
    gradient: "linear-gradient(135deg, #f59e0b 0%, #eab308 100%)",
    keywords: [
      "happy",
      "joy",
      "cheerful",
      "smile",
      "uplifting",
      "pop",
      "upbeat",
      "bright",
      "fun",
      "celebration",
    ],
  },
  {
    id: "Focus",
    name: "Focus",
    tagline: "Deep concentration, cinematic themes & rhythmic drive",
    neonColor: "from-indigo-400 to-violet-600",
    gradient: "linear-gradient(135deg, #818cf8 0%, #7c3aed 100%)",
    keywords: [
      "focus",
      "soundtrack",
      "theme",
      "orchestral",
      "study",
      "instrumental",
      "minimal",
      "cinematic",
      "piano",
    ],
  },
  {
    id: "Workout",
    name: "Workout",
    tagline: "High-octane bass, adrenaline pumps & relentless power",
    neonColor: "from-emerald-400 to-teal-500",
    gradient: "linear-gradient(135deg, #34d399 0%, #0d9488 100%)",
    keywords: [
      "workout",
      "action",
      "edm",
      "rock",
      "dance",
      "electronic",
      "fast",
      "gym",
      "fitness",
      "bass",
      "pump",
      "remix",
    ],
  },
  {
    id: "Party",
    name: "Party",
    tagline: "Festival anthems, club bangers & dancefloor heat",
    neonColor: "from-fuchsia-500 to-rose-500",
    gradient: "linear-gradient(135deg, #d946ef 0%, #f43f5e 100%)",
    keywords: [
      "party",
      "club",
      "dancehall",
      "remix",
      "bhangra",
      "disco",
      "celebration",
      "nightlife",
      "bass",
      "drop",
    ],
  },
  {
    id: "Sad",
    name: "Sad",
    tagline: "Melancholic poetry, emotional depths & reflective soul",
    neonColor: "from-sky-400 to-slate-500",
    gradient: "linear-gradient(135deg, #38bdf8 0%, #64748b 100%)",
    keywords: [
      "sad",
      "acoustic",
      "melancholy",
      "ghazal",
      "heartbreak",
      "emotional",
      "tears",
      "dard",
      "judaai",
      "alone",
    ],
  },
  {
    id: "Travel",
    name: "Travel",
    tagline: "Open highway breezes, scenic indie & nomadic vibrations",
    neonColor: "from-teal-400 to-cyan-500",
    gradient: "linear-gradient(135deg, #2dd4bf 0%, #06b6d4 100%)",
    keywords: [
      "travel",
      "road trip",
      "journey",
      "indie",
      "folk",
      "highway",
      "wanderlust",
      "drive",
      "scenic",
    ],
  },
  {
    id: "Devotional",
    name: "Devotional",
    tagline: "Spiritual connection, sacred mantras & transcendent peace",
    neonColor: "from-amber-500 to-orange-600",
    gradient: "linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)",
    keywords: [
      "devotional",
      "bhajan",
      "spiritual",
      "dhun",
      "chant",
      "aarti",
      "stuti",
      "mantra",
      "shiva",
      "krishna",
      "shakti",
    ],
  },
];

const STANDARD_LANGUAGES = [
  "Hindi",
  "English",
  "Punjabi",
  "Bengali",
  "Odia",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Gujarati",
  "Spanish",
  "French",
  "Korean",
  "Japanese",
];

/**
 * Resolve Clerk user ID ('user_xxx') to Supabase profile UUID
 */
async function resolveProfileId(userId: string): Promise<string> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (isUuid) return userId;

  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    return data?.id || userId;
  } catch {
    return userId;
  }
}

/**
 * Enriches raw song rows with artist relations from `song_artists`
 */
async function enrichSongArtists(rawSongs: Array<Record<string, unknown>>): Promise<Song[]> {
  if (!rawSongs || !rawSongs.length) return [];

  const songIds = rawSongs.map((s) => s.id);
  const { data: associations } = await supabaseAdmin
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
        const existing = artistsBySong.get(songId)!;
        if (!existing.some((art) => art.id === rawArtist.id)) {
          existing.push({
            id: rawArtist.id,
            name: rawArtist.name,
            slug: rawArtist.slug || rawArtist.id,
            photo_url: rawArtist.photo_url || undefined,
          });
        }
      }
    }
  }

  return rawSongs.map((song) => {
    const canonicalId = String(song.id).trim();
    const artists = artistsBySong.get(canonicalId) || [];
    const formattedArtist =
      artists.length > 0
        ? artists.map((art) => art.name).join(", ")
        : (song.artist as string) || "Unknown Artist";

    return {
      ...song,
      id: canonicalId,
      artist: formattedArtist,
      artists,
      artist_ids: artists.map((a) => a.id),
      duration: Number(song.duration) || 0,
    } as unknown as Song;
  });
}

// ============================================================================
// Public Action: Fetch Architect Configuration Options
// ============================================================================

export async function getArchitectMetadata(): Promise<ArchitectMetadataResponse> {
  try {
    const { userId } = await auth();

    // 1. Fetch available genres
    const [{ data: dbGenres }, { data: dbArtists }, { data: songLanguages }] =
      await Promise.all([
        supabaseAdmin
          .from("genres")
          .select("id, name")
          .eq("status", "active")
          .order("priority", { ascending: true }),

        supabaseAdmin
          .from("artists")
          .select("id, name, slug, photo_url, genres, followers")
          .eq("published", true)
          .eq("is_active", true)
          .is("deleted_at", null)
          .order("followers", { ascending: false })
          .limit(30),

        supabaseAdmin
          .from("songs")
          .select("language")
          .eq("published", true)
          .is("deleted_at", null)
          .not("language", "is", null),
      ]);

    // Build unique languages list (combining DB languages + standard defaults)
    const dbLangSet = new Set<string>();
    (songLanguages || []).forEach((row) => {
      if (row.language && row.language.trim()) {
        dbLangSet.add(row.language.trim());
      }
    });

    // Merge in standard languages ensuring top items are Hindi, English, Punjabi, Bengali, Odia
    const combinedLanguages = Array.from(
      new Set([
        "Hindi",
        "English",
        "Punjabi",
        "Bengali",
        "Odia",
        ...Array.from(dbLangSet),
        ...STANDARD_LANGUAGES,
      ])
    );

    // Fallback genres if table is light
    const genres =
      dbGenres && dbGenres.length > 0
        ? dbGenres
        : [
            { id: "action-pop", name: "Action Pop" },
            { id: "bollywood-pop", name: "Bollywood Pop" },
            { id: "devotional", name: "Devotional" },
            { id: "romantic-ballad", name: "Romantic Ballad" },
            { id: "dance-remix", name: "Remix & Dance" },
            { id: "soundtrack", name: "Soundtrack" },
            { id: "indie-folk", name: "Indie & Folk" },
            { id: "punjabi-pop", name: "Punjabi Pop" },
          ];

    // User personal stats
    let userStats: { likedCount: number; recentlyPlayedCount: number } | undefined;

    if (userId) {
      try {
        const [likesCount, historyCount] = await Promise.all([
          supabaseAdmin
            .from("likes")
            .select("song_id", { count: "exact", head: true })
            .eq("user_id", userId),
          supabaseAdmin
            .from("recently_played")
            .select("song_id", { count: "exact", head: true })
            .eq("user_id", userId),
        ]);

        userStats = {
          likedCount: likesCount.count || 0,
          recentlyPlayedCount: historyCount.count || 0,
        };
      } catch (e) {
        console.warn("[Architect] User stats check error:", e);
      }
    }

    return {
      moods: MOOD_METADATA,
      languages: combinedLanguages,
      genres,
      artists: (dbArtists || []).map((art) => ({
        id: art.id,
        name: art.name,
        slug: art.slug || art.id,
        photo_url: art.photo_url || null,
        genres: art.genres || [],
        followers: art.followers || 0,
      })),
      userStats,
    };
  } catch (err) {
    console.error("[Architect] getArchitectMetadata failed:", err);
    return {
      moods: MOOD_METADATA,
      languages: STANDARD_LANGUAGES,
      genres: [
        { id: "action-pop", name: "Action Pop" },
        { id: "bollywood-pop", name: "Bollywood Pop" },
        { id: "devotional", name: "Devotional" },
        { id: "romantic-ballad", name: "Romantic Ballad" },
      ],
      artists: [],
    };
  }
}

// ============================================================================
// Public Action: Generate Smart Playlist from Real Catalogue Songs
// ============================================================================

export async function generateArchitectPlaylist(
  config: ArchitectConfig
): Promise<ArchitectGenerationResult> {
  const { userId } = await auth();

  // 1. Fetch user's liked and recently played songs if signed in
  const likedSongIds = new Set<string>();
  const recentlyPlayedSongIds = new Set<string>();

  if (userId) {
    try {
      const [likesRes, favRes, recentRes, historyRes] = await Promise.all([
        supabaseAdmin.from("likes").select("song_id").eq("user_id", userId),
        supabaseAdmin.from("favorites").select("song_id").eq("user_id", userId),
        supabaseAdmin
          .from("recently_played")
          .select("song_id")
          .eq("user_id", userId)
          .limit(50),
        supabaseAdmin
          .from("history")
          .select("song_id")
          .eq("user_id", userId)
          .limit(50),
      ]);

      (likesRes.data || []).forEach((r) => r.song_id && likedSongIds.add(String(r.song_id)));
      (favRes.data || []).forEach((r) => r.song_id && likedSongIds.add(String(r.song_id)));
      (recentRes.data || []).forEach(
        (r) => r.song_id && recentlyPlayedSongIds.add(String(r.song_id))
      );
      (historyRes.data || []).forEach(
        (r) => r.song_id && recentlyPlayedSongIds.add(String(r.song_id))
      );
    } catch (e) {
      console.warn("[Architect] Failed fetching user affinity IDs:", e);
    }
  }

  // 2. Fetch all published, active, playable songs from the real catalogue
  const { data: rawSongs, error: songFetchErr } = await supabaseAdmin
    .from("songs")
    .select("*")
    .eq("published", true)
    .is("deleted_at", null)
    .not("audio_url", "is", null);

  if (songFetchErr || !rawSongs || rawSongs.length === 0) {
    return {
      tracks: [],
      totalDurationSeconds: 0,
      targetDurationSeconds: config.targetDurationMinutes * 60,
      durationDifferenceSeconds: config.targetDurationMinutes * 60,
      percentageMet: 0,
      matchingSongsInCatalogue: 0,
      totalCataloguePlayableSongs: 0,
      catalogueNotice:
        "No playable songs were found in the current catalogue. Please verify catalogue uploads.",
      suggestedTitle: "TuneX Smart Playlist",
      suggestedDescription: "Empty catalogue playlist",
      generatedAt: new Date().toISOString(),
    };
  }

  const enrichedSongs = await enrichSongArtists(rawSongs);
  const totalCataloguePlayableSongs = enrichedSongs.length;

  // 3. Multi-Factor Scoring & Explanations
  const scoredCandidates: Array<{
    song: Song;
    score: number;
    explanation: string;
    tags: string[];
    isLiked: boolean;
    isRecentlyPlayed: boolean;
  }> = [];

  const selectedMoodMeta =
    config.mood !== "all"
      ? MOOD_METADATA.find((m) => m.id.toLowerCase() === config.mood.toLowerCase())
      : null;

  for (const song of enrichedSongs) {
    const songId = String(song.id);
    const isLiked = likedSongIds.has(songId);
    const isRecentlyPlayed = recentlyPlayedSongIds.has(songId);

    // Filter checks:
    // Exclude liked songs if user enabled discovery mode
    if (config.excludeLiked && isLiked) {
      continue;
    }
    // Exclude recently played if user checked avoid recently played
    if (config.excludeRecentlyPlayed && isRecentlyPlayed) {
      continue;
    }

    let score = 20; // Base score
    const explanationParts: string[] = [];
    const tags: string[] = [];

    // --- Preferred Artist Match (+50 pts) ---
    let artistMatched = false;
    let matchedArtistName = "";

    if (config.artistIds && config.artistIds.length > 0) {
      const selectedArtistSet = new Set(config.artistIds.map((id) => String(id)));
      if (song.artists && song.artists.length > 0) {
        for (const art of song.artists) {
          if (selectedArtistSet.has(String(art.id))) {
            artistMatched = true;
            matchedArtistName = art.name;
            break;
          }
        }
      }
      if (!artistMatched && song.artist_id && selectedArtistSet.has(String(song.artist_id))) {
        artistMatched = true;
        matchedArtistName = song.artist || "Selected Artist";
      }

      if (artistMatched) {
        score += 50;
        explanationParts.push(`Features preferred artist ${matchedArtistName}`);
        tags.push(`Artist: ${matchedArtistName}`);
      }
    }

    // --- Language Match (+35 pts) ---
    const songLang = (song.language || "").trim().toLowerCase();
    const configLang = config.language.trim().toLowerCase();

    if (configLang !== "all") {
      if (songLang === configLang) {
        score += 35;
        explanationParts.push(`${song.language} Language`);
        tags.push(song.language || config.language);
      } else {
        // If language doesn't match selected specific language, apply penalty
        score -= 40;
      }
    } else {
      score += 10;
      if (song.language) {
        tags.push(song.language);
      }
    }

    // --- Mood Match (+35 pts) ---
    if (selectedMoodMeta) {
      const songMood = (song.mood || "").trim().toLowerCase();
      const moodId = selectedMoodMeta.id.toLowerCase();
      let matchedMoodSemantic = false;

      if (songMood === moodId) {
        score += 40;
        matchedMoodSemantic = true;
      } else {
        // Check keywords against genre, title, album, description
        const desc = (song as unknown as { description?: string }).description || "";
        const textToSearch = `${song.title} ${song.genre || ""} ${song.album || ""} ${desc}`.toLowerCase();
        for (const kw of selectedMoodMeta.keywords) {
          if (textToSearch.includes(kw)) {
            matchedMoodSemantic = true;
            score += 25;
            break;
          }
        }
      }

      if (matchedMoodSemantic) {
        explanationParts.push(`${selectedMoodMeta.name} Vibe`);
        tags.push(selectedMoodMeta.name);
      }
    } else {
      score += 10;
    }

    // --- Genre Match (+25 pts) ---
    const configGenre = config.genre.trim().toLowerCase();
    if (configGenre !== "all") {
      const songGenre = (song.genre || "").trim().toLowerCase();
      if (songGenre.includes(configGenre)) {
        score += 30;
        explanationParts.push(`${song.genre || config.genre} Genre`);
        tags.push(config.genre);
      } else {
        score -= 15;
      }
    } else if (song.genre) {
      // First genre as tag
      const firstGenre = song.genre.split(",")[0].trim();
      if (firstGenre) tags.push(firstGenre);
    }

    // --- Liked Track Boost (+20 pts) ---
    if (isLiked && config.includeLiked) {
      score += 20;
      explanationParts.push("In Your Liked Tracks");
      tags.push("Liked");
    }

    // --- Popularity & Plays Bonus (0-10 pts) ---
    if (song.plays && song.plays > 0) {
      score += Math.min(10, Math.floor(Math.log10(song.plays + 1) * 3));
    }

    // --- Energy / Tempo curve bonus ---
    if (config.tempoCurve === "high_energy") {
      const highEnergyTerms = ["workout", "action", "rock", "dance", "edm", "remix", "party"];
      const text = `${song.genre || ""} ${song.mood || ""}`.toLowerCase();
      if (highEnergyTerms.some((t) => text.includes(t))) {
        score += 15;
        explanationParts.push("High Energy Curve");
      }
    } else if (config.tempoCurve === "chill") {
      const chillTerms = ["chill", "acoustic", "ambient", "ballad", "slow", "serene"];
      const text = `${song.genre || ""} ${song.mood || ""}`.toLowerCase();
      if (chillTerms.some((t) => text.includes(t))) {
        score += 15;
        explanationParts.push("Chill Frequency Curve");
      }
    }

    // Compose final readable explanation
    let matchExplanation = "";
    if (explanationParts.length > 0) {
      matchExplanation = `Matches ${explanationParts.join(" • ")}`;
    } else {
      matchExplanation = `Curated from TuneX sound catalogue (${song.genre || "Featured Sound"})`;
    }

    scoredCandidates.push({
      song,
      score,
      explanation: matchExplanation,
      tags: Array.from(new Set(tags)).slice(0, 3),
      isLiked,
      isRecentlyPlayed,
    });
  }

  // Sort candidates by score descending
  scoredCandidates.sort((a, b) => b.score - a.score);

  const targetDurationSeconds = config.targetDurationMinutes * 60;
  const matchingSongsCount = scoredCandidates.length;

  // 4. Knapsack / Duration-Fitting Track Selection
  const selectedMatches: ArchitectSongMatch[] = [];
  let accumulatedDuration = 0;

  // Helper to get effective duration: if duration is 0, estimate 210s (~3.5 min)
  const getDuration = (s: Song): number => {
    return s.duration && s.duration > 0 ? s.duration : 210;
  };

  if (scoredCandidates.length > 0) {
    if (!config.allowDuplicates) {
      // Pick unique songs greedily to fit duration
      for (const item of scoredCandidates) {
        const d = getDuration(item.song);
        // If adding this song does not overshoot by too much, or if it's the very first song
        selectedMatches.push({
          song: item.song,
          matchScore: item.score,
          matchExplanation: item.explanation,
          matchTags: item.tags,
          isLiked: item.isLiked,
          isRecentlyPlayed: item.isRecentlyPlayed,
          position: selectedMatches.length,
        });
        accumulatedDuration += d;

        if (accumulatedDuration >= targetDurationSeconds) {
          break;
        }
      }
    } else {
      // Allow duplicates: repeat top-matching songs until target duration is reached
      let idx = 0;
      while (
        accumulatedDuration < targetDurationSeconds &&
        selectedMatches.length < 50 &&
        scoredCandidates.length > 0
      ) {
        const item = scoredCandidates[idx % scoredCandidates.length];
        const d = getDuration(item.song);
        selectedMatches.push({
          song: item.song,
          matchScore: item.score,
          matchExplanation: item.explanation,
          matchTags: item.tags,
          isLiked: item.isLiked,
          isRecentlyPlayed: item.isRecentlyPlayed,
          position: selectedMatches.length,
        });
        accumulatedDuration += d;
        idx++;
      }
    }
  }

  // 5. Generate catalogue notice if library tracks don't reach full requested duration
  let catalogueNotice: string | null = null;
  const percentageMet = Math.min(
    100,
    Math.round((accumulatedDuration / targetDurationSeconds) * 100)
  );

  if (accumulatedDuration < targetDurationSeconds) {
    const mins = Math.floor(accumulatedDuration / 60);
    const secs = accumulatedDuration % 60;
    catalogueNotice = `The current music library has ${selectedMatches.length} matching playable track${selectedMatches.length === 1 ? "" : "s"} (${mins}m ${secs}s total). As more tracks are published in TuneX, your smart playlists will scale to the full ${config.targetDurationMinutes}-minute target.`;
  }

  // 6. Generate Contextual Title & Description
  const moodName = config.mood !== "all" ? config.mood : "Smart Flow";
  const langName = config.language !== "all" ? config.language : "";
  const suggestedTitle = `TuneX Architect: ${langName ? `${langName} ` : ""}${moodName} • ${config.targetDurationMinutes}m`;

  const detailsList: string[] = [];
  if (config.mood !== "all") detailsList.push(`Mood: ${config.mood}`);
  if (config.language !== "all") detailsList.push(`Language: ${config.language}`);
  if (config.genre !== "all") detailsList.push(`Genre: ${config.genre}`);
  detailsList.push(`Target: ${config.targetDurationMinutes} mins`);
  detailsList.push(`${selectedMatches.length} tracks`);

  const suggestedDescription = `Engineered by TuneX Smart Playlist Architect. ${detailsList.join(" | ")}. Tuned to your audio frequency.`;

  return {
    tracks: selectedMatches,
    totalDurationSeconds: accumulatedDuration,
    targetDurationSeconds,
    durationDifferenceSeconds: Math.abs(targetDurationSeconds - accumulatedDuration),
    percentageMet,
    matchingSongsInCatalogue: matchingSongsCount,
    totalCataloguePlayableSongs,
    catalogueNotice,
    suggestedTitle,
    suggestedDescription,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Public Action: Save Architect Playlist to Authenticated User's Library
// ============================================================================

export async function saveArchitectPlaylist(
  payload: SaveArchitectPlaylistPayload
): Promise<{ success: boolean; playlistId?: string; error?: string }> {
  try {
    const { userId } = await auth();

    if (!userId) {
      return { success: false, error: "Please sign in to save this playlist to your library." };
    }

    if (!payload.title || !payload.title.trim()) {
      return { success: false, error: "Playlist title is required." };
    }

    if (!payload.songIds || payload.songIds.length === 0) {
      return { success: false, error: "Cannot save an empty playlist." };
    }

    const profileUuid = await resolveProfileId(userId);
    const targetUserId = profileUuid || userId;

    // 1. Validate all song IDs exist in the database
    const { data: validSongs, error: songValidationErr } = await supabaseAdmin
      .from("songs")
      .select("id, cover_url")
      .in("id", payload.songIds);

    if (songValidationErr || !validSongs || validSongs.length === 0) {
      return { success: false, error: "Selected songs could not be validated in the catalogue." };
    }

    const validIdSet = new Set(validSongs.map((s) => String(s.id)));
    const filteredSongIds = payload.songIds.filter((id) => validIdSet.has(String(id)));

    if (filteredSongIds.length === 0) {
      return { success: false, error: "No valid catalogue tracks to save." };
    }

    // Determine cover url: payload coverUrl, or first song's cover
    const coverUrl =
      payload.coverUrl ||
      validSongs.find((s) => s.cover_url)?.cover_url ||
      "https://res.cloudinary.com/dwmu4vsdb/image/upload/v1792650379/tunex/artists/cover/xvwf2q7lyvawostjsrqo.jpg";

    // 2. Insert new playlist
    const { data: newPlaylist, error: playlistInsertErr } = await supabaseAdmin
      .from("playlists")
      .insert({
        user_id: targetUserId,
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        cover_url: coverUrl,
        visibility: payload.visibility || "private",
      })
      .select()
      .single();

    if (playlistInsertErr || !newPlaylist) {
      console.error("[Architect] saveArchitectPlaylist insert error:", playlistInsertErr);
      return {
        success: false,
        error: playlistInsertErr?.message || "Failed to create playlist in your library.",
      };
    }

    // 3. Insert playlist_songs with sequential positions
    const playlistSongsRows = filteredSongIds.map((songId, index) => ({
      playlist_id: newPlaylist.id,
      song_id: songId,
      position: index,
    }));

    const { error: songsInsertErr } = await supabaseAdmin
      .from("playlist_songs")
      .insert(playlistSongsRows);

    if (songsInsertErr) {
      console.error("[Architect] playlist_songs insert error:", songsInsertErr);
      // Even if playlist_songs had an issue, playlist exists; report error
      return {
        success: false,
        playlistId: newPlaylist.id,
        error: "Created playlist, but failed adding songs: " + songsInsertErr.message,
      };
    }

    // Revalidate paths for library
    revalidatePath("/library");
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${newPlaylist.id}`);

    return {
      success: true,
      playlistId: newPlaylist.id,
    };
  } catch (err) {
    console.error("[Architect] saveArchitectPlaylist unexpected error:", err);
    return {
      success: false,
      error: "An unexpected error occurred while saving your playlist.",
    };
  }
}
