import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { getCompanyWorkStatus, getEventsForDate, COMPANY_TIMEZONE } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { normalizeTimezone } from "@/lib/timezone";

function getCompanyWorkStatusFromEvents(
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null
) {
  if (!events || events.length === 0) {
    return { status: "working" as const, event: null, settings: settings ?? null };
  }

  const priorityOrder: CompanyCalendarEvent["event_type"][] = [
    "Company Holiday",
    "Public Holiday",
    "National Holiday",
    "Festival Holiday",
    "Half Day",
    "Company Event",
    "Optional Holiday",
    "Birthday",
    "Work Anniversary",
    "Announcement",
    "Leave",
  ];

  const sorted = [...events].sort((a, b) => {
    const aIdx = priorityOrder.indexOf(a.event_type);
    const bIdx = priorityOrder.indexOf(b.event_type);
    return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
  });

  const event = sorted[0];

  if (event.event_type === "Half Day") {
    let halfDaySession: "morning" | "afternoon" | null = null;
    if (typeof event.start_time === "string" && event.start_time) {
      const [hours] = event.start_time.split(":").map(Number);
      halfDaySession = hours && hours >= 12 ? "morning" : "afternoon";
    }
    const behavior = settings?.half_day_behavior ?? "block_morning";
    if (behavior === "allow_work") {
      return { status: "working" as const, event, settings: settings ?? null };
    }
    return { status: "half_day" as const, event, halfDaySession: halfDaySession ?? "morning", settings: settings ?? null };
  }

  if (
    event.blocks_company_work &&
    (event.event_type === "Company Holiday" ||
      event.event_type === "Public Holiday" ||
      event.event_type === "National Holiday" ||
      event.event_type === "Festival Holiday")
  ) {
    return { status: "holiday" as const, event, settings: settings ?? null };
  }

  if (
    event.event_type === "Company Event" ||
    event.event_type === "Birthday" ||
    event.event_type === "Work Anniversary" ||
    event.event_type === "Announcement"
  ) {
    return { status: "event" as const, event, settings: settings ?? null };
  }

  if (event.event_type === "Leave" && event.blocks_company_work) {
    return { status: "holiday" as const, event, settings: settings ?? null };
  }

  if (event.event_type === "Optional Holiday") {
    return { status: "working" as const, event, settings: settings ?? null };
  }

  return { status: "working" as const, event, settings: settings ?? null };
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin || admin.role !== "admin" || admin.status !== "approved") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const dateParam = searchParams.get("date");
    const useTz = searchParams.get("timezone");

    const { data: settings, error: settingsError } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    if (settingsError) {
      logSupabaseError({ table: "company_calendar_settings", operation: "work-status/settings", query: "select * from company_calendar_settings", error: settingsError });
    }

    const settingsData: CompanyCalendarSettings | null = settings ?? null;
    const timezone = normalizeTimezone(useTz) || settingsData?.timezone || COMPANY_TIMEZONE;

    const targetDate = dateParam
      ? new Date(`${dateParam}T00:00:00`)
      : new Date();

    const dateStr = targetDate.toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", dateStr)
      .or(`end_date.is.null,end_date.gte.${dateStr}`);

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "work-status/events", query: "select * from company_calendar_events", error });
      return NextResponse.json(
        { success: false, error: "Failed to check company work status" },
        { status: 500 }
      );
    }

    const activeEvents = (data || []) as CompanyCalendarEvent[];

    const eventsForDate = getEventsForDate(targetDate, activeEvents, timezone);

    const result = getCompanyWorkStatusFromEvents(eventsForDate, settingsData);

    if (result.event) {
      const fullResult = getCompanyWorkStatus(
        targetDate,
        activeEvents,
        settingsData,
        timezone
      );
      const responseBody = {
        success: true,
        status: fullResult.status,
        event: fullResult.event || null,
        halfDaySession: fullResult.halfDaySession || null,
        settings: settingsData,
      };
      return NextResponse.json(responseBody);
    }

    const dayOfWeek = new Date(dateStr + "T00:00:00").getDay();
    const workingDays = settingsData?.working_days ?? [1, 2, 3, 4, 5];
    if (!workingDays.includes(dayOfWeek)) {
      const weekendResponse = {
        success: true,
        status: "weekend_off",
        event: null,
        halfDaySession: null,
        settings: settingsData,
        isWeekend: true,
      };
      return NextResponse.json(weekendResponse);
    }

    const workingResponse = {
      success: true,
      status: "working",
      event: null,
      halfDaySession: null,
      settings: settingsData,
    };
    return NextResponse.json(workingResponse);
  } catch (error) {
    console.error("[calendar/work-status] unexpected error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check company work status" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin || admin.role !== "admin" || admin.status !== "approved") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { dates, timezone: useTz } = body;

    if (!dates || !Array.isArray(dates)) {
      return NextResponse.json({ success: false, error: "dates array is required" }, { status: 400 });
    }

    const { data: settings } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const settingsData: CompanyCalendarSettings | null = settings ?? null;
    const timezone = normalizeTimezone(useTz) || settingsData?.timezone || COMPANY_TIMEZONE;

    const results = await Promise.all(
      dates.map(async (dateStr: string) => {
        const { data: events } = await supabaseAdmin
          .from("company_calendar_events")
          .select("*")
          .eq("status", "active")
          .lte("start_date", dateStr)
          .or(`end_date.is.null,end_date.gte.${dateStr}`);

        const activeEvents = (events || []) as CompanyCalendarEvent[];
        return {
          date: dateStr,
          ...getCompanyWorkStatus(new Date(`${dateStr}T00:00:00`), activeEvents, settingsData, timezone),
        };
      })
    );

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    console.error("[calendar/work-status] POST unexpected error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check work status" },
      { status: 500 }
    );
  }
}
