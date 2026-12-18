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
    const status = request.nextUrl.searchParams.get("status") || undefined;
    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "50"), 100);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    const result = await fetchConversations(status, limit, offset);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result.conversations || []);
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
    const { phone_number, name, metadata } = body;

    if (!phone_number) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
    }

    const payload: CreateConversationPayload = {
      channel: "whatsapp",
      phone_number,
      name: name || undefined,
      user_id: user.id,
      metadata: metadata || {},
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
    const { id, status, name, metadata, unread_count } = body;

    if (!id) {
      return NextResponse.json({ error: "Conversation ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (status !== undefined) updates.status = status;
    if (name !== undefined) updates.name = name;
    if (metadata !== undefined) updates.metadata = metadata;
    if (unread_count !== undefined) updates.unread_count = unread_count;

    const result = await updateConversation(id, updates);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json(result.conversation);
  } catch {
    return NextResponse.json({ error: "Failed to update conversation" }, { status: 500 });
  }
}
