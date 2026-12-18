"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { logAdminActivity } from "@/lib/admin-activity";
import type {
  CompanyCalendarEvent,
  CalendarEventType,
  CalendarEventStatus,
  CompanyCalendarSettings,
  CalendarSearchParams,
} from "@/types";
import { detectConflicts, searchEvents, getYearlyStats, getMonthSummary, COMPANY_TIMEZONE } from "@/lib/calendar-utils";
import { getFestivalsForYear, type FestivalEntry, FESTIVAL_SOURCE_URL } from "@/lib/indian-festivals";

const ALLOWED_EVENT_TYPES: CalendarEventType[] = [
  "Public Holiday",
  "Company Holiday",
  "Festival Holiday",
  "National Holiday",
  "Optional Holiday",
  "Half Day",
  "Company Event",
  "Birthday",
  "Work Anniversary",
  "Announcement",
  "Leave",
  "Regional Festival",
  "Important Reminder",
  "Religious Festival",
];

const ALLOWED_STATUSES: CalendarEventStatus[] = ["active", "inactive"];

function requireAdmin() {
  return supabaseAdmin
    .from("admin_accounts")
    .select("id, email, role, status")
    .eq("role", "admin")
    .eq("status", "approved")
    .limit(1)
    .maybeSingle();
}

export async function getCalendarEvents(startDate?: string, endDate?: string) {
  try {
    let query = supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .order("start_date", { ascending: true });

    if (startDate) {
      query = query.gte("start_date", startDate);
    }

    if (endDate) {
      query = query.lte("end_date", endDate);
    }

    const { data, error } = await query;

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/getCalendarEvents", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to load calendar events" };
    }

    return { success: true, data: (data || []) as CompanyCalendarEvent[] };
  } catch (error) {
    console.error("Failed to fetch calendar events:", error);
    return { success: false, error: "Failed to load calendar events" };
  }
}

export async function getActiveCalendarEvents(startDate?: string, endDate?: string) {
  try {
    let query = supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .order("start_date", { ascending: true });

    if (startDate) {
      query = query.gte("start_date", startDate);
    }

    if (endDate) {
      query = query.lte("end_date", endDate);
    }

    const { data, error } = await query;

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/getActiveCalendarEvents", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to load calendar events" };
    }

    return { success: true, data: (data || []) as CompanyCalendarEvent[] };
  } catch (error) {
    console.error("Failed to fetch active calendar events:", error);
    return { success: false, error: "Failed to load calendar events" };
  }
}

export async function getUpcomingCalendarEvents(limit = 5) {
  try {
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .gte("start_date", today)
      .order("start_date", { ascending: true })
      .limit(limit);

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/getUpcomingCalendarEvents", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to load upcoming events" };
    }

    return { success: true, data: (data || []) as CompanyCalendarEvent[] };
  } catch (error) {
    console.error("Failed to fetch upcoming calendar events:", error);
    return { success: false, error: "Failed to load upcoming events" };
  }
}

