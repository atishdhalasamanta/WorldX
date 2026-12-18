"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  SupportTicket,
  SupportMessage,
  CreateSupportTicketPayload,
  CreateSupportMessagePayload,
  UpdateSupportTicketPayload,
  FeatureRequest,
  CreateFeatureRequestPayload,
  UpdateFeatureRequestPayload,
  Feedback,
  CreateFeedbackPayload,
} from "@/types";

// =============================================================================
// Helpers
// =============================================================================

export async function getCurrentUserId(): Promise<string | null> {
  "use server";
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;
    return userId;
  } catch {
    return null;
  }
}

function handleError(error: unknown, fallback: string): Error {
  console.error("[support action]", fallback, error);
  return new Error(fallback);
}

// =============================================================================
// TICKETS
// =============================================================================

export async function createSupportTicket(
  payload: CreateSupportTicketPayload
): Promise<{ success: boolean; ticket?: SupportTicket; error?: string }> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "You must be logged in to create a support ticket." };
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email, phone, full_name")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    const customerName = payload.customer_name?.trim() || profile?.full_name || null;
    const customerEmail = payload.customer_email?.trim() || profile?.email || null;
    const customerPhone = profile?.phone || null;

    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        user_id: userId,
        subject: payload.subject.trim(),
        category: payload.category,
        message: payload.message.trim(),
        priority: payload.priority,
        contact_method: payload.contact_method || "Support Ticket",
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
      })
      .select(
        "id, ticket_number, user_id, subject, category, message, priority, status, contact_method, customer_name, customer_email, customer_phone, created_at, updated_at, closed_at"
      )
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to create support ticket." };
    }

    revalidatePath("/support");
    return { success: true, ticket: data as SupportTicket };
  } catch (err) {
    return { success: false, error: handleError(err, "Unexpected error creating ticket").message };
  }
}

export async function getUserTickets(): Promise<{
  success: boolean;
  tickets?: SupportTicket[];
  error?: string;
}> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "Unauthorized." };
    }

    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .select("id, ticket_number, user_id, subject, category, message, priority, status, contact_method, customer_email, customer_phone, created_at, updated_at, closed_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, tickets: (data || []) as SupportTicket[] };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load tickets").message };
  }
}

export async function getTicketById(
  ticketId: string
): Promise<{ success: boolean; ticket?: SupportTicket; messages?: SupportMessage[]; error?: string }> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "Unauthorized." };
    }

    // Fetch ticket
    const { data: ticket, error: ticketError } = await supabaseAdmin
      .from("support_tickets")
      .select("id, ticket_number, user_id, subject, category, message, priority, status, contact_method, customer_email, customer_phone, created_at, updated_at, closed_at")
      .eq("id", ticketId)
      .maybeSingle();

    if (ticketError || !ticket) {
      return { success: false, error: ticketError?.message || "Ticket not found." };
    }

    // Verify ownership
    const isOwner = ticket.user_id === userId;
    const isAdmin = await checkIsAdmin();

    if (!isOwner && !isAdmin) {
      return { success: false, error: "You do not have permission to view this ticket." };
    }

    // Fetch messages
    const { data: messages, error: messagesError } = await supabaseAdmin
      .from("support_messages")
      .select("id, ticket_id, sender_id, sender_type, message, created_at")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    if (messagesError) {
      return { success: false, error: messagesError.message };
    }

    return {
      success: true,
      ticket: ticket as SupportTicket,
      messages: (messages || []) as SupportMessage[],
    };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load ticket").message };
  }
}

