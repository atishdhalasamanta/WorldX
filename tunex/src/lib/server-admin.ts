import { cookies } from "next/headers";
import { verifySessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSessionIdleExpired } from "@/lib/admin/session-config";

export async function getServerAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const session = verifySessionToken(token);
  if (!session || session.role !== "admin") {
    return null;
  }

  // If a session ID is bound to the token, verify it in admin_sessions
  if (session.sessionId) {
    const { data: adminSession, error: sessionErr } = await supabaseAdmin
      .from("admin_sessions")
      .select("session_id, logout_at, is_online, last_seen, last_seen_at")
      .eq("session_id", session.sessionId)
      .maybeSingle();

    if (sessionErr) {
      console.warn("[getServerAdmin] session lookup warning:", sessionErr.message);
    }

    // Reject explicitly revoked sessions
    if (adminSession && adminSession.logout_at !== null) {
      console.log("[getServerAdmin] Session revoked or logged out:", session.sessionId);
      return null;
    }

    // Reject stale / expired sessions
    if (adminSession) {
      const lastSeen = adminSession.last_seen || adminSession.last_seen_at;
      if (isSessionIdleExpired(lastSeen)) {
        console.log("[getServerAdmin] Session is idle expired:", session.sessionId);
        return null;
      }
    }
  }

  const { data: admin, error } = await supabaseAdmin
    .from("admin_accounts")
    .select("id, full_name, email, role, status, account_status, supabase_user_id")
    .eq("email", session.email)
    .eq("status", "approved")
    .maybeSingle();

  if (error || !admin || admin.account_status !== "active") {
    return null;
  }

  return admin;
}
