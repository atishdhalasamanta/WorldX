import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { processDetectionJobBatch } from "@/lib/artists/auto-detection-service";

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
    const body = (await req.json().catch(() => ({}))) as { batchSize?: number };

    const result = await processDetectionJobBatch(jobId, {
      batchSize: typeof body.batchSize === "number" ? body.batchSize : 4,
      adminId: admin.supabase_user_id || null,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          job: result.job,
          done: result.done,
          error: result.error || "Batch processing failed",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/jobs/process] POST failed:", err);
    return NextResponse.json(
      { success: false, done: true, error: err instanceof Error ? err.message : "Batch process error" },
      { status: 500 },
    );
  }
}