export async function addSupportMessage(
  payload: CreateSupportMessagePayload
): Promise<{ success: boolean; message?: SupportMessage; error?: string }> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "You must be logged in to reply." };
    }

    // Verify ticket exists and user owns it
    const { data: ticket, error: ticketError } = await supabaseAdmin
      .from("support_tickets")
      .select("id, user_id, status")
      .eq("id", payload.ticket_id)
      .maybeSingle();

    if (ticketError || !ticket) {
      return { success: false, error: "Ticket not found." };
    }

    if (ticket.user_id !== userId) {
      return { success: false, error: "You do not have permission to reply to this ticket." };
    }

    if (ticket.status === "Closed") {
      return { success: false, error: "This ticket is closed and cannot accept new messages." };
    }

    const { data, error } = await supabaseAdmin
      .from("support_messages")
      .insert({
        ticket_id: payload.ticket_id,
        sender_id: userId,
        sender_type: "user",
        message: payload.message.trim(),
      })
      .select("id, ticket_id, sender_id, sender_type, message, created_at")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to send reply." };
    }

    // If status is "Waiting for User", set back to "Open"
    if (ticket.status === "Waiting for User") {
      await supabaseAdmin
        .from("support_tickets")
        .update({ status: "Open" })
        .eq("id", payload.ticket_id);
    }

    revalidatePath(`/support/${payload.ticket_id}`);
    revalidatePath("/support");
    return { success: true, message: data as SupportMessage };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to send reply").message };
  }
}

// =============================================================================
// ADMIN — TICKETS
// =============================================================================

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

export async function adminUpdateTicket(
  ticketId: string,
  payload: UpdateSupportTicketPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const updateData: Record<string, unknown> = {};

    if (payload.status !== undefined) {
      updateData.status = payload.status;
      if (payload.status === "Closed") {
        updateData.closed_at = new Date().toISOString();
      } else {
        updateData.closed_at = null;
      }
    }

    if (payload.priority !== undefined) {
      updateData.priority = payload.priority;
    }

    if (payload.closed_at !== undefined) {
      updateData.closed_at = payload.closed_at;
    }

    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update(updateData)
      .eq("id", ticketId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/support");
    revalidatePath(`/admin/support/${ticketId}`);
    return { success: true };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to update ticket").message };
  }
}

export async function adminReplyToTicket(
  ticketId: string,
  messageText: string
): Promise<{ success: boolean; message?: SupportMessage; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "Admin not authenticated." };
    }

    // Verify ticket exists
    const { data: ticket, error: ticketError } = await supabaseAdmin
      .from("support_tickets")
      .select("id, status")
      .eq("id", ticketId)
      .maybeSingle();

    if (ticketError || !ticket) {
      return { success: false, error: "Ticket not found." };
    }

    const { data, error } = await supabaseAdmin
      .from("support_messages")
      .insert({
        ticket_id: ticketId,
        sender_id: userId,
        sender_type: "admin",
        message: messageText.trim(),
      })
      .select("id, ticket_id, sender_id, sender_type, message, created_at")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to send reply." };
    }

    // If status is "Waiting for User", set back to "Open" when admin replies
    if (ticket.status === "Waiting for User") {
      await supabaseAdmin
        .from("support_tickets")
        .update({ status: "Open" })
        .eq("id", ticketId);
    }

    revalidatePath(`/admin/support/${ticketId}`);
    revalidatePath("/admin/support");
    return { success: true, message: data as SupportMessage };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to send reply").message };
  }
}

export async function adminGetAllTickets(filters?: {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
}): Promise<{
  success: boolean;
  tickets?: (SupportTicket & { user_email?: string })[];
  error?: string;
}> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    let query = supabaseAdmin
      .from("support_tickets")
      .select("id, ticket_number, user_id, subject, category, message, priority, status, contact_method, customer_email, customer_phone, created_at, updated_at, closed_at")
      .order("created_at", { ascending: false });

    if (filters?.status && filters.status !== "All") {
      query = query.eq("status", filters.status);
    }

    if (filters?.priority && filters.priority !== "All") {
      query = query.eq("priority", filters.priority);
    }

    if (filters?.category && filters.category !== "All") {
      query = query.eq("category", filters.category);
    }

    if (filters?.search && filters.search.trim()) {
      const searchTerm = filters.search.trim();
      query = query.or(
        `ticket_number.ilike.%${searchTerm}%,subject.ilike.%${searchTerm}%`
      );
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: error.message };
    }

    // Fetch user emails from profiles table
    const tickets = (data || []) as SupportTicket[];
    const userIds = Array.from(new Set(tickets.map((t) => t.user_id)));

    const emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("clerk_user_id, email")
        .in("clerk_user_id", userIds);

      if (profiles) {
        for (const p of profiles) {
          emailMap[p.clerk_user_id] = p.email;
        }
      }
    }

    const enriched = tickets.map((t) => ({
      ...t,
      user_email: emailMap[t.user_id] || t.user_id,
    }));

    return { success: true, tickets: enriched };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load tickets").message };
  }
}

