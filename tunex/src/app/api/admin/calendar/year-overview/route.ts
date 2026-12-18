import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import { getYearlyStats, getMonthSummary } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin || admin.role !== "admin" || admin.status !== "approved") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString(), 10);

    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;

    const { data: events, error: eventsError } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", yearEnd)
      .or(`end_date.is.null,end_date.gte.${yearStart}`)
      .order("start_date", { ascending: true });

    if (eventsError) {
      console.error("[year-overview] events error:", eventsError);
      return NextResponse.json({ success: false, error: "Failed to load events" }, { status: 500 });
    }

    const { data: settingsData } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const eventsList = (events || []) as CompanyCalendarEvent[];
    const settings = (settingsData || null) as CompanyCalendarSettings | null;
    const timezone = settings?.timezone || "Asia/Kolkata";

    const yearlyStats = getYearlyStats(year, eventsList, settings, timezone);

    const monthsWithEvents = yearlyStats.months
      .map((m) => ({
        month: m.month,
        year: m.year,
        ...getMonthSummary(year, m.month, eventsList, settings, timezone),
      }));

    return NextResponse.json({
      success: true,
      data: {
        year,
        yearlyStats,
        monthlyStats: monthsWithEvents,
      },
    });
  } catch (error) {
    console.error("[year-overview] GET unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to load year overview" }, { status: 500 });
  }
}
