"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendWhatsAppMessage } from "@/lib/whatsapp-service";
import type {
  WhatsAppConversation,
  WhatsAppMessage,
  CreateMessagePayload,
} from "@/lib/whatsapp";

async function checkIsAdmin(): Promise<boolean> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;
    if (!userId) return false;

    const { data } = await supabaseAdmin
      .from("admin_accounts")
      .select("id")
      .eq("supabase_user_id", userId)
      .eq("status", "approved")
      .maybeSingle();

    return !!data;
  } catch {
    return false;
  }
}

export async function adminGetConversations(filters?: {
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ success: boolean; conversations?: WhatsAppConversation[]; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    let query = supabaseAdmin
      .from("whatsapp_conversations")
      .select("*")
      .order("last_message_at", { ascending: false, nullsFirst: false });

    if (filters?.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const searchTerm = filters.search.trim();
      query = query.or(`phone_number.ilike.%${searchTerm}%,name.ilike.%${searchTerm}%`);
    }

    if (filters?.limit) {
      const offset = filters?.offset || 0;
      query = query.range(offset, offset + filters.limit - 1);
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

export async function adminGetConversationStats(): Promise<{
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
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data: conversations, error: convError } = await supabaseAdmin
      .from("whatsapp_conversations")
      .select("status, unread_count");

    if (convError) {
      return { success: false, error: convError.message };
    }

    const { count: totalMessages, error: msgError } = await supabaseAdmin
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

export async function adminUpdateConversation(
  conversationId: string,
  updates: { status?: string; name?: string; unread_count?: number }
): Promise<{ success: boolean; conversation?: WhatsAppConversation; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data, error } = await supabaseAdmin
      .from("whatsapp_conversations")
      .update(updates)
      .eq("id", conversationId)
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to update conversation" };
    }

    revalidatePath("/admin/whatsapp");
    return { success: true, conversation: data as WhatsAppConversation };
  } catch {
    return { success: false, error: "Failed to update conversation" };
  }
}

export async function adminGetMessages(
  conversationId: string,
  limit = 100,
  offset = 0
): Promise<{ success: boolean; messages?: WhatsAppMessage[]; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data, error } = await supabaseAdmin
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

export async function adminSendMessage(
  payload: CreateMessagePayload
): Promise<{ success: boolean; message?: WhatsAppMessage; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data, error } = await supabaseAdmin
      .from("whatsapp_messages")
      .insert({
        conversation_id: payload.conversation_id,
        sender_id: payload.sender_id,
        sender_type: payload.sender_type || "admin",
        direction: payload.direction || "outbound",
        message_type: payload.message_type || "text",
        body: payload.body,
        media_url: payload.media_url || null,
        media_mime_type: payload.media_mime_type || null,
        caption: payload.caption || null,
        status: payload.status || "sent",
        whatsapp_message_id: payload.whatsapp_message_id || null,
        metadata: payload.metadata || {},
      })
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to send message" };
    }

    const conversationRes = await supabaseAdmin
      .from("whatsapp_conversations")
      .select("phone_number")
      .eq("id", payload.conversation_id)
      .single();

    if (conversationRes.data?.phone_number) {
      const sendResult = await sendWhatsAppMessage(conversationRes.data.phone_number, payload.body);
      if (sendResult.success && sendResult.messageId) {
        await supabaseAdmin
          .from("whatsapp_messages")
          .update({ status: "sent", whatsapp_message_id: sendResult.messageId })
          .eq("id", data.id);
      } else if (!sendResult.success) {
        await supabaseAdmin
          .from("whatsapp_messages")
          .update({ status: "failed", error_message: sendResult.error })
          .eq("id", data.id);
      }
    }

    revalidatePath("/admin/whatsapp");
    return { success: true, message: data as WhatsAppMessage };
  } catch {
    return { success: false, error: "Failed to send message" };
  }
}

export async function adminCloseConversation(
  conversationId: string
): Promise<{ success: boolean; conversation?: WhatsAppConversation; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data, error } = await supabaseAdmin
      .from("whatsapp_conversations")
      .update({ status: "closed" })
      .eq("id", conversationId)
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to close conversation" };
    }

    revalidatePath("/admin/whatsapp");
    return { success: true, conversation: data as WhatsAppConversation };
  } catch {
    return { success: false, error: "Failed to close conversation" };
  }
}
