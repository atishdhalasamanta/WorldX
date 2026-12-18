"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export type PlayEventType =
  | "play_start"
  | "progress_30s"
  | "progress_50"
  | "completed"
  | "skipped";

export interface RecordPlayEventPayload {
  songId: string;
  userId?: string | null;
  sessionId: string;
  eventType: PlayEventType;
  playbackDurationSeconds: number;
}

export interface AnalyticsSummary {
  totalPlays: number;
  uniqueListeners: number;
  completionRate: number;
  skipRate: number;
  streamsByDate: { date: string; streams: number }[];
  topSongs: { id: string; title: string; artist: string; plays: number; cover_url?: string }[];
  topArtists: { name: string; plays: number; followers: number; photo_url?: string }[];
}

/**
 * Resolves a Clerk user ID ('user_xxx') to their Supabase profile UUID if available,
 * or returns the raw string if already a UUID.
 */
async function resolveProfileId(userId?: string | null): Promise<string | null> {
  if (!userId) return null;
  // If already a valid UUID format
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

/**
 * Record a legitimate playback event.
 * Uses deduplication to ensure repeated re-renders do not count as new plays.
 */
export async function recordPlayEvent(payload: RecordPlayEventPayload): Promise<{ success: boolean; eventId?: string }> {
  try {
    const { songId, userId, sessionId, eventType, playbackDurationSeconds } = payload;
    if (!songId || !sessionId || !eventType) {
      return { success: false };
    }

    // 1. Deduplicate play_start: ensure only 1 start event per session + song within 60 seconds
    if (eventType === "play_start") {
      const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
      try {
        const { data: recentStart } = await supabaseAdmin
          .from("song_play_events")
          .select("id")
          .eq("session_id", sessionId)
          .eq("song_id", songId)
          .eq("event_type", "play_start")
          .gte("created_at", oneMinuteAgo)
          .limit(1);

        if (recentStart && recentStart.length > 0) {
          return { success: true, eventId: recentStart[0].id };
        }
      } catch {
        // Table might be in transition; continue
      }
    }

    // 2. Insert the event into song_play_events
    let insertedId: string | undefined;
    try {
      const { data: insData, error: insErr } = await supabaseAdmin
        .from("song_play_events")
        .insert({
          song_id: songId,
          user_id: userId || null,
          session_id: sessionId,
          event_type: eventType,
          playback_duration_seconds: Math.max(0, Math.round(playbackDurationSeconds || 0)),
        })
        .select("id")
        .maybeSingle();

      if (!insErr && insData) {
        insertedId = insData.id;
      }
    } catch {
      // Graceful fallback if table is newly created or unavailable
    }

    // 3. Meaningful playback progress (30s+ or completed): increment song's play count in DB
    if (eventType === "progress_30s" || eventType === "completed") {
      try {
        const { data: currentSong } = await supabaseAdmin
          .from("songs")
          .select("plays")
          .eq("id", songId)
          .single();

        if (currentSong) {
          await supabaseAdmin
            .from("songs")
            .update({ plays: (currentSong.plays || 0) + 1 })
            .eq("id", songId);
        }
      } catch (err) {
        console.warn("[Analytics] Could not increment song plays count:", err);
      }
    }

    // 4. Update recently_played & history for logged-in user
    if (userId && (eventType === "play_start" || eventType === "progress_30s")) {
      const profileUuid = await resolveProfileId(userId);

      // Fetch song details for recently_played and user_listening_stats
      const { data: song } = await supabaseAdmin
        .from("songs")
        .select("title, artist, cover_url, duration, genre, artist_id")
        .eq("id", songId)
        .maybeSingle();

      if (song) {
        const targetUserId = profileUuid || userId;

        // Try updating recently_played
        try {
          // Check if already in recently_played for this user
          const { data: existing } = await supabaseAdmin
            .from("recently_played")
            .select("id")
            .eq("user_id", targetUserId)
            .eq("song_id", songId)
            .maybeSingle();

          if (existing) {
            await supabaseAdmin
              .from("recently_played")
              .update({
                played_at: new Date().toISOString(),
                progress_seconds: Math.round(playbackDurationSeconds || 0),
              })
              .eq("id", existing.id);
          } else {
            await supabaseAdmin
              .from("recently_played")
              .insert({
                user_id: targetUserId,
                song_id: songId,
                title: song.title,
                artist: song.artist,
                cover_url: song.cover_url,
                duration: song.duration,
                progress_seconds: Math.round(playbackDurationSeconds || 0),
              });
          }
        } catch (e) {
          console.warn("[Analytics] recently_played sync note:", e);
        }

        // Try updating history
        try {
          await supabaseAdmin.from("history").insert({
            user_id: targetUserId,
            song_id: songId,
            played_at: new Date().toISOString(),
          });
        } catch (e) {
          console.warn("[Analytics] history sync note:", e);
        }

        // Try updating user_listening_stats (Music DNA personal listening telemetry)
        try {
          const addedDuration = Math.max(0, Math.round(playbackDurationSeconds || 0));
          const { data: existingStats } = await supabaseAdmin
            .from("user_listening_stats")
            .select("total_listening_time, listening_streak, last_listened_at")
            .eq("user_id", userId)
            .maybeSingle();

          const now = new Date();
          let streak = existingStats?.listening_streak || 1;
          if (existingStats?.last_listened_at) {
            const lastDate = new Date(existingStats.last_listened_at);
            const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) streak += 1;
            else if (diffDays > 1) streak = 1;
          }

          const primaryGenre = song.genre ? song.genre.split(",")[0]?.trim() : null;

          await supabaseAdmin.from("user_listening_stats").upsert(
            {
              user_id: userId,
              total_listening_time:
                (existingStats?.total_listening_time || 0) +
                (eventType === "progress_30s" ? Math.max(30, addedDuration) : addedDuration),
              last_listened_at: now.toISOString(),
              listening_streak: streak,
              top_genre: primaryGenre || undefined,
              top_song_id: songId,
              top_artist_id: song.artist_id || undefined,
            },
            { onConflict: "user_id" }
          );
        } catch (e) {
          console.warn("[Analytics] user_listening_stats sync note:", e);
        }
      }
    }

    return { success: true, eventId: insertedId };
  } catch (error) {
    console.error("[Analytics] recordPlayEvent error:", error);
    return { success: false };
  }
}

