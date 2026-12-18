import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
    }

    const body = await req.json();
    const { entityId, entityType, field, newUrl } = body;

    if (!entityId || !entityType || !field || !newUrl) {
      return NextResponse.json(
        { success: false, error: "Missing required parameters: entityId, entityType, field, newUrl" },
        { status: 400 }
      );
    }

    const table = entityType === "song" ? "songs" : entityType === "artist" ? "artists" : "albums";
    const updatePayload: Record<string, unknown> = {
      [field]: newUrl,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin
      .from(table)
      .update(updatePayload)
      .eq("id", entityId);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "updated",
      description: `Replaced ${field} for ${entityType} ${entityId}`,
      metadata: {
        entityId,
        entityType,
        field,
        newUrl,
        reason: "safe_media_replacement",
      },
    });

    return NextResponse.json({ success: true, message: "Media asset safely replaced" });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Media replacement failure" },
      { status: 500 }
    );
  }
}
