import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCompanyWorkStatus, todayInCompanyTz } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { COMPANY_TIMEZONE } from "@/lib/calendar-utils";

export interface WorkStatusCheck {
  allowed: boolean;
  status: "working" | "holiday" | "half_day" | "event" | "weekend_off";
  reason: string;
  event?: CompanyCalendarEvent | null;
  halfDaySession?: "morning" | "afternoon" | null;
}

export async function checkWorkAllowed(
  date?: string,
  _operation?: string
): Promise<WorkStatusCheck> {
  const targetDate = date ?? new Date().toISOString().split("T")[0];

  try {
    const { data: settingsData } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const settings: CompanyCalendarSettings | null = settingsData ?? null;
    const timezone = settings?.timezone ?? COMPANY_TIMEZONE;

    const { data: events } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", targetDate)
      .or(`end_date.is.null,end_date.gte.${targetDate}`);

    const eventsList = (events || []) as CompanyCalendarEvent[];

    const targetDateObj = new Date(`${targetDate}T00:00:00`);
    const result = getCompanyWorkStatus(targetDateObj, eventsList, settings, timezone);

    const behavior = settings?.holiday_behavior ?? "block_work";

    if (result.status === "holiday" && behavior === "block_work") {
      return {
        allowed: false,
        status: "holiday",
        reason: "Work is blocked on company holidays",
        event: result.event,
        halfDaySession: result.halfDaySession,
      };
    }

    if (result.status === "weekend_off") {
      return {
        allowed: false,
        status: "weekend_off",
        reason: "Work is blocked on company weekends",
        event: result.event,
        halfDaySession: result.halfDaySession,
      };
    }

    if (result.status === "half_day") {
      const halfDayBehavior = settings?.half_day_behavior ?? "block_morning";
      const now = todayInCompanyTz(timezone);
      const currentHour = now.getHours();
      const isMorning = currentHour < 12;

      if (isMorning && halfDayBehavior === "block_morning") {
        return {
          allowed: false,
          status: "half_day",
          reason: "Morning work is blocked due to half-day",
          event: result.event,
          halfDaySession: "morning",
        };
      }

      if (!isMorning && halfDayBehavior === "block_afternoon") {
        return {
          allowed: false,
          status: "half_day",
          reason: "Afternoon work is blocked due to half-day",
          event: result.event,
          halfDaySession: "afternoon",
        };
      }
    }

    return {
      allowed: true,
      status: result.status,
      reason: "Work is allowed",
      event: result.event,
      halfDaySession: result.halfDaySession,
    };
  } catch (error) {
    console.error("[work-restriction] Failed to check work status:", error);
    return {
      allowed: true,
      status: "working",
      reason: "Error checking work status, allowing by default",
      event: null,
      halfDaySession: null,
    };
  }
}

export async function enforceWorkStatus(
  date?: string,
  operation?: string
): Promise<true | { error: string; status: WorkStatusCheck["status"] }> {
  const check = await checkWorkAllowed(date, operation);

  if (!check.allowed) {
    return {
      error: check.reason,
      status: check.status,
    };
  }

  return true;
}
