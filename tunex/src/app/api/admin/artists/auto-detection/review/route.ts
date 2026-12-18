import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { reviewDetectionResultsWorkflow } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: "approve" | "reject" | "approve_artist_all";
      resultIds?: string[];
      artistId?: string;
      reason?: string;
    };

    const action = body.action;
    if (!action || !["approve", "reject", "approve_artist_all"].includes(action)) {
      return NextResponse.json({ success: false, error: "Invalid review action" }, { status: 400 });
    }

    const result = await reviewDetectionResultsWorkflow({
      action,
      resultIds: Array.isArray(body.resultIds) ? body.resultIds : undefined,
      artistId: body.artistId,
      reason: body.reason,
      adminId: admin.supabase_user_id || null,
    });

    await logAdminActivity({
      adminId: admin.id,
      action: `artist_detection_${action}`,
      description: `Auto-detection review (${action})`,
      metadata: {
        result_ids: body.resultIds || [],
        artist_id: body.artistId || null,
        outcome: result,
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/review] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Review operation failed" },
      { status: 500 },
    );
  }
}
