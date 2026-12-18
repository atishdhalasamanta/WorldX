import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken } from "@/lib/admin/session-token";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("wx_admin_session")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await getServerSupabaseClient();
    const { data: conversations, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("status, unread_count");

    if (convError) {
      return NextResponse.json({ error: convError.message }, { status: 500 });
    }

    const { count: totalMessages, error: msgError } = await supabase
      .from("whatsapp_messages")
      .select("*", { count: "exact", head: true });

    if (msgError) {
      return NextResponse.json({ error: msgError.message }, { status: 500 });
    }

    const convs = conversations || [];
    const stats = {
      total: convs.length,
      open: convs.filter((c) => c.status === "open").length,
      closed: convs.filter((c) => c.status === "closed").length,
      totalMessages: totalMessages || 0,
      unreadTotal: convs.reduce((sum, c) => sum + (c.unread_count || 0), 0),
    };

    return NextResponse.json({ stats });
  } catch {
    return NextResponse.json({ error: "Failed to load stats" }, { status: 500 });
  }
}
