import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken } from "@/lib/admin/session-token";
import type { WhatsAppConversation } from "@/lib/whatsapp";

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
    const status = request.nextUrl.searchParams.get("status") || "all";
    const search = request.nextUrl.searchParams.get("search") || "";
    const assigned = request.nextUrl.searchParams.get("assigned") || "all";
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "50"), 100);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    let query = supabase
      .from("whatsapp_conversations")
      .select("*", { count: "exact" })
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (status !== "all") {
      query = query.eq("status", status);
    }

    if (search) {
      query = query.or(`phone_number.ilike.%${search}%,contact_name.ilike.%${search}%,name.ilike.%${search}%`);
    }

    if (assigned === "unassigned") {
      query = query.is("assigned_admin_id", null);
    } else if (assigned === "mine") {
      query = query.eq("assigned_admin_id", session.sub);
    }

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const conversations = (data || []) as WhatsAppConversation[];
    const unreadTotal = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);

    return NextResponse.json({ conversations, unreadTotal, total: count || 0 });
  } catch {
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}
