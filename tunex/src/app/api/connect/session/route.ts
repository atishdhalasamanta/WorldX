import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId, isValidSongIdFormat } from "@/lib/playback/server-auth";
import {
  ensureConnectProfileId,
  hydrateConnectPlaybackSession,
  runConnectCleanup,
  sanitizeQueueSongIds,
  type ConnectPlaybackSessionRow,
} from "@/lib/connect/server";
import type { ConnectCommandPayload, ConnectTransferStatePayload } from "@/lib/connect/types";
import type { RepeatMode } from "@/lib/playerStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveAdjacentSong(
  currentSongId: string | null,
  queueIds: string[],
  direction: "next" | "prev",
  isShuffle: boolean,
  repeatMode: RepeatMode
): string | null {
  if (queueIds.length === 0) return currentSongId;
  const idx = currentSongId ? queueIds.indexOf(currentSongId) : -1;

  if (direction === "next") {
    if (repeatMode === "one" && currentSongId) return currentSongId;
    if (isShuffle && queueIds.length > 1) {
      const pool = queueIds.filter((id) => id !== currentSongId);
      return pool[Math.floor(Math.random() * pool.length)] ?? queueIds[0];
    }
    if (idx >= 0 && idx < queueIds.length - 1) return queueIds[idx + 1];
    if (repeatMode === "all") return queueIds[0];
    return queueIds[Math.max(0, idx)] ?? null;
  }

  // previous
  if (idx > 0) return queueIds[idx - 1];
  if (repeatMode === "all") return queueIds[queueIds.length - 1];
  return queueIds[0] ?? currentSongId;
}

/**
 * GET /api/connect/session
 * Returns the authenticated user's active TuneX Connect playback session.
 */
