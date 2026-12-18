import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { resumeOrRetryDetectionJob } from "@/lib/artists/auto-detection-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string }> },
) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const { jobId } = await context.params;
    const res = await resumeOrRetryDetectionJob(jobId, admin.supabase_user_id || null);

    if (!res.success || !res.job) {
      return NextResponse.json(
        { success: false, error: res.error || "Failed to retry job" },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true, job: res.job });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/jobs/retry] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to retry job" },
      { status: 500 },
    );
  }
}
