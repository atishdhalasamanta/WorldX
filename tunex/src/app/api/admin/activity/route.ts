import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

function getStartOfDay(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toISOString();
}

function getEndOfDay(dateStr: string): string {
  return new Date(dateStr + "T23:59:59.999").toISOString();
}

// Validate admin session via the existing session API
async function validateAdminSession(req: NextRequest): Promise<boolean> {
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const sessionRes = await fetch(
      `${req.nextUrl.origin}/api/admin/session`,
      {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      }
    );
    if (!sessionRes.ok) return false;
    const sessionData = await sessionRes.json();
    return sessionData.success && !!sessionData.admin;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const isValid = await validateAdminSession(req);
  if (!isValid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const adminId = searchParams.get("admin_id") || undefined;
  const activityType = searchParams.get("activity_type") || undefined;
  const search = searchParams.get("search") || undefined;
  const sort = searchParams.get("sort") === "asc" ? "asc" : "desc";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
  const offset = (page - 1) * limit;
  const dateFrom = searchParams.get("date_from") || undefined;
  const dateTo = searchParams.get("date_to") || undefined;

  try {
    let query = supabaseAdmin
      .from("admin_activity_log")
      .select(
        `
        id,
        admin_id,
        activity_type,
        activity_description,
        metadata,
        ip_address,
        user_agent,
        created_at,
        admin_accounts!admin_activity_log_admin_id_fkey (
          full_name,
          email,
          role
        )
      `,
        { count: "exact" }
      )
      .order("created_at", { ascending: sort === "asc" })
      .range(offset, offset + limit - 1);

    if (adminId) {
      query = query.eq("admin_id", adminId);
    }

    if (activityType && activityType !== "all") {
      query = query.eq("activity_type", activityType);
    }

    if (search) {
      const { data: matchingAdmins } = await supabaseAdmin
        .from("admin_accounts")
        .select("id")
        .or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);

      const orConditions = [
        `activity_type.ilike.%${search}%`,
        `activity_description.ilike.%${search}%`,
        `ip_address.ilike.%${search}%`,
        `user_agent.ilike.%${search}%`,
      ];

      if (matchingAdmins && matchingAdmins.length > 0) {
        const adminIds = matchingAdmins.map((a) => a.id).join(",");
        orConditions.push(`admin_id.in.(${adminIds})`);
      }

      query = query.or(orConditions.join(","));
    }

    if (dateFrom) {
      query = query.gte("created_at", getStartOfDay(dateFrom));
    }

    if (dateTo) {
      query = query.lte("created_at", getEndOfDay(dateTo));
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("[admin/activity] Query error:", error);
      return NextResponse.json(
        { success: false, error: "Failed to fetch activity" },
        { status: 500 }
      );
    }

    const todayStart = getStartOfDay(new Date().toISOString().slice(0, 10));
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [totalRes, todayRes, activeAdminsRes, activityTypesRes, adminsDataRes] = await Promise.all([
      supabaseAdmin.from("admin_activity_log").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("admin_activity_log")
        .select("*", { count: "exact", head: true })
        .gte("created_at", todayStart),
      supabaseAdmin
        .from("admin_activity_log")
        .select("admin_id")
        .gte("created_at", sevenDaysAgo),
      supabaseAdmin
        .from("admin_activity_log")
        .select("activity_type")
        .order("activity_type", { ascending: true }),
      supabaseAdmin
        .from("admin_accounts")
        .select("id, full_name, email")
        .eq("status", "approved")
        .order("full_name", { ascending: true }),
    ]);

    const uniqueActiveAdmins = new Set(
      (activeAdminsRes.data || []).map((r: { admin_id: string }) => r.admin_id)
    ).size;

    const uniqueActivityTypes = Array.from(
      new Set((activityTypesRes.data || []).map((r: { activity_type: string }) => r.activity_type))
    ).sort();

    return NextResponse.json({
      success: true,
      data: data || [],
      pagination: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
      stats: {
        totalEvents: totalRes.count || 0,
        todayEvents: todayRes.count || 0,
        activeAdmins: uniqueActiveAdmins,
        recentActions: count || 0,
      },
      filters: {
        activityTypes: uniqueActivityTypes,
        admins: adminsDataRes.data || [],
      },
    });
  } catch (err) {
    console.error("[admin/activity] Unexpected error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
