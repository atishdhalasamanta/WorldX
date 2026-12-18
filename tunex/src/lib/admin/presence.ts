import { supabaseAdmin } from "@/lib/supabase/admin";
import { ADMIN_SESSION_CONFIG, isSessionIdleExpired } from "@/lib/admin/session-config";
import { verifySessionToken } from "@/lib/admin/session-token";

export interface AdminPresence {
  isOnline: boolean;
  lastSeen: string | null;
  activeSessions: number;
  adminId: string;
  sessionId: string | null;
  dbError: string | null;
}

const PRESENCE_TIMEOUT_MS = ADMIN_SESSION_CONFIG.PRESENCE_OFFLINE_TIMEOUT_MS;

export async function getCurrentAdmin(
  sessionCookie?: string,
  options: { allowExpired?: boolean } = {}
) {
  if (!sessionCookie) return null;

  try {
    const sessionData = verifySessionToken(sessionCookie);
    if (!sessionData || sessionData.role !== "admin") return null;

    // If sessionId is present in token, verify that the session in admin_sessions has NOT been revoked or expired
    if (sessionData.sessionId) {
      const { data: adminSession, error: sessionErr } = await supabaseAdmin
        .from("admin_sessions")
        .select("admin_id, user_id, logout_at, is_online, last_seen, last_seen_at")
        .eq("session_id", sessionData.sessionId)
        .maybeSingle();

      if (sessionErr) {
        console.warn("[getCurrentAdmin] admin_sessions query warning:", {
          error: sessionErr.message,
          code: sessionErr.code,
          details: sessionErr.details,
          hint: sessionErr.hint,
        });
      }

      // If the session was explicitly revoked / logged out, reject it!
      if (adminSession && adminSession.logout_at !== null) {
        console.log("[getCurrentAdmin] Session revoked or logged out:", sessionData.sessionId);
        return null;
      }

      // If session is idle-expired after device shutdown or heartbeat loss, reject it unless allowExpired is set
      if (adminSession && !options.allowExpired) {
        const lastSeen = adminSession.last_seen || adminSession.last_seen_at;
        if (isSessionIdleExpired(lastSeen)) {
          console.log("[getCurrentAdmin] Session idle-expired:", sessionData.sessionId);
          return null;
        }
      }

      if (adminSession?.admin_id) {
        const { data: adminAccount } = await supabaseAdmin
          .from("admin_accounts")
          .select("id, full_name, email, role, account_status, last_login_at, supabase_user_id, status")
          .eq("id", adminSession.admin_id)
          .eq("status", "approved")
          .maybeSingle();

        if (adminAccount && adminAccount.account_status === "active") {
          return adminAccount;
        }
      }
    }

    // Fallback: look up by supabase_user_id from token subject
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, role, account_status, last_login_at, supabase_user_id, status")
      .eq("supabase_user_id", sessionData.sub)
      .eq("status", "approved")
      .maybeSingle();

    if (adminAccount && adminAccount.account_status === "active") {
      return adminAccount;
    }

    return null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("[getCurrentAdmin] Error verifying admin:", {
      error: errorMessage,
      stack: errorStack,
    });
    return null;
  }
}

export async function heartbeatAdminPresence(params: {
  adminId: string;
  supabaseUserId?: string | null;
  sessionId: string;
}): Promise<{ success: boolean; online: boolean; sessionId: string; lastSeen: string }> {
  const now = new Date().toISOString();

  try {
    // 1. Look up existing session
    const { data: existingSession, error: fetchErr } = await supabaseAdmin
      .from("admin_sessions")
      .select("id, admin_id, session_id, logout_at, login_at")
      .eq("session_id", params.sessionId)
      .maybeSingle();

    if (fetchErr) {
      console.error("[admin/presence] session lookup failed:", {
        error: fetchErr.message,
        code: fetchErr.code,
        details: fetchErr.details,
        hint: fetchErr.hint,
      });
    }

    // If session was explicitly revoked/logged out, do NOT reactivate it!
    if (existingSession && existingSession.logout_at !== null) {
      console.warn("[admin/presence] Heartbeat rejected for revoked session:", params.sessionId);
      return { success: false, online: false, sessionId: params.sessionId, lastSeen: now };
    }

    if (existingSession) {
      // Update existing session row, keeping original login_at and updating last_seen (last_seen_at is generated)
      const { error: updateErr } = await supabaseAdmin
        .from("admin_sessions")
        .update({
          is_online: true,
          last_seen: now,
          logout_at: null,
          updated_at: now,
        })
        .eq("session_id", params.sessionId)
        .eq("admin_id", params.adminId);

      if (updateErr) {
        console.error("[admin/presence] session update failed:", {
          error: updateErr.message,
          code: updateErr.code,
          details: updateErr.details,
          hint: updateErr.hint,
        });
        return { success: false, online: false, sessionId: params.sessionId, lastSeen: now };
      }
    } else {
      // Session row was missing - create it for authenticated admin
      const { error: insertErr } = await supabaseAdmin
        .from("admin_sessions")
        .insert({
          admin_id: params.adminId,
          user_id: params.supabaseUserId ?? null,
          session_id: params.sessionId,
          is_online: true,
          login_at: now,
          last_seen: now,
          logout_at: null,
          updated_at: now,
        });

      if (insertErr) {
        console.error("[admin/presence] session insert failed:", {
          error: insertErr.message,
          code: insertErr.code,
          details: insertErr.details,
          hint: insertErr.hint,
        });
        return { success: false, online: false, sessionId: params.sessionId, lastSeen: now };
      }
    }

    // Keep admin_profiles presence in sync
    try {
      await supabaseAdmin
        .from("admin_profiles")
        .update({
          is_online: true,
          last_active: now,
          updated_at: now,
        })
        .eq("admin_id", params.adminId);
    } catch (e) {
      console.warn("[admin/presence] admin_profiles sync error:", e);
    }

    return { success: true, online: true, sessionId: params.sessionId, lastSeen: now };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("[admin/presence] heartbeat failed:", {
      adminId: params.adminId,
      sessionId: params.sessionId,
      error: errorMessage,
      stack: errorStack,
    });
    return { success: false, online: false, sessionId: params.sessionId, lastSeen: now };
  }
}

