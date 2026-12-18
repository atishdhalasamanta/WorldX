import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken } from "@/lib/admin/session-token";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("wx_admin_session")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, adminId } = body;

    if (!conversationId || !adminId) {
      return NextResponse.json({ error: "conversationId and adminId are required" }, { status: 400 });
    }

    const supabase = await getServerSupabaseClient();

    const { data, error } = await supabase
      .from("whatsapp_conversations")
      .update({ assigned_admin_id: adminId })
      .eq("id", conversationId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, conversation: data });
  } catch {
    return NextResponse.json({ error: "Failed to assign conversation" }, { status: 500 });
  }
}
