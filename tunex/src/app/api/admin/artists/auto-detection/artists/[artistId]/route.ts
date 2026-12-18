import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { getArtistFullDetailWorkflow } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ artistId: string }> },
) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const { artistId } = await context.params;
    const res = await getArtistFullDetailWorkflow(artistId);
    if (!res.success || !res.detail) {
      return NextResponse.json(
        { success: false, error: res.error || "Artist not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true, detail: res.detail });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/artists/[artistId]] GET failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load artist details" },
      { status: 500 },
    );
  }
}
