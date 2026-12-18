import { NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { getAutoDetectionOverviewData } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const data = await getAutoDetectionOverviewData();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection] GET failed:", err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to load auto-detection overview",
      },
      { status: 500 },
    );
  }
}
