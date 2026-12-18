import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin, getAdminPresence } from "@/lib/admin/presence";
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
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
      "Access-Control-Allow-Credentials": "true",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export async function GET(req: NextRequest) {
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

    const sessionData = verifySessionToken(sessionCookie);
    if (!sessionData || sessionData.role !== "admin") {
      const res = NextResponse.json(
        { success: false, message: "Invalid admin session" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      res.cookies.delete(ADMIN_COOKIE_NAME);
      return res;
    }

    // Check specific session ID if available in token
    if (sessionData.sessionId) {
      const { data: sessionRow } = await supabaseAdmin
        .from("admin_sessions")
        .select("session_id, is_online, last_seen, last_seen_at, logout_at")
        .eq("session_id", sessionData.sessionId)
        .maybeSingle();

      if (sessionRow) {
        if (sessionRow.logout_at !== null) {
          const res = NextResponse.json(
            { success: false, message: "Session revoked", revoked: true },
            {
              status: 401,
              headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate",
              },
            }
          );
          res.cookies.delete(ADMIN_COOKIE_NAME);
          return res;
        }

        const lastSeenTs = sessionRow.last_seen || sessionRow.last_seen_at;
        if (isSessionIdleExpired(lastSeenTs)) {
          const now = new Date().toISOString();
          await supabaseAdmin
            .from("admin_sessions")
            .update({
              is_online: false,
              logout_at: now,
              updated_at: now,
            })
            .eq("session_id", sessionData.sessionId);

          const res = NextResponse.json(
            { success: false, message: "Session expired due to inactivity", expired: true },
            {
              status: 401,
              headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate",
              },
            }
          );
          res.cookies.delete(ADMIN_COOKIE_NAME);
          return res;
        }
      }
    }

    const admin = await getCurrentAdmin(sessionCookie);
    if (!admin) {
      const res = NextResponse.json(
        { success: false, message: "Admin account not found or access revoked", revoked: true },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
      res.cookies.delete(ADMIN_COOKIE_NAME);
      return res;
    }

    const presence = await getAdminPresence(admin.id, admin.supabase_user_id!);

    return NextResponse.json(
      {
        success: true,
        admin: {
          id: admin.id,
          full_name: admin.full_name,
          email: admin.email,
          role: admin.role,
          account_status: admin.account_status,
          last_login_at: admin.last_login_at,
        },
        profile: {
          is_online: presence.isOnline,
          lastSeen: presence.lastSeen,
          activeSessions: presence.activeSessions,
          dbError: presence.dbError,
        },
        computed: {
          isOnline: presence.isOnline,
          lastSeen: presence.lastSeen,
          hasDbError: presence.dbError != null,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("[ADMIN STATUS] Unexpected error:", err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
