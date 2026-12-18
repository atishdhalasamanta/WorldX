import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  DEVICE_SESSION_COOKIE,
  getDeviceSessionTimeoutMs,
  getProfileIdForClerkUser,
  registerServerDeviceSession,
  updateServerDeviceHeartbeat,
  revokeServerDeviceSession,
  setDeviceSessionCookie,
  clearSessionCookies,
} from "@/lib/auth/device-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profileId = await getProfileIdForClerkUser(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    const { data: devices, error } = await supabaseAdmin
      .from("device_sessions")
      .select("*")
      .eq("user_id", profileId)
      .order("last_seen_at", { ascending: false });

    if (error) throw error;

    const now = Date.now();
    const timeoutMs = getDeviceSessionTimeoutMs();

    // Map accurate online status based on server-side heartbeat timestamp
    const sanitizedDevices = (devices || []).map((device) => {
      const lastSeenMs = new Date(device.last_seen_at).getTime();
      const isActuallyOnline =
        Boolean(device.is_online) && !isNaN(lastSeenMs) && now - lastSeenMs <= timeoutMs;

      return {
        ...device,
        is_online: isActuallyOnline,
      };
    });

    return NextResponse.json({ success: true, devices: sanitizedDevices });
  } catch (error) {
    console.error("[DEVICES API] Error fetching devices:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch devices" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Handle beacon requests (sent as Blob/text) or normal JSON
    const contentType = request.headers.get("content-type");
    let body: Record<string, unknown>;

    if (contentType?.includes("application/json")) {
      body = await request.json();
    } else {
      const text = await request.text();
      try {
        body = JSON.parse(text);
      } catch {
        body = {};
      }
    }

    const { sessionId, deviceName, deviceType, platform, browser, isOnline } = body as {
      sessionId?: string;
      deviceName?: string;
      deviceType?: "desktop" | "mobile" | "tablet" | "other";
      platform?: string;
      browser?: string;
      isOnline?: boolean;
    };

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "Missing sessionId" },
        { status: 400 }
      );
    }

    // If this is a beacon request marking device offline (e.g. from pagehide/beforeunload)
    if (isOnline === false && !deviceName && !deviceType) {
      await revokeServerDeviceSession(sessionId, userId);
      const res = NextResponse.json({ success: true });
      return res;
    }

    // Normal device session registration
    if (!deviceName || !deviceType) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await registerServerDeviceSession({
      sessionId,
      clerkUserId: userId,
      deviceName,
      deviceType,
      platform,
      browser,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to register device" },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      success: true,
      sessionId: result.sessionId,
    });

    // Attach non-persistent browser session cookie
    setDeviceSessionCookie(response, result.sessionId);

    return response;
  } catch (error) {
    console.error("[DEVICES API] Error in device registration:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { sessionId, deviceName, isOnline, currentSongId, playbackPosition, isPlaying } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "Missing sessionId" },
        { status: 400 }
      );
    }

    // If explicit offline command
    if (isOnline === false) {
      await revokeServerDeviceSession(sessionId, userId);
      const response = NextResponse.json({ success: true, offline: true });

      const cookieSessionId = request.cookies.get(DEVICE_SESSION_COOKIE)?.value;
      if (cookieSessionId === sessionId) {
        clearSessionCookies(response);
      }
      return response;
    }

    // Heartbeat update
    const result = await updateServerDeviceHeartbeat(sessionId, userId, {
      currentSongId,
      playbackPosition,
      isPlaying,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to update heartbeat" },
        { status: 404 }
      );
    }

    // If deviceName was also sent to rename
    if (deviceName) {
      const profileId = await getProfileIdForClerkUser(userId);
      if (profileId) {
        await supabaseAdmin
          .from("device_sessions")
          .update({ device_name: deviceName, updated_at: new Date().toISOString() })
          .eq("session_id", sessionId)
          .eq("user_id", profileId);
      }
    }

    const response = NextResponse.json({ success: true });
    // Re-ensure session cookie is set
    setDeviceSessionCookie(response, sessionId);
    return response;
  } catch (error) {
    console.error("[DEVICES API] Error updating device:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "Missing sessionId" },
        { status: 400 }
      );
    }

    const profileId = await getProfileIdForClerkUser(userId);
    if (!profileId) {
      return NextResponse.json({ success: false, error: "Profile not found" }, { status: 404 });
    }

    // Delete device from database
    await supabaseAdmin
      .from("device_sessions")
      .delete()
      .eq("session_id", sessionId)
      .eq("user_id", profileId);

    await revokeServerDeviceSession(sessionId, userId);

    const response = NextResponse.json({ success: true });

    // If user is deleting their own current device session, clear cookies
    const currentCookieSession = request.cookies.get(DEVICE_SESSION_COOKIE)?.value;
    if (currentCookieSession === sessionId) {
      clearSessionCookies(response);
    }

    return response;
  } catch (error) {
    console.error("[DEVICES API] Error deleting device:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete device" },
      { status: 500 }
    );
  }
}
