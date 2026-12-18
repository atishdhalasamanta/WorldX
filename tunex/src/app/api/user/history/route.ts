import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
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
      return fail("Forbidden.", 403);
    }

    const currentUserId = clerkUserId;

    const profileUuid = await resolveProfileId(currentUserId);
    const userIds = Array.from(new Set([currentUserId, profileUuid].filter(Boolean))) as string[];

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabaseAdmin
      .from("history")
      .select("*, songs(*)", { count: "exact" })
      .in("user_id", userIds)
      .not("song_id", "is", null)
      .order("played_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("[api/user/history] GET error:", error);
      return fail("Failed to fetch history.", 500);
    }

    return ok({
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: count ? Math.ceil(count / limit) : 0,
      },
    });
  } catch (error) {
    console.error("[api/user/history] GET error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const body = await req.json().catch(() => ({}));
    const { songId, durationSeconds } = body as { songId?: string; durationSeconds?: number };

    if (!songId) {
      return fail("Missing required field: songId", 400);
    }

    const { getCurrentUserSettings } = await import("@/lib/user-settings");
    const settings = await getCurrentUserSettings().catch(() => null);
    if (settings?.analytics_opt_out) {
      return ok({ success: true, skipped: true, reason: "Analytics paused by user privacy setting", songId });
    }

    const profileUuid = await resolveProfileId(clerkUserId);
    const effectiveUserId = profileUuid || clerkUserId;

    // 1. Record in history
    const now = new Date().toISOString();
    const { data: historyRow, error } = await supabaseAdmin
      .from("history")
      .insert({
        user_id: effectiveUserId,
        song_id: songId,
        played_at: now,
      })
      .select()
      .single();

    if (error) {
      console.warn("[api/user/history] insert history warning:", error.message);
    }

    // 2. Record/upsert recently_played
    try {
      await supabaseAdmin
        .from("recently_played")
        .upsert(
          {
            user_id: effectiveUserId,
            song_id: songId,
            played_at: now,
          },
          { onConflict: "user_id,song_id" }
        );
    } catch {
      // Continue even if recently_played upsert is unsupported
    }

    // 3. Record in song_play_events for weekly/streak metrics
    try {
      await supabaseAdmin.from("song_play_events").insert({
        user_id: clerkUserId,
        song_id: songId,
        session_id: "history-api",
        playback_duration_seconds: durationSeconds || 30,
        created_at: now,
        event_type: "play_start",
      });
    } catch {
      // Non-fatal if migration 3208 not applied yet
    }

    // 3b. Update user_listening_stats safely
    try {
      const addSec = Math.max(0, Math.round(durationSeconds || 30));
      const { data: existingStats } = await supabaseAdmin
        .from("user_listening_stats")
        .select("id, total_listening_time, week_listening_time, month_listening_time, listening_streak, last_listened_at")
        .in("user_id", [clerkUserId, effectiveUserId])
        .maybeSingle();

      if (existingStats) {
        const lastDate = existingStats.last_listened_at ? new Date(existingStats.last_listened_at) : null;
        const todayStr = new Date().toISOString().slice(0, 10);
        const lastStr = lastDate ? lastDate.toISOString().slice(0, 10) : null;
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        let nextStreak = existingStats.listening_streak || 1;
        if (lastStr && lastStr !== todayStr) {
          nextStreak = lastStr === yesterdayStr ? nextStreak + 1 : 1;
        }
        await supabaseAdmin
          .from("user_listening_stats")
          .update({
            total_listening_time: (existingStats.total_listening_time || 0) + addSec,
            week_listening_time: (existingStats.week_listening_time || 0) + addSec,
            month_listening_time: (existingStats.month_listening_time || 0) + addSec,
            listening_streak: nextStreak,
            last_listened_at: now,
            updated_at: now,
          })
          .eq("id", existingStats.id);
      } else {
        await supabaseAdmin.from("user_listening_stats").insert({
          user_id: effectiveUserId,
          total_listening_time: addSec,
          week_listening_time: addSec,
          month_listening_time: addSec,
          listening_streak: 1,
          last_listened_at: now,
          updated_at: now,
        });
      }
    } catch {
      // Non-fatal
    }

    // 4. Safely increment song plays
    try {
      const { data: s } = await supabaseAdmin.from("songs").select("plays").eq("id", songId).single();
      if (s) {
        await supabaseAdmin.from("songs").update({ plays: (s.plays || 0) + 1 }).eq("id", songId);
      }
    } catch {
      // Non-fatal
    }

    return ok({ success: true, historyId: historyRow?.id || null, songId });
  } catch (error) {
    console.error("[api/user/history] POST error:", error);
    return fail("Failed to record play event.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return fail("Unauthorized. Please sign in.", 401);
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const clearAll = searchParams.get("all") === "true";

    const profileUuid = await resolveProfileId(clerkUserId);
    const userIds = [clerkUserId, profileUuid].filter(Boolean);

    if (clearAll) {
      await Promise.all([
        supabaseAdmin.from("history").delete().in("user_id", userIds),
        supabaseAdmin.from("recently_played").delete().in("user_id", userIds),
      ]);
      return ok({ success: true, cleared: true });
    }

    if (id) {
      await supabaseAdmin.from("history").delete().in("user_id", userIds).eq("id", id);
      return ok({ success: true, id });
    }

    return fail("Must provide 'id' or 'all=true' parameter", 400);
  } catch (error) {
    console.error("[api/user/history] DELETE error:", error);
    return fail("Failed to delete history item.", 500);
  }
}
