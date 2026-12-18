import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { getArtistDetectionSettings } from "@/lib/artists/detection-settings";
import {
  analyzeSongsAndCreditsDiscovery,
  linkOrCreateDiscoveredArtists,
} from "@/lib/artists/song-discovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const settings = await getArtistDetectionSettings();
    const report = await analyzeSongsAndCreditsDiscovery({
      similarityThreshold: settings.duplicateSimilarityThreshold,
    });
    return NextResponse.json({ success: true, report });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/song-discovery] GET failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Discovery scan failed" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      candidateKeys?: string[];
      includeProductionCredits?: boolean;
    };

    if (!Array.isArray(body.candidateKeys) || body.candidateKeys.length === 0) {
      return NextResponse.json(
        { success: false, error: "Select at least one discovered contributor" },
        { status: 400 },
      );
    }

    const result = await linkOrCreateDiscoveredArtists({
      candidateKeys: body.candidateKeys,
      includeProductionCredits: Boolean(body.includeProductionCredits),
      adminId: admin.supabase_user_id || null,
    });

    await logAdminActivity({
      adminId: admin.id,
      action: "artist_song_discovery_applied",
      description: `Song/credit artist discovery processed ${body.candidateKeys.length} contributor(s)`,
      metadata: result,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/song-discovery] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to apply discovery" },
      { status: 500 },
    );
  }
}
