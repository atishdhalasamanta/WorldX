"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export type AuditLog = {
  id: string;
  admin_id: string;
  admin_name: string;
  admin_email: string;
  action: string;
  table_name?: string;
  record_id?: string;
  old_values?: unknown;
  new_values?: unknown;
  success: boolean;
  ip_address?: string;
  user_agent?: string;
  browser?: string;
  device?: string;
  os?: string;
  created_at: string;
};

export type AuditLogFilters = {
  admin_id?: string;
  action?: string;
  table_name?: string;
  success?: boolean;
  search?: string;
  date_from?: string;
  date_to?: string;
};

export async function getAuditLogs(filters: AuditLogFilters = {}, limit: number = 100, offset: number = 0) {
  try {
    let query = supabaseAdmin
      .from("admin_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.admin_id) {
      query = query.eq("admin_id", filters.admin_id);
    }

    if (filters.action) {
      query = query.eq("action", filters.action);
    }

    if (filters.table_name) {
      query = query.eq("table_name", filters.table_name);
    }

    if (filters.success !== undefined) {
      query = query.eq("success", filters.success);
    }

    if (filters.search) {
      query = query.or(`action.ilike.%${filters.search}%,admin_name.ilike.%${filters.search}%,admin_email.ilike.%${filters.search}%`);
    }

    if (filters.date_from) {
      query = query.gte("created_at", filters.date_from);
    }

    if (filters.date_to) {
      query = query.lte("created_at", filters.date_to);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as AuditLog[];
  } catch (error) {
    console.error("Failed to fetch audit logs:", error);
    throw error;
  }
}

export async function getAuditLogById(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_logs")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    return data as AuditLog;
  } catch (error) {
    console.error("Failed to fetch audit log:", error);
    throw error;
  }
}

export async function getAuditLogStats() {
  try {
    const [total, successful, failed, today] = await Promise.all([
      supabaseAdmin.from("admin_logs").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("admin_logs").select("*", { count: "exact", head: true }).eq("success", true),
      supabaseAdmin.from("admin_logs").select("*", { count: "exact", head: true }).eq("success", false),
      supabaseAdmin.from("admin_logs").select("*", { count: "exact", head: true }).gte("created_at", new Date().toISOString().split('T')[0]),
    ]);

    return {
      total: total.count || 0,
      successful: successful.count || 0,
      failed: failed.count || 0,
      today: today.count || 0,
    };
  } catch (error) {
    console.error("Failed to fetch audit log stats:", error);
    return {
      total: 0,
      successful: 0,
      failed: 0,
      today: 0,
    };
  }
}

export async function getAdmins() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_logs")
      .select("admin_id, admin_name, admin_email")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Get unique admins
    const uniqueAdmins = new Map();
    (data || []).forEach((log: Record<string, unknown>) => {
      if (!uniqueAdmins.has(log.admin_id)) {
        uniqueAdmins.set(log.admin_id, {
          id: log.admin_id,
          name: log.admin_name,
          email: log.admin_email,
        });
      }
    });

    return Array.from(uniqueAdmins.values());
  } catch (error) {
    console.error("Failed to fetch admins:", error);
    return [];
  }
}

export async function getActions() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_logs")
      .select("action")
      .order("action", { ascending: true });

    if (error) throw error;

    // Get unique actions
    const uniqueActions = new Set<string>();
    (data || []).forEach((log: Record<string, unknown>) => {
      uniqueActions.add(log.action as string);
    });

    return Array.from(uniqueActions).sort();
  } catch (error) {
    console.error("Failed to fetch actions:", error);
    return [];
  }
}

export async function getTables() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_logs")
      .select("table_name")
      .not("table_name", "is", null)
      .order("table_name", { ascending: true });

    if (error) throw error;

    // Get unique tables
    const uniqueTables = new Set<string>();
    (data || []).forEach((log: Record<string, unknown>) => {
      uniqueTables.add(log.table_name as string);
    });

    return Array.from(uniqueTables).sort();
  } catch (error) {
    console.error("Failed to fetch tables:", error);
    return [];
  }
}

export async function exportAuditLogs(filters: AuditLogFilters = {}) {
  try {
    const logs = await getAuditLogs(filters, 10000, 0);
    
    // Convert to CSV
    const headers = ["ID", "Admin Name", "Admin Email", "Action", "Table", "Record ID", "Success", "IP Address", "Browser", "Device", "OS", "Created At"];
    const rows = logs.map(log => [
      log.id,
      log.admin_name,
      log.admin_email,
      log.action,
      log.table_name || "",
      log.record_id || "",
      log.success ? "Yes" : "No",
      log.ip_address || "",
      log.browser || "",
      log.device || "",
      log.os || "",
      log.created_at,
    ]);

    const csv = [headers, ...rows].map(row => row.join(",")).join("\n");

    return {
      success: true,
      data: csv,
      filename: `audit-logs-${new Date().toISOString().split('T')[0]}.csv`,
    };
  } catch (error) {
    console.error("Failed to export audit logs:", error);
    return {
      success: false,
      error: "Failed to export audit logs",
    };
  }
}

export async function deleteAuditLogsBeforeDate(date: string) {
  try {
    const { error } = await supabaseAdmin
      .from("admin_logs")
      .delete()
      .lt("created_at", date);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Failed to delete audit logs:", error);
    return {
      success: false,
      error: "Failed to delete audit logs",
    };
  }
}
