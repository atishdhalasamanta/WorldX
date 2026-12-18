import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import { logSupabaseError } from "@/lib/supabase/error-handler";
import { logAdminActivity } from "@/lib/admin-activity";
import { expandRecurrence, dateToIso } from "@/lib/calendar-utils";
import { syncIndianFestivals, getLastSyncTime } from "@/app/admin/actions/calendar";
import type { CompanyCalendarEvent, CalendarEventType, CalendarEventStatus } from "@/types";
import { generateICS, generateCSV, parseCSV } from "@/lib/calendar-utils";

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

async function getAdmin(): Promise<NonNullable<Awaited<ReturnType<typeof getServerAdmin>>> | null> {
  const admin = await getServerAdmin();
  if (!admin || admin.role !== "admin" || admin.status !== "approved") {
    return null;
  }
  return admin;
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const activeOnly = searchParams.get("active_only") === "true";
    const format = searchParams.get("format");
    const eventId = searchParams.get("id");
    const settings = searchParams.get("settings") === "true";
    const syncInfo = searchParams.get("sync_info") === "true";
    const expand = searchParams.get("expand") === "true";

    if (syncInfo) {
      const lastSynced = await getLastSyncTime();
      return NextResponse.json({ success: true, data: { lastSynced } });
    }

    if (settings) {
      const { data: settingsData, error } = await supabaseAdmin
        .from("company_calendar_settings")
        .select("*")
        .eq("key", "default")
        .maybeSingle();

      if (error) {
        logSupabaseError({ table: "company_calendar_settings", operation: "calendar/settings", query: "select * from company_calendar_settings", error });
        return NextResponse.json({ success: false, error: "Failed to load settings" }, { status: 500 });
      }

      return NextResponse.json({ success: true, data: settingsData ?? null });
    }

    if (format === "ics" || format === "csv") {
      const { data: eventsData, error: eventsError } = await supabaseAdmin
        .from("company_calendar_events")
        .select("*")
        .order("start_date", { ascending: true });

      if (eventsError) {
        logSupabaseError({ table: "company_calendar_events", operation: "calendar/export", query: "select * from company_calendar_events", error: eventsError });
        return NextResponse.json({ success: false, error: "Failed to export events" }, { status: 500 });
      }

      const events = (eventsData || []) as CompanyCalendarEvent[];

      if (format === "ics") {
        const { data: settingsData } = await supabaseAdmin
          .from("company_calendar_settings")
          .select("timezone")
          .eq("key", "default")
          .maybeSingle();
        const timezone = settingsData?.timezone ?? "Asia/Kolkata";
        const icsContent = generateICS(events, timezone);
        return new NextResponse(icsContent, {
          headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": `attachment; filename="company-calendar.ics"`,
          },
        });
      }

      if (format === "csv") {
        const csvContent = generateCSV(events);
        return new NextResponse(csvContent, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="company-calendar.csv"`,
          },
        });
      }
    }

    if (eventId) {
      const { data, error } = await supabaseAdmin
        .from("company_calendar_events")
        .select("*")
        .eq("id", eventId)
        .single();

      if (error) {
        logSupabaseError({ table: "company_calendar_events", operation: "calendar/getById", query: `select * from company_calendar_events where id = ${eventId}`, error });
        return NextResponse.json({ success: false, error: "Event not found" }, { status: 404 });
      }

      return NextResponse.json({ success: true, data: data as CompanyCalendarEvent });
    }

    let query = supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .order("start_date", { ascending: true });

    if (activeOnly) {
      query = query.eq("status", "active");
    }

    if (startDate) {
      query = query.gte("start_date", startDate);
    }

    if (endDate) {
      query = query.lte("end_date", endDate);
    }

    const { data, error } = await query;

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/GET", query: "select * from company_calendar_events", error });
      return NextResponse.json({ success: false, error: "Failed to load calendar events" }, { status: 500 });
    }

    let events = (data || []) as CompanyCalendarEvent[];

    if (expand) {
      const expandStart = startDate || dateToIso(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      const expandEnd = endDate || dateToIso(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
      events = events.flatMap((event) => {
        if (event.is_recurring && event.recurrence_rule) {
          return expandRecurrence(event, expandStart, expandEnd).map((e) => ({
            ...e.event,
            expanded_date: e.date,
          }));
        }
        return [event];
      });
    }

    return NextResponse.json({ success: true, data: events });
  } catch (error) {
    console.error("[calendar] GET unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to load calendar events" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const importCsv = searchParams.get("import_csv") === "true";
    const syncFestivals = searchParams.get("sync_festivals") === "true";

    if (syncFestivals) {
      const yearParam = searchParams.get("year");
      const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();
      const region = searchParams.get("region") || undefined;

      const result = await syncIndianFestivals(year, { region });
      return NextResponse.json({ success: true, data: result });
    }

    if (importCsv) {
      const formData = await request.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });
      }

      const csvContent = await file.text();
      const parsedEvents = parseCSV(csvContent);

      const created: CompanyCalendarEvent[] = [];
      const errors: string[] = [];

      for (const eventData of parsedEvents) {
        if (!eventData.title || !eventData.start_date) {
          errors.push("Event missing title or start_date");
          continue;
        }

        if (!ALLOWED_EVENT_TYPES.includes(eventData.event_type!)) {
          errors.push(`Invalid event type: ${eventData.event_type}`);
          continue;
        }

        const { data, error } = await supabaseAdmin
          .from("company_calendar_events")
          .insert({
            title: eventData.title,
            description: eventData.description || null,
            start_date: eventData.start_date,
            end_date: eventData.end_date || null,
            event_type: eventData.event_type,
            is_full_day: eventData.is_full_day ?? true,
            is_recurring: eventData.is_recurring ?? false,
            recurrence_rule: eventData.recurrence_rule || null,
            status: eventData.status ?? "active",
            blocks_company_work: eventData.blocks_company_work ?? true,
            start_time: eventData.start_time || null,
            end_time: eventData.end_time || null,
            location: eventData.location || null,
            organizer: eventData.organizer || null,
            created_by: admin.email || null,
          })
          .select("*")
          .single();

        if (error) {
          errors.push(`Failed to create event "${eventData.title}": ${error.message}`);
        } else {
          created.push(data as CompanyCalendarEvent);
        }
      }

      await logAdminActivity({
        adminId: admin.id,
        action: "calendar_bulk_import",
        description: `Imported ${created.length} calendar events via CSV`,
        metadata: { importedCount: created.length, errorCount: errors.length },
      });

      return NextResponse.json({
        success: true,
        data: {
          imported: created.length,
          errors: errors.length > 0 ? errors : undefined,
        },
      });
    }

    const body = await request.json();
    const {
      title,
      description,
      start_date,
      end_date,
      event_type,
      is_full_day,
      is_recurring,
      recurrence_rule,
      blocks_company_work,
      status,
      start_time,
      end_time,
      location,
      organizer,
      region,
      is_optional_holiday,
      verification_status,
      data_source_url,
    } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ success: false, error: "Title is required" }, { status: 400 });
    }

    if (!start_date || typeof start_date !== "string") {
      return NextResponse.json({ success: false, error: "Start date is required" }, { status: 400 });
    }

    if (end_date && end_date < start_date) {
      return NextResponse.json(
        { success: false, error: "End date cannot be before start date" },
        { status: 400 }
      );
    }

    if (!event_type || !ALLOWED_EVENT_TYPES.includes(event_type)) {
      return NextResponse.json({ success: false, error: "Invalid event type" }, { status: 400 });
    }

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ success: false, error: "Invalid status" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .insert({
        title: title.trim(),
        description: description?.trim() || null,
        start_date,
        end_date: end_date || null,
        event_type,
        is_full_day: is_full_day ?? true,
        is_recurring: is_recurring ?? false,
        recurrence_rule: is_recurring ? (recurrence_rule?.trim() || null) : null,
        status: status ?? "active",
        blocks_company_work: blocks_company_work ?? true,
        start_time: start_time || null,
        end_time: end_time || null,
        location: location?.trim() || null,
        organizer: organizer?.trim() || null,
        created_by: admin.email || null,
        region: region || "all-india",
        is_optional_holiday: is_optional_holiday ?? false,
        source: "manual",
        verification_status: verification_status || "verified",
        data_source_url: data_source_url || null,
      })
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/POST", query: "insert into company_calendar_events", error, context: body });
      if (error.code === "23505") {
        return NextResponse.json(
          { success: false, error: "A calendar event already exists for this date" },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: false, error: "Failed to create calendar event" }, { status: 500 });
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

    return NextResponse.json({ success: true, data: createdEvent }, { status: 201 });
  } catch (error) {
    console.error("[calendar] POST unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to create calendar event" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id || typeof id !== "string") {
      return NextResponse.json({ success: false, error: "Event ID is required" }, { status: 400 });
    }

    if (updates.end_date && updates.start_date && updates.end_date < updates.start_date) {
      return NextResponse.json(
        { success: false, error: "End date cannot be before start date" },
        { status: 400 }
      );
    }

    if (updates.event_type && !ALLOWED_EVENT_TYPES.includes(updates.event_type)) {
      return NextResponse.json({ success: false, error: "Invalid event type" }, { status: 400 });
    }

    if (updates.status && !ALLOWED_STATUSES.includes(updates.status)) {
      return NextResponse.json({ success: false, error: "Invalid status" }, { status: 400 });
    }

    const oldResult = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("id", id)
      .single();

    const oldEvent = oldResult.data as CompanyCalendarEvent | null;

    const updatePayload: Record<string, unknown> = {};

    if (updates.title !== undefined) updatePayload.title = String(updates.title).trim();
    if (updates.description !== undefined) updatePayload.description = updates.description?.trim() || null;
    if (updates.start_date !== undefined) updatePayload.start_date = updates.start_date;
    if (updates.end_date !== undefined) updatePayload.end_date = updates.end_date || null;
    if (updates.event_type !== undefined) updatePayload.event_type = updates.event_type;
    if (updates.is_full_day !== undefined) updatePayload.is_full_day = updates.is_full_day;
    if (updates.is_recurring !== undefined) updatePayload.is_recurring = updates.is_recurring;
    if (updates.recurrence_rule !== undefined) updatePayload.recurrence_rule = updates.recurrence_rule?.trim() || null;
    if (updates.status !== undefined) updatePayload.status = updates.status;
    if (updates.blocks_company_work !== undefined) updatePayload.blocks_company_work = updates.blocks_company_work;
    if (updates.start_time !== undefined) updatePayload.start_time = updates.start_time || null;
    if (updates.end_time !== undefined) updatePayload.end_time = updates.end_time || null;
    if (updates.location !== undefined) updatePayload.location = updates.location?.trim() || null;
    if (updates.organizer !== undefined) updatePayload.organizer = updates.organizer?.trim() || null;
    if (updates.region !== undefined) updatePayload.region = updates.region;
    if (updates.is_optional_holiday !== undefined) updatePayload.is_optional_holiday = updates.is_optional_holiday;
    if (updates.verification_status !== undefined) updatePayload.verification_status = updates.verification_status;

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/PUT", query: "update company_calendar_events", error });
      return NextResponse.json({ success: false, error: "Failed to update calendar event" }, { status: 500 });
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

    await supabaseAdmin.from("company_calendar_audit").insert({
      actor_id: admin.id,
      actor_email: admin.email,
      action: "UPDATE",
      entity: "company_calendar_events",
      entity_id: id,
      old_values: oldEvent,
      new_values: updatedEvent,
    });

    return NextResponse.json({ success: true, data: updatedEvent });
  } catch (error) {
    console.error("[calendar] PUT unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to update calendar event" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Event ID is required" }, { status: 400 });
    }

    const oldResult = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("id", id)
      .single();

    const oldEvent = oldResult.data as CompanyCalendarEvent | null;

    const { error } = await supabaseAdmin
      .from("company_calendar_events")
      .delete()
      .eq("id", id);

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/DELETE", query: "delete from company_calendar_events", error });
      return NextResponse.json({ success: false, error: "Failed to delete calendar event" }, { status: 500 });
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_event_deleted",
      description: `Deleted calendar event: ${oldEvent?.title || id}`,
      metadata: { eventId: id, event: oldEvent },
    });

    await supabaseAdmin.from("company_calendar_audit").insert({
      actor_id: admin.id,
      actor_email: admin.email,
      action: "DELETE",
      entity: "company_calendar_events",
      entity_id: id,
      old_values: oldEvent,
      new_values: null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[calendar] DELETE unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete calendar event" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Event ID is required" }, { status: 400 });
    }

    const { data: oldEvent } = await supabaseAdmin
      .from("company_calendar_events")
      .select("*")
      .eq("id", id)
      .single();

    const { data, error } = await supabaseAdmin
      .from("company_calendar_events")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      logSupabaseError({ table: "company_calendar_events", operation: "calendar/PATCH", query: "patch company_calendar_events", error });
      return NextResponse.json({ success: false, error: "Failed to update calendar event" }, { status: 500 });
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "calendar_event_updated",
      description: `Updated calendar event: ${(data as CompanyCalendarEvent).title}`,
      metadata: { eventId: id, oldValues: oldEvent, newValues: data },
    });

    return NextResponse.json({ success: true, data: data as CompanyCalendarEvent });
  } catch (error) {
    console.error("[calendar] PATCH unexpected error:", error);
    return NextResponse.json({ success: false, error: "Failed to update calendar event" }, { status: 500 });
  }
}
