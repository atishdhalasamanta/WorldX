"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type FeaturedItem = {
  id: string;
  item_type: "song" | "video" | "album" | "artist" | "playlist" | "genre";
  item_id: string;
  title: string;
  subtitle?: string;
  cover_url?: string;
  cover_storage_path?: string;
  featured_by?: string;
  featured_by_name?: string;
  featured_at: string;
  expires_at?: string;
  priority: number;
  status: "active" | "expired" | "inactive";
  created_at: string;
  updated_at: string;
};

export type TrendingItem = {
  id: string;
  item_type: "song" | "video" | "album" | "artist" | "playlist" | "genre";
  item_id: string;
  title: string;
  subtitle?: string;
  cover_url?: string;
  cover_storage_path?: string;
  play_count: number;
  like_count: number;
  trend_score: number;
  trend_direction: "rising" | "stable" | "falling";
  position: number;
  priority: number;
  status: "active" | "inactive";
  period_start: string;
  period_end?: string;
  created_at: string;
  updated_at: string;
};

export type FeaturedFilters = {
  item_type?: FeaturedItem["item_type"];
  status?: FeaturedItem["status"];
  search?: string;
};

export type TrendingFilters = {
  item_type?: TrendingItem["item_type"];
  status?: TrendingItem["status"];
  trend_direction?: TrendingItem["trend_direction"];
  search?: string;
};

// Featured Items
export async function getFeaturedItems(filters: FeaturedFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("featured_items")
      .select("*")
      .order("priority", { ascending: true })
      .order("featured_at", { ascending: false });

    if (filters.item_type) {
      query = query.eq("item_type", filters.item_type);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,subtitle.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as FeaturedItem[];
  } catch (error) {
    console.error("Failed to fetch featured items:", error);
    throw error;
  }
}

export async function getFeaturedItemById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("featured_items")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as FeaturedItem;
  } catch (error) {
    console.error("Failed to fetch featured item:", error);
    throw error;
  }
}

export async function createFeaturedItem(item: Partial<FeaturedItem>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("featured_items")
      .insert({
        item_type: item.item_type,
        item_id: item.item_id,
        title: item.title,
        subtitle: item.subtitle,
        cover_url: item.cover_url,
        cover_storage_path: item.cover_storage_path,
        featured_by: item.featured_by,
        featured_by_name: item.featured_by_name,
        featured_at: new Date().toISOString(),
        expires_at: item.expires_at,
        priority: item.priority || 0,
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/featured");
    revalidatePath("/");

    return data as FeaturedItem;
  } catch (error) {
    console.error("Failed to create featured item:", error);
    throw error;
  }
}

export async function updateFeaturedItem(id: string, item: Partial<FeaturedItem>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("featured_items")
      .update({
        title: item.title,
        subtitle: item.subtitle,
        cover_url: item.cover_url,
        cover_storage_path: item.cover_storage_path,
        expires_at: item.expires_at,
        priority: item.priority,
        status: item.status,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/featured");
    revalidatePath("/");

    return data as FeaturedItem;
  } catch (error) {
    console.error("Failed to update featured item:", error);
    throw error;
  }
}

export async function deleteFeaturedItem(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("featured_items")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/featured");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete featured item:", error);
    throw error;
  }
}

export async function updateExpiredFeaturedItems() {
  try {
    const now = new Date().toISOString();

    const { error } = await supabaseAdmin
      .from("featured_items")
      .update({ status: "expired" })
      .eq("status", "active")
      .lt("expires_at", now);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Failed to update expired featured items:", error);
    throw error;
  }
}

export async function getActiveFeaturedItems() {
  try {
    await updateExpiredFeaturedItems();

    const { data, error } = await supabaseAdmin
      .from("featured_items")
      .select("*")
      .eq("status", "active")
      .order("priority", { ascending: true })
      .order("featured_at", { ascending: false });

    if (error) throw error;

    return (data || []) as FeaturedItem[];
  } catch (error) {
    console.error("Failed to fetch active featured items:", error);
    return [];
  }
}

