import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin, heartbeatAdminPresence } from "@/lib/admin/presence";
import { ADMIN_COOKIE_NAME } from "@/lib/admin/session-token";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ status: "ok" });
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    console.log("[ADMIN HEARTBEAT] Cookie present:", !!sessionCookie);
    if (!sessionCookie) {
      return NextResponse.json({ success: false, message: "No admin session" }, { status: 401 });
    }

    const admin = await getCurrentAdmin(sessionCookie);
    console.log("[ADMIN HEARTBEAT] Admin resolved:", !!admin, admin?.email ?? "null");
    if (!admin) {
      const response = NextResponse.json({ success: false, message: "Invalid or revoked admin session" }, { status: 401 });
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    let body: { session_id?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, error: "Invalid request body" }, { status: 400 });
    }

    const sessionId = typeof body.session_id === "string" && body.session_id.trim() ? body.session_id.trim() : null;
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "Missing session_id" }, { status: 400 });
    }

    const result = await heartbeatAdminPresence({
      adminId: admin.id,
      supabaseUserId: admin.supabase_user_id ?? null,
      sessionId,
    });

    console.log("[ADMIN HEARTBEAT] Heartbeat processed", {
      adminId: admin.id,
      sessionId,
      success: result.success,
      online: result.online,
    });

    if (!result.success) {
      const response = NextResponse.json(
        { success: false, error: "Session invalid or revoked" },
        { status: 401 }
      );
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }

    return NextResponse.json({
      success: result.success,
      online: result.online,
      adminId: admin.id,
      sessionId: result.sessionId,
      lastSeen: result.lastSeen,
    });
  } catch (error) {
    console.error("[ADMIN HEARTBEAT] Unexpected error:", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
