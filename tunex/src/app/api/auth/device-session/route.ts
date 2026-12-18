import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  DEVICE_SESSION_COOKIE,
  validateServerDeviceSession,
  revokeServerDeviceSession,
  clearSessionCookies,
} from "@/lib/auth/device-session";
import { logAuthDiagnostic } from "@/lib/auth/diagnostics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET: Validate device presence status for the authenticated Clerk user.
 * Never clears Clerk cookies on missing/expired device session.
 */
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, valid: false, reason: "unauthenticated" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionId =
      request.cookies.get(DEVICE_SESSION_COOKIE)?.value ||
      request.headers.get("x-device-session-id") ||
      searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json(
        { success: false, valid: false, reason: "missing_session" },
        { status: 404 }
      );
    }

    const result = await validateServerDeviceSession(sessionId, userId);

    if (!result.valid) {
      return NextResponse.json(
        { success: false, valid: false, reason: result.reason || "expired" },
        { status: result.reason === "transient_error" ? 503 : 404 }
      );
    }

    return NextResponse.json({
      success: true,
      valid: true,
      sessionId,
      userId,
    });
  } catch (error) {
    console.error("[DEVICE SESSION API] Validation error:", error);
    return NextResponse.json(
      { success: false, valid: false, error: "Validation failed" },
      { status: 500 }
    );
  }
}

/**
 * POST: Explicit logout / device session termination
 */
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    const cookieSessionId = request.cookies.get(DEVICE_SESSION_COOKIE)?.value;
    let bodySessionId: string | undefined;

    try {
      const body = await request.json();
      bodySessionId = body.sessionId;
    } catch {
      // Body empty or not JSON
    }

    const sessionId = bodySessionId || cookieSessionId;

    if (sessionId) {
      await revokeServerDeviceSession(sessionId, userId || undefined);
    }

    logAuthDiagnostic({
      event: "explicit_logout",
      layer: "server",
      route: "/api/auth/device-session",
      userId: userId ?? null,
      reason: "Device session explicitly revoked",
    });

    const response = NextResponse.json({ success: true, message: "Logged out successfully" });
    clearSessionCookies(response);
    return response;
  } catch (error) {
    console.error("[DEVICE SESSION API] Logout error:", error);
    const response = NextResponse.json({ success: true });
    clearSessionCookies(response);
    return response;
  }
}
