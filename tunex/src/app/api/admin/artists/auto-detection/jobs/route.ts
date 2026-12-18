import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { createDetectionJob } from "@/lib/artists/auto-detection-service";
import { DETECTABLE_FIELD_NAMES, type DetectableFieldName } from "@/lib/artists/enrichment-validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      mode?: "all_missing" | "full_scan" | "missing_field" | "selected" | "retry_failed";
      missingField?: string;
      artistIds?: string[];
    };

    const mode = body.mode || "all_missing";
    if (!["all_missing", "full_scan", "missing_field", "selected", "retry_failed"].includes(mode)) {
      return NextResponse.json({ success: false, error: "Invalid detection mode" }, { status: 400 });
    }

    let missingField: DetectableFieldName | undefined;
    if (mode === "missing_field") {
      if (!body.missingField || !DETECTABLE_FIELD_NAMES.includes(body.missingField as DetectableFieldName)) {
        return NextResponse.json({ success: false, error: "Invalid missingField filter" }, { status: 400 });
      }
      missingField = body.missingField as DetectableFieldName;
    }

    const res = await createDetectionJob({
      mode,
      missingField,
      artistIds: Array.isArray(body.artistIds) ? body.artistIds : undefined,
      adminId: admin.supabase_user_id || null,
    });

    if (res.conflict) {
      return NextResponse.json(
        { success: false, conflict: true, activeJob: res.activeJob, error: res.error },
        { status: 409 },
      );
    }

    if (!res.success || !res.job) {
      return NextResponse.json(
        { success: false, error: res.error || "Unable to create detection job" },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true, job: res.job }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/jobs] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to start detection job" },
      { status: 500 },
    );
  }
}
