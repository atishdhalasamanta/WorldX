import "server-only";

import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const DETECTION_SETTINGS_KEY = "artist_auto_detection_settings";

export const detectionSourcesSchema = z.object({
  musicbrainz: z.boolean().default(true),
  wikidata: z.boolean().default(true),
  wikipedia: z.boolean().default(true),
  wikimedia_commons: z.boolean().default(true),
  deezer: z.boolean().default(true),
  official_website: z.boolean().default(true),
  song_credits: z.boolean().default(true),
});

export const artistDetectionSettingsSchema = z.object({
  enabledSources: detectionSourcesSchema.default({
    musicbrainz: true,
    wikidata: true,
    wikipedia: true,
    wikimedia_commons: true,
    deezer: true,
    official_website: true,
    song_credits: true,
  }),
  confidenceThreshold: z.number().min(0.5).max(0.99).default(0.85),
  duplicateSimilarityThreshold: z.number().min(0.7).max(0.98).default(0.84),
  automaticEnrichment: z.boolean().default(false),
  manualApprovalRequired: z.boolean().default(true),
  batchSize: z.number().int().min(1).max(8).default(4),
  retryLimit: z.number().int().min(0).max(5).default(2),
  scanFrequency: z.enum(["manual", "hourly", "daily", "weekly"]).default("manual"),
  imageValidationEnabled: z.boolean().default(true),
  socialVerificationEnabled: z.boolean().default(true),
});

export type ArtistDetectionSettings = z.infer<typeof artistDetectionSettingsSchema>;

export const DEFAULT_DETECTION_SETTINGS: ArtistDetectionSettings =
  artistDetectionSettingsSchema.parse({});

export async function getArtistDetectionSettings(): Promise<ArtistDetectionSettings> {
  try {
    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", DETECTION_SETTINGS_KEY)
      .maybeSingle();

    if (error || !data?.value) {
      return DEFAULT_DETECTION_SETTINGS;
    }

    const parsed = artistDetectionSettingsSchema.safeParse(data.value);
    if (!parsed.success) {
      return DEFAULT_DETECTION_SETTINGS;
    }
    return parsed.data;
  } catch {
    return DEFAULT_DETECTION_SETTINGS;
  }
}

export async function saveArtistDetectionSettings(
  input: unknown,
  admin: { id: string; name?: string | null; supabase_user_id?: string | null },
): Promise<{ success: boolean; settings?: ArtistDetectionSettings; error?: string }> {
  const parsed = artistDetectionSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }

  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from("app_settings").upsert(
    {
      key: DETECTION_SETTINGS_KEY,
      value: parsed.data,
      category: "artists",
      description: "Configuration for TuneX Artist Auto-Detection & Enrichment Command Center",
      is_public: false,
      updated_by: admin.supabase_user_id || null,
      updated_by_name: admin.name || "Admin",
      updated_at: now,
    },
    { onConflict: "key" },
  );

  if (error) {
    return { success: false, error: error.message };
  }

  await supabaseAdmin.from("artist_detection_logs").insert({
    raw_name: "Detection Settings",
    normalized_name: "detection_settings",
    role: "primary",
    action: "settings_updated",
    source: "admin_settings",
    details: {
      confidenceThreshold: parsed.data.confidenceThreshold,
      duplicateSimilarityThreshold: parsed.data.duplicateSimilarityThreshold,
      batchSize: parsed.data.batchSize,
      retryLimit: parsed.data.retryLimit,
      scanFrequency: parsed.data.scanFrequency,
      enabledSources: parsed.data.enabledSources,
    },
    created_by: admin.supabase_user_id || null,
  });

  return { success: true, settings: parsed.data };
}
