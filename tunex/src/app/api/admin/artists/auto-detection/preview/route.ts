import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { detectArtistMissingFieldCandidates } from "@/lib/artists/enrichment";
import { getArtistDetectionSettings } from "@/lib/artists/detection-settings";
import { analyzeSongsAndCreditsDiscovery } from "@/lib/artists/song-discovery";
import { DETECTABLE_FIELD_NAMES, type DetectableFieldName } from "@/lib/artists/enrichment-validators";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      type?: "artist" | "sample_missing" | "song_discovery";
      artistIds?: string[];
      missingField?: string;
      limit?: number;
    };

    const settings = await getArtistDetectionSettings();

    if (body.type === "song_discovery") {
      const report = await analyzeSongsAndCreditsDiscovery({
        similarityThreshold: settings.duplicateSimilarityThreshold,
      });
      return NextResponse.json({
        success: true,
        previewType: "song_discovery",
        report,
      });
    }

    let targetIds = Array.isArray(body.artistIds) ? body.artistIds.filter(Boolean) : [];
    const targetFields: DetectableFieldName[] | undefined =
      body.missingField && DETECTABLE_FIELD_NAMES.includes(body.missingField as DetectableFieldName)
        ? [body.missingField as DetectableFieldName]
        : undefined;

    if (targetIds.length === 0) {
      const limit = Math.max(1, Math.min(body.limit ?? 3, 5));
      const { data: candidates } = await supabaseAdmin
        .from("artists")
        .select("id")
        .is("deleted_at", null)
        .order("last_enriched_at", { ascending: true, nullsFirst: true })
        .limit(limit);
      targetIds = (candidates || []).map((c) => c.id);
    } else {
      targetIds = targetIds.slice(0, 5);
    }

    const outcomes = [];
    for (const artistId of targetIds) {
      const outcome = await detectArtistMissingFieldCandidates(artistId, {
        targetFields,
        settings,
        previewOnly: true,
      });
      outcomes.push(outcome);
    }

    return NextResponse.json({
      success: true,
      previewType: "enrichment",
      outcomes,
    });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/preview] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Preview failed" },
      { status: 500 },
    );
  }
}
