"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type Report = {
  id: string;
  reporter_id: string;
  reporter_name?: string;
  reporter_email?: string;
  reported_type: "song" | "playlist" | "artist" | "comment" | "user";
  reported_id: string;
  reported_name?: string;
  reason: string;
  description?: string;
  status: "pending" | "reviewing" | "resolved" | "dismissed";
  admin_notes?: string;
  resolved_by?: string;
  resolved_at?: string;
  action_taken?: string;
  created_at: string;
  updated_at: string;
};

export type ReportFilters = {
  status?: Report["status"];
  reported_type?: Report["reported_type"];
  search?: string;
};

export async function getReports(filters: ReportFilters = {}) {
  try {
    let query = supabaseAdmin
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    if (filters.reported_type) {
      query = query.eq("reported_type", filters.reported_type);
    }

    if (filters.search) {
      query = query.or(`reason.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as Report[];
  } catch (error) {
    console.error("Failed to fetch reports:", error);
    throw error;
  }
}

export async function getReportById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as Report;
  } catch (error) {
    console.error("Failed to fetch report:", error);
    throw error;
  }
}

export async function updateReportStatus(
  id: string,
  status: Report["status"],
  adminId: string,
  adminName: string,
  adminEmail: string,
  adminNotes?: string,
  actionTaken?: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("reports")
      .update({
        status,
        admin_notes: adminNotes,
        resolved_by: adminId,
        resolved_at: status === "resolved" || status === "dismissed" ? new Date().toISOString() : null,
        action_taken: actionTaken,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "update_report_status",
      p_table_name: "reports",
      p_record_id: id,
      p_old_values: { status },
      p_new_values: { status, admin_notes: adminNotes, actionTaken },
      p_success: true,
    });

    revalidatePath("/admin/reports");

    return data as Report;
  } catch (error) {
    console.error("Failed to update report status:", error);
    throw error;
  }
}

export async function deleteReport(id: string) {
  try {
    const { error } = await supabaseAdmin
      .from("reports")
      .delete()
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/reports");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete report:", error);
    throw error;
  }
}

export async function bulkUpdateReportStatus(
  ids: string[],
  status: Report["status"],
  adminId: string,
  adminName: string,
  adminEmail: string,
  adminNotes?: string
) {
  try {
    const results = [];

    for (const id of ids) {
      try {
        const result = await updateReportStatus(id, status, adminId, adminName, adminEmail, adminNotes);
        results.push({ id, success: true, data: result });
      } catch (err) {
        results.push({ id, success: false, error: err });
      }
    }

    revalidatePath("/admin/reports");

    return { success: true, results };
  } catch (error) {
    console.error("Failed to bulk update reports:", error);
    throw error;
  }
}

export async function getReportStats() {
  try {
    const [pending, reviewing, resolved, dismissed] = await Promise.all([
      supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "reviewing"),
      supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "resolved"),
      supabaseAdmin.from("reports").select("*", { count: "exact", head: true }).eq("status", "dismissed"),
    ]);

    return {
      pending: pending.count || 0,
      reviewing: reviewing.count || 0,
      resolved: resolved.count || 0,
      dismissed: dismissed.count || 0,
      total: (pending.count || 0) + (reviewing.count || 0) + (resolved.count || 0) + (dismissed.count || 0),
    };
  } catch (error) {
    console.error("Failed to fetch report stats:", error);
    return {
      pending: 0,
      reviewing: 0,
      resolved: 0,
      dismissed: 0,
      total: 0,
    };
  }
}

export async function getReportedItem(type: Report["reported_type"], id: string) {
  try {
    let query;
    switch (type) {
      case "song":
        query = supabaseAdmin.from("songs").select("*").eq("id", id).single();
        break;
      case "playlist":
        query = supabaseAdmin.from("playlists").select("*").eq("id", id).single();
        break;
      case "artist":
        query = supabaseAdmin.from("artists").select("*").eq("id", id).single();
        break;
      case "user":
        query = supabaseAdmin.from("admin").select("*").eq("id", id).single();
        break;
      default:
        return null;
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Failed to fetch reported item:", error);
    return null;
  }
}
