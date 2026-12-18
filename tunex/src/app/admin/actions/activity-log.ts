"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";

export type ActivityLogEntry = {
  id: string;
  admin_id: string;
  activity_type: string;
  activity_description: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  admin_emails?: { email: string } | null;
};

export type ActivityFilters = {
  adminId?: string;
  action?: string;
  limit?: number;
  offset?: number;
};

export async function getActivityLog(filters: ActivityFilters = {}): Promise<ActivityLogEntry[]> {
  try {
    let query = supabaseAdmin
      .from("admin_activity_log")
      .select(`
        id,
        admin_id,
        activity_type,
        activity_description,
        metadata,
        ip_address,
        user_agent,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (filters.adminId) {
      query = query.eq("admin_id", filters.adminId);
    }

    if (filters.action) {
      query = query.eq("activity_type", filters.action);
    }

    const limit = Math.min(filters.limit ?? 50, 100);
    query = query.limit(limit);

    if (filters.offset) {
      query = query.range(filters.offset, filters.offset + limit - 1);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as ActivityLogEntry[];
  } catch (error) {
    logSupabaseError({
      table: "admin_activity_log",
      operation: "getActivityLog",
      query: "select with filters",
      error,
    });
    return [];
  }
}

export async function getActivityLogForSong(songId: string): Promise<ActivityLogEntry[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_activity_log")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const allLogs = (data || []) as ActivityLogEntry[];

    return allLogs.filter((log) => {
      const meta = log.metadata || {};
      const metaStr = JSON.stringify(meta);
      return metaStr.includes(songId);
    });
  } catch (error) {
    logSupabaseError({
      table: "admin_activity_log",
      operation: "getActivityLogForSong",
      query: `filter by song_id=${songId}`,
      error,
    });
    return [];
  }
}
