"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserIdentity } from "@/lib/server/resolve-user";
import { getCurrentUserSettings } from "@/lib/user-settings";

export interface ListeningHistoryItem {
  id: string;
  songId: string;
  title: string;
  artist: string;
  artistId?: string;
  coverUrl?: string;
  audioUrl?: string;
  duration?: number;
  genre?: string;
  playedAt: string;
}

export interface UserListeningStats {
  period: "monthly" | "yearly";
  periodLabel: string;
  hasRecordedActivity: boolean;
  analyticsOptOut: boolean;
  totalMinutes: number;
  totalTracksPlayed: number;
  uniqueArtistsCount: number;
  longestSessionMinutes: number;
  topGenres: { genre: string; count: number; percentage: number }[];
  topLanguages: { language: string; count: number; percentage: number }[];
  topArtists: { id?: string; name: string; photoUrl?: string; playCount: number }[];
  topAlbums: { title: string; artist: string; coverUrl?: string; playCount: number }[];
  topSongs: { id: string; title: string; artist: string; coverUrl?: string; playCount: number }[];
  recentlyDiscoveredArtists: { name: string; firstPlayedAt: string; songTitle: string }[];
  listeningAura: {
    title: string;
    description: string;
    gradient: string;
    accentColor: string;
  };
  dailyActivity: { day: string; minutes: number; plays: number }[];
  monthlyBreakdown: { month: string; minutes: number; tracks: number }[];
}

export async function getDetailedListeningHistory(
  userId?: string,
  limit = 50
): Promise<ListeningHistoryItem[]> {
  if (!userId) return [];
  try {
    const { uuidIds, textIds } = await resolveUserIdentity(userId);
    const ids = Array.from(new Set([...uuidIds, ...textIds]));
    if (ids.length === 0) return [];

    const { data, error } = await supabaseAdmin
      .from("history")
      .select("id, song_id, played_at, songs(*)")
      .in("user_id", ids)
      .order("played_at", { ascending: false })
      .limit(limit);

    if (!error && data && data.length > 0) {
      return formatHistoryRows(data);
    }

    const { data: recent } = await supabaseAdmin
      .from("recently_played")
      .select("id, song_id, played_at, songs(*)")
      .in("user_id", ids)
      .order("played_at", { ascending: false })
      .limit(limit);

    return recent ? formatHistoryRows(recent) : [];
  } catch (err) {
    console.error("[getDetailedListeningHistory] Error:", err);
    return [];
  }
}

function formatHistoryRows(data: Array<Record<string, unknown>>): ListeningHistoryItem[] {
  const items: ListeningHistoryItem[] = [];
  for (const row of data) {
    const songsField = row.songs as Record<string, unknown> | Array<Record<string, unknown>> | undefined;
    const s = Array.isArray(songsField) ? songsField[0] : songsField;
    if (s && s.id) {
      items.push({
        id: String(row.id || s.id),
        songId: String(s.id),
        title: String(s.title || "Track"),
        artist: String(s.artist || "Artist"),
        artistId: s.artist_id ? String(s.artist_id) : undefined,
        coverUrl: (s.cover_url as string) || undefined,
        audioUrl: (s.audio_url as string) || undefined,
        duration: typeof s.duration === "number" ? s.duration : 180,
        genre: (s.genre as string) || undefined,
        playedAt: row.played_at ? String(row.played_at) : new Date().toISOString(),
      });
    }
  }
  return items;
}

/**
 * Calculate real user listening statistics, daily & monthly charts, and Wrapped report.
 * Uses ONLY real recorded listening activity; returns an empty report when none exists.
 */
