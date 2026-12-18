import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import {
  getConversations as fetchConversations,
  createConversation,
  updateConversation,
  CreateConversationPayload,
} from "@/lib/whatsapp";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const channel = request.nextUrl.searchParams.get("channel") || undefined;
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "50"), 100);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    const result = await fetchConversations(undefined, limit, offset);

    if (result.success && result.conversations) {
      const filtered = channel
        ? result.conversations.filter((c) => c.channel === channel || c.user_id === user.id)
        : result.conversations.filter((c) => c.user_id === user.id || c.channel === "whatsapp");
      return NextResponse.json(filtered);
    }

    return NextResponse.json({ error: result.error }, { status: 500 });
  } catch {
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, contact_name } = body;

    const payload: CreateConversationPayload = {
      channel: "web",
      user_id: user.id,
      name: name || undefined,
      contact_name: contact_name || undefined,
    };

    const result = await createConversation(payload);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result.conversation, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, status, name, metadata, unread_count, assigned_admin_id } = body;

    if (!id) {
      return NextResponse.json({ error: "Conversation ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (status !== undefined) updates.status = status;
    if (name !== undefined) updates.name = name;
    if (metadata !== undefined) updates.metadata = metadata;
    if (unread_count !== undefined) updates.unread_count = unread_count;
    if (assigned_admin_id !== undefined) updates.assigned_admin_id = assigned_admin_id;

    const result = await updateConversation(id, updates);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result.conversation);
  } catch {
    return NextResponse.json({ error: "Failed to update conversation" }, { status: 500 });
  }
}
