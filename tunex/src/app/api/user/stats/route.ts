import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

async function resolveProfileId(userId: string): Promise<string | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (isUuid) return userId;

  try {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    return data?.id || null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get("userId");

    if (requestedUserId && clerkUserId !== requestedUserId) {
      // User can only view their own stats
      return fail("Forbidden.", 403);
    }

    const currentUserId = clerkUserId;

    const profileUuid = await resolveProfileId(currentUserId);
    const userIds = Array.from(new Set([currentUserId, profileUuid].filter(Boolean))) as string[];

    // 1. Fetch real playback history
    const { data: historyRows } = await supabaseAdmin
      .from("history")
      .select("song_id, played_at, songs(id, title, artist, artist_id, album, cover_url, duration, genre)")
      .in("user_id", userIds)
      .order("played_at", { ascending: false })
      .limit(300);

    // 2. Fetch real play events
    const { data: playEvents } = await supabaseAdmin
      .from("song_play_events")
      .select("song_id, playback_duration_seconds, created_at, event_type")
      .in("user_id", userIds)
      .order("created_at", { ascending: false })
      .limit(500);

    // 3. Fetch user_listening_stats if exists
    const { data: userStatsRow } = await supabaseAdmin
      .from("user_listening_stats")
      .select("*")
      .in("user_id", userIds)
      .maybeSingle();

    // Calculate total listening time (in seconds)
    let totalListeningSeconds = userStatsRow?.total_listening_time || 0;
    if (playEvents && playEvents.length > 0) {
      const eventSeconds = playEvents.reduce(
        (sum, ev) => sum + (ev.playback_duration_seconds || 0),
        0
      );
      if (eventSeconds > totalListeningSeconds) {
        totalListeningSeconds = eventSeconds;
      }
    } else if (totalListeningSeconds === 0 && historyRows && historyRows.length > 0) {
      totalListeningSeconds = historyRows.reduce((sum, h) => {
        const songDuration = (h.songs as unknown as { duration?: number })?.duration || 180;
        return sum + songDuration;
      }, 0);
    }

    // Calculate streak
    const listeningStreak = userStatsRow?.listening_streak || (historyRows && historyRows.length > 0 ? 1 : 0);

    // Calculate Top Songs
    const songPlayCounts = new Map<
      string,
      { count: number; title: string; artist: string; cover_url?: string }
    >();

    if (historyRows) {
      for (const h of historyRows) {
        const s = h.songs as unknown as {
          id?: string;
          title?: string;
          artist?: string;
          cover_url?: string;
        } | null;
        if (!s || !s.title) continue;
        const songId = s.id || h.song_id;
        const existing = songPlayCounts.get(songId);
        if (existing) {
          existing.count += 1;
        } else {
          songPlayCounts.set(songId, {
            count: 1,
            title: s.title,
            artist: s.artist || "Unknown Artist",
            cover_url: s.cover_url || undefined,
          });
        }
      }
    }

    const top_songs = Array.from(songPlayCounts.entries())
      .map(([id, info]) => ({
        id,
        title: info.title,
        artist: info.artist,
        cover_url: info.cover_url,
        plays: info.count,
      }))
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 10);

    // Calculate Top Artists
    const artistPlayCounts = new Map<string, { plays: number; photo_url?: string }>();
    if (historyRows) {
      for (const h of historyRows) {
        const s = h.songs as unknown as { artist?: string } | null;
        const artistName = s?.artist?.trim();
        if (!artistName) continue;
        const existing = artistPlayCounts.get(artistName);
        if (existing) {
          existing.plays += 1;
        } else {
          artistPlayCounts.set(artistName, { plays: 1 });
        }
      }
    }

    const top_artists = Array.from(artistPlayCounts.entries())
      .map(([name, info], idx) => ({
        id: `artist-${idx}`,
        name,
        plays: info.plays,
        photo_url: info.photo_url,
      }))
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 8);

    // Calculate Top Albums
    const albumPlayCounts = new Map<string, { artist: string; cover_url?: string; plays: number }>();
    if (historyRows) {
      for (const h of historyRows) {
        const s = h.songs as unknown as { album?: string; artist?: string; cover_url?: string } | null;
        const albumName = s?.album?.trim();
        if (!albumName) continue;
        const existing = albumPlayCounts.get(albumName);
        if (existing) {
          existing.plays += 1;
        } else {
          albumPlayCounts.set(albumName, {
            artist: s?.artist || "Various Artists",
            cover_url: s?.cover_url || undefined,
            plays: 1,
          });
        }
      }
    }

    const top_albums = Array.from(albumPlayCounts.entries())
      .map(([title, info], idx) => ({
        id: `album-${idx}`,
        title,
        artist: info.artist,
        cover_url: info.cover_url,
        plays: info.plays,
      }))
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 8);

    // Calculate Top Genres
    const genreCounts = new Map<string, number>();
    if (historyRows) {
      for (const h of historyRows) {
        const s = h.songs as unknown as { genre?: string } | null;
        if (!s?.genre) continue;
        const genres = s.genre.split(/[,/&]+/).map((g) => g.trim()).filter(Boolean);
        for (const g of genres) {
          genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
        }
      }
    }

    const top_genres = Array.from(genreCounts.entries())
      .map(([genre, plays]) => ({ genre, plays }))
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 6);

    // Calculate Weekly Activity (Monday through Sunday)
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const weeklyActivityMap = new Map<string, number>();
    for (const d of dayNames) {
      weeklyActivityMap.set(d, 0);
    }

    if (historyRows) {
      for (const h of historyRows) {
        if (!h.played_at) continue;
        const playDate = new Date(h.played_at);
        if (playDate >= oneWeekAgo) {
          // JS getDay(): 0 is Sunday, 1 is Monday ...
          const jsDay = playDate.getDay();
          const dayName = jsDay === 0 ? "Sun" : dayNames[jsDay - 1];
          const songDuration = (h.songs as unknown as { duration?: number })?.duration || 180;
          const minutes = Math.round(songDuration / 60);
          weeklyActivityMap.set(dayName, (weeklyActivityMap.get(dayName) || 0) + minutes);
        }
      }
    }

    const weekly_activity = dayNames.map((day) => ({
      day,
      minutes: weeklyActivityMap.get(day) || 0,
    }));

    // Calculate New Discoveries: distinct songs in history
    const distinctSongIds = new Set((historyRows || []).map((h) => h.song_id));
    const new_discoveries = distinctSongIds.size;

    const statsPayload = {
      total_listening_time: Math.round(totalListeningSeconds),
      listening_streak: listeningStreak,
      top_songs,
      top_artists,
      top_albums,
      top_movies: [],
      top_genres,
      weekly_activity,
      monthly_activity: [],
      new_discoveries,
    };

    return ok({
      success: true,
      data: statsPayload,
      ...statsPayload,
    });
  } catch (error) {
    console.error("[api/user/stats] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