export async function createCalendarEvent(payload: {
  title: string;
  description?: string;
  start_date: string;
  end_date?: string;
  event_type: CalendarEventType;
  is_full_day?: boolean;
  is_recurring?: boolean;
  recurrence_rule?: string;
  blocks_company_work?: boolean;
  status?: CalendarEventStatus;
  start_time?: string;
  end_time?: string;
  location?: string;
  organizer?: string;
  region?: string;
  is_optional_holiday?: boolean;
  source?: string;
  external_id?: string;
  verification_status?: string;
  data_source_url?: string;
}) {
  try {
    const { data: admin, error: adminError } = await requireAdmin();

    if (adminError || !admin) {
      return { success: false, error: "Unauthorized" };
    }

    if (!payload.title.trim()) {
      return { success: false, error: "Title is required" };
    }

    if (!payload.start_date) {
      return { success: false, error: "Start date is required" };
    }

    if (payload.end_date && payload.end_date < payload.start_date) {
      return { success: false, error: "End date cannot be before start date" };
    }

    if (!ALLOWED_EVENT_TYPES.includes(payload.event_type)) {
      return { success: false, error: "Invalid event type" };
    }

    const insertPayload: Record<string, unknown> = {
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      start_date: payload.start_date,
      end_date: payload.end_date || null,
      event_type: payload.event_type,
      is_full_day: payload.is_full_day ?? true,
      is_recurring: payload.is_recurring ?? false,
      recurrence_rule: payload.recurrence_rule?.trim() || null,
      status: payload.status ?? "active",
      blocks_company_work: payload.blocks_company_work ?? true,
      start_time: payload.start_time || null,
      end_time: payload.end_time || null,
      location: payload.location?.trim() || null,
      organizer: payload.organizer?.trim() || null,
      created_by: admin.email || null,
      region: payload.region || "all-india",
      is_optional_holiday: payload.is_optional_holiday ?? false,
      source: payload.source || "manual",
      external_id: payload.external_id || null,
      verification_status: payload.verification_status || "verified",
      data_source_url: payload.data_source_url || null,
    };

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/createCalendarEvent", query: "insert into company_calendar_events", error, context: insertPayload });

      if (error.code === "23505") {
        return { success: false, error: "A calendar event already exists for this date" };
      }

      return { success: false, error: "Failed to create calendar event" };
    }

    const createdEvent = data as CompanyCalendarEvent;

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_event_created",
      description: `Created calendar event: ${createdEvent.title}`,
      metadata: {
        eventId: createdEvent.id,
        eventType: createdEvent.event_type,
        startDate: createdEvent.start_date,
        endDate: createdEvent.end_date,
        isRecurring: createdEvent.is_recurring,
        isFullDay: createdEvent.is_full_day,
      },
    });

    await logCalendarAudit(admin.id, admin.email, "INSERT", createdEvent);

    return { success: true, data: createdEvent };
  } catch (error) {
    console.error("Failed to create calendar event:", error);
    return { success: false, error: "Failed to create calendar event" };
  }
}

export async function updateCalendarEvent(
  id: string,
  payload: Partial<{
    title: string;
    description: string;
    start_date: string;
    end_date: string;
    event_type: CalendarEventType;
    is_full_day: boolean;
    is_recurring: boolean;
    recurrence_rule: string;
    status: CalendarEventStatus;
    blocks_company_work: boolean;
    start_time: string;
    end_time: string;
    location: string;
    organizer: string;
    region: string;
    is_optional_holiday: boolean;
    verification_status: string;
  }>
) {
  try {
    const { data: admin, error: adminError } = await requireAdmin();

    if (adminError || !admin) {
      return { success: false, error: "Unauthorized" };
    }

    if (payload.end_date && payload.start_date && payload.end_date < payload.start_date) {
      return { success: false, error: "End date cannot be before start date" };
    }

    if (payload.event_type && !ALLOWED_EVENT_TYPES.includes(payload.event_type)) {
      return { success: false, error: "Invalid event type" };
    }

    if (payload.status && !ALLOWED_STATUSES.includes(payload.status)) {
      return { success: false, error: "Invalid status" };
    }

    const oldEventResult = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("id", id)
      .single();

    const oldEvent = oldEventResult.data as CompanyCalendarEvent | null;

    const updatePayload: Record<string, unknown> = {};

    if (payload.title !== undefined) updatePayload.title = payload.title.trim();
    if (payload.description !== undefined) updatePayload.description = payload.description?.trim() || null;
    if (payload.start_date !== undefined) updatePayload.start_date = payload.start_date;
    if (payload.end_date !== undefined) updatePayload.end_date = payload.end_date || null;
    if (payload.event_type !== undefined) updatePayload.event_type = payload.event_type;
    if (payload.is_full_day !== undefined) updatePayload.is_full_day = payload.is_full_day;
    if (payload.is_recurring !== undefined) updatePayload.is_recurring = payload.is_recurring;
    if (payload.recurrence_rule !== undefined) updatePayload.recurrence_rule = payload.recurrence_rule?.trim() || null;
    if (payload.status !== undefined) updatePayload.status = payload.status;
    if (payload.blocks_company_work !== undefined) updatePayload.blocks_company_work = payload.blocks_company_work;
    if (payload.start_time !== undefined) updatePayload.start_time = payload.start_time || null;
    if (payload.end_time !== undefined) updatePayload.end_time = payload.end_time || null;
    if (payload.location !== undefined) updatePayload.location = payload.location?.trim() || null;
    if (payload.organizer !== undefined) updatePayload.organizer = payload.organizer?.trim() || null;
    if (payload.region !== undefined) updatePayload.region = payload.region;
    if (payload.is_optional_holiday !== undefined) updatePayload.is_optional_holiday = payload.is_optional_holiday;
    if (payload.verification_status !== undefined) updatePayload.verification_status = payload.verification_status;

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/updateCalendarEvent", query: "update company_calendar_events", error });
      return { success: false, error: "Failed to update calendar event" };
    }

    const updatedEvent = data as CompanyCalendarEvent;

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_event_updated",
      description: `Updated calendar event: ${updatedEvent.title}`,
      metadata: {
        eventId: id,
        oldValues: oldEvent,
        newValues: updatedEvent,
      },
    });

    await logCalendarAudit(admin.id, admin.email, "UPDATE", updatedEvent, oldEvent);

    return { success: true, data: updatedEvent };
  } catch (error) {
    console.error("Failed to update calendar event:", error);
    return { success: false, error: "Failed to update calendar event" };
  }
}

