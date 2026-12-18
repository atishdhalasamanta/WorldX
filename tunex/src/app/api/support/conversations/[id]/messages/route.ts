import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { getMessages as fetchMessages, createMessage } from "@/lib/whatsapp";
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

    const messages = result.messages || [];

    if (messages.length > 0 && conversation.channel === "web") {
      await supabase
        .from("whatsapp_conversations")
        .update({ unread_count: 0 })
        .eq("id", id);
    }

    return NextResponse.json({
      conversation,
      messages,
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
      attachment_url,
      attachment_mime_type,
      attachment_name,
    } = body;

    if (!messageBody || !sender_id || !direction) {
      return NextResponse.json(
        { error: "Message body, sender_id, and direction are required" },
        { status: 400 }
      );
    }

    const isAdmin = sender_type === "admin";

    const payload = {
      conversation_id: id,
      sender_id,
      sender_type: sender_type || "user",
      direction: direction || "outbound",
      channel: conversation.channel,
      message_type: message_type || "text",
      body: messageBody,
      media_url: media_url || null,
      media_mime_type: media_mime_type || null,
      caption: caption || null,
      status: status || "sent",
      whatsapp_message_id: whatsapp_message_id || null,
      metadata: metadata || {},
      attachment_url: attachment_url || null,
      attachment_mime_type: attachment_mime_type || null,
      attachment_name: attachment_name || null,
    };

    const result = await createMessage(payload);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    if (conversation.channel === "whatsapp" && !isAdmin && conversation.phone_number) {
      const sendResult = await sendWhatsAppMessage(conversation.phone_number, messageBody);
      if (sendResult.success && sendResult.messageId) {
        await createMessage({
          ...payload,
          direction: "outbound",
          sender_type: "admin",
          status: "sent",
          whatsapp_message_id: sendResult.messageId,
        });
      }
    }

    await supabase
      .from("whatsapp_conversations")
      .update({
        last_message_at: new Date().toISOString(),
        last_message_preview: messageBody.substring(0, 200),
      })
      .eq("id", id);

    return NextResponse.json(result.message, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
