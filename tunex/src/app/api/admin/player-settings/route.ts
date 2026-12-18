import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/admin/session-token";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAdminActivity } from "@/lib/admin-activity";

const FEATURE_KEYS = [
  "sleep_timer",
  "connect_device",
  "lyrics",
  "download",
  "queue",
  "theater_mode",
  "crossfade",
  "waveform",
  "smart_dj",
  "radio",
  "mood_radio",
  "fusion",
  "tunex_jam",
] as const;

type FeatureKey = (typeof FEATURE_KEYS)[number];
type FeatureConfig = Record<FeatureKey, { enabled: boolean }>;

function isFeatureConfig(value: unknown): value is FeatureConfig {
  if (!value || typeof value !== "object") return false;
  return FEATURE_KEYS.every((key) => {
    const entry = (value as Record<string, unknown>)[key];
    return Boolean(entry) && typeof entry === "object" &&
      typeof (entry as { enabled?: unknown }).enabled === "boolean";
  });
}

export async function PUT(request: NextRequest) {
  const session = verifySessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value ?? "");
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json() as {
      playerFeaturesConfig?: unknown;
      sleepTimerConfig?: unknown;
    };

    const playerFeaturesConfig = body.playerFeaturesConfig;
    const sleepTimerConfig = body.sleepTimerConfig;
    if (!isFeatureConfig(playerFeaturesConfig) || !sleepTimerConfig || typeof sleepTimerConfig !== "object") {
      return NextResponse.json({ error: "Invalid player settings" }, { status: 400 });
    }

    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admin_accounts")
      .select("id")
      .eq("email", session.email)
      .maybeSingle();
    if (adminError || !admin) {
      return NextResponse.json({ error: "Admin account not found" }, { status: 403 });
    }

    const { data: existing } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "player_features_config")
      .maybeSingle();

    const [featuresResult, sleepResult] = await Promise.all([
      supabaseAdmin.from("app_settings").upsert({
        key: "player_features_config",
        value: playerFeaturesConfig,
        category: "player",
        description: "Centralized player feature availability configuration controlled by Admin Dashboard",
        is_public: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" }),
      supabaseAdmin.from("app_settings").upsert({
        key: "sleep_timer_config",
        value: sleepTimerConfig,
        category: "player",
        description: "Global Sleep Timer configuration for TuneX player",
        is_public: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" }),
    ]);

    if (featuresResult.error || sleepResult.error) {
      throw featuresResult.error ?? sleepResult.error;
    }

    const previous = existing?.value as Partial<FeatureConfig> | null;
    const changed = FEATURE_KEYS.filter(
      (key) => previous?.[key]?.enabled !== playerFeaturesConfig[key].enabled
    );
    await Promise.all(changed.map((key) => logAdminActivity({
      adminId: admin.id,
      action: "player_feature_updated",
      description: `Music player ${key} ${playerFeaturesConfig[key].enabled ? "enabled" : "disabled"}`,
      metadata: {
        feature: key,
        previous: previous?.[key]?.enabled ?? null,
        current: playerFeaturesConfig[key].enabled,
      },
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: request.headers.get("user-agent"),
    })));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[player-settings] update failed", error);
    return NextResponse.json({ error: "Failed to save player settings" }, { status: 500 });
  }
}