export async function deleteCalendarEvent(id: string, allowDeleteImported = false) {
  try {
    const { data: admin, error: adminError } = await requireAdmin();

    if (adminError || !admin) {
      return { success: false, error: "Unauthorized" };
    }

    const oldEventResult = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("id", id)
      .single();

    const oldEvent = oldEventResult.data as CompanyCalendarEvent | null;

    if (!oldEvent) {
      return { success: false, error: "Event not found" };
    }

    if (oldEvent.source === "api_import" && !allowDeleteImported) {
      return { success: false, error: "Imported festival events cannot be deleted. Use the sync refresh to update festival dates." };
    }

    const { error } = await supabaseAdmin
      .from("company_calendar_events")
      .delete()
      .eq("id", id);

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/deleteCalendarEvent", query: "delete from company_calendar_events", error });
      return { success: false, error: "Failed to delete calendar event" };
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_event_deleted",
      description: `Deleted calendar event: ${oldEvent?.title || id}`,
      metadata: {
        eventId: id,
        event: oldEvent,
      },
    });

    await logCalendarAudit(admin.id, admin.email, "DELETE", null, oldEvent);

    return { success: true };
  } catch (error) {
    console.error("Failed to delete calendar event:", error);
    return { success: false, error: "Failed to delete calendar event" };
  }
}

export async function getCalendarSettings() {
  try {
    const { data, error } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    if (error) {
      logSupabaseError({ table: "company_calendar_settings", operation: "calendar/getCalendarSettings", query: "select * from company_calendar_settings", error });
      return { success: false, error: "Failed to load calendar settings" };
    }

    return { success: true, data: (data || null) as CompanyCalendarSettings | null };
  } catch (error) {
    console.error("Failed to load calendar settings:", error);
    return { success: false, error: "Failed to load calendar settings" };
  }
}

export async function updateCalendarSettings(
  updates: Partial<Pick<CompanyCalendarSettings, "timezone" | "working_days" | "work_start_time" | "work_end_time" | "half_day_morning_cutoff" | "holiday_behavior" | "half_day_behavior">>
) {
  try {
    const { data: admin, error: adminError } = await requireAdmin();

    if (adminError || !admin) {
      return { success: false, error: "Unauthorized" };
    }

    const { data: oldSettings } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const { data, error } = await supabaseAdmin
      .from("company_calendar_settings")
      .upsert(
        {
          key: "default",
          timezone: updates.timezone ?? oldSettings?.timezone ?? COMPANY_TIMEZONE,
          working_days: updates.working_days ?? oldSettings?.working_days ?? [1, 2, 3, 4, 5],
          work_start_time: updates.work_start_time ?? oldSettings?.work_start_time ?? "09:00",
          work_end_time: updates.work_end_time ?? oldSettings?.work_end_time ?? "18:00",
          half_day_morning_cutoff: updates.half_day_morning_cutoff ?? oldSettings?.half_day_morning_cutoff ?? "13:00",
          holiday_behavior: updates.holiday_behavior ?? oldSettings?.holiday_behavior ?? "block_work",
          half_day_behavior: updates.half_day_behavior ?? oldSettings?.half_day_behavior ?? "block_morning",
        },
        { onConflict: "key" }
      )
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_settings", operation: "calendar/updateCalendarSettings", query: "upsert into company_calendar_settings", error });
      return { success: false, error: "Failed to update calendar settings" };
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_settings_updated",
      description: "Updated company calendar settings",
      metadata: {
        oldValues: oldSettings,
        newValues: data,
      },
    });

    return { success: true, data: data as CompanyCalendarSettings };
  } catch (error) {
    console.error("Failed to update calendar settings:", error);
    return { success: false, error: "Failed to update calendar settings" };
  }
}

