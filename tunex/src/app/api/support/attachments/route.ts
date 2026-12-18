import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import supabaseAdmin from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const conversationId = formData.get("conversationId") as string | null;

    if (!file || !conversationId) {
      return NextResponse.json({ error: "File and conversationId are required" }, { status: 400 });
    }

    const { data: conversation, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("user_id, channel")
      .eq("id", conversationId)
      .single();

    if (convError || !conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const adminSupabase = supabaseAdmin;
    const fileExt = file.name.split(".").pop();
    const fileName = `support/${conversationId}/${Date.now()}.${fileExt}`;
    const mimeType = file.type;

    const { error: uploadError } = await adminSupabase.storage
      .from("uploads")
      .upload(fileName, file, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
    }

    const { data: { publicUrl } } = adminSupabase.storage
      .from("uploads")
      .getPublicUrl(fileName);

    const { data: message, error: messageError } = await supabase
      .from("whatsapp_messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        sender_type: "user",
        direction: "outbound",
        channel: conversation.channel || "web",
        message_type: mimeType.startsWith("image/") ? "image" : mimeType.startsWith("audio/") ? "audio" : mimeType.startsWith("video/") ? "video" : "document",
        body: `[Attachment: ${file.name}]`,
        attachment_url: publicUrl,
        attachment_mime_type: mimeType,
        attachment_name: file.name,
        status: "sent",
      })
      .select("*")
      .single();

    if (messageError) {
      console.error("Message error:", messageError);
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
    }

    await supabase
      .from("whatsapp_conversations")
      .update({
        last_message_at: new Date().toISOString(),
        last_message_preview: `[Attachment: ${file.name}]`,
      })
      .eq("id", conversationId);

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Attachment upload error:", error);
    return NextResponse.json({ error: "Failed to upload attachment" }, { status: 500 });
  }
}
