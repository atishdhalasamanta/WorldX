import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { pauseOrCancelDetectionJob } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ jobId: string }> },
) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const { jobId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { mode?: "paused" | "cancelled" };
    const targetStatus = body.mode === "cancelled" ? "cancelled" : "paused";

    const result = await pauseOrCancelDetectionJob(
      jobId,
      targetStatus,
      admin.supabase_user_id || null,
    );

    if (!result.success || !result.job) {
      return NextResponse.json(
        { success: false, error: result.error || "Active job not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, job: result.job });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to pause/cancel job" },
      { status: 500 },
    );
  }
}
