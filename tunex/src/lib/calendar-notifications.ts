"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { getUpcomingHolidays } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface NotificationResult {
  id: string;
  type: "holiday_reminder" | "event_reminder" | "leave_approval" | "tomorrow_holiday";
  title: string;
  message: string;
  priority: "low" | "normal" | "high" | "urgent";
  metadata: Record<string, unknown>;
}

export async function generateCalendarNotifications(
  adminId: string
): Promise<NotificationResult[]> {
  const notifications: NotificationResult[] = [];

  try {
    const { data: events } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .gte("start_date", new Date().toISOString().split("T")[0]);

    const { data: settings } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const eventsList = (events || []) as CompanyCalendarEvent[];
    const settingsData = (settings || null) as CompanyCalendarSettings | null;
    const timezone = settingsData?.timezone || COMPANY_TIMEZONE;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];

    const upcomingHolidays = getUpcomingHolidays(eventsList, 5, timezone);

    const tomorrowHolidays = eventsList.filter((e) => e.start_date === tomorrowStr && e.blocks_company_work);

    for (const holiday of tomorrowHolidays) {
      notifications.push({
        id: `tomorrow-holiday-${holiday.id}`,
        type: "tomorrow_holiday",
        title: "Tomorrow is a holiday",
        message: `${holiday.title} is observed tomorrow. Company work is paused.`,
        priority: "high",
        metadata: { eventId: holiday.id, eventDate: holiday.start_date },
      });
    }

    for (const holiday of upcomingHolidays) {
      const daysRemaining = getDaysRemaining(holiday.start_date, timezone);
      if (daysRemaining === 1) {
        notifications.push({
          id: `upcoming-holiday-1day-${holiday.id}`,
          type: "holiday_reminder",
          title: "Holiday tomorrow",
          message: `${holiday.title} is tomorrow. ${daysRemaining} day remaining.`,
          priority: "normal",
          metadata: { eventId: holiday.id, eventDate: holiday.start_date },
        });
      } else if (daysRemaining === 3) {
        notifications.push({
          id: `upcoming-holiday-3days-${holiday.id}`,
          type: "holiday_reminder",
          title: "Upcoming holiday",
          message: `${holiday.title} is in ${daysRemaining} days.`,
          priority: "low",
          metadata: { eventId: holiday.id, eventDate: holiday.start_date },
        });
      } else if (daysRemaining === 7) {
        notifications.push({
          id: `upcoming-holiday-7days-${holiday.id}`,
          type: "holiday_reminder",
          title: "Week ahead: upcoming holiday",
          message: `${holiday.title} is in a week. Plan accordingly.`,
          priority: "low",
          metadata: { eventId: holiday.id, eventDate: holiday.start_date },
        });
      }
    }

    const upcomingEvents = eventsList.filter((e) => {
      const daysRemaining = getDaysRemaining(e.start_date, timezone);
      return daysRemaining === 1;
    });

    for (const evt of upcomingEvents) {
      if (!tomorrowHolidays.some((h) => h.id === evt.id)) {
        notifications.push({
          id: `event-tomorrow-${evt.id}`,
          type: "event_reminder",
          title: "Event tomorrow",
          message: `${evt.title} is scheduled for tomorrow. ${evt.event_type}.`,
          priority: "normal",
          metadata: { eventId: evt.id, eventDate: evt.start_date, eventType: evt.event_type },
        });
      }
    }

    const { data: pendingLeaves } = await supabaseAdmin
      .from("employee_leave_requests")
      .select("*, employee:profiles!inner(full_name, email)")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    for (const leave of (pendingLeaves || []) as Array<{ id: string; employee_id: string; leave_type: string; start_date: string; end_date: string; employee?: { full_name?: string; email?: string } | null }>) {
      notifications.push({
        id: `leave-pending-${leave.id}`,
        type: "leave_approval",
        title: "Leave request pending",
        message: `${leave.employee?.full_name ?? leave.employee_id} requested ${leave.leave_type} from ${leave.start_date} to ${leave.end_date}`,
        priority: "normal",
        metadata: { leaveId: leave.id, employeeId: leave.employee_id },
      });
    }

    await logAdminActivity({
      adminId,
      action: "calendar_notifications_generated",
      description: `Generated ${notifications.length} calendar notifications`,
      metadata: { count: notifications.length },
    });
  } catch (error) {
    console.error("[notifications] Failed to generate notifications:", error);
  }

  return notifications;
}

function getDaysRemaining(dateString: string, timezone: string): number {
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: timezone }));
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateString}T00:00:00`);
  const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}
