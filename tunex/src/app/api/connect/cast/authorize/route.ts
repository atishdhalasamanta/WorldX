import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId, isValidSongIdFormat } from "@/lib/playback/server-auth";
import {
  ensureConnectProfileId,
  hydrateConnectPlaybackSession,
  sanitizeQueueSongIds,
  type ConnectPlaybackSessionRow,
} from "@/lib/connect/server";
import type { ConnectDeviceType } from "@/lib/connect/types";
import type { RepeatMode } from "@/lib/playerStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CAST_DEVICE_TYPES = new Set<ConnectDeviceType>([
  "chromecast",
  "google_tv",
  "android_tv",
  "speaker",
  "tv",
  "other",
]);

/**
 * POST /api/connect/cast/authorize
 * Authenticated endpoint used by the Google Cast Web Sender SDK to register the real Cast receiver
 * session in Supabase and obtain short-lived (?ct=) stream URLs for the Cast MediaInfo LoadRequest.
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
      castSessionId?: unknown;
      deviceName?: unknown;
      deviceType?: unknown;
      currentSongId?: unknown;
      queueSongIds?: unknown;
      playbackPosition?: unknown;
      isPlaying?: unknown;
      volume?: unknown;
      isMuted?: unknown;
      isShuffle?: unknown;
      repeatMode?: unknown;
      playbackMode?: unknown;
    } | null;

    const castSessionId =
      typeof body?.castSessionId === "string" && body.castSessionId.trim()
        ? `cast_${body.castSessionId.trim().slice(0, 100)}`
        : null;

    const deviceName =
      typeof body?.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 64)
        : "Google Cast Receiver";

    const deviceType: ConnectDeviceType =
      typeof body?.deviceType === "string" && CAST_DEVICE_TYPES.has(body.deviceType as ConnectDeviceType)
        ? (body.deviceType as ConnectDeviceType)
        : "chromecast";

    const currentSongId = isValidSongIdFormat(body?.currentSongId)
      ? body!.currentSongId.trim()
      : null;

    if (!currentSongId) {
      return NextResponse.json(
        { success: false, error: "A valid currentSongId is required to authorize Cast playback." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    let deviceId: string | null = null;

    if (castSessionId) {
      const { data: existingDev } = await supabaseAdmin
        .from("connect_devices")
        .select("id")
        .eq("profile_id", profileId)
        .eq("client_device_id", castSessionId)
        .maybeSingle();

      if (existingDev?.id) {
        deviceId = existingDev.id as string;
        await supabaseAdmin
          .from("connect_devices")
          .update({
            device_name: deviceName,
            device_type: deviceType,
            status: "connected",
            last_active_at: nowIso,
          })
          .eq("id", deviceId);
      }
    }

    if (!deviceId) {
      const { data: createdDev, error: devErr } = await supabaseAdmin
        .from("connect_devices")
        .insert({
          profile_id: profileId,
          clerk_user_id: userId,
          device_name: deviceName,
          device_type: deviceType,
          receiver_kind: "google_cast",
          client_device_id: castSessionId,
          platform: "Google Cast",
          browser: "Cast Web Receiver",
          status: "connected",
          capabilities: {
            audio: true,
            video: true,
            lyrics: true,
            cast: true,
          },
          last_active_at: nowIso,
        })
        .select("id")
        .single();

      if (devErr || !createdDev) {
        throw devErr ?? new Error("Failed to register Cast device.");
      }
      deviceId = createdDev.id as string;
    }

    await supabaseAdmin
      .from("connect_playback_sessions")
      .update({ status: "transferred", is_playing: false })
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"]);

    const queueSongIds = sanitizeQueueSongIds(body?.queueSongIds);
    const playbackPosition =
      typeof body?.playbackPosition === "number" && body.playbackPosition >= 0
        ? body.playbackPosition
        : 0;
    const isPlaying = body?.isPlaying !== false;
    const volume =
      typeof body?.volume === "number"
        ? Math.max(0, Math.min(100, Math.round(body.volume)))
        : 100;
    const isMuted = Boolean(body?.isMuted);
    const isShuffle = Boolean(body?.isShuffle);
    const repeatMode: RepeatMode =
      body?.repeatMode === "all" || body?.repeatMode === "one" ? body.repeatMode : "off";
    const playbackMode = body?.playbackMode === "video" ? "video" : "audio";

    const { data: sessionRow, error: sessErr } = await supabaseAdmin
      .from("connect_playback_sessions")
      .insert({
        profile_id: profileId,
        clerk_user_id: userId,
        active_device_id: deviceId,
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
        state_version: 1,
        last_activity_at: nowIso,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("*")
      .single();

    if (sessErr || !sessionRow) {
      throw sessErr ?? new Error("Failed to authorize Cast playback session.");
    }

    const hydrated = await hydrateConnectPlaybackSession(
      sessionRow as ConnectPlaybackSessionRow,
      true
    );

    return NextResponse.json(
      {
        success: true,
        deviceId,
        session: hydrated,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/cast/authorize] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to authorize Cast playback." },
      { status: 500 }
    );
  }
}
