import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken } from "@/lib/admin/session-token";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("wx_admin_session")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = await getServerSupabaseClient();

    const body = await request.json();
    const { status, name, unread_count } = body;

    const updates: Record<string, unknown> = {};
    if (status !== undefined) updates.status = status;
    if (name !== undefined) updates.name = name;
    if (unread_count !== undefined) updates.unread_count = unread_count;

    const { data, error } = await supabase
      .from("whatsapp_conversations")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, conversation: data });
  } catch {
    return NextResponse.json({ error: "Failed to update conversation" }, { status: 500 });
  }
}
