import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";
import { getAuthenticatedPlaybackUserId, redactSongMediaForGuest } from "@/lib/playback/server-auth";
import { getCurrentUserSettings } from "@/lib/user-settings";
import { findMoodDefinition, songMatchesMood } from "@/lib/moods/catalog";
import type { RecommendationExplanation } from "@/lib/playerStore";

export interface ScoredTrack {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  album?: string;
  album_id?: string;
  genre?: string;
  language?: string;
  mood?: string;
  cover_url: string;
  image: string;
  audio_url: string;
  audio: string;
  video_url?: string;
  has_video: boolean;
  has_lyrics: boolean;
  duration: number;
  plays: number;
  release_date?: string;
  created_at?: string;
  is_verified: boolean;
  is_featured: boolean;
  artists: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
  score: number;
  explanation: RecommendationExplanation;
}

export interface UserPreferenceProfile {
  topGenres: Array<{ name: string; weight: number }>;
  topArtists: Array<{ name: string; weight: number }>;
  topLanguages: Array<{ name: string; weight: number }>;
  selectedMoods: string[];
  totalInteractions: number;
  coldStart: boolean;
}

export interface SmartRecommendationsBundle {
  preferenceProfile: UserPreferenceProfile;
  personalizedHome: ScoredTrack[];
  continueListening: ScoredTrack[];
  discoverWeekly: ScoredTrack[];
  dailyMixes: Array<{
    id: string;
    title: string;
    subtitle: string;
    description: string;
    coverUrl: string;
    songs: ScoredTrack[];
  }>;
  similarSongs: ScoredTrack[];
  recommendedAlbums: Array<{
    name: string;
    artist: string;
    coverUrl: string;
    trackCount: number;
    songs: ScoredTrack[];
  }>;
  trendingMusic: ScoredTrack[];
  newReleases: ScoredTrack[];
  hiddenGems: ScoredTrack[];
}

