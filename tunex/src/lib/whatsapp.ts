import { getServerSupabaseClient } from "@/lib/supabase/server";

export interface WhatsAppConversation {
  id: string;
  user_id: string | null;
  phone_number: string;
  name: string | null;
  contact_name: string | null;
  channel: "web" | "whatsapp";
  status: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  unread_count: number;
  assigned_admin_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_type: "user" | "admin" | "system";
  direction: "inbound" | "outbound";
  channel: "web" | "whatsapp";
  message_type: string;
  body: string;
  media_url: string | null;
  media_mime_type: string | null;
  caption: string | null;
  status: string;
  whatsapp_message_id: string | null;
  error_message: string | null;
  metadata: Record<string, unknown>;
  attachment_url: string | null;
  attachment_mime_type: string | null;
  attachment_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateConversationPayload {
  phone_number?: string;
  name?: string;
  contact_name?: string;
  channel: "web" | "whatsapp";
  user_id?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateMessagePayload {
  conversation_id: string;
  sender_id: string;
  sender_type: "user" | "admin" | "system";
  direction: "inbound" | "outbound";
  channel: "web" | "whatsapp";
  message_type?: string;
  body: string;
  media_url?: string;
  media_mime_type?: string;
  caption?: string;
  status?: string;
  whatsapp_message_id?: string;
  metadata?: Record<string, unknown>;
  attachment_url?: string;
  attachment_mime_type?: string;
  attachment_name?: string;
}

export async function getConversations(
  status?: string,
  limit = 50,
  offset = 0
): Promise<{ success: boolean; conversations?: WhatsAppConversation[]; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    let query = supabase
      .from("whatsapp_conversations")
      .select("*")
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, conversations: (data || []) as WhatsAppConversation[] };
  } catch {
    return { success: false, error: "Failed to load conversations" };
  }
}

export async function getConversationById(
  id: string
): Promise<{ success: boolean; conversation?: WhatsAppConversation; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();
    const { data, error } = await supabase
      .from("whatsapp_conversations")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return { success: false, error: "Conversation not found" };
    }

    return { success: true, conversation: data as WhatsAppConversation };
  } catch {
    return { success: false, error: "Failed to load conversation" };
  }
}

export async function createConversation(
  payload: CreateConversationPayload
): Promise<{ success: boolean; conversation?: WhatsAppConversation; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();

    const { data, error } = await supabase
      .from("whatsapp_conversations")
      .insert({
        user_id: payload.user_id || null,
        phone_number: payload.phone_number || "",
        name: payload.name || null,
        contact_name: payload.contact_name || null,
        channel: payload.channel,
        metadata: payload.metadata || {},
      })
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to create conversation" };
    }

    return { success: true, conversation: data as WhatsAppConversation };
  } catch {
    return { success: false, error: "Failed to create conversation" };
  }
}

export async function updateConversation(
  id: string,
  updates: Partial<Pick<WhatsAppConversation, "status" | "name" | "metadata" | "unread_count">>
): Promise<{ success: boolean; conversation?: WhatsAppConversation; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();
    const { data, error } = await supabase
      .from("whatsapp_conversations")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to update conversation" };
    }

    return { success: true, conversation: data as WhatsAppConversation };
  } catch {
    return { success: false, error: "Failed to update conversation" };
  }
}

export async function getMessages(
  conversationId: string,
  limit = 100,
  offset = 0
): Promise<{ success: boolean; messages?: WhatsAppMessage[]; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();

    const { data, error } = await supabase
      .from("whatsapp_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, messages: (data || []) as WhatsAppMessage[] };
  } catch {
    return { success: false, error: "Failed to load messages" };
  }
}

export async function createMessage(
  payload: CreateMessagePayload
): Promise<{ success: boolean; message?: WhatsAppMessage; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();

    const messageData: Record<string, unknown> = {
      conversation_id: payload.conversation_id,
      sender_id: payload.sender_id,
      sender_type: payload.sender_type,
      direction: payload.direction,
      channel: payload.channel,
      message_type: payload.message_type || "text",
      body: payload.body,
      media_url: payload.media_url || null,
      media_mime_type: payload.media_mime_type || null,
      caption: payload.caption || null,
      status: payload.status || "sent",
      whatsapp_message_id: payload.whatsapp_message_id || null,
      metadata: payload.metadata || {},
      attachment_url: payload.attachment_url || null,
      attachment_mime_type: payload.attachment_mime_type || null,
      attachment_name: payload.attachment_name || null,
    };

    const { data, error } = await supabase
      .from("whatsapp_messages")
      .insert(messageData)
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to send message" };
    }

    return { success: true, message: data as WhatsAppMessage };
  } catch {
    return { success: false, error: "Failed to send message" };
  }
}

export async function updateMessageStatus(
  id: string,
  status: string,
  whatsappMessageId?: string,
  errorMessage?: string
): Promise<{ success: boolean; message?: WhatsAppMessage; error?: string }> {
  try {
    const supabase = await getServerSupabaseClient();
    const updates: Record<string, unknown> = { status };

    if (whatsappMessageId) updates.whatsapp_message_id = whatsappMessageId;
    if (errorMessage) updates.error_message = errorMessage;

    const { data, error } = await supabase
      .from("whatsapp_messages")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to update message status" };
    }

    return { success: true, message: data as WhatsAppMessage };
  } catch {
    return { success: false, error: "Failed to update message status" };
  }
}

export async function getConversationStats(): Promise<{
  success: boolean;
  stats?: {
    total: number;
    open: number;
    closed: number;
    totalMessages: number;
    unreadTotal: number;
  };
  error?: string;
}> {
  try {
    const supabase = await getServerSupabaseClient();

    const { data: conversations, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("status, unread_count");

    if (convError) {
      return { success: false, error: convError.message };
    }

    const { count: totalMessages, error: msgError } = await supabase
      .from("whatsapp_messages")
      .select("*", { count: "exact", head: true });

    if (msgError) {
      return { success: false, error: msgError.message };
    }

    const convs = conversations || [];
    const stats = {
      total: convs.length,
      open: convs.filter((c) => c.status === "open").length,
      closed: convs.filter((c) => c.status === "closed").length,
      totalMessages: totalMessages || 0,
      unreadTotal: convs.reduce((sum, c) => sum + (c.unread_count || 0), 0),
    };

    return { success: true, stats };
  } catch {
    return { success: false, error: "Failed to load stats" };
  }
}
