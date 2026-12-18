import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { verifySessionToken, ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";
import { ADMIN_SESSION_CONFIG, isSessionIdleExpired } from "@/lib/admin/session-config";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  console.log("[SESSION] GET /api/admin/session called");
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    console.log("[SESSION] Admin cookie present:", !!sessionCookie);

    if (!sessionCookie) {
      console.log("[SESSION] No admin cookie, returning 401");
      return NextResponse.json({ success: false, message: "No session" }, { status: 401 });
    }

    const sessionData = verifySessionToken(sessionCookie);
    console.log("[SESSION] Token verified:", !!sessionData, sessionData?.role ?? "null");

    if (!sessionData || sessionData.role !== "admin") {
      console.log("[SESSION] Invalid admin token, returning 401");
      const response = NextResponse.json({ success: false, message: "Invalid session" }, { status: 401 });
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    // Look up admin account via the Supabase user ID embedded in the token
    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, admin_code, role, last_login_at, secret_verified, first_login_completed, account_status, status, supabase_user_id")
      .eq("supabase_user_id", sessionData.sub)
      .eq("status", "approved")
      .maybeSingle();

    console.log("[SESSION] Admin query result - admin:", !!admin, "error:", !!adminError);

    if (adminError || !admin || admin.account_status !== "active") {
      console.log("[SESSION] Admin not active or not found, returning 403");
      const response = NextResponse.json({ success: false, message: "Admin access is not active" }, { status: 403 });
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    let sessionId: string | null = sessionData.sessionId ?? null;

    // Check session in admin_sessions to verify it hasn't been revoked or expired
    if (sessionId) {
      const { data: adminSession, error: sessionFetchErr } = await supabaseAdmin
        .from("admin_sessions")
        .select("session_id, logout_at, is_online, last_seen, last_seen_at")
        .eq("session_id", sessionId)
        .maybeSingle();

      if (sessionFetchErr) {
        console.warn("[SESSION] Error fetching session from database:", sessionFetchErr.message);
      }

      if (!adminSession) {
        console.log("[SESSION] Session row not found for ID:", sessionId);
        const response = NextResponse.json(
          { success: false, message: "Session record not found. Please log in again.", expired: true },
          { status: 401 }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }

      // Check 1: Explicit revocation / logout
      if (adminSession.logout_at !== null) {
        console.log("[SESSION] Admin session has been revoked or logged out:", sessionId);
        const response = NextResponse.json(
          { success: false, message: "Session has been revoked or logged out", revoked: true },
          { status: 401 }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }

      // Check 2: Server-enforced expiry after device restart or heartbeat cessation
      const lastSeenTs = adminSession.last_seen || adminSession.last_seen_at;
      if (isSessionIdleExpired(lastSeenTs)) {
        console.log(
          `[SESSION] Session ${sessionId.substring(0, 8)}... is stale (last_seen: ${lastSeenTs}, threshold: ${ADMIN_SESSION_CONFIG.IDLE_TIMEOUT_MS}ms). Expiring session.`
        );

        const now = new Date().toISOString();
        // Revoke the session in database
        await supabaseAdmin
          .from("admin_sessions")
          .update({
            is_online: false,
            logout_at: now,
            updated_at: now,
          })
          .eq("session_id", sessionId);

        // Update profile presence to offline
        await supabaseAdmin
          .from("admin_profiles")
          .update({
            is_online: false,
            last_active: lastSeenTs ?? now,
            updated_at: now,
          })
          .eq("admin_id", admin.id);

        const response = NextResponse.json(
          {
            success: false,
            message: "Session expired due to inactivity or device restart. Please log in again.",
            expired: true,
          },
          { status: 401 }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }
    }

    if (!sessionId) {
      // Find latest valid non-revoked session for this admin
      const { data: existingSession } = await supabaseAdmin
        .from("admin_sessions")
        .select("session_id, last_seen, last_seen_at, logout_at")
        .eq("admin_id", admin.id)
        .is("logout_at", null)
        .order("last_seen", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!existingSession) {
        console.log("[SESSION] No valid existing session found for admin:", admin.id);
        const response = NextResponse.json(
          { success: false, message: "No active session found. Please log in again.", expired: true },
          { status: 401 }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }

      const lastSeenTs = existingSession.last_seen || existingSession.last_seen_at;
      if (isSessionIdleExpired(lastSeenTs)) {
        console.log("[SESSION] Existing fallback session is stale. Expiring.");
        const now = new Date().toISOString();
        await supabaseAdmin
          .from("admin_sessions")
          .update({
            is_online: false,
            logout_at: now,
            updated_at: now,
          })
          .eq("session_id", existingSession.session_id);

        const response = NextResponse.json(
          { success: false, message: "Session expired due to inactivity or device restart. Please log in again.", expired: true },
          { status: 401 }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }

      sessionId = existingSession.session_id;
    }

    // Active & valid session confirmed: update presence timestamps
    const now = new Date().toISOString();
    if (sessionId) {
      await supabaseAdmin
        .from("admin_sessions")
        .update({
          is_online: true,
          last_seen: now,
          updated_at: now,
        })
        .eq("session_id", sessionId)
        .eq("admin_id", admin.id);

      await supabaseAdmin
        .from("admin_profiles")
        .update({
          is_online: true,
          last_active: now,
          updated_at: now,
        })
        .eq("admin_id", admin.id);

      console.log("[SESSION] Admin session confirmed active:", sessionId.substring(0, 8) + "...");
    }

    const authMethod = sessionData.auth_method ?? "password";
    let supabaseSession: { access_token: string; refresh_token: string } | null = null;
    try {
      const ssrSupabase = await getServerSupabaseClient();
      const { data: { session } } = await ssrSupabase.auth.getSession();
      if (session) {
        supabaseSession = {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        };
      }
    } catch (err) {
      logAuthDiagnostic({
        event: "cookie_sync_failure",
        layer: "admin",
        route: "/api/admin/session",
        userId: admin.id,
        reason: err instanceof Error ? err.message : "Failed reading SSR Supabase session",
      });
    }

    logAuthDiagnostic({
      event: "session_initialized",
      layer: "admin",
      route: "/api/admin/session",
      userId: admin.id,
      reason: "Admin session verified",
    });

    return NextResponse.json({
      success: true,
      admin,
      auth_method: authMethod,
      session_id: sessionId,
      supabase_session: supabaseSession,
    });
  } catch (err) {
    console.error("[SESSION] Unexpected error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
