import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  hydrateConnectPlaybackSession,
  sanitizeQueueSongIds,
  verifyTvReceiverAuth,
  type ConnectPlaybackSessionRow,
} from "@/lib/connect/server";
import type { RepeatMode } from "@/lib/playerStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractTvCredentials(request: NextRequest) {
  const deviceId = request.headers.get("x-tunex-device-id")?.trim() || "";
  const receiverSecret = request.headers.get("x-tunex-receiver-secret")?.trim() || "";
  return { deviceId, receiverSecret };
}

function resolveNextTrack(
  currentSongId: string | null,
  queueIds: string[],
  isShuffle: boolean,
  repeatMode: RepeatMode
): string | null {
  if (queueIds.length === 0) return null;
  if (repeatMode === "one" && currentSongId) return currentSongId;
  const idx = currentSongId ? queueIds.indexOf(currentSongId) : -1;
  if (isShuffle && queueIds.length > 1) {
    const pool = queueIds.filter((id) => id !== currentSongId);
    return pool[Math.floor(Math.random() * pool.length)] ?? queueIds[0];
  }
  if (idx >= 0 && idx < queueIds.length - 1) return queueIds[idx + 1];
  if (repeatMode === "all") return queueIds[0];
  return null;
}

/**
 * GET /api/connect/tv/state
 * Polled / fetched by a paired TuneX TV Receiver using its deviceId + receiverSecret.
 * Returns short-lived HMAC stream URLs (?ct=...) ONLY while the device is paired, connected, and unrevoked.
 */
export async function GET(request: NextRequest) {
  try {
    const { deviceId, receiverSecret } = extractTvCredentials(request);
    const device = await verifyTvReceiverAuth(deviceId, receiverSecret);

    if (!device) {
      return NextResponse.json(
        {
          success: false,
          error: "TV session disconnected or unauthorized.",
          code: "RECEIVER_UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const nowIso = new Date().toISOString();
    await supabaseAdmin
      .from("connect_devices")
      .update({ last_active_at: nowIso })
      .eq("id", device.id);

    const { data: sessionRow, error } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("profile_id", device.profile_id)
      .eq("active_device_id", device.id)
      .in("status", ["active", "paused"])
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!sessionRow) {
      return NextResponse.json(
        {
          success: true,
          connected: true,
          device: {
            id: device.id,
            deviceName: device.device_name,
            deviceType: device.device_type,
            status: device.status,
          },
          session: null,
        },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const typed = sessionRow as ConnectPlaybackSessionRow;
    if (new Date(typed.expires_at).getTime() <= Date.now()) {
      await supabaseAdmin
        .from("connect_playback_sessions")
        .update({ status: "expired", is_playing: false })
        .eq("id", typed.id);

      return NextResponse.json(
        {
          success: false,
          error: "Playback session expired.",
          code: "SESSION_EXPIRED",
        },
        { status: 401 }
      );
    }

    const hydrated = await hydrateConnectPlaybackSession(typed, true);

    return NextResponse.json(
      {
        success: true,
        connected: true,
        device: {
          id: device.id,
          deviceName: device.device_name,
          deviceType: device.device_type,
          status: device.status,
        },
        session: hydrated,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/tv/state] GET error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to synchronize TV playback state." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/connect/tv/state
 * Allows the paired TV Receiver to report playback progress, track completion, or TV remote controls
 * while guarding against stale state_version overwrites.
 */
export async function PATCH(request: NextRequest) {
  try {
    const { deviceId, receiverSecret } = extractTvCredentials(request);
    const device = await verifyTvReceiverAuth(deviceId, receiverSecret);

    if (!device) {
      return NextResponse.json(
        {
          success: false,
          error: "TV session disconnected or unauthorized.",
          code: "RECEIVER_UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      sessionId?: string;
      playbackPosition?: number;
      isPlaying?: boolean;
      ended?: boolean;
      expectedVersion?: number;
    } | null;

    if (!body?.sessionId) {
      return NextResponse.json({ success: false, error: "sessionId is required." }, { status: 400 });
    }

    const { data: sessionRow } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("id", body.sessionId)
      .eq("profile_id", device.profile_id)
      .eq("active_device_id", device.id)
      .in("status", ["active", "paused"])
      .maybeSingle();

    if (!sessionRow) {
      return NextResponse.json(
        { success: false, error: "Active TV playback session not found.", code: "SESSION_DISCONNECTED" },
        { status: 404 }
      );
    }

    const current = sessionRow as ConnectPlaybackSessionRow;
    const nowIso = new Date().toISOString();

    // If a sender issued a newer command, reject stale TV progress overwrite and return fresh state
    if (
      typeof body.expectedVersion === "number" &&
      body.expectedVersion < Number(current.state_version)
    ) {
      const fresh = await hydrateConnectPlaybackSession(current, true);
      return NextResponse.json({ success: true, stale: true, session: fresh });
    }

    let nextSongId = current.current_song_id;
    let nextPosition =
      typeof body.playbackPosition === "number" && Number.isFinite(body.playbackPosition)
        ? Math.max(0, body.playbackPosition)
        : Number(current.playback_position) || 0;
    let nextPlaying =
      typeof body.isPlaying === "boolean" ? body.isPlaying : Boolean(current.is_playing);
    let nextVersion = Number(current.state_version);

    if (body.ended) {
      const queueIds = sanitizeQueueSongIds(current.queue_song_ids);
      const advanced = resolveNextTrack(
        current.current_song_id,
        queueIds,
        Boolean(current.is_shuffle),
        current.repeat_mode || "off"
      );
      if (advanced) {
        nextSongId = advanced;
        nextPosition = 0;
        nextPlaying = true;
      } else {
        nextPosition = 0;
        nextPlaying = false;
      }
      nextVersion += 1;
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("connect_playback_sessions")
      .update({
        current_song_id: nextSongId,
        playback_position: nextPosition,
        is_playing: nextPlaying,
        status: nextPlaying ? "active" : "paused",
        state_version: nextVersion,
        last_activity_at: nowIso,
      })
      .eq("id", current.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      throw updateErr ?? new Error("Failed to update TV playback state.");
    }

    await supabaseAdmin
      .from("connect_devices")
      .update({ last_active_at: nowIso })
      .eq("id", device.id);

    const hydrated = await hydrateConnectPlaybackSession(
      updated as ConnectPlaybackSessionRow,
      Boolean(body.ended)
    );

    return NextResponse.json(
      { success: true, session: hydrated },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/tv/state] PATCH error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to report TV playback state." },
      { status: 500 }
    );
  }
}
