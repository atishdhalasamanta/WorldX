import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { getWhatsAppConfig, sendWhatsAppMessage } from "@/lib/whatsapp-service";
import crypto from "crypto";

function verifyMetaSignature(
  payload: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) return false;

  const expectedSignature = crypto
    .createHmac("sha256", appSecret)
    .update(payload)
    .digest("hex");

  const expected = `sha256=${expectedSignature}`;

  try {
    const providedBuf = Buffer.from(signatureHeader);
    const expectedBuf = Buffer.from(expected);
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const { webhookVerifyToken } = getWhatsAppConfig();

  if (mode === "subscribe" && token && webhookVerifyToken && token === webhookVerifyToken) {
    return new NextResponse(challenge || "", { status: 200 });
  }

  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { phoneNumberId, accessToken, appSecret } = getWhatsAppConfig();

    if (!phoneNumberId || !accessToken) {
      return NextResponse.json({ error: "WhatsApp credentials not configured" }, { status: 500 });
    }

    const signatureHeader = request.headers.get("x-hub-signature-256");
    if (appSecret && signatureHeader) {
      const isValid = verifyMetaSignature(rawBody, signatureHeader, appSecret);
      if (!isValid) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
      }
    }

    const entry = (body.entry as Array<Record<string, unknown>> | undefined)?.[0];
    const changes = (entry?.changes as Array<Record<string, unknown>> | undefined)?.[0];
    const value = changes?.value as Record<string, unknown> | undefined;

    const messages = value?.messages as Array<Record<string, unknown>> | undefined;
    const statuses = value?.statuses as Array<Record<string, unknown>> | undefined;
    const contacts = value?.contacts as Array<Record<string, unknown>> | undefined;

    if ((!messages || messages.length === 0) && (!statuses || statuses.length === 0)) {
      return NextResponse.json({ status: "ignored" });
    }

    const supabase = await getServerSupabaseClient();
    const contactMap = new Map<string, { name: string | null }>();
    if (contacts) {
      for (const contact of contacts) {
        const waId = (contact.wa_id as string | undefined) || "";
        const profile = (contact.profile as Record<string, unknown> | undefined) || {};
        contactMap.set(waId, { name: (profile.name as string) || null });
      }
    }

    if (messages && messages.length > 0) {
      for (const msg of messages) {
        const fromNumber = (msg.from as string) || "";
        const messageId = (msg.id as string) || "";
        const messageType = (msg.type as string) || "text";
        const timestamp = msg.timestamp
          ? new Date(parseInt(msg.timestamp as string) * 1000).toISOString()
          : new Date().toISOString();

        const contactInfo = contactMap.get(fromNumber) || { name: null };

        const { data: existingMessage } = await supabase
          .from("whatsapp_messages")
          .select("id")
          .eq("whatsapp_message_id", messageId)
          .maybeSingle();

        if (existingMessage) {
          continue;
        }

        let bodyText = "";
        if (messageType === "text") {
          const textObj = (msg as Record<string, unknown>).text as Record<string, unknown> | undefined;
          bodyText = (textObj?.body as string) || "";
        } else if (messageType === "image") {
          const imageObj = (msg as Record<string, unknown>).image as Record<string, unknown> | undefined;
          bodyText = (imageObj?.caption as string) || "[Image]";
        } else if (messageType === "audio") {
          bodyText = "[Audio]";
        } else if (messageType === "video") {
          const videoObj = (msg as Record<string, unknown>).video as Record<string, unknown> | undefined;
          bodyText = (videoObj?.caption as string) || "[Video]";
        } else if (messageType === "document") {
          const docObj = (msg as Record<string, unknown>).document as Record<string, unknown> | undefined;
          bodyText = `[Document: ${(docObj?.filename as string) || "file"}]`;
        } else if (messageType === "location") {
          const loc = (msg as Record<string, unknown>).location as Record<string, unknown> | undefined;
          bodyText = `[Location: ${loc?.latitude}, ${loc?.longitude}]`;
        } else if (messageType === "template") {
          const templateObj = (msg as Record<string, unknown>).template as Record<string, unknown> | undefined;
          bodyText = ((templateObj?.body as Record<string, unknown>)?.text as string) || "[Template]";
        } else {
          bodyText = `[${messageType}]`;
        }

        const { data: existingConversation } = await supabase
          .from("whatsapp_conversations")
          .select("*")
          .eq("phone_number", fromNumber)
          .eq("channel", "whatsapp")
          .maybeSingle();

        let conversationId: string;

        if (existingConversation) {
          conversationId = existingConversation.id;
          await supabase
            .from("whatsapp_conversations")
            .update({
              last_message_at: timestamp,
              last_message_preview: bodyText.substring(0, 200),
              unread_count: (existingConversation.unread_count || 0) + 1,
              contact_name: contactInfo.name || existingConversation.contact_name,
            })
            .eq("id", conversationId);
        } else {
          const { data: newConversation, error: convError } = await supabase
            .from("whatsapp_conversations")
            .insert({
              phone_number: fromNumber,
              name: contactInfo.name,
              contact_name: contactInfo.name,
              channel: "whatsapp",
              last_message_at: timestamp,
              last_message_preview: bodyText.substring(0, 200),
              unread_count: 1,
            })
            .select("id")
            .single();

          if (convError || !newConversation) {
            console.error("Failed to create WhatsApp conversation:", convError);
            continue;
          }
          conversationId = newConversation.id;
        }

        await supabase.from("whatsapp_messages").insert({
          conversation_id: conversationId,
          sender_id: fromNumber,
          sender_type: "user",
          direction: "inbound",
          channel: "whatsapp",
          message_type: messageType,
          body: bodyText,
          status: "received",
          whatsapp_message_id: messageId,
          metadata: {
            raw_message: msg,
            contact_name: contactInfo.name,
          },
        });
      }
    }

    if (statuses && statuses.length > 0) {
      for (const statusEvent of statuses) {
        const statusType = (statusEvent.status as string) || "sent";
        const messageId = (statusEvent.id as string) || "";
        const timestamp = statusEvent.timestamp
          ? new Date(parseInt(statusEvent.timestamp as string) * 1000).toISOString()
          : new Date().toISOString();

        let mappedStatus = "sent";
        if (statusType === "delivered") mappedStatus = "delivered";
        else if (statusType === "read") mappedStatus = "read";
        else if (statusType === "failed") mappedStatus = "failed";

        const { data: message } = await supabase
          .from("whatsapp_messages")
          .select("id, conversation_id")
          .eq("whatsapp_message_id", messageId)
          .maybeSingle();

        if (message) {
          await supabase
            .from("whatsapp_messages")
            .update({
              status: mappedStatus,
              updated_at: timestamp,
            })
            .eq("id", message.id);

          if (mappedStatus === "delivered" || mappedStatus === "read") {
            await supabase
              .from("whatsapp_conversations")
              .update({ updated_at: timestamp })
              .eq("id", message.conversation_id);
          }
        }
      }
    }

    return NextResponse.json({ status: "processed" });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

export { sendWhatsAppMessage };
