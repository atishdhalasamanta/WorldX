import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import {
  getArtistDetectionSettings,
  saveArtistDetectionSettings,
} from "@/lib/artists/detection-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  const settings = await getArtistDetectionSettings();
  return NextResponse.json({ success: true, settings });
}

export async function PUT(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const result = await saveArtistDetectionSettings(body, {
      id: admin.id,
      name: admin.full_name,
      supabase_user_id: admin.supabase_user_id || null,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Invalid settings" },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true, settings: result.settings });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/settings] PUT failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to save settings" },
      { status: 500 },
    );
  }
}
