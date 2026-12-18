import { NextRequest, NextResponse } from "next/server";
import { heartbeatAdminPresence } from "@/lib/admin/presence";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/admin/session-token";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSessionIdleExpired } from "@/lib/admin/session-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
      "Access-Control-Allow-Credentials": "true",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;

    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, message: "No session cookie provided" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    // 1. Cryptographically verify the session token
    const sessionData = verifySessionToken(sessionCookie);
    if (!sessionData || sessionData.role !== "admin") {
      const response = NextResponse.json(
        { success: false, message: "Invalid admin session" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    // 2. Fetch authenticated admin using the verified token sub (never trust client-supplied ID)
    const { data: admin, error: adminErr } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, full_name, email, role, status, account_status, supabase_user_id")
      .eq("supabase_user_id", sessionData.sub)
      .eq("status", "approved")
      .maybeSingle();

    if (adminErr || !admin || admin.account_status !== "active") {
      console.warn("[ADMIN HEARTBEAT] Admin account inactive or not found:", sessionData.sub);
      const response = NextResponse.json(
        { success: false, message: "Admin account not active or access revoked", revoked: true },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    // 3. Determine the target session ID
    let targetSessionId = sessionData.sessionId;

    // Optional client payload verification
    try {
      const body = await req.json().catch(() => ({}));
      if (typeof body?.session_id === "string" && body.session_id.trim()) {
        const clientSessionId = body.session_id.trim();
        if (!targetSessionId) {
          targetSessionId = clientSessionId;
        } else if (targetSessionId !== clientSessionId) {
          // Client provided a different session_id than the verified cookie
          console.warn("[ADMIN HEARTBEAT] Client session_id mismatch with token. Using verified token session_id:", {
            tokenSession: targetSessionId,
            clientSession: clientSessionId,
          });
        }
      }
    } catch {
      // Body parsing optional
    }

    // Fallback: If token didn't contain sessionId, find latest active session for this admin
    if (!targetSessionId) {
      const { data: latestSession } = await supabaseAdmin
        .from("admin_sessions")
        .select("session_id, last_seen, last_seen_at, logout_at")
        .eq("admin_id", admin.id)
        .is("logout_at", null)
        .order("last_seen", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestSession?.session_id) {
        targetSessionId = latestSession.session_id;
      }
    }

    if (!targetSessionId) {
      return NextResponse.json(
        { success: false, message: "No active session ID found. Please log in again.", expired: true },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    // 4. Validate the specific session in admin_sessions
    const { data: existingSession, error: fetchErr } = await supabaseAdmin
      .from("admin_sessions")
      .select("id, admin_id, session_id, logout_at, last_seen, last_seen_at, is_online")
      .eq("session_id", targetSessionId)
      .maybeSingle();

    if (fetchErr) {
      console.warn("[ADMIN HEARTBEAT] Session lookup warning:", fetchErr.message);
    }

    // If session was explicitly revoked or logged out, reject immediately
    if (existingSession && existingSession.logout_at !== null) {
      console.warn("[ADMIN HEARTBEAT] Heartbeat rejected for revoked session:", targetSessionId);
      const response = NextResponse.json(
        { success: false, message: "Session revoked", revoked: true },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    // Check if session has idle expired (>90s without heartbeat)
    if (existingSession) {
      const lastSeenTs = existingSession.last_seen || existingSession.last_seen_at;
      if (isSessionIdleExpired(lastSeenTs)) {
        console.warn("[ADMIN HEARTBEAT] Session idle-expired:", targetSessionId);
        const now = new Date().toISOString();
        await supabaseAdmin
          .from("admin_sessions")
          .update({
            is_online: false,
            logout_at: now,
            updated_at: now,
          })
          .eq("session_id", targetSessionId);

        const response = NextResponse.json(
          { success: false, message: "Session expired due to inactivity. Please log in again.", expired: true },
          {
            status: 401,
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate",
            },
          }
        );
        response.cookies.delete(ADMIN_COOKIE_NAME);
        return response;
      }
    }

    // 5. Perform the heartbeat update for this session and admin only
    const result = await heartbeatAdminPresence({
      adminId: admin.id,
      supabaseUserId: admin.supabase_user_id ?? null,
      sessionId: targetSessionId,
    });

    if (!result.success) {
      const response = NextResponse.json(
        { success: false, message: "Session update failed or revoked", revoked: true },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    return NextResponse.json(
      {
        success: true,
        online: result.online,
        lastSeen: result.lastSeen,
        sessionId: result.sessionId,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("[ADMIN PRESENCE HEARTBEAT] Unexpected error:", errorMessage);
    return NextResponse.json(
      { success: false, message: "Server error", error: errorMessage },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
