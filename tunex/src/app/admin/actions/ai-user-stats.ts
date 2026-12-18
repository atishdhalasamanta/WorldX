"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getUserStatistics(): Promise<unknown> {
  try {
    const countsRes = await supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user");
    const activeRes = await supabaseAdmin.from("user_presence").select("*", { count: "exact", head: true }).eq("is_online", true).gt("last_seen_at", new Date(Date.now() - 90 * 1000).toISOString());
    const adminsRes = await supabaseAdmin.from("admin_accounts").select("*", { count: "exact", head: true }).eq("status", "approved");
    const todayLoginsRes = await supabaseAdmin.from("admin_activity_log").select("*", { count: "exact", head: true }).eq("activity_type", "admin_login").gte("created_at", new Date().toISOString().slice(0, 10));

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const [newLast7, newLast30] = await Promise.all([
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", sevenDaysAgo),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("role", "user").gte("created_at", thirtyDaysAgo),
    ]);

    return {
      totalUsers: countsRes.count || 0,
      activeUsers: activeRes.count || 0,
      newUsersLast7Days: newLast7.count || 0,
      newUsersLast30Days: newLast30.count || 0,
      totalAdmins: adminsRes.count || 0,
      todayLogins: todayLoginsRes.count || 0,
    };
  } catch {
    return { error: "Failed to load user statistics" };
  }
}
