"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export type Announcement = {
  id: string;
  title: string;
  content: string;
  type: "info" | "warning" | "success" | "error" | "maintenance" | "feature";
  icon?: string;
  color: string;
  banner_url?: string;
  banner_storage_path?: string;
  link_url?: string;
  link_text?: string;
  target_audience: "all" | "free" | "artists" | "admins";
  priority: number;
  status: "active" | "scheduled" | "inactive" | "expired";
  start_date?: string;
  end_date?: string;
  created_by?: string;
  created_by_name?: string;
  view_count: number;
  click_count: number;
  created_at: string;
  updated_at: string;
};

export type AnnouncementFilters = {
  status?: Announcement["status"];
  type?: Announcement["type"];
  target_audience?: Announcement["target_audience"];
  search?: string;
};

export async function getAnnouncements(filters: AnnouncementFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("announcements")
      .select("*")
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.type) {
      query = query.eq("type", filters.type);
    }

    if (filters.target_audience) {
      query = query.eq("target_audience", filters.target_audience);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,content.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Announcement[];
  } catch (error) {
    console.error("Failed to fetch announcements:", error);
    throw error;
  }
}

export async function getAnnouncementById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Announcement;
  } catch (error) {
    console.error("Failed to fetch announcement:", error);
    throw error;
  }
}

export async function createAnnouncement(announcement: Partial<Announcement>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .insert({
        title: announcement.title,
        content: announcement.content,
        type: announcement.type || "info",
        icon: announcement.icon,
        color: announcement.color || "#0ea5e9",
        banner_url: announcement.banner_url,
        banner_storage_path: announcement.banner_storage_path,
        link_url: announcement.link_url,
        link_text: announcement.link_text,
        target_audience: announcement.target_audience || "all",
        priority: announcement.priority || 0,
        status: announcement.status || "active",
        start_date: announcement.start_date,
        end_date: announcement.end_date,
        created_by: announcement.created_by,
        created_by_name: announcement.created_by_name,
        view_count: 0,
        click_count: 0,
      }      )
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "announcement_created",
        description: `Created announcement "${data.title}"`,
        metadata: { id: data.id, title: data.title },
      });
    }

    revalidatePath("/admin/announcements");
    revalidatePath("/");

    return data as Announcement;
  } catch (error) {
    console.error("Failed to create announcement:", error);
    throw error;
  }
}

export async function updateAnnouncement(id: string, announcement: Partial<Announcement>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .update({
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
        icon: announcement.icon,
        color: announcement.color,
        banner_url: announcement.banner_url,
        banner_storage_path: announcement.banner_storage_path,
        link_url: announcement.link_url,
        link_text: announcement.link_text,
        target_audience: announcement.target_audience,
        priority: announcement.priority,
        status: announcement.status,
        start_date: announcement.start_date,
        end_date: announcement.end_date,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "announcement_updated",
        description: `Updated announcement "${data.title}"`,
        metadata: { id: data.id, title: data.title },
      });
    }

    revalidatePath("/admin/announcements");
    revalidatePath("/");

    return data as Announcement;
  } catch (error) {
    console.error("Failed to update announcement:", error);
    throw error;
  }
}

export async function deleteAnnouncement(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "announcement_deleted",
        description: `Deleted announcement "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/announcements");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete announcement:", error);
    throw error;
  }
}

export async function toggleAnnouncementStatus(id: string, status: "active" | "inactive") {
  try {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/announcements");
    revalidatePath("/");

    return data as Announcement;
  } catch (error) {
    console.error("Failed to toggle announcement status:", error);
    throw error;
  }
}

export async function incrementAnnouncementViews(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("announcements")
      .select("view_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("announcements")
        .update({ view_count: (current.view_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment announcement views:", error);
  }
}

export async function incrementAnnouncementClicks(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("announcements")
      .select("click_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("announcements")
        .update({ click_count: (current.click_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment announcement clicks:", error);
  }
}

export async function updateScheduledAnnouncements() {
  try {
    const now = new Date().toISOString();

    // Activate announcements whose start date has passed
    const { error: activateError } = await supabaseAdmin
      .from("announcements")
      .update({ status: "active" })
      .eq("status", "scheduled")
      .lte("start_date", now)
      .or("end_date.is.null,end_date.gt." + now);

    if (activateError) throw activateError;

    // Deactivate announcements whose end date has passed
    const { error: expireError } = await supabaseAdmin
      .from("announcements")
      .update({ status: "expired" })
      .in("status", ["active", "scheduled"])
      .lt("end_date", now);

    if (expireError) throw expireError;

    return { success: true };
  } catch (error) {
    console.error("Failed to update scheduled announcements:", error);
    throw error;
  }
}

export async function getActiveAnnouncements(targetAudience?: Announcement["target_audience"]) {
  try {
    await updateScheduledAnnouncements();

    let query = supabaseAdmin
      .from("announcements")
      .select("*")
      .eq("status", "active")
      .order("priority", { ascending: false });

    if (targetAudience) {
      query = query.or(`target_audience.eq.all,target_audience.eq.${targetAudience}`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Announcement[];
  } catch (error) {
    console.error("Failed to fetch active announcements:", error);
    return [];
  }
}

export async function getAnnouncementStats() {
  try {
    const [active, scheduled, inactive, expired] = await Promise.all([
      supabaseAdmin.from("announcements").select("*", { count: "exact", head: true }).eq("status", "active"),
      supabaseAdmin.from("announcements").select("*", { count: "exact", head: true }).eq("status", "scheduled"),
      supabaseAdmin.from("announcements").select("*", { count: "exact", head: true }).eq("status", "inactive"),
      supabaseAdmin.from("announcements").select("*", { count: "exact", head: true }).eq("status", "expired"),
    ]);

    return {
      active: active.count || 0,
      scheduled: scheduled.count || 0,
      inactive: inactive.count || 0,
      expired: expired.count || 0,
      total: (active.count || 0) + (scheduled.count || 0) + (inactive.count || 0) + (expired.count || 0),
    };
  } catch (error) {
    console.error("Failed to fetch announcement stats:", error);
    return {
      active: 0,
      scheduled: 0,
      inactive: 0,
      expired: 0,
      total: 0,
    };
  }
}