export async function detectCalendarConflicts(startDate?: string, endDate?: string) {
  try {
    let query = supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active");

    if (startDate) {
      query = query.lte("start_date", endDate || startDate);
    }
    if (endDate) {
      query = query.gte("end_date", startDate || endDate);
    }

    const { data, error } = await query;

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/detectConflicts", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to detect conflicts" };
    }

    const events = (data || []) as CompanyCalendarEvent[];
    const conflicts = detectConflicts(events);

    return { success: true, data: conflicts };
  } catch (error) {
    console.error("Failed to detect conflicts:", error);
    return { success: false, error: "Failed to detect conflicts" };
  }
}

export async function searchCalendarEvents(params: CalendarSearchParams) {
  try {
    let query = supabaseAdmin.from("company_calendar_events").select("*");

    if (params.query) {
      query = query.ilike("title", `%${params.query}%`);
    }

    if (params.eventTypes && params.eventTypes.length > 0) {
      query = query.in("event_type", params.eventTypes);
    }

    if (params.status) {
      query = query.eq("status", params.status);
    }

    if (!params.includeInactive) {
      query = query.eq("status", "active");
    }

    if (params.startDate) {
      query = query.lte("start_date", params.endDate || params.startDate);
    }
    if (params.endDate) {
      query = query.gte("end_date", params.startDate || params.endDate);
    }

    const { data, error } = await query.order("start_date", { ascending: true });

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/searchCalendarEvents", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to search events" };
    }

    const events = (data || []) as CompanyCalendarEvent[];

    if (params.startDate && params.endDate) {
      const localResults = searchEvents(events, params);
      return { success: true, data: localResults };
    }

    return { success: true, data: events };
  } catch (error) {
    console.error("Failed to search calendar events:", error);
    return { success: false, error: "Failed to search events" };
  }
}

export async function getYearlyCalendarStats(year: number, timezone: string = COMPANY_TIMEZONE) {
  try {
    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", yearEnd)
      .or(`end_date.is.null,end_date.gte.${yearStart}`)
      .order("start_date", { ascending: true });

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/getYearlyStats", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to get yearly stats" };
    }

    const { data: settingsData } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const events = (data || []) as CompanyCalendarEvent[];
    const stats = getYearlyStats(year, events, settingsData ?? null, timezone);

    return { success: true, data: stats };
  } catch (error) {
    console.error("Failed to get yearly stats:", error);
    return { success: false, error: "Failed to get yearly stats" };
  }
}

