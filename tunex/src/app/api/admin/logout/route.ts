import { NextRequest, NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/admin/session-token";
import { logoutAdminPresence, getCurrentAdmin } from "@/lib/admin/presence";

export async function POST(req: NextRequest) {
  const sessionCookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const userAgent = req.headers.get("user-agent") || null;

  let logoutSessionId: string | null = null;
  let adminIdFromBody: string | null = null;
  try {
    const body = await req.json().catch(() => ({}));
    logoutSessionId = (body as { session_id?: string }).session_id ?? null;
    adminIdFromBody = (body as { adminId?: string }).adminId ?? null;
  } catch {
    // ignore parse errors
  }

  const sessionData = sessionCookie ? verifySessionToken(sessionCookie) : null;
  const targetSessionId = logoutSessionId ?? sessionData?.sessionId ?? null;

  // Resolve admin record
  let admin = sessionCookie ? await getCurrentAdmin(sessionCookie) : null;

   if (!admin && sessionData?.sub) {
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, role, account_status, last_login_at, supabase_user_id, status")
      .eq("supabase_user_id", sessionData.sub)
      .maybeSingle();
    admin = adminAccount ?? null;
  }

  if (!admin && adminIdFromBody) {
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, role, account_status, last_login_at, supabase_user_id, status")
      .eq("id", adminIdFromBody)
      .maybeSingle();
    admin = adminAccount ?? null;
  }

  if (admin) {
    try {
      await logAdminActivity({
        adminId: admin.id,
        action: "admin_logout",
        description: "Admin logged out",
        metadata: { source: "admin_portal", sessionId: targetSessionId },
        ipAddress: null,
        userAgent,
      });

      await supabaseAdmin.rpc("log_admin_event", {
        p_action: "logout",
        p_target_user_id: admin.supabase_user_id,
        p_email: admin.email,
        p_detail: { source: "admin_portal", sessionId: targetSessionId },
        p_ip_address: null,
        p_user_agent: userAgent,
        p_admin_id: admin.id,
      }).then(
        () => {},
        () => {}
      );
    } catch (e) {
      console.error("[admin/logout] activity logging failed:", e);
    }

    try {
      await logoutAdminPresence({
        adminId: admin.id,
        supabaseUserId: admin.supabase_user_id ?? undefined,
        sessionId: targetSessionId,
      });
    } catch (e) {
      console.error("[admin/logout] Error updating admin presence:", e);
    }
  } else if (targetSessionId) {
    // Even if admin record could not be resolved, mark session row revoked in DB
    const logoutAt = new Date().toISOString();
    await supabaseAdmin
      .from("admin_sessions")
      .update({
        is_online: false,
        logout_at: logoutAt,
        last_seen: logoutAt,
        updated_at: logoutAt,
      })
      .eq("session_id", targetSessionId);
  }

  // Sign out Supabase auth client if active
  try {
    const supabase = await getServerSupabaseClient();
    await supabase.auth.signOut();
  } catch {}

  const response = NextResponse.json({ success: true, message: "Signed out" });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}