export async function GET() {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    await runConnectCleanup();

    const { data: sessionRow, error } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"])
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    const hydrated = sessionRow
      ? await hydrateConnectPlaybackSession(sessionRow as ConnectPlaybackSessionRow, false)
      : null;

    return NextResponse.json(
      { success: true, session: hydrated },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/session] GET error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load playback session." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/connect/session
 * Transfers playback seamlessly to a target Connect device (Mobile -> TV, TV -> Mobile, Desktop -> TV, Receiver -> Receiver)
 * while preserving song, playback position, queue, shuffle, repeat, and play state.
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as {
      targetDeviceId?: unknown;
      controllerDeviceId?: unknown;
      transferState?: Partial<ConnectTransferStatePayload>;
    } | null;

    const targetDeviceId =
      typeof body?.targetDeviceId === "string" ? body.targetDeviceId.trim() : "";

    if (!targetDeviceId) {
      return NextResponse.json(
        { success: false, error: "targetDeviceId is required." },
        { status: 400 }
      );
    }

    const { data: targetDevice, error: targetErr } = await supabaseAdmin
      .from("connect_devices")
      .select("*")
      .eq("id", targetDeviceId)
      .eq("profile_id", profileId)
      .maybeSingle();

    if (targetErr || !targetDevice) {
      return NextResponse.json(
        { success: false, error: "Target device not found or unauthorized." },
        { status: 404 }
      );
    }

    if (["revoked", "disconnected", "offline"].includes(String(targetDevice.status))) {
      return NextResponse.json(
        {
          success: false,
          error: "Target device is currently offline or disconnected. Reconnect or pair again.",
          code: "DEVICE_UNAVAILABLE",
        },
        { status: 409 }
      );
    }

    const { data: existingSession } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"])
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const transfer = body?.transferState;
    const currentSongId =
      transfer && isValidSongIdFormat(transfer.currentSongId)
        ? transfer.currentSongId.trim()
        : (existingSession?.current_song_id as string | null) ?? null;

    const queueSongIds =
      transfer && Array.isArray(transfer.queueSongIds)
        ? sanitizeQueueSongIds(transfer.queueSongIds)
        : sanitizeQueueSongIds(existingSession?.queue_song_ids);

    const playbackPosition =
      transfer && typeof transfer.playbackPosition === "number" && transfer.playbackPosition >= 0
        ? transfer.playbackPosition
        : Number(existingSession?.playback_position ?? 0);

    const isPlaying =
      transfer && typeof transfer.isPlaying === "boolean"
        ? transfer.isPlaying && Boolean(currentSongId)
        : Boolean(existingSession?.is_playing && currentSongId);

    const volume =
      transfer && typeof transfer.volume === "number"
        ? Math.max(0, Math.min(100, Math.round(transfer.volume)))
        : typeof existingSession?.volume === "number"
          ? existingSession.volume
          : 100;

    const isMuted =
      transfer && typeof transfer.isMuted === "boolean"
        ? transfer.isMuted
        : Boolean(existingSession?.is_muted);

    const isShuffle =
      transfer && typeof transfer.isShuffle === "boolean"
        ? transfer.isShuffle
        : Boolean(existingSession?.is_shuffle);

    const repeatMode: RepeatMode =
      transfer && (transfer.repeatMode === "off" || transfer.repeatMode === "all" || transfer.repeatMode === "one")
        ? transfer.repeatMode
        : (existingSession?.repeat_mode as RepeatMode) || "off";

    const playbackMode =
      transfer && (transfer.playbackMode === "audio" || transfer.playbackMode === "video")
        ? transfer.playbackMode
        : (existingSession?.playback_mode as "audio" | "video") || "audio";

    const nowIso = new Date().toISOString();

    if (existingSession) {
      if (existingSession.active_device_id && existingSession.active_device_id !== targetDeviceId) {
        await supabaseAdmin
          .from("connect_devices")
          .update({ status: "available" })
          .eq("id", existingSession.active_device_id)
          .eq("profile_id", profileId)
          .eq("status", "connected");
      }

      await supabaseAdmin
        .from("connect_playback_sessions")
        .update({ status: "transferred", is_playing: false })
        .eq("profile_id", profileId)
        .in("status", ["active", "paused"]);
    }

    await supabaseAdmin
      .from("connect_devices")
      .update({ status: "connected", last_active_at: nowIso })
      .eq("id", targetDeviceId)
      .eq("profile_id", profileId);

    const { data: created, error: createErr } = await supabaseAdmin
      .from("connect_playback_sessions")
      .insert({
        profile_id: profileId,
        clerk_user_id: userId,
        active_device_id: targetDeviceId,
        controller_device_id:
          typeof body?.controllerDeviceId === "string" ? body.controllerDeviceId : null,
        status: isPlaying ? "active" : "paused",
        current_song_id: currentSongId,
        queue_song_ids: queueSongIds,
        playback_position: playbackPosition,
        is_playing: isPlaying,
        volume,
        is_muted: isMuted,
        is_shuffle: isShuffle,
        repeat_mode: repeatMode,
        playback_mode: playbackMode,
        state_version: Number(existingSession?.state_version ?? 0) + 1,
        last_activity_at: nowIso,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("*")
      .single();

    if (createErr || !created) {
      throw createErr ?? new Error("Failed to transfer playback session.");
    }

    const hydrated = await hydrateConnectPlaybackSession(
      created as ConnectPlaybackSessionRow,
      false
    );

    return NextResponse.json(
      { success: true, session: hydrated },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/session] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to transfer playback." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/connect/session
 * Dispatches remote control commands (play, pause, next, previous, seek, volume, mute, queue, repeat, shuffle).
 */
export async function PATCH(request: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as
      | (ConnectCommandPayload & { sessionId?: string })
      | null;

    if (!body?.command) {
      return NextResponse.json({ success: false, error: "command is required" }, { status: 400 });
    }

    let query = supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"]);

    if (body.sessionId) {
      query = query.eq("id", body.sessionId);
    }

    const { data: sessionRow, error: fetchErr } = await query
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchErr || !sessionRow) {
      return NextResponse.json(
        { success: false, error: "No active TuneX Connect session found." },
        { status: 404 }
      );
    }

    const current = sessionRow as ConnectPlaybackSessionRow;
    let queueIds = sanitizeQueueSongIds(current.queue_song_ids);
    let currentSongId = current.current_song_id;
    let playbackPosition = Number(current.playback_position) || 0;
    let isPlaying = Boolean(current.is_playing);
    let volume = typeof current.volume === "number" ? current.volume : 100;
    let isMuted = Boolean(current.is_muted);
    let isShuffle = Boolean(current.is_shuffle);
    let repeatMode: RepeatMode = current.repeat_mode || "off";

    switch (body.command) {
      case "play":
        isPlaying = true;
        break;
      case "pause":
        isPlaying = false;
        if (typeof body.position === "number" && body.position >= 0) {
          playbackPosition = body.position;
        }
        break;
      case "toggle":
        isPlaying = !isPlaying;
        break;
      case "seek":
        if (typeof body.position === "number" && Number.isFinite(body.position)) {
          playbackPosition = Math.max(0, body.position);
        }
        break;
      case "volume":
        if (typeof body.volume === "number" && Number.isFinite(body.volume)) {
          volume = Math.max(0, Math.min(100, Math.round(body.volume)));
          if (volume > 0 && isMuted) isMuted = false;
        }
        break;
      case "mute":
        isMuted = typeof body.isMuted === "boolean" ? body.isMuted : !isMuted;
        break;
      case "shuffle":
        isShuffle = typeof body.isShuffle === "boolean" ? body.isShuffle : !isShuffle;
        break;
      case "repeat":
        if (body.repeatMode === "off" || body.repeatMode === "all" || body.repeatMode === "one") {
          repeatMode = body.repeatMode;
        } else {
          repeatMode = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
        }
        break;
      case "next": {
        const nextId = resolveAdjacentSong(currentSongId, queueIds, "next", isShuffle, repeatMode);
        if (nextId) {
          currentSongId = nextId;
          playbackPosition = 0;
          isPlaying = true;
        }
        break;
      }
      case "previous": {
        if (playbackPosition > 3) {
          playbackPosition = 0;
        } else {
          const prevId = resolveAdjacentSong(currentSongId, queueIds, "prev", isShuffle, repeatMode);
          if (prevId) {
            currentSongId = prevId;
            playbackPosition = 0;
            isPlaying = true;
          }
        }
        break;
      }
      case "play_song":
        if (body.songId && isValidSongIdFormat(body.songId)) {
          const cleanId = body.songId.trim();
          currentSongId = cleanId;
          if (!queueIds.includes(cleanId)) {
            queueIds = [cleanId, ...queueIds].slice(0, 100);
          }
          playbackPosition = typeof body.position === "number" && body.position >= 0 ? body.position : 0;
          isPlaying = true;
        }
        break;
      case "queue_add":
        if (body.songId && isValidSongIdFormat(body.songId)) {
          const cleanId = body.songId.trim();
          const filtered = queueIds.filter((id) => id !== cleanId);
          if (body.playNext && currentSongId) {
            const idx = filtered.indexOf(currentSongId);
            if (idx >= 0) {
              filtered.splice(idx + 1, 0, cleanId);
              queueIds = filtered.slice(0, 100);
            } else {
              queueIds = [cleanId, ...filtered].slice(0, 100);
            }
          } else {
            queueIds = [...filtered, cleanId].slice(0, 100);
          }
        }
        break;
      case "queue_remove":
        if (body.songId) {
          queueIds = queueIds.filter((id) => id !== body.songId);
        }
        break;
      case "queue_reorder":
        if (
          typeof body.fromIndex === "number" &&
          typeof body.toIndex === "number" &&
          body.fromIndex >= 0 &&
          body.fromIndex < queueIds.length &&
          body.toIndex >= 0 &&
          body.toIndex < queueIds.length
        ) {
          const next = [...queueIds];
          const [moved] = next.splice(body.fromIndex, 1);
          next.splice(body.toIndex, 0, moved);
          queueIds = next;
        }
        break;
      case "queue_clear":
        queueIds = currentSongId ? [currentSongId] : [];
        break;
      case "sync_position":
        if (typeof body.position === "number" && body.position >= 0) {
          playbackPosition = body.position;
        }
        break;
    }

    const nowIso = new Date().toISOString();
    const nextVersion = Number(current.state_version || 1) + 1;

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("connect_playback_sessions")
      .update({
        current_song_id: currentSongId,
        queue_song_ids: queueIds,
        playback_position: playbackPosition,
        is_playing: isPlaying,
        status: isPlaying ? "active" : "paused",
        volume,
        is_muted: isMuted,
        is_shuffle: isShuffle,
        repeat_mode: repeatMode,
        state_version: nextVersion,
        last_command: {
          command: body.command,
          at: nowIso,
          by: "sender",
        },
        last_activity_at: nowIso,
      })
      .eq("id", current.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      throw updateErr ?? new Error("Failed to update playback session.");
    }

    const hydrated = await hydrateConnectPlaybackSession(
      updated as ConnectPlaybackSessionRow,
      false
    );

    return NextResponse.json(
      { success: true, session: hydrated },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/session] PATCH error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to control remote playback." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/connect/session
 * Disconnects the active remote playback session and stops remote playback.
 */
export async function DELETE() {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    const { data: activeRows } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("id, active_device_id")
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"]);

    if (activeRows && activeRows.length > 0) {
      const deviceIds = activeRows
        .map((r) => r.active_device_id as string | null)
        .filter((id): id is string => Boolean(id));

      await supabaseAdmin
        .from("connect_playback_sessions")
        .update({
          status: "disconnected",
          is_playing: false,
          last_activity_at: new Date().toISOString(),
        })
        .eq("profile_id", profileId)
        .in("status", ["active", "paused"]);

      if (deviceIds.length > 0) {
        await supabaseAdmin
          .from("connect_devices")
          .update({ status: "available" })
          .in("id", deviceIds)
          .eq("profile_id", profileId)
          .eq("status", "connected");
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[api/connect/session] DELETE error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to disconnect session." },
      { status: 500 }
    );
  }
}
