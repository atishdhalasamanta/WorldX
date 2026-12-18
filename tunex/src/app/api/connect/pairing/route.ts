import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  PAIRING_TTL_SECONDS,
  generateEphemeralSecret,
  generatePairingCode,
  hashSecret,
  normalizePairingCode,
  runConnectCleanup,
  timingSafeHexEqual,
} from "@/lib/connect/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TV_DEVICE_TYPES = new Set(["tv", "google_tv", "android_tv", "web_receiver", "other"]);

/**
 * POST /api/connect/pairing
 * Called by the TV Receiver page when opened. Creates a single-use, expiring pairing code.
 * The QR URL ONLY contains the pairing code (`/connect/pair?code=...`) — never auth tokens or secrets.
 */
export async function POST(request: NextRequest) {
  try {
    await runConnectCleanup();

    const body = (await request.json().catch(() => ({}))) as {
      deviceName?: unknown;
      deviceType?: unknown;
      platform?: unknown;
    };

    const deviceName =
      typeof body.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 64)
        : "TuneX Smart TV";
    const deviceType =
      typeof body.deviceType === "string" && ALLOWED_TV_DEVICE_TYPES.has(body.deviceType)
        ? body.deviceType
        : "tv";
    const platform =
      typeof body.platform === "string" && body.platform.trim()
        ? body.platform.trim().slice(0, 64)
        : "Smart TV Browser";

    const tvPollSecret = generateEphemeralSecret();
    const tvPollSecretHash = hashSecret(tvPollSecret);
    const expiresAt = new Date(Date.now() + PAIRING_TTL_SECONDS * 1000).toISOString();

    let createdRow: { id: string; pairing_code: string; expires_at: string } | null = null;
    let formattedCode = "";

    for (let attempt = 0; attempt < 5; attempt++) {
      const generated = generatePairingCode();
      const { data, error } = await supabaseAdmin
        .from("connect_pairing_sessions")
        .insert({
          pairing_code: generated.raw,
          tv_poll_secret_hash: tvPollSecretHash,
          device_name: deviceName,
          device_type: deviceType,
          platform,
          status: "pending",
          expires_at: expiresAt,
        })
        .select("id, pairing_code, expires_at")
        .single();

      if (!error && data) {
        createdRow = data as { id: string; pairing_code: string; expires_at: string };
        formattedCode = generated.formatted;
        break;
      }
    }

    if (!createdRow) {
      return NextResponse.json(
        { success: false, error: "Could not initialize pairing code." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        pairingId: createdRow.id,
        code: createdRow.pairing_code,
        formattedCode,
        expiresAt: createdRow.expires_at,
        qrPath: `/connect/pair?code=${encodeURIComponent(createdRow.pairing_code)}`,
        tvPollSecret,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (err) {
    console.error("[api/connect/pairing] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to generate TV pairing code." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/connect/pairing?code=...
 * Polled by the TV Receiver using its private `x-tunex-tv-poll-secret` header.
 * Once claimed by an authenticated user, returns the newly issued receiver credential ONCE and clears it from the pairing row.
 */
export async function GET(request: NextRequest) {
  try {
    const code = normalizePairingCode(request.nextUrl.searchParams.get("code"));
    const tvPollSecret = request.headers.get("x-tunex-tv-poll-secret")?.trim() || "";

    if (!code || !tvPollSecret) {
      return NextResponse.json(
        { success: false, error: "Missing pairing code or poll secret." },
        { status: 400 }
      );
    }

    const { data: row, error } = await supabaseAdmin
      .from("connect_pairing_sessions")
      .select(
        "id, pairing_code, tv_poll_secret_hash, status, expires_at, claimed_by_profile_id, paired_device_id, issued_receiver_secret"
      )
      .eq("pairing_code", code)
      .maybeSingle();

    if (error || !row) {
      return NextResponse.json(
        { success: false, status: "not_found", error: "Pairing session not found." },
        { status: 404 }
      );
    }

    if (!timingSafeHexEqual(hashSecret(tvPollSecret), String(row.tv_poll_secret_hash))) {
      return NextResponse.json(
        { success: false, status: "unauthorized", error: "Invalid pairing poll credential." },
        { status: 403 }
      );
    }

    const expired = new Date(String(row.expires_at)).getTime() <= Date.now();
    if (row.status === "pending" && expired) {
      await supabaseAdmin
        .from("connect_pairing_sessions")
        .update({ status: "expired", issued_receiver_secret: null })
        .eq("id", row.id);

      return NextResponse.json({
        success: true,
        status: "expired",
        expiresAt: row.expires_at,
      });
    }

    if (row.status === "expired" || row.status === "revoked") {
      return NextResponse.json({
        success: true,
        status: row.status,
        expiresAt: row.expires_at,
      });
    }

    if (row.status === "pending") {
      return NextResponse.json({
        success: true,
        status: "pending",
        expiresAt: row.expires_at,
      });
    }

    // Status is "claimed" — deliver issued_receiver_secret atomically at most once
    if (!row.issued_receiver_secret || !row.paired_device_id) {
      return NextResponse.json(
        {
          success: false,
          status: "already_collected",
          error: "Pairing credential already collected. Generate a new code if needed.",
        },
        { status: 410 }
      );
    }

    const receiverSecret = String(row.issued_receiver_secret);
    const { data: cleared } = await supabaseAdmin
      .from("connect_pairing_sessions")
      .update({ issued_receiver_secret: null })
      .eq("id", row.id)
      .eq("issued_receiver_secret", receiverSecret)
      .select("id")
      .maybeSingle();

    if (!cleared) {
      return NextResponse.json(
        { success: false, status: "already_collected", error: "Pairing credential already collected." },
        { status: 410 }
      );
    }

    let pairedAccount: { displayName: string; avatarUrl?: string | null } | null = null;
    if (row.claimed_by_profile_id) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("full_name, username, avatar_url, image_url")
        .eq("id", row.claimed_by_profile_id)
        .maybeSingle();

      if (profile) {
        pairedAccount = {
          displayName:
            (profile.full_name as string | null) ||
            (profile.username as string | null) ||
            "TuneX Listener",
          avatarUrl: (profile.avatar_url as string | null) || (profile.image_url as string | null) || null,
        };
      }
    }

    return NextResponse.json(
      {
        success: true,
        status: "claimed",
        deviceId: row.paired_device_id,
        receiverSecret,
        pairedAccount,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("[api/connect/pairing] GET error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to check pairing status." },
      { status: 500 }
    );
  }
}
