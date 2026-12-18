"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError, isMissingColumnError } from "@/lib/supabase/error-handler";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";

export type PremiumUser = {
  id: string;
  email: string;
  full_name?: string | null;
  is_premium: boolean;
  premium_since?: string | null;
  status: string;
  is_online?: boolean;
  last_seen?: string;
  created_at: string;
};

export type PremiumStats = {
  totalUsers: number;
  premiumUsers: number;
  activePremiumUsers: number;
  freeUsers: number;
  newPremiumToday: number;
  newPremiumThisWeek: number;
};

export async function getPremiumStats(): Promise<PremiumStats> {
  try {
    const [
      totalResult,
      premiumResult,
      activePremiumResult,
      freeResult,
      newPremiumTodayResult,
      newPremiumWeekResult,
    ] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user"),

      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user")
        .eq("is_premium", true),

      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user")
        .eq("is_premium", true)
        .not("premium_since", "is", null),

      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user")
        .eq("is_premium", false),

      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user")
        .eq("is_premium", true)
        .gte("premium_since", new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),

      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "user")
        .eq("is_premium", true)
        .gte("premium_since", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
    ]);

    return {
      totalUsers: totalResult.count || 0,
      premiumUsers: premiumResult.count || 0,
      activePremiumUsers: activePremiumResult.count || 0,
      freeUsers: freeResult.count || 0,
      newPremiumToday: newPremiumTodayResult.count || 0,
      newPremiumThisWeek: newPremiumWeekResult.count || 0,
    };
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "getPremiumStats",
      query: "count queries for premium stats",
      error,
    });
    return {
      totalUsers: 0,
      premiumUsers: 0,
      activePremiumUsers: 0,
      freeUsers: 0,
      newPremiumToday: 0,
      newPremiumThisWeek: 0,
    };
  }
}

export async function getPremiumUsers(options: {
  search?: string;
  filter?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  data: PremiumUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  try {
    const page = options.page || 1;
    const pageSize = options.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabaseAdmin
      .from("profiles")
      .select(
        "id, email, full_name, avatar_url, role, status, is_online, last_seen, created_at, updated_at, clerk_user_id, is_premium, premium_since",
        { count: "exact" }
      )
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (options.search && options.search.trim()) {
      const search = options.search.trim();
      query = query.or(
        `email.ilike.%${search}%,full_name.ilike.%${search}%,clerk_user_id.ilike.%${search}%`
      );
    }

    if (options.filter && options.filter !== "all") {
      if (options.filter === "premium") {
        query = query.eq("is_premium", true);
      } else if (options.filter === "free") {
        query = query.eq("is_premium", false);
      }
    }

    const { data, error, count } = await query;

    if (error) {
      logSupabaseError({
        table: "profiles",
        operation: "getPremiumUsers",
        query: `select with filters: search=${options.search}, filter=${options.filter}`,
        error,
      });
      if (isMissingColumnError(error)) {
        console.error("Missing column in profiles — ensure migration has been applied");
      }
      return { data: [], total: 0, page, pageSize, totalPages: 0 };
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / pageSize) || 1;

    return {
      data: (data || []) as PremiumUser[],
      total,
      page,
      pageSize,
      totalPages,
    };
  } catch (error) {
    logSupabaseError({
      table: "profiles",
      operation: "getPremiumUsers",
      query: `select with filters`,
      error,
    });
    return { data: [], total: 0, page: options.page || 1, pageSize: options.pageSize || 20, totalPages: 0 };
  }
}

export async function updateUserPremiumStatus(
  userId: string,
  isPremium: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return { success: false, error: "Admin access required" };
    }

    const updateData: Record<string, unknown> = {
      is_premium: isPremium,
      updated_at: new Date().toISOString(),
    };

    if (isPremium) {
      updateData.premium_since = new Date().toISOString();
    } else {
      updateData.premium_since = null;
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update(updateData)
      .eq("id", userId);

    if (error) {
      return { success: false, error: error.message };
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "premium_status_updated",
      description: `Premium status ${isPremium ? "granted" : "revoked"} for user`,
      metadata: { target_user_id: userId, is_premium: isPremium },
    });

    return { success: true };
  } catch (error) {
    console.error("Failed to update premium status:", error);
    return { success: false, error: "Failed to update premium status" };
  }
}