/**
 * Fetch aggregated listening analytics based on real events
 */
export async function getListeningAnalytics(timeRange: string = "7d"): Promise<AnalyticsSummary> {
  const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : timeRange === "6m" ? 180 : 365;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateIso = startDate.toISOString();

  try {
    // 1. Fetch real song play events
    const { data: events, error: _eventsError } = await supabaseAdmin
      .from("song_play_events")
      .select("song_id, user_id, event_type, created_at, playback_duration_seconds")
      .gte("created_at", startDateIso)
      .order("created_at", { ascending: true });

    // 2. Fetch top songs from songs table (ground truth for plays)
    const { data: topSongsData } = await supabaseAdmin
      .from("songs")
      .select("id, title, artist, plays, cover_url")
      .eq("published", true)
      .is("deleted_at", null)
      .order("plays", { ascending: false })
      .limit(10);

    // 3. Fetch top artists
    const { data: topArtistsData } = await supabaseAdmin
      .from("artists")
      .select("name, followers, plays, photo_url")
      .eq("published", true)
      .is("deleted_at", null)
      .order("followers", { ascending: false })
      .limit(8);

    const safeEvents = events || [];
    const starts = safeEvents.filter((e) => e.event_type === "play_start");
    const completions = safeEvents.filter((e) => e.event_type === "completed");
    const skips = safeEvents.filter((e) => e.event_type === "skipped");

    const totalPlays = starts.length > 0 ? starts.length : (topSongsData || []).reduce((acc, s) => acc + (s.plays || 0), 0);
    const uniqueUserSet = new Set(safeEvents.map((e) => e.user_id).filter(Boolean));
    const uniqueListeners = Math.max(uniqueUserSet.size, totalPlays > 0 ? 1 : 0);

    // Completion and skip rates are only meaningful when event-level playback
    // telemetry exists. Do not infer engagement from aggregate song play counts.
    const completionRate = starts.length > 0
      ? Math.round((completions.length / starts.length) * 100)
      : 0;

    const skipRate = starts.length > 0
      ? Math.round((skips.length / starts.length) * 100)
      : 0;

    // Build streams by date timeline
    const streamsByDate: { date: string; streams: number }[] = [];
    const dateMap = new Map<string, number>();

    const numPoints = Math.min(days, 14);
    for (let i = numPoints - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      dateMap.set(key, 0);
      streamsByDate.push({ date: label, streams: 0 });
    }

    if (safeEvents.length > 0) {
      for (const e of safeEvents) {
        const key = e.created_at.split("T")[0];
        if (dateMap.has(key)) {
          dateMap.set(key, (dateMap.get(key) || 0) + 1);
        }
      }
      let idx = 0;
      for (const [, count] of dateMap.entries()) {
        if (streamsByDate[idx]) {
          streamsByDate[idx].streams = count;
        }
        idx++;
      }
    }

    return {
      totalPlays,
      uniqueListeners,
      completionRate,
      skipRate,
      streamsByDate,
      topSongs: (topSongsData || []).map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        plays: s.plays || 0,
        cover_url: s.cover_url || undefined,
      })),
      topArtists: (topArtistsData || []).map((a) => ({
        name: a.name,
        plays: a.plays || a.followers || 0,
        followers: a.followers || 0,
        photo_url: a.photo_url || undefined,
      })),
    };
  } catch (error) {
    console.error("[Analytics] getListeningAnalytics error:", error);
    return {
      totalPlays: 0,
      uniqueListeners: 0,
      completionRate: 0,
      skipRate: 0,
      streamsByDate: [],
      topSongs: [],
      topArtists: [],
    };
  }
}

/**
 * Clear listening history for a user
 */
export async function clearUserHistory(userId: string): Promise<{ success: boolean; message: string }> {
  try {
    if (!userId) {
      return { success: false, message: "User not authenticated" };
    }

    const profileUuid = await resolveProfileId(userId);
    const targetUserId = profileUuid || userId;

    await Promise.all([
      supabaseAdmin.from("history").delete().or(`user_id.eq.${targetUserId},user_id.eq.${userId}`),
      supabaseAdmin.from("recently_played").delete().or(`user_id.eq.${targetUserId},user_id.eq.${userId}`),
    ]);

    return { success: true, message: "Listening history cleared successfully." };
  } catch (error) {
    console.error("[Analytics] clearUserHistory error:", error);
    return { success: false, message: "Failed to clear listening history." };
  }
}
