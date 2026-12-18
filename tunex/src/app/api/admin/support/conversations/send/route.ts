import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { verifySessionToken } from "@/lib/admin/session-token";
import { sendWhatsAppMessage } from "@/lib/whatsapp-service";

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
    const { conversation_id, body: messageBody, sender_type, direction, message_type } = body;

    if (!conversation_id || !messageBody) {
      return NextResponse.json({ error: "conversation_id and body are required" }, { status: 400 });
    }

    const supabase = await getServerSupabaseClient();

    const { data: conversation, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("*")
      .eq("id", conversation_id)
      .single();

    if (convError || !conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const payload = {
      conversation_id,
      sender_id: session.sub,
      sender_type: sender_type || "admin",
      direction: direction || "outbound",
      channel: conversation.channel || "web",
      message_type: message_type || "text",
      body: messageBody,
      status: "sent",
      metadata: {},
    };

    const { data: message, error: messageError } = await supabase
      .from("whatsapp_messages")
      .insert(payload)
      .select("*")
      .single();

    if (messageError) {
      return NextResponse.json({ error: messageError.message }, { status: 500 });
    }

    if (conversation.channel === "whatsapp" && conversation.phone_number) {
      const sendResult = await sendWhatsAppMessage(conversation.phone_number, messageBody);
      if (sendResult.success && sendResult.messageId) {
        await supabase
          .from("whatsapp_messages")
          .update({ status: "sent", whatsapp_message_id: sendResult.messageId })
          .eq("id", message.id);
      } else if (!sendResult.success) {
        await supabase
          .from("whatsapp_messages")
          .update({ status: "failed", error_message: sendResult.error })
          .eq("id", message.id);
      }
    }

    await supabase
      .from("whatsapp_conversations")
      .update({
        last_message_at: new Date().toISOString(),
        last_message_preview: messageBody.substring(0, 200),
      })
      .eq("id", conversation_id);

    const { data: updatedMessage } = await supabase
      .from("whatsapp_messages")
      .select("*")
      .eq("id", message.id)
      .single();

    return NextResponse.json({ message: updatedMessage }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
