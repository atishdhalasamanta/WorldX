"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export type Banner = {
  id: string;
  title: string;
  description?: string;
  image_url?: string;
  image_storage_path?: string;
  link_url?: string;
  link_type?: "internal" | "external";
  position: "hero" | "sidebar" | "footer" | "modal";
  status: "active" | "inactive" | "scheduled" | "expired";
  start_date?: string;
  end_date?: string;
  priority: number;
  click_count: number;
  impression_count: number;
  created_at: string;
  updated_at: string;
};

export type BannerFilters = {
  status?: Banner["status"];
  position?: Banner["position"];
  search?: string;
};

export async function getBanners(filters: BannerFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("banners")
      .select("*")
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.position) {
      query = query.eq("position", filters.position);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Banner[];
  } catch (error) {
    console.error("Failed to fetch banners:", error);
    throw error;
  }
}

export async function getBannerById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("banners")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Banner;
  } catch (error) {
    console.error("Failed to fetch banner:", error);
    throw error;
  }
}

export async function createBanner(banner: Partial<Banner>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("banners")
      .insert({
        title: banner.title,
        description: banner.description,
        image_url: banner.image_url,
        image_storage_path: banner.image_storage_path,
        link_url: banner.link_url,
        link_type: banner.link_type || "external",
        position: banner.position || "hero",
        status: banner.status || "inactive",
        start_date: banner.start_date,
        end_date: banner.end_date,
        priority: banner.priority || 0,
        click_count: 0,
        impression_count: 0,
      })
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "banner_created",
        description: `Created banner "${data.title}"`,
        metadata: { id: data.id, title: data.title },
      });
    }

    revalidatePath("/admin/banners");
    revalidatePath("/");

    return data as Banner;
  } catch (error) {
    console.error("Failed to create banner:", error);
    throw error;
  }
}

export async function updateBanner(id: string, banner: Partial<Banner>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("banners")
      .update({
        title: banner.title,
        description: banner.description,
        image_url: banner.image_url,
        image_storage_path: banner.image_storage_path,
        link_url: banner.link_url,
        link_type: banner.link_type,
        position: banner.position,
        status: banner.status,
        start_date: banner.start_date,
        end_date: banner.end_date,
        priority: banner.priority,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "banner_updated",
        description: `Updated banner "${data.title}"`,
        metadata: { id: data.id, title: data.title },
      });
    }

    revalidatePath("/admin/banners");
    revalidatePath("/");

    return data as Banner;
  } catch (error) {
    console.error("Failed to update banner:", error);
    throw error;
  }
}

export async function deleteBanner(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("banners")
      .delete()
      .eq("id", id);

    if (error) throw error;

    const admin = await getServerAdmin();
    if (admin) {
      await logAdminActivity({
        adminId: admin.id,
        action: "banner_deleted",
        description: `Deleted banner "${id}"`,
        metadata: { id },
      });
    }

    revalidatePath("/admin/banners");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete banner:", error);
    throw error;
  }
}

export async function toggleBannerStatus(id: string, status: "active" | "inactive") {
  try {
    const { data, error } = await supabaseAdmin
      .from("banners")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/banners");
    revalidatePath("/");

    return data as Banner;
  } catch (error) {
    console.error("Failed to toggle banner status:", error);
    throw error;
  }
}

export async function incrementBannerClicks(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("banners")
      .select("click_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("banners")
        .update({ click_count: (current.click_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment banner clicks:", error);
  }
}

export async function incrementBannerImpressions(id: string) {
  try {
    const { data: current } = await supabaseAdmin
      .from("banners")
      .select("impression_count")
      .eq("id", id)
      .single();

    if (current) {
      await supabaseAdmin
        .from("banners")
        .update({ impression_count: (current.impression_count || 0) + 1 })
        .eq("id", id);
    }
  } catch (error) {
    console.error("Failed to increment banner impressions:", error);
  }
}

export async function updateScheduledBanners() {
  try {
    const now = new Date().toISOString();

    // Activate banners whose start date has passed
    const { error: activateError } = await supabaseAdmin
      .from("banners")
      .update({ status: "active" })
      .eq("status", "scheduled")
      .lte("start_date", now)
      .or("end_date.is.null,end_date.gt." + now);

    if (activateError) throw activateError;

    // Deactivate banners whose end date has passed
    const { error: expireError } = await supabaseAdmin
      .from("banners")
      .update({ status: "expired" })
      .in("status", ["active", "scheduled"])
      .lt("end_date", now);

    if (expireError) throw expireError;

    return { success: true };
  } catch (error) {
    console.error("Failed to update scheduled banners:", error);
    throw error;
  }
}

export async function getActiveBanners() {
  try {
    await updateScheduledBanners();

    const { data, error } = await supabaseAdmin
      .from("banners")
      .select("*")
      .eq("status", "active")
      .order("priority", { ascending: false });

    if (error) throw error;

    return (data || []) as Banner[];
  } catch (error) {
    console.error("Failed to fetch active banners:", error);
    return [];
  }
}

export async function getBannerStats() {
  try {
    const [active, inactive, scheduled, expired] = await Promise.all([
      supabaseAdmin.from("banners").select("*", { count: "exact", head: true }).eq("status", "active"),
      supabaseAdmin.from("banners").select("*", { count: "exact", head: true }).eq("status", "inactive"),
      supabaseAdmin.from("banners").select("*", { count: "exact", head: true }).eq("status", "scheduled"),
      supabaseAdmin.from("banners").select("*", { count: "exact", head: true }).eq("status", "expired"),
    ]);

    return {
      active: active.count || 0,
      inactive: inactive.count || 0,
      scheduled: scheduled.count || 0,
      expired: expired.count || 0,
      total: (active.count || 0) + (inactive.count || 0) + (scheduled.count || 0) + (expired.count || 0),
    };
  } catch (error) {
    console.error("Failed to fetch banner stats:", error);
    return {
      active: 0,
      inactive: 0,
      scheduled: 0,
      expired: 0,
      total: 0,
    };
  }
}
