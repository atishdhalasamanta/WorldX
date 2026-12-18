import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { mergeArtistsWorkflow } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      primaryId?: string;
      duplicateId?: string;
      mergedFields?: Record<string, unknown>;
    };

    if (!body.primaryId || !body.duplicateId) {
      return NextResponse.json(
        { success: false, error: "primaryId and duplicateId are required" },
        { status: 400 },
      );
    }

    const result = await mergeArtistsWorkflow({
      primaryId: body.primaryId,
      duplicateId: body.duplicateId,
      mergedFields: body.mergedFields,
      adminId: admin.supabase_user_id || null,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Merge failed" },
        { status: 400 },
      );
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "artist_duplicate_merged",
      description: `Merged duplicate artist ${body.duplicateId} into ${body.primaryId}`,
      metadata: {
        primary_id: body.primaryId,
        duplicate_id: body.duplicateId,
        summary: result.summary,
      },
    });

    return NextResponse.json({ success: true, summary: result.summary });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/merge] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Merge operation failed" },
      { status: 500 },
    );
  }
}