export async function adminGetTicketStats(): Promise<{
  success: boolean;
  stats?: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    urgent: number;
  };
  error?: string;
}> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .select("status, priority");

    if (error) {
      return { success: false, error: error.message };
    }

    const tickets = data || [];
    const stats = {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      inProgress: tickets.filter((t) => t.status === "In Progress").length,
      resolved: tickets.filter((t) => t.status === "Resolved").length,
      urgent: tickets.filter((t) => t.priority === "Urgent" || t.priority === "High").length,
    };

    return { success: true, stats };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load stats").message };
  }
}

export async function adminCloseTicket(
  ticketId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({
        status: "Closed",
        closed_at: new Date().toISOString(),
      })
      .eq("id", ticketId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/support");
    revalidatePath(`/admin/support/${ticketId}`);
    return { success: true };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to close ticket").message };
  }
}

// =============================================================================
// FEATURE REQUESTS
// =============================================================================

export async function createFeatureRequest(
  payload: CreateFeatureRequestPayload
): Promise<{ success: boolean; featureRequest?: FeatureRequest; error?: string }> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "You must be logged in to submit a feature request." };
    }

    const { data, error } = await supabaseAdmin
      .from("feature_requests")
      .insert({
        user_id: userId,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        importance: payload.importance,
      })
      .select(
        "id, request_number, user_id, title, description, category, importance, status, admin_response, created_at, updated_at, released_at"
      )
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to create feature request." };
    }

    revalidatePath("/support");
    return { success: true, featureRequest: data as FeatureRequest };
  } catch (err) {
    return { success: false, error: handleError(err, "Unexpected error creating feature request").message };
  }
}

export async function getUserFeatureRequests(): Promise<{
  success: boolean;
  featureRequests?: FeatureRequest[];
  error?: string;
}> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "Unauthorized." };
    }

    const { data, error } = await supabaseAdmin
      .from("feature_requests")
      .select("id, request_number, user_id, title, description, category, importance, status, admin_response, created_at, updated_at, released_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, featureRequests: (data || []) as FeatureRequest[] };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load feature requests").message };
  }
}