// Trending Items
export async function getTrendingItems(filters: TrendingFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("trending_items")
      .select("*")
      .order("trend_score", { ascending: false })
      .order("position", { ascending: true });

    if (filters.item_type) {
      query = query.eq("item_type", filters.item_type);
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.trend_direction) {
      query = query.eq("trend_direction", filters.trend_direction);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,subtitle.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as TrendingItem[];
  } catch (error) {
    console.error("Failed to fetch trending items:", error);
    throw error;
  }
}

export async function getTrendingItemById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("trending_items")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as TrendingItem;
  } catch (error) {
    console.error("Failed to fetch trending item:", error);
    throw error;
  }
}

export async function createTrendingItem(item: Partial<TrendingItem>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("trending_items")
      .insert({
        item_type: item.item_type,
        item_id: item.item_id,
        title: item.title,
        subtitle: item.subtitle,
        cover_url: item.cover_url,
        cover_storage_path: item.cover_storage_path,
        play_count: item.play_count || 0,
        like_count: item.like_count || 0,
        trend_score: item.trend_score || 0,
        trend_direction: item.trend_direction || "rising",
        position: item.position || 0,
        priority: item.priority || 0,
        status: "active",
        period_start: item.period_start || new Date().toISOString(),
        period_end: item.period_end,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/trending");
    revalidatePath("/");

    return data as TrendingItem;
  } catch (error) {
    console.error("Failed to create trending item:", error);
    throw error;
  }
}

export async function updateTrendingItem(id: string, item: Partial<TrendingItem>) {
  try {
    const { data, error } = await supabaseAdmin
      .from("trending_items")
      .update({
        title: item.title,
        subtitle: item.subtitle,
        cover_url: item.cover_url,
        cover_storage_path: item.cover_storage_path,
        play_count: item.play_count,
        like_count: item.like_count,
        trend_score: item.trend_score,
        trend_direction: item.trend_direction,
        position: item.position,
        priority: item.priority,
        status: item.status,
        period_end: item.period_end,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    revalidatePath("/admin/trending");
    revalidatePath("/");

    return data as TrendingItem;
  } catch (error) {
    console.error("Failed to update trending item:", error);
    throw error;
  }
}

export async function deleteTrendingItem(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("trending_items")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/trending");
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete trending item:", error);
    throw error;
  }
}

export async function getActiveTrendingItems() {
  try {
    const { data, error } = await supabaseAdmin
      .from("trending_items")
      .select("*")
      .eq("status", "active")
      .order("trend_score", { ascending: false })
      .order("position", { ascending: true });

    if (error) throw error;

    return (data || []) as TrendingItem[];
  } catch (error) {
    console.error("Failed to fetch active trending items:", error);
    return [];
  }
}

export async function recalculateTrendingScores() {
  try {
    // This would typically be a scheduled job
    // For now, we'll just return success
    // In production, you would calculate trend scores based on plays, likes, and recent activity
    return { success: true };
  } catch (error) {
    console.error("Failed to recalculate trending scores:", error);
    throw error;
  }
}

// Bulk operations
export async function bulkUpdateFeaturedStatus(ids: string[], status: FeaturedItem["status"]) {
  try {
    const { error } = await supabaseAdmin
      .from("featured_items")
      .update({ status })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/featured");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk update featured status:", error);
    throw error;
  }
}

export async function bulkUpdateTrendingStatus(ids: string[], status: TrendingItem["status"]) {
  try {
    const { error } = await supabaseAdmin
      .from("trending_items")
      .update({ status })
      .in("id", ids);

    if (error) throw error;

    revalidatePath("/admin/trending");
    revalidatePath("/");

    return { success: true, count: ids.length };
  } catch (error) {
    console.error("Failed to bulk update trending status:", error);
    throw error;
  }
}