export async function getMonthlyCalendarStats(year: number, month: number, timezone: string = COMPANY_TIMEZONE) {
  try {
    const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const monthEnd = new Date(year, month + 1, 0).getDate();
    const monthEndStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(monthEnd).padStart(2, "0")}`;

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("status", "active")
      .lte("start_date", monthEndStr)
      .or(`end_date.is.null,end_date.gte.${monthStart}`)
      .order("start_date", { ascending: true });

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/getMonthlyStats", query: "select * from company_calendar_events", error });
      return { success: false, error: "Failed to get monthly stats" };
    }

    const { data: settingsData } = await supabaseAdmin
      .from("company_calendar_settings")
      .select("*")
      .eq("key", "default")
      .maybeSingle();

    const events = (data || []) as CompanyCalendarEvent[];
    const stats = getMonthSummary(year, month, events, settingsData ?? null, timezone);

    return { success: true, data: stats };
  } catch (error) {
    console.error("Failed to get monthly stats:", error);
    return { success: false, error: "Failed to get monthly stats" };
  }
}

async function logCalendarAudit(
  adminId: string,
  adminEmail: string | null,
  action: "INSERT" | "UPDATE" | "DELETE",
  newValues: CompanyCalendarEvent | null,
  oldValues: CompanyCalendarEvent | null = null
) {
  try {
    await supabaseAdmin.from("company_calendar_audit").insert({
      actor_id: adminId,
      actor_email: adminEmail,
      action,
      entity: "company_calendar_events",
      entity_id: newValues?.id ?? oldValues?.id ?? null,
      old_values: oldValues,
      new_values: newValues,
    });
  } catch (error) {
    console.error("[calendar] Failed to log audit:", error);
  }
}

// ==============================
// FESTIVAL IMPORT / SYNC
// ==============================

export interface SyncResult {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
  lastSynced: string;
}

export async function syncIndianFestivals(
  year: number,
  options?: { region?: string }
): Promise<SyncResult> {
  try {
    const { data: admin, error: adminError } = await requireAdmin();

    if (adminError || !admin) {
      return { imported: 0, updated: 0, skipped: 0, errors: ["Unauthorized"], lastSynced: new Date().toISOString() };
    }

    const festivals = getFestivalsForYear(year).filter(
      (f) => !options?.region || f.region === options.region || f.region === "all-india"
    );

    const now = new Date().toISOString();
    const result: SyncResult = { imported: 0, updated: 0, skipped: 0, errors: [], lastSynced: now };

    for (const fest of festivals) {
      const externalId = `indian-festival-${year}-${fest.name.replace(/\s+/g, "-").toLowerCase()}`;
      const startDate = fest.date;
      const endDate = fest.endDate ?? null;

      try {
        const { data: existing, error: checkError } = await supabaseAdmin
          .from("company_calendar_events")
          .select("id")
          .eq("external_id", externalId)
          .maybeSingle();

        if (checkError && checkError.code !== "PGRST116") {
          result.errors.push(`Failed to check "${fest.name}": ${checkError.message}`);
          result.skipped++;
          continue;
        }

        const eventPayload = {
          title: fest.name,
          description: fest.description,
          start_date: startDate,
          end_date: endDate,
          event_type: mapFestivalCategory(fest.category),
          is_full_day: true,
          is_recurring: false,
          recurrence_rule: null,
          status: "active" as const,
          blocks_company_work: fest.isCompanyDayOff,
          is_optional_holiday: fest.isOptionalHoliday,
          region: fest.region,
          source: "api_import",
          external_id: externalId,
          last_synced: now,
          data_source_url: FESTIVAL_SOURCE_URL,
          created_by: admin.email || null,
        };

        if (existing) {
          const { error: updateError } = await supabaseAdmin
            .from("company_calendar_events")
            .update(eventPayload)
            .eq("id", existing.id);

          if (updateError) {
            result.errors.push(`Failed to update "${fest.name}": ${updateError.message}`);
            result.skipped++;
          } else {
            result.updated++;
          }
        } else {
          const { error: insertError } = await supabaseAdmin
            .from("company_calendar_events")
            .insert(eventPayload);

          if (insertError) {
            result.errors.push(`Failed to import "${fest.name}": ${insertError.message}`);
            result.skipped++;
          } else {
            result.imported++;
          }
        }
      } catch (err) {
        result.errors.push(`Exception for "${fest.name}": ${err instanceof Error ? err.message : String(err)}`);
        result.skipped++;
      }
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_festival_sync",
      description: `Synced Indian festivals for ${year}: ${result.imported} imported, ${result.updated} updated, ${result.skipped} skipped`,
      metadata: { year, imported: result.imported, updated: result.updated, skipped: result.skipped, errors: result.errors.length },
    });

    return result;
  } catch (error) {
    console.error("[calendar] Festival sync failed:", error);
    return { imported: 0, updated: 0, skipped: 0, errors: ["Festival sync failed"], lastSynced: new Date().toISOString() };
  }
}

function mapFestivalCategory(category: FestivalEntry["category"]): CalendarEventType {
  switch (category) {
    case "National Holiday":
      return "National Holiday";
    case "Religious Festival":
      return "Religious Festival";
    case "Regional Festival":
      return "Regional Festival";
    case "Company Holiday":
      return "Company Holiday";
    case "Optional Holiday":
      return "Optional Holiday";
    case "Important Reminder":
      return "Important Reminder";
    default:
      return "Festival Holiday";
  }
}

export async function getLastSyncTime(): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .select("last_synced")
      .eq("source", "api_import")
      .order("last_synced", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error && error.code !== "PGRST116") {
      logSupabaseError({ table: "company_calendar_events", operation: "getLastSyncTime", query: "select last_synced limit 1", error });
      return null;
    }

    return data?.last_synced || null;
  } catch (error) {
    console.error("[calendar] Failed to get last sync time:", error);
    return null;
  }
}
