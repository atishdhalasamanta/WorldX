import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId, isValidSongIdFormat } from "@/lib/playback/server-auth";
import {
  ensureConnectProfileId,
  generateEphemeralSecret,
  hashSecret,
  hydrateConnectPlaybackSession,
  normalizePairingCode,
  runConnectCleanup,
  sanitizeQueueSongIds,
  type ConnectPlaybackSessionRow,
} from "@/lib/connect/server";
import type { ConnectTransferStatePayload } from "@/lib/connect/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/connect/pairing/claim
 * Authenticated user scans the TV QR code (or enters the 8-char pairing code) to pair the TV
 * and optionally transfer current playback seamlessly.
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Sign in to pair a TV or playback device.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json(
        { success: false, error: "User profile could not be resolved." },
        { status: 404 }
      );
    }

    await runConnectCleanup();

    const body = (await request.json().catch(() => null)) as {
      code?: unknown;
      deviceName?: unknown;
      controllerDeviceId?: unknown;
      transferState?: Partial<ConnectTransferStatePayload> | null;
    } | null;

    const code = normalizePairingCode(body?.code);
    if (!code || code.length < 6) {
      return NextResponse.json(
        { success: false, error: "Enter a valid pairing code.", code: "INVALID_CODE" },
        { status: 400 }
      );
    }

    const { data: pairingRow, error: lookupError } = await supabaseAdmin
      .from("connect_pairing_sessions")
      .select("*")
      .eq("pairing_code", code)
      .maybeSingle();

    if (lookupError || !pairingRow) {
      return NextResponse.json(
        { success: false, error: "Pairing code not found.", code: "PAIRING_NOT_FOUND" },
        { status: 404 }
      );
    }

    if (pairingRow.status === "claimed") {
      return NextResponse.json(
        {
          success: false,
          error: "This pairing code has already been used. Refresh the code on your TV.",
          code: "PAIRING_CODE_ALREADY_USED",
        },
        { status: 409 }
      );
    }

    if (pairingRow.status === "revoked") {
      return NextResponse.json(
        { success: false, error: "This pairing code is no longer valid.", code: "PAIRING_REVOKED" },
        { status: 410 }
      );
    }

    const isExpired =
      pairingRow.status === "expired" ||
      new Date(String(pairingRow.expires_at)).getTime() <= Date.now();

    if (isExpired) {
      await supabaseAdmin
        .from("connect_pairing_sessions")
        .update({ status: "expired", issued_receiver_secret: null })
        .eq("id", pairingRow.id);

      return NextResponse.json(
        {
          success: false,
          error: "This pairing code has expired. Generate a new QR code on your TV.",
          code: "PAIRING_CODE_EXPIRED",
        },
        { status: 410 }
      );
    }

    const receiverSecret = generateEphemeralSecret();
    const receiverSecretHash = hashSecret(receiverSecret);
    const customName =
      typeof body?.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 64)
        : String(pairingRow.device_name || "TuneX Smart TV");

    const { data: createdDevice, error: deviceError } = await supabaseAdmin
      .from("connect_devices")
      .insert({
        profile_id: profileId,
        clerk_user_id: userId,
        device_name: customName,
        device_type: pairingRow.device_type || "tv",
        receiver_kind: "web_receiver",
        platform: pairingRow.platform || "Smart TV",
        browser: "TuneX TV Receiver",
        status: "connected",
        receiver_secret_hash: receiverSecretHash,
        capabilities: {
          audio: true,
          video: true,
          lyrics: true,
          visualizer: true,
          remoteControl: true,
        },
        last_active_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (deviceError || !createdDevice) {
      throw deviceError ?? new Error("Failed to register paired TV device.");
    }

    // Atomically mark pairing session as claimed ONLY if still pending
    const nowIso = new Date().toISOString();
    const { data: claimedRow, error: claimError } = await supabaseAdmin
      .from("connect_pairing_sessions")
      .update({
        status: "claimed",
        claimed_by_profile_id: profileId,
        claimed_by_clerk_user_id: userId,
        paired_device_id: createdDevice.id,
        issued_receiver_secret: receiverSecret,
        claimed_at: nowIso,
      })
      .eq("id", pairingRow.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (claimError || !claimedRow) {
      await supabaseAdmin.from("connect_devices").delete().eq("id", createdDevice.id);
      return NextResponse.json(
        {
          success: false,
          error: "Pairing code was already claimed.",
          code: "PAIRING_CODE_ALREADY_USED",
        },
        { status: 409 }
      );
    }

    // Deactivate prior active playback sessions for this user and create/transfer to the paired TV
    const { data: priorSession } = await supabaseAdmin
      .from("connect_playback_sessions")
      .select("*")
      .eq("profile_id", profileId)
      .in("status", ["active", "paused", "transferred"])
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    await supabaseAdmin
      .from("connect_playback_sessions")
      .update({ status: "transferred", is_playing: false })
      .eq("profile_id", profileId)
      .in("status", ["active", "paused"]);

    const transfer = body?.transferState ?? null;
    const currentSongId =
      transfer && isValidSongIdFormat(transfer.currentSongId)
        ? transfer.currentSongId.trim()
        : (priorSession?.current_song_id as string | null) ?? null;

    const queueSongIds =
      transfer && Array.isArray(transfer.queueSongIds)
        ? sanitizeQueueSongIds(transfer.queueSongIds)
        : sanitizeQueueSongIds(priorSession?.queue_song_ids);

    const playbackPosition =
      transfer && typeof transfer.playbackPosition === "number" && transfer.playbackPosition >= 0
        ? transfer.playbackPosition
        : Number(priorSession?.playback_position ?? 0);

    const isPlaying =
      transfer && typeof transfer.isPlaying === "boolean"
        ? transfer.isPlaying && Boolean(currentSongId)
        : Boolean(priorSession?.is_playing && currentSongId);

    const volume =
      transfer && typeof transfer.volume === "number"
        ? Math.max(0, Math.min(100, Math.round(transfer.volume)))
        : typeof priorSession?.volume === "number"
          ? priorSession.volume
          : 100;

    const isMuted =
      transfer && typeof transfer.isMuted === "boolean"
        ? transfer.isMuted
        : Boolean(priorSession?.is_muted);

    const isShuffle =
      transfer && typeof transfer.isShuffle === "boolean"
        ? transfer.isShuffle
        : Boolean(priorSession?.is_shuffle);

    const repeatMode =
      transfer && (transfer.repeatMode === "off" || transfer.repeatMode === "all" || transfer.repeatMode === "one")
        ? transfer.repeatMode
        : (priorSession?.repeat_mode as "off" | "all" | "one") || "off";

    const playbackMode =
      transfer && (transfer.playbackMode === "audio" || transfer.playbackMode === "video")
        ? transfer.playbackMode
        : (priorSession?.playback_mode as "audio" | "video") || "audio";

    const { data: sessionRow, error: sessionErr } = await supabaseAdmin
      .from("connect_playback_sessions")
      .insert({
        profile_id: profileId,
        clerk_user_id: userId,
        active_device_id: createdDevice.id,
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
        state_version: 1,
        last_activity_at: nowIso,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("*")
      .single();

    if (sessionErr || !sessionRow) {
      throw sessionErr ?? new Error("Failed to create TV playback session.");
    }

    const hydratedSession = await hydrateConnectPlaybackSession(
      sessionRow as ConnectPlaybackSessionRow,
      false
    );

    return NextResponse.json(
      {
        success: true,
        device: {
          id: createdDevice.id,
          deviceName: createdDevice.device_name,
          deviceType: createdDevice.device_type,
          status: createdDevice.status,
        },
        session: hydratedSession,
      },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/pairing/claim] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to pair device." },
      { status: 500 }
    );
  }
}