export async function getListeningInsights(
  userId?: string,
  period: "monthly" | "yearly" = "yearly"
): Promise<UserListeningStats> {
  const now = new Date();
  const periodLabel =
    period === "monthly"
      ? now.toLocaleString("en-US", { month: "long", year: "numeric" })
      : String(now.getFullYear());

  const defaultAura = {
    title: "Cosmic Flow",
    description: "Deep, futuristic, and atmospheric listening journey.",
    gradient: "from-cyan-500 via-indigo-600 to-violet-700",
    accentColor: "#06B6D4",
  };

  const emptyResult = (analyticsOptOut: boolean): UserListeningStats => ({
    period,
    periodLabel,
    hasRecordedActivity: false,
    analyticsOptOut,
    totalMinutes: 0,
    totalTracksPlayed: 0,
    uniqueArtistsCount: 0,
    longestSessionMinutes: 0,
    topGenres: [],
    topLanguages: [],
    topArtists: [],
    topAlbums: [],
    topSongs: [],
    recentlyDiscoveredArtists: [],
    listeningAura: defaultAura,
    dailyActivity: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
      day,
      minutes: 0,
      plays: 0,
    })),
    monthlyBreakdown: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
      (month) => ({ month, minutes: 0, tracks: 0 })
    ),
  });

  if (!userId) {
    return emptyResult(false);
  }

  try {
    const [{ textIds, uuidIds }, userSettings] = await Promise.all([
      resolveUserIdentity(userId),
      getCurrentUserSettings().catch(() => null),
    ]);
    const analyticsOptOut = Boolean(userSettings?.analytics_opt_out);
    const allIds = Array.from(new Set([userId, ...textIds, ...uuidIds]));

    const periodStart =
      period === "monthly"
        ? new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
        : new Date(now.getFullYear(), 0, 1).toISOString();

    const [historyRes, recentRes, statsRes, eventsRes] = await Promise.all([
      supabaseAdmin
        .from("history")
        .select("song_id, played_at, songs(id, title, artist, album, cover_url, duration, genre, language)")
        .in("user_id", allIds)
        .gte("played_at", periodStart)
        .order("played_at", { ascending: true })
        .limit(1000),
      supabaseAdmin
        .from("recently_played")
        .select("song_id, played_at, songs(id, title, artist, album, cover_url, duration, genre, language)")
        .in("user_id", allIds)
        .gte("played_at", periodStart)
        .order("played_at", { ascending: true })
        .limit(200),
      supabaseAdmin
        .from("user_listening_stats")
        .select("total_listening_time, week_listening_time, month_listening_time")
        .in("user_id", allIds)
        .maybeSingle(),
      supabaseAdmin
        .from("song_play_events")
        .select("song_id, playback_duration_seconds, created_at, event_type")
        .in("user_id", allIds)
        .gte("created_at", periodStart)
        .limit(1000)
        .then((r) => (r.error ? { data: [] } : r)),
    ]);

    type JoinedSong = {
      id?: string;
      title?: string;
      artist?: string;
      album?: string;
      cover_url?: string;
      duration?: number;
      genre?: string;
      language?: string;
    };

    const rawRows =
      (historyRes.data && historyRes.data.length > 0 ? historyRes.data : recentRes.data) || [];

    if (rawRows.length === 0 && (!eventsRes.data || eventsRes.data.length === 0)) {
      return emptyResult(analyticsOptOut);
    }

    const songCounts = new Map<string, { title: string; artist: string; coverUrl?: string; playCount: number }>();
    const artistCounts = new Map<string, number>();
    const albumCounts = new Map<string, { artist: string; coverUrl?: string; playCount: number }>();
    const genreCounts = new Map<string, number>();
    const languageCounts = new Map<string, number>();
    const artistFirstSeen = new Map<string, { date: string; songTitle: string }>();

    const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const dailyMap = new Map<string, { minutes: number; plays: number }>(
      dayOrder.map((d) => [d, { minutes: 0, plays: 0 }])
    );

    const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyMap = new Map<string, { seconds: number; tracks: number }>(
      monthOrder.map((m) => [m, { seconds: 0, tracks: 0 }])
    );

    let totalSeconds = 0;
    let totalTracksPlayed = 0;

    // Group timestamps into listening sessions (gap > 30 mins starts new session)
    let longestSessionSeconds = 0;
    let currentSessionSeconds = 0;
    let prevPlayedMs: number | null = null;

    for (const row of rawRows) {
      const sRaw = row.songs as unknown as JoinedSong | JoinedSong[] | null;
      const s = Array.isArray(sRaw) ? sRaw[0] : sRaw;
      if (!s || !s.title) continue;

      totalTracksPlayed += 1;
      const durationSec = typeof s.duration === "number" && s.duration > 0 ? s.duration : 180;
      totalSeconds += durationSec;

      const songId = String(s.id || row.song_id);
      const artistName = (s.artist || "TuneX Artist").trim();
      const prevSong = songCounts.get(songId);
      if (prevSong) {
        prevSong.playCount += 1;
      } else {
        songCounts.set(songId, {
          title: s.title,
          artist: artistName,
          coverUrl: s.cover_url || undefined,
          playCount: 1,
        });
      }

      // Artists
      const primaryArtist = artistName.split(",")[0].trim() || artistName;
      artistCounts.set(primaryArtist, (artistCounts.get(primaryArtist) || 0) + 1);
      if (!artistFirstSeen.has(primaryArtist) && row.played_at) {
        artistFirstSeen.set(primaryArtist, {
          date: String(row.played_at),
          songTitle: s.title,
        });
      }

      // Albums
      if (s.album?.trim()) {
        const albKey = s.album.trim();
        const existingAlb = albumCounts.get(albKey);
        if (existingAlb) existingAlb.playCount += 1;
        else {
          albumCounts.set(albKey, {
            artist: primaryArtist,
            coverUrl: s.cover_url || undefined,
            playCount: 1,
          });
        }
      }

      // Genres
      if (s.genre) {
        for (const g of s.genre.split(/[,/&]+/).map((x) => x.trim()).filter(Boolean)) {
          genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
        }
      }

      // Languages
      if (s.language) {
        for (const l of s.language.split(/[,/&]+/).map((x) => x.trim()).filter(Boolean)) {
          languageCounts.set(l, (languageCounts.get(l) || 0) + 1);
        }
      }

      // Time charts & sessions
      if (row.played_at) {
        const d = new Date(String(row.played_at));
        const jsDay = d.getDay();
        const dayName = jsDay === 0 ? "Sun" : dayOrder[jsDay - 1];
        const dayBucket = dailyMap.get(dayName)!;
        dayBucket.plays += 1;
        dayBucket.minutes += Math.round(durationSec / 60);

        const monthName = monthOrder[d.getMonth()];
        const mBucket = monthlyMap.get(monthName)!;
        mBucket.seconds += durationSec;
        mBucket.tracks += 1;

        const ms = d.getTime();
        if (prevPlayedMs !== null && ms - prevPlayedMs <= 30 * 60 * 1000) {
          currentSessionSeconds += durationSec;
        } else {
          longestSessionSeconds = Math.max(longestSessionSeconds, currentSessionSeconds);
          currentSessionSeconds = durationSec;
        }
        prevPlayedMs = ms;
      }
    }
    longestSessionSeconds = Math.max(longestSessionSeconds, currentSessionSeconds);

    // Factor in explicit play_events / user_listening_stats if higher
    const eventSeconds = (eventsRes.data || []).reduce(
      (sum, ev) => sum + (Number(ev.playback_duration_seconds) || 0),
      0
    );
    const storedStatSeconds =
      period === "monthly"
        ? Number(statsRes.data?.month_listening_time || 0)
        : Number(statsRes.data?.total_listening_time || 0);

    const bestSeconds = Math.max(totalSeconds, eventSeconds, storedStatSeconds);
    const totalMinutes = Math.round(bestSeconds / 60);

    const topSongs = Array.from(songCounts.entries())
      .map(([id, info]) => ({ id, ...info }))
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 10);

    const topArtists = Array.from(artistCounts.entries())
      .map(([name, playCount]) => ({ name, playCount }))
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 8);

    const topAlbums = Array.from(albumCounts.entries())
      .map(([title, info]) => ({ title, ...info }))
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 6);

    const totalGenreCount = Array.from(genreCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const topGenres = Array.from(genreCounts.entries())
      .map(([genre, count]) => ({
        genre,
        count,
        percentage: Math.round((count / totalGenreCount) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const totalLangCount = Array.from(languageCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const topLanguages = Array.from(languageCounts.entries())
      .map(([language, count]) => ({
        language,
        count,
        percentage: Math.round((count / totalLangCount) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentlyDiscoveredArtists = Array.from(artistFirstSeen.entries())
      .filter(([, v]) => new Date(v.date).getTime() >= thirtyDaysAgoMs)
      .map(([name, v]) => ({
        name,
        firstPlayedAt: v.date,
        songTitle: v.songTitle,
      }))
      .reverse()
      .slice(0, 6);

    const primaryGenre = topGenres[0]?.genre?.toLowerCase() || "";
    let aura = defaultAura;
    if (primaryGenre.includes("pop") || primaryGenre.includes("dance") || primaryGenre.includes("party")) {
      aura = {
        title: "Electric Pulse",
        description: "Vibrant energy, soaring melodies, and kinetic rhythms.",
        gradient: "from-cyan-400 via-indigo-500 to-violet-600",
        accentColor: "#06B6D4",
      };
    } else if (primaryGenre.includes("sufi") || primaryGenre.includes("romantic") || primaryGenre.includes("ballad")) {
      aura = {
        title: "Indigo Resonance",
        description: "Soulful storytelling, acoustic warmth, and deep emotion.",
        gradient: "from-indigo-500 via-violet-500 to-cyan-500",
        accentColor: "#6366F1",
      };
    } else if (primaryGenre.includes("devotional") || primaryGenre.includes("ambient") || primaryGenre.includes("chill")) {
      aura = {
        title: "Ethereal Serenity",
        description: "Introspective calm, meditative balance, and pure clarity.",
        gradient: "from-teal-400 via-cyan-500 to-indigo-600",
        accentColor: "#14B8A6",
      };
    }

    return {
      period,
      periodLabel,
      hasRecordedActivity: totalTracksPlayed > 0 || totalMinutes > 0,
      analyticsOptOut,
      totalMinutes,
      totalTracksPlayed,
      uniqueArtistsCount: artistCounts.size,
      longestSessionMinutes: Math.max(
        totalTracksPlayed > 0 ? 1 : 0,
        Math.round(longestSessionSeconds / 60)
      ),
      topGenres,
      topLanguages,
      topArtists,
      topAlbums,
      topSongs,
      recentlyDiscoveredArtists,
      listeningAura: aura,
      dailyActivity: dayOrder.map((day) => ({
        day,
        ...(dailyMap.get(day) || { minutes: 0, plays: 0 }),
      })),
      monthlyBreakdown: monthOrder.map((month) => {
        const m = monthlyMap.get(month) || { seconds: 0, tracks: 0 };
        return {
          month,
          minutes: Math.round(m.seconds / 60),
          tracks: m.tracks,
        };
      }),
    };
  } catch (err) {
    console.error("[getListeningInsights] Error:", err);
    return emptyResult(false);
  }
}