export async function adminGetAllFeatureRequests(filters?: {
  status?: string;
  category?: string;
  importance?: string;
  search?: string;
}): Promise<{
  success: boolean;
  featureRequests?: (FeatureRequest & { user_email?: string })[];
  error?: string;
}> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    let query = supabaseAdmin
      .from("feature_requests")
      .select("id, request_number, user_id, title, description, category, importance, status, admin_response, created_at, updated_at, released_at")
      .order("created_at", { ascending: false });

    if (filters?.status && filters.status !== "All") {
      query = query.eq("status", filters.status);
    }

    if (filters?.category && filters.category !== "All") {
      query = query.eq("category", filters.category);
    }

    if (filters?.importance && filters.importance !== "All") {
      query = query.eq("importance", filters.importance);
    }

    if (filters?.search && filters.search.trim()) {
      const searchTerm = filters.search.trim();
      query = query.or(
        `request_number.ilike.%${searchTerm}%,title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
      );
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: error.message };
    }

    // Fetch user emails from profiles table
    const featureRequests = (data || []) as FeatureRequest[];
    const userIds = Array.from(new Set(featureRequests.map((t) => t.user_id)));

    const emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("clerk_user_id, email")
        .in("clerk_user_id", userIds);

      if (profiles) {
        for (const p of profiles) {
          emailMap[p.clerk_user_id] = p.email;
        }
      }
    }

    const enriched = featureRequests.map((t) => ({
      ...t,
      user_email: emailMap[t.user_id] || t.user_id,
    }));

    return { success: true, featureRequests: enriched };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load feature requests").message };
  }
}

export async function adminUpdateFeatureRequest(
  requestId: string,
  payload: UpdateFeatureRequestPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    const updateData: Record<string, unknown> = {};

    if (payload.status !== undefined) {
      updateData.status = payload.status;
      if (payload.status === "Released") {
        updateData.released_at = new Date().toISOString();
      } else {
        updateData.released_at = null;
      }
    }

    if (payload.importance !== undefined) {
      updateData.importance = payload.importance;
    }

    if (payload.admin_response !== undefined) {
      updateData.admin_response = payload.admin_response;
    }

    if (payload.released_at !== undefined) {
      updateData.released_at = payload.released_at;
    }

    const { error } = await supabaseAdmin
      .from("feature_requests")
      .update(updateData)
      .eq("id", requestId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/support");
    revalidatePath(`/admin/support/feature/${requestId}`);
    revalidatePath("/support");
    return { success: true };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to update feature request").message };
  }
}

// =============================================================================
// FEEDBACK
// =============================================================================

export async function createFeedback(
  payload: CreateFeedbackPayload
): Promise<{ success: boolean; feedback?: Feedback; error?: string }> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "You must be logged in to submit feedback." };
    }

    const { data, error } = await supabaseAdmin
      .from("feedback")
      .insert({
        user_id: userId,
        type: payload.type,
        message: payload.message.trim(),
        rating: payload.rating || null,
      })
      .select("id, user_id, type, message, rating, created_at")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to submit feedback." };
    }

    revalidatePath("/support");
    return { success: true, feedback: data as Feedback };
  } catch (err) {
    return { success: false, error: handleError(err, "Unexpected error submitting feedback").message };
  }
}

export async function getUserFeedback(): Promise<{
  success: boolean;
  feedback?: Feedback[];
  error?: string;
}> {
  try {
    const { currentUser } = await import("@clerk/nextjs/server");
    const user = await currentUser();
    const userId = user?.id || null;

    if (!userId) {
      return { success: false, error: "Unauthorized." };
    }

    const { data, error } = await supabaseAdmin
      .from("feedback")
      .select("id, user_id, type, message, rating, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, feedback: (data || []) as Feedback[] };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load feedback").message };
  }
}

export async function adminGetAllFeedback(filters?: {
  type?: string;
}): Promise<{
  success: boolean;
  feedback?: (Feedback & { user_email?: string })[];
  error?: string;
}> {
  try {
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      return { success: false, error: "Admin access required." };
    }

    let query = supabaseAdmin
      .from("feedback")
      .select("id, user_id, type, message, rating, created_at")
      .order("created_at", { ascending: false });

    if (filters?.type && filters.type !== "All") {
      query = query.eq("type", filters.type);
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: error.message };
    }

    // Fetch user emails from profiles table
    const feedback = (data || []) as Feedback[];
    const userIds = Array.from(new Set(feedback.map((t) => t.user_id)));

    const emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("clerk_user_id, email")
        .in("clerk_user_id", userIds);

      if (profiles) {
        for (const p of profiles) {
          emailMap[p.clerk_user_id] = p.email;
        }
      }
    }

    const enriched = feedback.map((t) => ({
      ...t,
      user_email: emailMap[t.user_id] || t.user_id,
    }));

    return { success: true, feedback: enriched };
  } catch (err) {
    return { success: false, error: handleError(err, "Failed to load feedback").message };
  }
}
