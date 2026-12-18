import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * POST /api/login-activity
 *
 * Records a new login activity with device information
 * This should be called server-side after successful authentication
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    const {
      user_id,
      role,
      full_name,
      email,
      profile_image,
      ip_address,
      country,
      state,
      city,
      latitude,
      longitude,
      timezone,
      isp,
      browser,
      browser_version,
      operating_system,
      device_type,
      screen_resolution,
      login_method,
    } = body;

    // Validate required fields
    if (!role || !email) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: role and email" },
        { status: 400 }
      );
    }

    // Insert login activity
    const { data, error } = await supabaseAdmin
      .from("login_activity")
      .insert({
        user_id,
        role,
        full_name,
        email,
        profile_image,
        ip_address,
        country,
        state,
        city,
        latitude,
        longitude,
        timezone,
        isp,
        browser,
        browser_version,
        operating_system,
        device_type,
        screen_resolution,
        login_method: login_method || "password",
        login_at: new Date().toISOString(),
        is_online: true,
      })
      .select()
      .single();

    if (error) {
      console.error("[login-activity] Insert error:", error);
      return NextResponse.json(
        { success: false, error: "Failed to record login activity" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[login-activity] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/login-activity
 * 
 * Updates login activity (e.g., on logout or session update)
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    
    const {
      id,
      logout_at,
      last_seen,
      is_online,
    } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing required field: id" },
        { status: 400 }
      );
    }

    // Calculate session duration if logout_at is provided
    let session_duration = null;
    if (logout_at) {
      // Get the original login record to calculate duration
      const { data: loginRecord } = await supabaseAdmin
        .from("login_activity")
        .select("login_at")
        .eq("id", id)
        .single();

      if (loginRecord) {
        const loginTime = new Date(loginRecord.login_at).getTime();
        const logoutTime = new Date(logout_at).getTime();
        session_duration = Math.floor((logoutTime - loginTime) / 1000); // in seconds
      }
    }

    // Update login activity
    const { data, error } = await supabaseAdmin
      .from("login_activity")
      .update({
        logout_at: logout_at || undefined,
        last_seen: last_seen || new Date().toISOString(),
        is_online: is_online !== undefined ? is_online : false,
        session_duration: session_duration !== undefined ? session_duration : undefined,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[login-activity] Update error:", error);
      return NextResponse.json(
        { success: false, error: "Failed to update login activity" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[login-activity] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/login-activity
 * 
 * Retrieves login activities with optional filters
 * Query params: user_id, role, country, is_online, limit, offset
 */
export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("wx_admin_session")?.value;

    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { verifySessionToken } = await import("@/lib/admin/session-token");
    const sessionData = verifySessionToken(sessionCookie);

    if (!sessionData || sessionData.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { data: adminAccount, error: adminError } = await supabaseAdmin
      .from("admin_accounts")
      .select("supabase_user_id")
      .eq("supabase_user_id", sessionData.sub)
      .eq("status", "approved")
      .eq("role", "admin")
      .maybeSingle();

    if (adminError || !adminAccount) {
      return NextResponse.json(
        { success: false, error: "Admin not found" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const { data, error } = await supabaseAdmin
      .from("login_activity")
      .select("*")
      .eq("user_id", adminAccount.supabase_user_id)
      .order("login_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error("[login-activity] Fetch error:", error);
      return NextResponse.json(
        { success: false, error: "Failed to fetch login history" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (error) {
    console.error("[login-activity] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