export async function getAdminPresence(adminId: string, _supabaseUserId?: string) {
  try {
    const now = Date.now();

    console.log("[ADMIN STATUS] Querying admin_sessions for adminId:", adminId);

    // Query all non-revoked sessions for this admin
    const { data: sessions, error: sessionsError } = await supabaseAdmin
      .from("admin_sessions")
      .select("session_id, last_seen, last_seen_at, is_online, logout_at")
      .eq("admin_id", adminId)
      .is("logout_at", null)
      .order("last_seen", { ascending: false });

    if (sessionsError) {
      console.error("[ADMIN STATUS] Failed to query admin_sessions:", sessionsError);
    }

    console.log("[ADMIN STATUS] Valid non-revoked sessions found:", sessions?.length ?? 0);

    // An active admin session is: non-revoked and heartbeat received within PRESENCE_TIMEOUT_MS (90s)
    const activeSessions = (sessions ?? []).filter((s) => {
      const ts = s.last_seen || s.last_seen_at;
      if (!ts) return false;
      return now - new Date(ts).getTime() <= PRESENCE_TIMEOUT_MS;
    });

    // Mark sessions as offline if last_seen > 90 seconds, but is_online was still true
    const staleSessionIds = (sessions ?? [])
      .filter((s) => {
        if (!s.is_online) return false;
        const ts = s.last_seen || s.last_seen_at;
        if (!ts) return true;
        return now - new Date(ts).getTime() > PRESENCE_TIMEOUT_MS;
      })
      .map((s) => s.session_id)
      .filter((id): id is string => Boolean(id));

    if (staleSessionIds.length > 0) {
      await supabaseAdmin
        .from("admin_sessions")
        .update({
          is_online: false,
          updated_at: new Date().toISOString(),
        })
        .in("session_id", staleSessionIds);
      console.log("[ADMIN STATUS] Marked stale sessions offline:", staleSessionIds.length);
    }

    const isOnline = activeSessions.length > 0;

    // Find the latest lastSeen timestamp across all non-revoked sessions
    const latestLastSeen = (sessions ?? []).reduce<string | null>((latest, s) => {
      const ts = s.last_seen || s.last_seen_at;
      if (!ts) return latest;
      if (!latest) return ts;
      return new Date(ts).getTime() > new Date(latest).getTime() ? ts : latest;
    }, null);

    console.log("[ADMIN STATUS] isOnline:", isOnline, "lastSeen:", latestLastSeen, "activeSessions:", activeSessions.length);

    // Keep admin_profiles in sync
    try {
      await supabaseAdmin
        .from("admin_profiles")
        .update({
          is_online: isOnline,
          last_active: latestLastSeen ?? new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("admin_id", adminId);
    } catch (e) {
      console.warn("[ADMIN STATUS] admin_profiles presence sync error:", e);
    }

    return {
      isOnline,
      lastSeen: latestLastSeen,
      activeSessions: activeSessions.length,
      adminId,
      sessionId: activeSessions.length > 0 ? activeSessions[0].session_id : (sessions?.[0]?.session_id ?? null),
      dbError: null,
    };
  } catch (error) {
    console.error("[ADMIN STATUS] getAdminPresence failed:", {
      adminId,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      isOnline: false,
      lastSeen: null,
      activeSessions: 0,
      adminId,
      sessionId: null,
      dbError: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function logoutAdminPresence(params: {
  adminId: string;
  supabaseUserId?: string;
  sessionId?: string | null;
}): Promise<void> {
  try {
    const logoutAt = new Date().toISOString();

    if (params.sessionId) {
      console.log("[ADMIN LOGOUT] Explicitly invalidating session:", params.sessionId.substring(0, 8) + "...");

      await supabaseAdmin
        .from("admin_sessions")
        .update({
          is_online: false,
          logout_at: logoutAt,
          last_seen: logoutAt,
          updated_at: logoutAt,
        })
        .eq("session_id", params.sessionId);
    } else {
      console.log("[ADMIN LOGOUT] Explicitly invalidating all sessions for admin:", params.adminId);

      await supabaseAdmin
        .from("admin_sessions")
        .update({
          is_online: false,
          logout_at: logoutAt,
          last_seen: logoutAt,
          updated_at: logoutAt,
        })
        .eq("admin_id", params.adminId)
        .is("logout_at", null);
    }

    // Check if any active non-revoked session remains for this admin
    const { data: remainingActive } = await supabaseAdmin
      .from("admin_sessions")
      .select("id")
      .eq("admin_id", params.adminId)
      .eq("is_online", true)
      .is("logout_at", null)
      .limit(1);

    const hasOtherActive = (remainingActive?.length ?? 0) > 0;

    if (!hasOtherActive) {
      await supabaseAdmin
        .from("admin_profiles")
        .update({
          is_online: false,
          last_active: logoutAt,
          updated_at: logoutAt,
        })
        .eq("admin_id", params.adminId);
    }

    console.log("[ADMIN LOGOUT] Presence updated to offline successfully");
  } catch (error) {
    console.error("[ADMIN LOGOUT] logoutAdminPresence failed:", {
      adminId: params.adminId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
