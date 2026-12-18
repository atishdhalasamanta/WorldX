import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import {
  getMessages as fetchMessages,
  createMessage,
  updateMessageStatus,
  CreateMessagePayload,
} from "@/lib/whatsapp";
import { sendWhatsAppMessage } from "@/lib/whatsapp-service";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabaseClient();

    const limit = Math.min(parseInt(request.nextUrl.searchParams.get("limit") || "100"), 200);
    const offset = parseInt(request.nextUrl.searchParams.get("offset") || "0");

    const { data: conversation, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("*")
      .eq("id", id)
      .single();

    if (convError || !conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const result = await fetchMessages(id, limit, offset);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    if (result.messages && result.messages.length > 0) {
      await supabase
        .from("whatsapp_conversations")
        .update({ unread_count: 0 })
        .eq("id", id);
    }

    return NextResponse.json({
      conversation,
      messages: result.messages || [],
    });
  } catch {
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: conversation, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("*")
      .eq("id", id)
      .single();

    if (convError || !conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const body = await request.json();
    const {
      sender_id,
      sender_type,
      direction,
      message_type,
      body: messageBody,
      media_url,
      media_mime_type,
      caption,
      status,
      whatsapp_message_id,
      metadata,
    } = body;

    if (!messageBody || !sender_id || !direction) {
      return NextResponse.json({ error: "Message body, sender_id, and direction are required" }, { status: 400 });
    }

    const payload: CreateMessagePayload = {
      conversation_id: id,
      sender_id,
      sender_type: sender_type || "admin",
      direction: direction || "outbound",
      channel: conversation.channel,
      message_type: message_type || "text",
      body: messageBody,
      media_url,
      media_mime_type,
      caption,
      status: status || "sent",
      whatsapp_message_id,
      metadata,
    };

    const result = await createMessage(payload);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    if (result.message && result.message.status === "sent" && conversation.phone_number) {
      const sendResult = await sendWhatsAppMessage(conversation.phone_number, messageBody);
      if (sendResult.success && sendResult.messageId) {
        await updateMessageStatus(result.message.id, "sent", sendResult.messageId);
      } else if (!sendResult.success) {
        await updateMessageStatus(result.message.id, "failed", undefined, sendResult.error);
      }
    }

    await supabase
      .from("whatsapp_conversations")
      .update({
        last_message_at: new Date().toISOString(),
        last_message_preview: messageBody.substring(0, 200),
      })
      .eq("id", id);

    const updatedMessage = result.message
      ? await updateMessageStatus(result.message.id, result.message.status, result.message.whatsapp_message_id || undefined)
      : result;

    return NextResponse.json(updatedMessage.message || result.message, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