function splitTokens(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[,/&|]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

function daysSince(isoDate?: string | null): number {
  if (!isoDate) return 30;
  const ms = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

export async function getSmartRecommendationsBundle(options?: {
  userId?: string | null;
  seedSongId?: string | null;
  mood?: string | null;
  limit?: number;
}): Promise<SmartRecommendationsBundle> {
  const authUserId = options?.userId ?? (await getAuthenticatedPlaybackUserId());
  const limit = Math.min(30, Math.max(4, options?.limit ?? 12));

  // 1. Fetch real TuneX published catalog (no fabricated tracks!)
  const { data: rawSongs } = await supabaseAdmin
    .from("songs")
    .select("*")
    .eq("published", true)
    .is("deleted_at", null)
    .not("audio_url", "is", null)
    .limit(200);

  const catalog = (rawSongs || []) as Array<Record<string, unknown>>;
  const songIds = catalog.map((s) => String(s.id));

  // Batch fetch song_artists
  const artistsMap = new Map<string, Array<{ id: string; name: string; slug: string; photo_url?: string }>>();
  if (songIds.length > 0) {
    const { data: saData } = await supabaseAdmin
      .from("song_artists")
      .select("song_id, position, artists(id, name, slug, photo_url)")
      .in("song_id", songIds)
      .order("position", { ascending: true });

    for (const sa of saData || []) {
      if (!sa.song_id || !sa.artists) continue;
      const rawA = Array.isArray(sa.artists) ? sa.artists[0] : sa.artists;
      if (rawA && rawA.id && rawA.name) {
        const list = artistsMap.get(String(sa.song_id)) || [];
        if (!list.some((a) => a.id === rawA.id)) {
          list.push({
            id: rawA.id,
            name: rawA.name,
            slug: rawA.slug || rawA.id,
            photo_url: rawA.photo_url || undefined,
          });
        }
        artistsMap.set(String(sa.song_id), list);
      }
    }
  }

  // 2. Build User Preference Profile from real interactions
  const genreWeights = new Map<string, number>();
  const artistWeights = new Map<string, number>();
  const artistIdWeights = new Map<string, number>();
  const languageWeights = new Map<string, number>();
  const skipCounts = new Map<string, number>();
  const recentSongIds: string[] = [];
  const likedSongIds = new Set<string>();
  let selectedMoods: string[] = [];
  let totalInteractions = 0;

  if (authUserId) {
    const [{ textIds, uuidIds }, userSettings] = await Promise.all([
      resolveUserIdentity(authUserId),
      getCurrentUserSettings().catch(() => null),
    ]);

    if (userSettings?.preferred_moods) {
      selectedMoods = userSettings.preferred_moods;
    }
    if (userSettings?.preferred_genres) {
      for (const g of userSettings.preferred_genres) {
        genreWeights.set(g.toLowerCase(), (genreWeights.get(g.toLowerCase()) || 0) + 4);
      }
    }
    if (userSettings?.preferred_languages) {
      for (const l of userSettings.preferred_languages) {
        languageWeights.set(l.toLowerCase(), (languageWeights.get(l.toLowerCase()) || 0) + 3);
      }
    }

    const [historyRes, recentRes, likesRes, favRes, followsRes, eventsRes] = await Promise.all([
      uuidIds.length > 0
        ? supabaseAdmin
            .from("history")
            .select("song_id, played_at")
            .in("user_id", uuidIds)
            .order("played_at", { ascending: false })
            .limit(80)
        : Promise.resolve({ data: [] }),
      uuidIds.length > 0
        ? supabaseAdmin
            .from("recently_played")
            .select("song_id, played_at")
            .in("user_id", uuidIds)
            .order("played_at", { ascending: false })
            .limit(30)
        : Promise.resolve({ data: [] }),
      textIds.length > 0
        ? supabaseAdmin.from("likes").select("song_id").in("user_id", textIds).limit(60)
        : Promise.resolve({ data: [] }),
      uuidIds.length > 0
        ? supabaseAdmin.from("favorites").select("song_id").in("user_id", uuidIds).limit(60)
        : Promise.resolve({ data: [] }),
      textIds.length > 0
        ? supabaseAdmin.from("artist_follows").select("artist_id").in("user_id", textIds).limit(40)
        : Promise.resolve({ data: [] }),
      supabaseAdmin
        .from("song_play_events")
        .select("song_id, event_type, created_at")
        .in("user_id", Array.from(new Set([authUserId, ...uuidIds])))
        .order("created_at", { ascending: false })
        .limit(100)
        .then((r) => (r.error ? { data: [] } : r)),
    ]);

    const songLookup = new Map(catalog.map((s) => [String(s.id), s]));

    for (const r of recentRes.data || []) {
      const sid = String(r.song_id);
      if (!recentSongIds.includes(sid)) recentSongIds.push(sid);
    }

    for (const h of historyRes.data || []) {
      const sid = String(h.song_id);
      if (!recentSongIds.includes(sid)) recentSongIds.push(sid);
      const decay = Math.exp(-daysSince(h.played_at as string) / 14);
      const song = songLookup.get(sid);
      if (song) {
        totalInteractions += 1;
        for (const g of splitTokens(song.genre as string)) {
          genreWeights.set(g, (genreWeights.get(g) || 0) + 2.5 * decay);
        }
        for (const l of splitTokens(song.language as string)) {
          languageWeights.set(l, (languageWeights.get(l) || 0) + 1.5 * decay);
        }
        for (const a of splitTokens(song.artist as string)) {
          artistWeights.set(a, (artistWeights.get(a) || 0) + 2.5 * decay);
        }
        if (song.artist_id) {
          const aid = String(song.artist_id);
          artistIdWeights.set(aid, (artistIdWeights.get(aid) || 0) + 3 * decay);
        }
      }
    }

    for (const l of [...(likesRes.data || []), ...(favRes.data || [])]) {
      const sid = String(l.song_id);
      likedSongIds.add(sid);
      const song = songLookup.get(sid);
      if (song) {
        totalInteractions += 2;
        for (const g of splitTokens(song.genre as string)) {
          genreWeights.set(g, (genreWeights.get(g) || 0) + 4);
        }
        for (const lTok of splitTokens(song.language as string)) {
          languageWeights.set(lTok, (languageWeights.get(lTok) || 0) + 2.5);
        }
        for (const a of splitTokens(song.artist as string)) {
          artistWeights.set(a, (artistWeights.get(a) || 0) + 4);
        }
      }
    }

    for (const f of followsRes.data || []) {
      if (f.artist_id) {
        totalInteractions += 2;
        const aid = String(f.artist_id);
        artistIdWeights.set(aid, (artistIdWeights.get(aid) || 0) + 6);
      }
    }

    for (const ev of eventsRes.data || []) {
      const sid = String(ev.song_id);
      if (ev.event_type === "skipped") {
        skipCounts.set(sid, (skipCounts.get(sid) || 0) + 1);
      } else if (ev.event_type === "completed") {
        const song = songLookup.get(sid);
        if (song) {
          for (const g of splitTokens(song.genre as string)) {
            genreWeights.set(g, (genreWeights.get(g) || 0) + 2);
          }
        }
      }
    }
  }

  const activeMoodDef = options?.mood ? findMoodDefinition(options.mood) : undefined;
  const userMoodDefs = selectedMoods.map(findMoodDefinition).filter(Boolean);
  const seedSong = options?.seedSongId
    ? catalog.find((s) => String(s.id) === options.seedSongId)
    : recentSongIds[0]
    ? catalog.find((s) => String(s.id) === recentSongIds[0])
    : undefined;

  const coldStart = totalInteractions === 0;

  // 3. Score every track in the real catalogue
  const scoredAll: ScoredTrack[] = catalog.map((song) => {
    const id = String(song.id);
    const enrichedArtists = artistsMap.get(id) || [];
    const artistNames =
      enrichedArtists.length > 0
        ? enrichedArtists.map((a) => a.name).join(", ")
        : (song.artist as string) || "TuneX Artist";

    let score = 0;
    let bestReason = "Popular on TuneX";
    let matchType: RecommendationExplanation["matchType"] = "trending";
    let matchedValue: string | undefined;

    // Artist score
    let artistScore = 0;
    if (song.artist_id && artistIdWeights.has(String(song.artist_id))) {
      artistScore += (artistIdWeights.get(String(song.artist_id)) || 0) * 3.5;
    }
    for (const aTok of splitTokens(artistNames)) {
      if (artistWeights.has(aTok)) {
        artistScore += (artistWeights.get(aTok) || 0) * 2.5;
      }
    }
    if (artistScore > 0) {
      score += artistScore;
      bestReason = `Because you listen to ${artistNames.split(",")[0].trim()}`;
      matchType = "artist";
      matchedValue = artistNames.split(",")[0].trim();
    }

    // Genre score
    let genreScore = 0;
    let topMatchedGenre = "";
    for (const g of splitTokens(song.genre as string)) {
      const w = genreWeights.get(g) || 0;
      if (w > 0) {
        genreScore += w * 2.2;
        if (!topMatchedGenre) topMatchedGenre = g;
      }
    }
    if (genreScore > 0) {
      score += genreScore;
      if (genreScore > artistScore) {
        bestReason = `Matches your ${topMatchedGenre} taste`;
        matchType = "genre";
        matchedValue = topMatchedGenre;
      }
    }

    // Language score
    for (const l of splitTokens(song.language as string)) {
      score += (languageWeights.get(l) || 0) * 1.4;
    }

    // Mood score (explicit filter or user-selected moods)
    if (activeMoodDef) {
      const mScore = songMatchesMood(
        {
          mood: song.mood as string,
          genre: song.genre as string,
          title: song.title as string,
        },
        activeMoodDef
      );
      if (mScore > 0) {
        score += mScore * 2.5;
        bestReason = `${activeMoodDef.name} mood match`;
        matchType = "mood";
        matchedValue = activeMoodDef.name;
      }
    } else if (userMoodDefs.length > 0) {
      for (const mDef of userMoodDefs) {
        if (!mDef) continue;
        const mScore = songMatchesMood(
          { mood: song.mood as string, genre: song.genre as string, title: song.title as string },
          mDef
        );
        if (mScore > 0) {
          score += mScore * 1.2;
          if (score === mScore * 1.2) {
            bestReason = `Fits your ${mDef.name} vibe`;
            matchType = "mood";
            matchedValue = mDef.name;
          }
        }
      }
    }

    // Recency boost (tracks released/created within 60 days)
    const ageDays = daysSince((song.release_date as string) || (song.created_at as string));
    const recencyBoost = Math.max(0, 6 - ageDays * 0.1);
    score += recencyBoost;

    // Popularity & featured signals
    const plays = typeof song.plays === "number" ? song.plays : 0;
    score += Math.min(8, Math.log1p(plays) * 2);
    if (song.is_featured || song.featured) score += 2.5;
    if (song.is_trending) score += 2.0;

    // Skip penalty
    const skips = skipCounts.get(id) || 0;
    if (skips > 0) score -= skips * 6;

    // Slight dampening for immediate repeat of last 3 tracks
    if (recentSongIds.slice(0, 3).includes(id)) {
      score -= 4;
    }

    if (coldStart && matchType === "trending") {
      bestReason = song.is_featured
        ? "Featured on TuneX"
        : song.mood
        ? `${String(song.mood).split(",")[0].trim()} Frequency`
        : "Trending Discovery";
    }

    const cover =
      (song.cover_url as string) ||
      (song.image_url as string) ||
      (song.thumbnail_url as string) ||
      "/covers/default.png";
    const audio = (song.audio_url as string) || "";
    const videoUrl = (song.video_url as string) || undefined;

    const rawItem: ScoredTrack = {
      id,
      title: (song.title as string) || "Untitled Track",
      artist: artistNames,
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
      video_url: videoUrl,
      has_video: Boolean(song.has_video && videoUrl),
      has_lyrics: Boolean(song.lyrics),
      duration: typeof song.duration === "number" ? song.duration : 0,
      plays,
      release_date: (song.release_date as string) || undefined,
      created_at: (song.created_at as string) || undefined,
      is_verified: Boolean(song.is_verified),
      is_featured: Boolean(song.is_featured || song.featured),
      artists: enrichedArtists,
      score: Math.round(score * 100) / 100,
      explanation: {
        reason: bestReason,
        matchType,
        matchedValue,
      },
    };

    return authUserId
      ? rawItem
      : (redactSongMediaForGuest(rawItem as unknown as Record<string, unknown>) as unknown as ScoredTrack);
  });

  const byScore = [...scoredAll].sort((a, b) => b.score - a.score);
  const byTrending = [...scoredAll].sort((a, b) => b.plays - a.plays || b.score - a.score);
  const byNewest = [...scoredAll].sort((a, b) => {
    const da = new Date(a.release_date || a.created_at || 0).getTime();
    const db = new Date(b.release_date || b.created_at || 0).getTime();
    return db - da;
  });

  // Continue Listening (ordered by recentSongIds)
  const trackById = new Map(scoredAll.map((t) => [t.id, t]));
  const continueListening = recentSongIds
    .map((id) => trackById.get(id))
    .filter((t): t is ScoredTrack => Boolean(t))
    .slice(0, limit);

  // Discover Weekly (prefer tracks NOT in recent history or likes)
  const discoverWeeklyCandidates = byScore.filter(
    (t) => !recentSongIds.includes(t.id) && !likedSongIds.has(t.id)
  );
  const discoverWeekly = (
    discoverWeeklyCandidates.length >= 6 ? discoverWeeklyCandidates : byScore
  ).slice(0, limit);

  // Hidden Gems (lower play count tracks that still match taste or have rich genres)
  const sortedPlays = scoredAll.map((t) => t.plays).sort((a, b) => a - b);
  const medianPlays = sortedPlays[Math.floor(sortedPlays.length / 2)] || 0;
  const hiddenGems = [...scoredAll]
    .filter((t) => t.plays <= Math.max(2, medianPlays))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((t) => ({
      ...t,
      explanation: {
        reason: t.genre ? `Hidden Gem • ${t.genre.split(",")[0].trim()}` : "Under-the-radar pick",
        matchType: "similar" as const,
      },
    }));

  // Similar Songs to seedSong
  let similarSongs: ScoredTrack[] = [];
  if (seedSong) {
    const seedGenres = new Set(splitTokens(seedSong.genre as string));
    const seedMoods = new Set(splitTokens(seedSong.mood as string));
    const seedLangs = new Set(splitTokens(seedSong.language as string));
    const seedArtists = new Set(splitTokens(seedSong.artist as string));

    similarSongs = scoredAll
      .filter((t) => t.id !== String(seedSong.id))
      .map((t) => {
        let sim = 0;
        for (const g of splitTokens(t.genre)) if (seedGenres.has(g)) sim += 4;
        for (const m of splitTokens(t.mood)) if (seedMoods.has(m)) sim += 3;
        for (const l of splitTokens(t.language)) if (seedLangs.has(l)) sim += 2;
        for (const a of splitTokens(t.artist)) if (seedArtists.has(a)) sim += 5;
        return {
          ...t,
          score: sim,
          explanation: {
            reason: `Similar to ${String(seedSong.title || "recent track")}`,
            matchType: "similar" as const,
            matchedValue: String(seedSong.title || ""),
          },
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  } else {
    similarSongs = discoverWeekly.slice(0, limit);
  }

  // Recommended Albums (grouped from real songs' album metadata)
  const albumGroups = new Map<string, ScoredTrack[]>();
  for (const t of byScore) {
    const albumName = t.album?.trim();
    if (!albumName) continue;
    const list = albumGroups.get(albumName) || [];
    list.push(t);
    albumGroups.set(albumName, list);
  }
  const recommendedAlbums = Array.from(albumGroups.entries())
    .map(([name, songs]) => ({
      name,
      artist: songs[0]?.artist || "TuneX Artist",
      coverUrl: songs[0]?.cover_url || "/covers/default.png",
      trackCount: songs.length,
      songs,
    }))
    .slice(0, 8);

  // Daily Mixes (up to 4 dynamic real mixes)
  const mixConfigs = [
    {
      id: "mix-romantic-soul",
      title: "Daily Mix 1 • Velvet & Sufi",
      subtitle: "Romantic ballads, soulful melodies & acoustic warmth",
      matcher: (t: ScoredTrack) => /romantic|sufi|ballad|love|soul/i.test(`${t.genre || ""} ${t.mood || ""}`),
    },
    {
      id: "mix-energy-party",
      title: "Daily Mix 2 • Kinetic Pulse",
      subtitle: "High-energy dance, hip-hop, party & electro cuts",
      matcher: (t: ScoredTrack) => /party|dance|energetic|hip-hop|rap|electronic|disco/i.test(`${t.genre || ""} ${t.mood || ""}`),
    },
    {
      id: "mix-folk-fusion",
      title: "Daily Mix 3 • Roots & Horizon",
      subtitle: "Folk fusion, Punjabi grooves & indie journeys",
      matcher: (t: ScoredTrack) => /folk|punjabi|bhangra|travel|devotional/i.test(`${t.genre || ""} ${t.mood || ""} ${t.language || ""}`),
    },
    {
      id: "mix-late-night",
      title: "Daily Mix 4 • Midnight Echoes",
      subtitle: "Chill, heartbreak & late-night introspective tracks",
      matcher: (t: ScoredTrack) => /sad|heartbreak|chill|retro|remix|dreamy/i.test(`${t.genre || ""} ${t.mood || ""}`),
    },
  ];

  const dailyMixes = mixConfigs
    .map((cfg) => {
      const matched = byScore.filter(cfg.matcher).slice(0, 10);
      return {
        id: cfg.id,
        title: cfg.title,
        subtitle: cfg.subtitle,
        description: cfg.subtitle,
        coverUrl: matched[0]?.cover_url || "/covers/default.png",
        songs: matched,
      };
    })
    .filter((m) => m.songs.length > 0);

  const preferenceProfile: UserPreferenceProfile = {
    topGenres: Array.from(genreWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 })),
    topArtists: Array.from(artistWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 })),
    topLanguages: Array.from(languageWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 })),
    selectedMoods,
    totalInteractions,
    coldStart,
  };

  return {
    preferenceProfile,
    personalizedHome: byScore.slice(0, limit),
    continueListening,
    discoverWeekly,
    dailyMixes,
    similarSongs,
    recommendedAlbums,
    trendingMusic: byTrending.slice(0, limit),
    newReleases: byNewest.slice(0, limit),
    hiddenGems,
  };
}
