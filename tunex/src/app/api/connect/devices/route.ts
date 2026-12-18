import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedPlaybackUserId } from "@/lib/playback/server-auth";
import {
  ensureConnectProfileId,
  hydrateConnectPlaybackSession,
  mapDeviceRowToDTO,
  runConnectCleanup,
  type ConnectDeviceRow,
  type ConnectPlaybackSessionRow,
} from "@/lib/connect/server";
import type { ConnectDeviceType, ConnectReceiverKind } from "@/lib/connect/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_DEVICE_TYPES = new Set<ConnectDeviceType>([
  "tv",
  "chromecast",
  "google_tv",
  "android_tv",
  "speaker",
  "airplay",
  "desktop",
  "mobile",
  "tablet",
  "web_receiver",
  "other",
]);

const VALID_RECEIVER_KINDS = new Set<ConnectReceiverKind>([
  "web_receiver",
  "google_cast",
  "airplay",
  "browser_device",
  "audio_sink",
]);

/**
 * GET /api/connect/devices
 * Returns the authenticated user's real paired/registered TuneX Connect devices and active session.
 */
export async function GET(request: NextRequest) {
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

    const currentClientDeviceId = request.nextUrl.searchParams.get("clientDeviceId");

    const [{ data: deviceRows, error: devErr }, { data: activeSessionRow }] = await Promise.all([
      supabaseAdmin
        .from("connect_devices")
        .select("*")
        .eq("profile_id", profileId)
        .neq("status", "revoked")
        .order("last_active_at", { ascending: false })
        .limit(30),
      supabaseAdmin
        .from("connect_playback_sessions")
        .select("*")
        .eq("profile_id", profileId)
        .in("status", ["active", "paused"])
        .order("last_activity_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (devErr) throw devErr;

    const typedSession = (activeSessionRow as ConnectPlaybackSessionRow | null) ?? null;
    const hydratedSession = typedSession
      ? await hydrateConnectPlaybackSession(typedSession, false)
      : null;

    const activeSongSummary = hydratedSession?.currentSong
      ? {
          id: hydratedSession.currentSong.id,
          title: hydratedSession.currentSong.title,
          artist: hydratedSession.currentSong.artist,
          image: hydratedSession.currentSong.image,
        }
      : null;

    const devices = ((deviceRows || []) as ConnectDeviceRow[]).map((row) =>
      mapDeviceRowToDTO(row, typedSession, activeSongSummary, currentClientDeviceId)
    );

    return NextResponse.json(
      {
        success: true,
        devices,
        activeSession: hydratedSession,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/devices] GET error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load TuneX Connect devices." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/connect/devices
 * Registers or refreshes the current browser/Cast/AirPlay device for the authenticated user.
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
      deviceName?: unknown;
      deviceType?: unknown;
      receiverKind?: unknown;
      clientDeviceId?: unknown;
      platform?: unknown;
      browser?: unknown;
      capabilities?: Record<string, unknown>;
    } | null;

    const deviceName =
      typeof body?.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 64)
        : "TuneX Browser";

    const deviceType: ConnectDeviceType =
      typeof body?.deviceType === "string" && VALID_DEVICE_TYPES.has(body.deviceType as ConnectDeviceType)
        ? (body.deviceType as ConnectDeviceType)
        : "desktop";

    const receiverKind: ConnectReceiverKind =
      typeof body?.receiverKind === "string" &&
      VALID_RECEIVER_KINDS.has(body.receiverKind as ConnectReceiverKind)
        ? (body.receiverKind as ConnectReceiverKind)
        : "browser_device";

    const clientDeviceId =
      typeof body?.clientDeviceId === "string" && body.clientDeviceId.trim()
        ? body.clientDeviceId.trim().slice(0, 128)
        : null;

    const nowIso = new Date().toISOString();

    if (clientDeviceId) {
      const { data: existing } = await supabaseAdmin
        .from("connect_devices")
        .select("*")
        .eq("profile_id", profileId)
        .eq("client_device_id", clientDeviceId)
        .maybeSingle();

      if (existing) {
        const nextStatus = existing.status === "connected" ? "connected" : "available";
        const { data: updated, error: updateErr } = await supabaseAdmin
          .from("connect_devices")
          .update({
            device_name: deviceName,
            device_type: deviceType,
            receiver_kind: receiverKind,
            platform: typeof body?.platform === "string" ? body.platform.slice(0, 64) : existing.platform,
            browser: typeof body?.browser === "string" ? body.browser.slice(0, 64) : existing.browser,
            capabilities: body?.capabilities ?? existing.capabilities ?? {},
            status: nextStatus,
            last_active_at: nowIso,
          })
          .eq("id", existing.id)
          .select("*")
          .single();

        if (updateErr) throw updateErr;

        return NextResponse.json({
          success: true,
          device: mapDeviceRowToDTO(updated as ConnectDeviceRow, null, null, clientDeviceId),
        });
      }
    }

    const { data: created, error: insertErr } = await supabaseAdmin
      .from("connect_devices")
      .insert({
        profile_id: profileId,
        clerk_user_id: userId,
        device_name: deviceName,
        device_type: deviceType,
        receiver_kind: receiverKind,
        client_device_id: clientDeviceId,
        platform: typeof body?.platform === "string" ? body.platform.slice(0, 64) : null,
        browser: typeof body?.browser === "string" ? body.browser.slice(0, 64) : null,
        capabilities: body?.capabilities ?? {},
        status: "available",
        last_active_at: nowIso,
      })
      .select("*")
      .single();

    if (insertErr) throw insertErr;

    return NextResponse.json(
      {
        success: true,
        device: mapDeviceRowToDTO(created as ConnectDeviceRow, null, null, clientDeviceId),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/connect/devices] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to register Connect device." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/connect/devices?deviceId=...
 * Disconnects and revokes a device, invalidating its receiver secret and stopping any active session on it.
 */
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getAuthenticatedPlaybackUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await ensureConnectProfileId(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    const deviceId = request.nextUrl.searchParams.get("deviceId")?.trim();
    if (!deviceId) {
      return NextResponse.json({ success: false, error: "deviceId is required" }, { status: 400 });
    }

    const { data: revoked, error: revokeErr } = await supabaseAdmin
      .from("connect_devices")
      .update({
        status: "revoked",
        receiver_secret_hash: null,
        last_active_at: new Date().toISOString(),
      })
      .eq("id", deviceId)
      .eq("profile_id", profileId)
      .select("id")
      .maybeSingle();

    if (revokeErr) throw revokeErr;
    if (!revoked) {
      return NextResponse.json({ success: false, error: "Device not found" }, { status: 404 });
    }

    await supabaseAdmin
      .from("connect_playback_sessions")
      .update({
        status: "disconnected",
        is_playing: false,
      })
      .eq("profile_id", profileId)
      .eq("active_device_id", deviceId)
      .in("status", ["active", "paused"]);

    return NextResponse.json({ success: true, deviceId });
  } catch (err) {
    console.error("[api/connect/devices] DELETE error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to disconnect device." },
      { status: 500 }
    );
  }
}
