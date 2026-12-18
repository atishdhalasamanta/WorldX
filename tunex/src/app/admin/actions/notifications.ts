"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type Notification = {
  id: string;
  title: string;
  body: string;
  type: "push" | "email" | "in_app";
  target_type: "all" | "specific" | "segment";
  target_segment?: string;
  target_user_ids?: string[];
  status: "draft" | "scheduled" | "sent" | "failed";
  scheduled_at?: string;
  sent_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type NotificationFilters = {
  status?: Notification["status"];
  type?: Notification["type"];
  search?: string;
};

export async function getNotifications(filters: NotificationFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.type) {
      query = query.eq("type", filters.type);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,body.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Notification[];
  } catch (error) {
    console.error("Failed to fetch notifications:", error);
    throw error;
  }
}

export async function getNotificationById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Notification;
  } catch (error) {
    console.error("Failed to fetch notification:", error);
    throw error;
  }
}

export async function createNotification(
  notification: Omit<Notification, "id" | "created_at" | "updated_at">,
  adminId: string,
  adminName: string,
  adminEmail: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .insert({
        ...notification,
        created_by: adminId,
      })
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "create_notification",
      p_table_name: "notifications",
      p_record_id: data.id,
      p_old_values: null,
      p_new_values: notification,
      p_success: true,
    });

    revalidatePath("/admin/notifications");

    return data as Notification;
  } catch (error) {
    console.error("Failed to create notification:", error);
    throw error;
  }
}

export async function updateNotification(
  id: string,
  updates: Partial<Notification>,
  adminId: string,
  adminName: string,
  adminEmail: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "update_notification",
      p_table_name: "notifications",
      p_record_id: id,
      p_old_values: null,
      p_new_values: updates,
      p_success: true,
    });

    revalidatePath("/admin/notifications");

    return data as Notification;
  } catch (error) {
    console.error("Failed to update notification:", error);
    throw error;
  }
}

export async function deleteNotification(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("notifications")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/notifications");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete notification:", error);
    throw error;
  }
}

export async function sendNotification(
  id: string,
  adminId: string,
  adminName: string,
  adminEmail: string
) {
  try {
    const notification = await getNotificationById(id);
    
    // Get target users
    let targetUserIds: string[] = [];
    
    if (notification.target_type === "all") {
      const { data: users } = await supabaseAdmin.from("admin").select("id");
      targetUserIds = users?.map(u => u.id) || [];
    } else if (notification.target_type === "segment") {
      // Implement segment logic based on target_segment
      const { data: users } = await supabaseAdmin.from("admin").select("id");
      targetUserIds = users?.map(u => u.id) || [];
    } else if (notification.target_type === "specific" && notification.target_user_ids) {
      targetUserIds = notification.target_user_ids;
    }

    // Send notifications based on type
    if (notification.type === "in_app") {
      for (const userId of targetUserIds) {
        await supabaseAdmin.from("user_notifications").insert({
          user_id: userId,
          title: notification.title,
          body: notification.body,
          notification_id: id,
          read: false,
        });
      }
    } else if (notification.type === "push") {
      // Integrate with push notification service (e.g., OneSignal, Firebase)
      // Placeholder for push notification logic
      console.log("Sending push notifications to:", targetUserIds);
    } else if (notification.type === "email") {
      // Integrate with email service (e.g., SendGrid, Resend)
      // Placeholder for email notification logic
      console.log("Sending email notifications to:", targetUserIds);
    }

    // Update notification status
    await updateNotification(id, {
      status: "sent",
      sent_at: new Date().toISOString(),
    }, adminId, adminName, adminEmail);

    revalidatePath("/admin/notifications");

    return { success: true, sent: targetUserIds.length };
  } catch (error) {
    console.error("Failed to send notification:", error);
    throw error;
  }
}

export async function getNotificationStats() {
  try {
    const [draft, scheduled, sent, failed] = await Promise.all([
      supabaseAdmin.from("notifications").select("id", { count: "exact", head: true }).eq("status", "draft"),
      supabaseAdmin.from("notifications").select("id", { count: "exact", head: true }).eq("status", "scheduled"),
      supabaseAdmin.from("notifications").select("id", { count: "exact", head: true }).eq("status", "sent"),
      supabaseAdmin.from("notifications").select("id", { count: "exact", head: true }).eq("status", "failed"),
    ]);

    return {
      draft: draft.count || 0,
      scheduled: scheduled.count || 0,
      sent: sent.count || 0,
      failed: failed.count || 0,
      total: (draft.count || 0) + (scheduled.count || 0) + (sent.count || 0) + (failed.count || 0),
    };
  } catch (error) {
    console.error("Failed to fetch notification stats:", error);
    return {
      draft: 0,
      scheduled: 0,
      sent: 0,
      failed: 0,
      total: 0,
    };
  }
}

export async function getUserSegments() {
  try {
    // Return predefined segments
    return [
      { id: "all_users", name: "All Users", count: 0 },
      { id: "active_users", name: "Active Users (30 days)", count: 0 },
      { id: "new_users", name: "New Users (7 days)", count: 0 },
      { id: "inactive_users", name: "Inactive Users (30+ days)", count: 0 },
    ];
  } catch (error) {
    console.error("Failed to fetch user segments:", error);
    return [];
  }
}
