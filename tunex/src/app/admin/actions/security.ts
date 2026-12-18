"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export type FailedLogin = {
  id: string;
  email?: string;
  ip_address?: string;
  user_agent?: string;
  browser?: string;
  device?: string;
  os?: string;
  reason: string;
  created_at: string;
};

export type BlockedIP = {
  id: string;
  ip_address: string;
  reason: string;
  blocked_by: string;
  blocked_at: string;
  expires_at?: string;
  is_permanent: boolean;
};

export type SecurityStats = {
  failed_logins_today: number;
  blocked_ips: number;
  active_sessions: number;
  secret_attempts_today: number;
};

export type SecurityFilters = {
  search?: string;
  date_from?: string;
  date_to?: string;
};

export async function getFailedLogins(filters: SecurityFilters = {}, limit: number = 100) {
  try {
    let query = supabaseAdmin
      .from("failed_logins")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (filters.search) {
      query = query.or(`email.ilike.%${filters.search}%,ip_address.ilike.%${filters.search}%`);
    }

    if (filters.date_from) {
      query = query.gte("created_at", filters.date_from);
    }

    if (filters.date_to) {
      query = query.lte("created_at", filters.date_to);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []) as FailedLogin[];
  } catch (error) {
    console.error("Failed to fetch failed logins:", error);
    throw error;
  }
}

export async function getBlockedIPs() {
  try {
    const { data, error } = await supabaseAdmin
      .from("blocked_ips")
      .select("*")
      .order("blocked_at", { ascending: false });

    if (error) throw error;

    return (data || []) as BlockedIP[];
  } catch (error) {
    console.error("Failed to fetch blocked IPs:", error);
    throw error;
  }
}

export async function blockIP(
  ip_address: string,
  reason: string,
  adminId: string,
  adminName: string,
  adminEmail: string,
  is_permanent: boolean = false,
  expires_at?: string
) {
  try {
    const { data, error } = await supabaseAdmin
      .from("blocked_ips")
      .insert({
        ip_address,
        reason,
        blocked_by: adminId,
        is_permanent,
        expires_at: is_permanent ? null : expires_at,
      })
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "block_ip",
      p_table_name: "blocked_ips",
      p_record_id: data.id,
      p_old_values: null,
      p_new_values: { ip_address, reason, is_permanent },
      p_success: true,
    });

    revalidatePath("/admin/security");

    return data as BlockedIP;
  } catch (error) {
    console.error("Failed to block IP:", error);
    throw error;
  }
}

export async function unblockIP(id: string, adminId: string, adminName: string, adminEmail: string) {
  try {
    const { error } = await supabaseAdmin
      .from("blocked_ips")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "unblock_ip",
      p_table_name: "blocked_ips",
      p_record_id: id,
      p_old_values: null,
      p_new_values: null,
      p_success: true,
    });

    revalidatePath("/admin/security");

    return { success: true };
  } catch (error) {
    console.error("Failed to unblock IP:", error);
    throw error;
  }
}

export async function getSecretAttempts(filters: SecurityFilters = {}, limit: number = 100) {
  try {
    let query = supabaseAdmin
      .from("secret_attempts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (filters.search) {
      query = query.or(`email.ilike.%${filters.search}%,ip_address.ilike.%${filters.search}%`);
    }

    if (filters.date_from) {
      query = query.gte("created_at", filters.date_from);
    }

    if (filters.date_to) {
      query = query.lte("created_at", filters.date_to);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error("Failed to fetch secret attempts:", error);
    throw error;
  }
}

export async function getUserSessions(userId?: string) {
  try {
    let query = supabaseAdmin
      .from("user_sessions")
      .select("*")
      .order("last_active", { ascending: false });

    if (userId) {
      query = query.eq("user_id", userId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error("Failed to fetch user sessions:", error);
    throw error;
  }
}

export async function terminateSession(sessionId: string, adminId: string, adminName: string, adminEmail: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "terminate_session",
      p_table_name: "user_sessions",
      p_record_id: sessionId,
      p_old_values: null,
      p_new_values: null,
      p_success: true,
    });

    revalidatePath("/admin/security");

    return { success: true };
  } catch (error) {
    console.error("Failed to terminate session:", error);
    throw error;
  }
}

export async function terminateAllUserSessions(userId: string, adminId: string, adminName: string, adminEmail: string) {
  try {
    const { error } = await supabaseAdmin
      .from("user_sessions")
      .delete()
      .eq("user_id", userId);

    if (error) throw error;

    // Log the action
    await supabaseAdmin.rpc("log_admin_action", {
      p_admin_id: adminId,
      p_admin_name: adminName,
      p_admin_email: adminEmail,
      p_action: "terminate_all_sessions",
      p_table_name: "user_sessions",
      p_record_id: userId,
      p_old_values: null,
      p_new_values: null,
      p_success: true,
    });

    revalidatePath("/admin/security");

    return { success: true };
  } catch (error) {
    console.error("Failed to terminate all sessions:", error);
    throw error;
  }
}

export async function getSecurityStats() {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [failedLogins, blockedIPs, activeSessions, secretAttempts] = await Promise.all([
      supabaseAdmin.from("failed_logins").select("*", { count: "exact", head: true }).gte("created_at", today),
      supabaseAdmin.from("blocked_ips").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("user_sessions").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("secret_attempts").select("*", { count: "exact", head: true }).gte("created_at", today),
    ]);

    return {
      failed_logins_today: failedLogins.count || 0,
      blocked_ips: blockedIPs.count || 0,
      active_sessions: activeSessions.count || 0,
      secret_attempts_today: secretAttempts.count || 0,
    };
  } catch (error) {
    console.error("Failed to fetch security stats:", error);
    return {
      failed_logins_today: 0,
      blocked_ips: 0,
      active_sessions: 0,
      secret_attempts_today: 0,
    };
  }
}

export async function clearFailedLogins(beforeDate: string) {
  try {
    const { error } = await supabaseAdmin
      .from("failed_logins")
      .delete()
      .lt("created_at", beforeDate);

    if (error) throw error;

    revalidatePath("/admin/security");

    return { success: true };
  } catch (error) {
    console.error("Failed to clear failed logins:", error);
    throw error;
  }
}

export async function clearSecretAttempts(beforeDate: string) {
  try {
    const { error } = await supabaseAdmin
      .from("secret_attempts")
      .delete()
      .lt("created_at", beforeDate);

    if (error) throw error;

    revalidatePath("/admin/security");

    return { success: true };
  } catch (error) {
    console.error("Failed to clear secret attempts:", error);
    throw error;
  }
}
