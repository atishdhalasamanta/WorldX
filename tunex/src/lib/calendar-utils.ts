import { type CompanyCalendarEvent, type CompanyCalendarSettings, type CalendarEventType, type CalendarEventStatus, type CompanyWorkStatusResult, type MonthSummary, type WeeklyStats, type YearlyStats, type YearMonthStats, type CalendarSearchParams, type RecurrenceRule, type CalendarConflict } from "@/types";
import { normalizeTimezone, convertDateToTimezone } from "@/lib/timezone";

export { normalizeTimezone, convertDateToTimezone };

export const COMPANY_TIMEZONE = "Asia/Kolkata";

export interface ExpandedEvent {
  event: CompanyCalendarEvent;
  date: string;
  isRecurrenceInstance: boolean;
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

export function dateToIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayInCompanyTz(timezone: string = COMPANY_TIMEZONE): Date {
  return convertDateToTimezone(new Date(), timezone);
}

export function isSameDate(a: Date, b: Date, timezone?: string): boolean {
  const ta = timezone ? convertDateToTimezone(a, timezone) : a;
  const tb = timezone ? convertDateToTimezone(b, timezone) : b;
  return (
    ta.getFullYear() === tb.getFullYear() &&
    ta.getMonth() === tb.getMonth() &&
    ta.getDate() === tb.getDate()
  );
}

export function toCompanyDate(date: Date, timezone: string = COMPANY_TIMEZONE): Date {
  const converted = convertDateToTimezone(date, timezone);
  const parts = converted.toISOString().split("T")[0];
  const [y, m, d] = parts.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function startOfWeek(date: Date, weekStartDay = 0): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day < weekStartDay ? 7 : 0) + day - weekStartDay;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfWeek(date: Date, weekStartDay = 0): Date {
  const start = startOfWeek(date, weekStartDay);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return end;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const d = result.getDate();
  result.setMonth(result.getMonth() + months);
  if (result.getDate() < d) {
    result.setDate(0);
  }
  return result;
}

export function formatDate(date: Date): string {
  return dateToIso(date);
}

export function parseDate(dateString: string): Date {
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function getDayOfWeekFromAbbr(abbr: string): number | null {
  const map: Record<string, number> = {
    SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6,
  };
  return map[abbr.toUpperCase()] ?? null;
}

export function parseRecurrenceRule(rule?: string | null): RecurrenceRule | null {
  if (!rule) return null;
  try {
    const parsed = JSON.parse(rule) as Partial<RecurrenceRule>;
    if (!parsed.frequency) return null;
    return parsed as RecurrenceRule;
  } catch {
    const parts = rule.split(/[;,]/).reduce((acc: Record<string, string>, part) => {
      const [key, value] = part.split("=");
      if (key && value) {
        acc[key.trim().toUpperCase()] = value.trim();
      }
      return acc;
    }, {});

    const frequency = parts.FREQ as RecurrenceRule["frequency"] | undefined;
    if (!frequency) return null;

    const result: RecurrenceRule = {
      frequency,
      interval: parts.INTERVAL ? Number(parts.INTERVAL) : 1,
      count: parts.CCOUNT ? Number(parts.CCOUNT) : undefined,
      until: parts.UNTIL ? new Date(parts.UNTIL).toISOString().split("T")[0] : undefined,
    };

    if (parts.BYDAY) {
      result.byDay = parts.BYDAY.split(",").map((d) => d.trim());
    }
    if (parts.BYMONTHDAY) {
      result.byMonthDay = parts.BYMONTHDAY.split(",").map(Number);
    }
    if (parts.BYMONTH) {
      result.byMonth = parts.BYMONTH.split(",").map(Number);
    }
    if (parts.BYDAYOFWEEK) {
      result.byDayOfWeek = parts.BYDAYOFWEEK.split(",").map(Number);
    }
    if (parts.EXDATE) {
      result.exceptDates = parts.EXDATE.split(",").map((d) => d.trim());
    }

    return result;
  }
}

export function expandRecurrence(
  event: CompanyCalendarEvent,
  startDate: string,
  endDate: string
): ExpandedEvent[] {
  if (!event.is_recurring || !event.recurrence_rule) {
    return [{ event, date: event.start_date, isRecurrenceInstance: false }];
  }

  const rule = parseRecurrenceRule(event.recurrence_rule);
  if (!rule) {
    return [{ event, date: event.start_date, isRecurrenceInstance: false }];
  }

  const results: ExpandedEvent[] = [];
  const start = parseDate(event.start_date);
  const rangeStart = parseDate(startDate);
  const rangeEnd = parseDate(endDate);

  const maxIterations = rule.count
    ? Math.min(rule.count, 1000)
    : rule.until
      ? 1000
      : 372;

  let current = new Date(start);
  let iteration = 0;

  while (current <= rangeEnd && iteration < maxIterations) {
    if (current >= rangeStart) {
      if (!rule.exceptDates || !rule.exceptDates.includes(dateToIso(current))) {
        results.push({
          event,
          date: dateToIso(current),
          isRecurrenceInstance: iteration > 0,
        });
      }
    }

    iteration++;

    if (rule.frequency === "daily") {
      current = addDays(current, rule.interval ?? 1);
    } else if (rule.frequency === "weekly") {
      const interval = rule.interval ?? 1;
      const targetDays = rule.byDayOfWeek ?? [start.getDay()];

      for (const targetDay of targetDays) {
        const diff = targetDay - start.getDay();
        const offset = diff < 0 ? diff + 7 : diff;
        const instanceDate = addDays(current, offset + (interval - 1) * 7);

        if (instanceDate > rangeEnd) continue;
        if (instanceDate >= rangeStart && instanceDate <= rangeEnd) {
          if (!rule.exceptDates || !rule.exceptDates.includes(dateToIso(instanceDate))) {
            results.push({
              event,
              date: dateToIso(instanceDate),
              isRecurrenceInstance: true,
            });
          }
        }
      }
      current = addDays(current, interval * 7);
    } else if (rule.frequency === "monthly") {
      const interval = rule.interval ?? 1;
      current = addMonths(current, interval);
    } else if (rule.frequency === "yearly") {
      const interval = rule.interval ?? 1;
      const newYear = current.getFullYear() + interval;
      current = new Date(newYear, current.getMonth(), current.getDate());
    }

    if (rule.count && iteration >= rule.count) break;
    if (rule.until && current > parseDate(rule.until)) break;
  }

  return results;
}

export function expandAllEvents(
  events: CompanyCalendarEvent[],
  startDate: string,
  endDate: string
): ExpandedEvent[] {
  const expanded: ExpandedEvent[] = [];

  for (const event of events) {
    if (event.is_recurring && event.recurrence_rule) {
      expanded.push(...expandRecurrence(event, startDate, endDate));
    } else {
      const eventStart = event.start_date;
      const eventEnd = event.end_date ?? event.start_date;
      if (eventStart <= endDate && eventEnd >= startDate) {
        expanded.push({ event, date: event.start_date, isRecurrenceInstance: false });
      }
    }
  }

  return expanded.sort((a, b) => a.date.localeCompare(b.date));
}

export function getEventsForDate(
  date: Date,
  events: CompanyCalendarEvent[],
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  const target = toCompanyDate(date, timezone);
  const dateStr = dateToIso(target);

  const allEvents: CompanyCalendarEvent[] = [];
  const seenIds = new Set<string>();

  for (const event of events) {
    if (event.status !== "active") continue;

    if (event.is_recurring && event.recurrence_rule) {
      const expanded = expandRecurrence(event, dateStr, dateStr);
      for (const e of expanded) {
        if (e.date === dateStr && !seenIds.has(e.event.id)) {
          seenIds.add(e.event.id);
          allEvents.push(e.event);
        }
      }
    } else {
      const start = event.start_date;
      const end = event.end_date ?? event.start_date;
      if (dateStr >= start && dateStr <= end && !seenIds.has(event.id)) {
        seenIds.add(event.id);
        allEvents.push(event);
      }
    }
  }

  return allEvents;
}

export function getEventForDate(
  date: Date,
  events: CompanyCalendarEvent[],
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent | undefined {
  const eventsForDate = getEventsForDate(date, events, timezone);
  const priorityOrder: CalendarEventType[] = [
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
  return eventsForDate.sort((a, b) => {
    const aIdx = priorityOrder.indexOf(a.event_type);
    const bIdx = priorityOrder.indexOf(b.event_type);
    return aIdx - bIdx;
  })[0];
}

export function isOfficeWorkingDay(
  date: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): boolean {
  const result = getCompanyWorkStatus(date, events, settings, timezone);
  return result.status === "working";
}

export function getCompanyWorkStatus(
  date: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): CompanyWorkStatusResult {
  const event = getEventForDate(date, events, timezone);

  // Priority: HOLIDAY > WEEKEND_OFF > WORKING
  // Check active holiday first
  if (event) {
    // Check weekend first - if it's a weekend, return weekend_off regardless of event type
    const dayOfWeek = toCompanyDate(date, timezone).getDay();
    const workingDays = settings?.working_days ?? [1, 2, 3, 4, 5];
    if (!workingDays.includes(dayOfWeek)) {
      return { status: "weekend_off", event: null, settings: settings ?? null };
    }

    const { event_type, blocks_company_work } = event;

    if (event_type === "Half Day") {
      let halfDaySession: "morning" | "afternoon" | null = null;
      if (typeof event.start_time === "string" && event.start_time) {
        const [hours] = event.start_time.split(":").map(Number);
        halfDaySession = hours && hours >= 12 ? "morning" : "afternoon";
      }
      const behavior = settings?.half_day_behavior ?? "block_morning";
      if (behavior === "allow_work") {
        return { status: "working", event, settings: settings ?? null };
      }
      return { status: "half_day", event, halfDaySession: halfDaySession ?? "morning", settings: settings ?? null };
    }

    if (
      blocks_company_work &&
      (event_type === "Company Holiday" ||
        event_type === "Public Holiday" ||
        event_type === "National Holiday" ||
        event_type === "Festival Holiday")
    ) {
      return { status: "holiday", event, settings: settings ?? null };
    }

    if (event_type === "Company Event") {
      return { status: "event", event, settings: settings ?? null };
    }

    if (event_type === "Optional Holiday") {
      return { status: "working", event, settings: settings ?? null };
    }

    if (event_type === "Birthday" || event_type === "Work Anniversary") {
      return { status: "event", event, settings: settings ?? null };
    }

    if (event_type === "Announcement") {
      return { status: "event", event, settings: settings ?? null };
    }

    if (event_type === "Leave" && blocks_company_work) {
      return { status: "holiday", event, settings: settings ?? null };
    }

    return { status: "working", event, settings: settings ?? null };
  }

  // No event: check weekend
  const dayOfWeek = toCompanyDate(date, timezone).getDay();
  const workingDays = settings?.working_days ?? [1, 2, 3, 4, 5];
  if (!workingDays.includes(dayOfWeek)) {
    return { status: "weekend_off", event: null, settings: settings ?? null };
  }
  return { status: "working", event: null, settings: settings ?? null };
}

export function isCompanyHoliday(
  date: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): boolean {
  return getCompanyWorkStatus(date, events, settings, timezone).status === "holiday";
}

export function isWorkingDay(
  date: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): boolean {
  return getCompanyWorkStatus(date, events, settings, timezone).status === "working";
}

export function isHalfDay(
  date: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): boolean {
  return getCompanyWorkStatus(date, events, settings, timezone).status === "half_day";
}

export function getEventsForMonth(
  year: number,
  month: number,
  events: CompanyCalendarEvent[],
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const startStr = dateToIso(toCompanyDate(monthStart, timezone));
  const endStr = dateToIso(toCompanyDate(monthEnd, timezone));

  return Array.from(
    new Set(
      expandAllEvents(events, startStr, endStr).map((e) => e.event.id)
    )
  )
    .map((id) => events.find((e) => e.id === id)!)
    .filter(Boolean);
}

export function getUpcomingEvents(
  events: CompanyCalendarEvent[],
  limit = 5,
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  const today = toCompanyDate(new Date(), timezone);
  today.setHours(0, 0, 0, 0);
  const todayStr = dateToIso(today);

  const upcoming: CompanyCalendarEvent[] = [];
  const seenIds = new Set<string>();

  for (const event of events) {
    if (event.status !== "active") continue;

    if (event.is_recurring && event.recurrence_rule) {
      const expanded = expandRecurrence(event, todayStr, `${today.getFullYear() + 2}-12-31`);
      for (const e of expanded) {
        const eventDate = parseDate(e.date);
        if (eventDate >= today && !seenIds.has(e.event.id)) {
          seenIds.add(e.event.id);
          upcoming.push(e.event);
        }
      }
    } else {
      const start = event.start_date;
      if (start >= todayStr && !seenIds.has(event.id)) {
        seenIds.add(event.id);
        upcoming.push(event);
      }
    }
  }

  return upcoming
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
    .slice(0, limit);
}

export function getDaysRemaining(dateString: string, timezone: string = COMPANY_TIMEZONE): number {
  const today = toCompanyDate(new Date(), timezone);
  today.setHours(0, 0, 0, 0);
  const target = parseDate(dateString);
  const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function getMonthSummary(
  year: number,
  month: number,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): MonthSummary {
  const monthEnd = new Date(year, month + 1, 0);
  const daysInMonth = monthEnd.getDate();

  const workingDaysSet = new Set(settings?.working_days ?? [1, 2, 3, 4, 5]);
  let workingDays = 0;
  let holidays = 0;
  let halfDays = 0;
  let companyEvents = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const event = getEventForDate(date, events, timezone);

    if (!event) {
      const companyDay = toCompanyDate(date, timezone).getDay();
      if (workingDaysSet.has(companyDay)) {
        workingDays++;
      }
      continue;
    }

    const { status } = getCompanyWorkStatus(date, events, settings, timezone);

    if (status === "holiday") {
      holidays++;
    } else if (status === "half_day") {
      halfDays++;
    } else if (status === "event") {
      companyEvents++;
    } else {
      const companyDay = toCompanyDate(date, timezone).getDay();
      if (workingDaysSet.has(companyDay)) {
        workingDays++;
      }
    }
  }

  const totalCalendarDays = daysInMonth;
  const workingDayPercentage = totalCalendarDays > 0
    ? Math.round((workingDays / totalCalendarDays) * 100)
    : 0;

  return {
    workingDays,
    holidays,
    halfDays,
    companyEvents,
    totalDays: daysInMonth,
    workingDayPercentage,
  };
}

export function getWeeklyStats(
  weekStart: Date,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): WeeklyStats {
  const workingDaysSet = new Set(settings?.working_days ?? [1, 2, 3, 4, 5]);
  let workingDays = 0;
  let holidays = 0;
  let halfDays = 0;
  let eventCount = 0;

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const { status } = getCompanyWorkStatus(date, events, settings, timezone);

    if (status === "holiday") {
      holidays++;
    } else if (status === "half_day") {
      halfDays++;
    } else if (status === "event") {
      eventCount++;
    } else if (workingDaysSet.has(date.getDay())) {
      workingDays++;
    }
  }

  return {
    weekStart: dateToIso(toCompanyDate(weekStart, timezone)),
    workingDays,
    holidays,
    halfDays,
    events: eventCount,
  };
}

export function getYearlyStats(
  year: number,
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): YearlyStats {
  const months: YearMonthStats[] = [];
  let totalWorkingDays = 0;
  let totalHolidays = 0;
  let totalHalfDays = 0;
  let totalEvents = 0;

  for (let month = 0; month < 12; month++) {
    const summary = getMonthSummary(year, month, events, settings, timezone);
    const monthStats: YearMonthStats = {
      month,
      year,
      workingDays: summary.workingDays,
      holidays: summary.holidays,
      halfDays: summary.halfDays,
      events: summary.companyEvents,
      totalDays: summary.totalDays,
      workingDayPercentage: summary.workingDayPercentage,
    };
    months.push(monthStats);
    totalWorkingDays += summary.workingDays;
    totalHolidays += summary.holidays;
    totalHalfDays += summary.halfDays;
    totalEvents += summary.companyEvents;
  }

  return {
    year,
    months,
    totalWorkingDays,
    totalHolidays,
    totalHalfDays,
    totalEvents,
  };
}

export function detectConflicts(events: CompanyCalendarEvent[]): CalendarConflict[] {
  const conflicts: CalendarConflict[] = [];
  const eventsByDate = new Map<string, CompanyCalendarEvent[]>();

  for (const event of events) {
    if (event.status !== "active") continue;

    if (event.is_recurring && event.recurrence_rule) {
      const expanded = expandRecurrence(
        event,
        "1900-01-01",
        "2100-12-31"
      );
      const seenDates = new Set<string>();
      for (const e of expanded) {
        if (seenDates.has(e.date)) continue;
        seenDates.add(e.date);
        if (!eventsByDate.has(e.date)) {
          eventsByDate.set(e.date, []);
        }
        eventsByDate.get(e.date)!.push(e.event);
      }
    } else {
      const start = event.start_date;
      const end = event.end_date ?? event.start_date;
      for (let d = parseDate(start); d <= parseDate(end); d = addDays(d, 1)) {
        const dateStr = dateToIso(d);
        if (!eventsByDate.has(dateStr)) {
          eventsByDate.set(dateStr, []);
        }
        eventsByDate.get(dateStr)!.push(event);
      }
    }
  }

  for (const [date, dateEvents] of eventsByDate) {
    if (dateEvents.length > 1) {
      const hasConflict = dateEvents.some((e, idx) =>
        dateEvents.some((e2, jdx) => {
          if (idx === jdx) return false;
          const bothBlockWork = e.blocks_company_work && e2.blocks_company_work;
          return bothBlockWork;
        })
      );

      if (hasConflict) {
        conflicts.push({
          date,
          conflictingEvents: dateEvents,
          message: `Multiple work-blocking events on ${date}`,
        });
      }
    }
  }

  return conflicts;
}

export function searchEvents(
  events: CompanyCalendarEvent[],
  params: CalendarSearchParams,
  _timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  let results = events;

  if (params.query) {
    const queryLower = params.query.toLowerCase();
    results = results.filter(
      (e) =>
        e.title.toLowerCase().includes(queryLower) ||
        (e.description?.toLowerCase().includes(queryLower) ?? false) ||
        (e.event_type.toLowerCase().includes(queryLower) ?? false) ||
        (e.location?.toLowerCase().includes(queryLower) ?? false)
    );
  }

  if (params.eventTypes && params.eventTypes.length > 0) {
    results = results.filter((e) => params.eventTypes!.includes(e.event_type));
  }

  if (params.status) {
    results = results.filter((e) => e.status === params.status);
  }

  if (!params.includeInactive) {
    results = results.filter((e) => e.status === "active");
  }

  if (params.startDate && params.endDate) {
    const expanded = expandAllEvents(results, params.startDate, params.endDate);
    const seenIds = new Set<string>();
    const filtered: CompanyCalendarEvent[] = [];
    for (const e of expanded) {
      if (!seenIds.has(e.event.id)) {
        seenIds.add(e.event.id);
        filtered.push(e.event);
      }
    }
    results = filtered;
  } else if (params.startDate) {
    results = results.filter((e) => e.start_date >= params.startDate!);
  } else if (params.endDate) {
    results = results.filter((e) => (e.end_date ?? e.start_date) <= params.endDate!);
  }

  return results.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
}

export const EVENT_TYPE_COLORS: Record<string, string> = {
  "Public Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Company Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Festival Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "National Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Religious Festival": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "Regional Festival": "bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30",
  "Important Reminder": "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  "Optional Holiday": "bg-sky-500/20 text-sky-400 border-sky-500/30",
  "Half Day": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "Company Event": "bg-rose-500/20 text-rose-400 border-rose-500/30",
  Birthday: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  "Work Anniversary": "bg-purple-500/20 text-purple-400 border-purple-500/30",
  Announcement: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  Leave: "bg-orange-500/20 text-orange-400 border-orange-500/30",
};

export const EVENT_TYPE_BADGE_COLORS: Record<string, string> = {
  "Public Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Company Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Festival Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "National Holiday": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Religious Festival": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "Regional Festival": "bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30",
  "Important Reminder": "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  "Optional Holiday": "bg-sky-500/20 text-sky-400 border-sky-500/30",
  "Half Day": "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "Company Event": "bg-rose-500/20 text-rose-400 border-rose-500/30",
  Birthday: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  "Work Anniversary": "bg-purple-500/20 text-purple-400 border-purple-500/30",
  Announcement: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  Leave: "bg-orange-500/20 text-orange-400 border-orange-500/30",
};

export const EVENT_TYPE_ICONS: Record<string, string> = {
  "Public Holiday": "",
  "Company Holiday": "",
  "Festival Holiday": "",
  "National Holiday": "",
  "Religious Festival": "",
  "Regional Festival": "",
  "Important Reminder": "",
  "Optional Holiday": "",
  "Half Day": "",
  "Company Event": "",
  Birthday: "",
  "Work Anniversary": "",
  Announcement: "",
  Leave: "",
};

export function getEventColor(eventType: string): string {
  return EVENT_TYPE_COLORS[eventType] ?? "bg-gray-500/20 text-gray-400 border-gray-500/30";
}

export function getEventIcon(eventType: string): string {
  return EVENT_TYPE_ICONS[eventType] ?? "📅";
}

export function formatDateRange(
  startDate: string,
  endDate?: string | null,
  _isFullDay: boolean = true
): string {
  const start = parseDate(startDate);
  const startStr = start.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  if (!endDate || endDate === startDate) {
    return startStr;
  }

  const end = parseDate(endDate);
  const endStr = end.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  if (startStr.includes(endStr)) {
    return startStr;
  }

  if (start.getFullYear() !== end.getFullYear()) {
    const startFull = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${startFull} – ${endStr}`;
  }

  return `${startStr} – ${endStr}`;
}

export function isHalfDayMorning(event: CompanyCalendarEvent): boolean {
  if (event.start_time && typeof event.start_time === "string") {
    const [hours] = event.start_time.split(":").map(Number);
    return hours < 12;
  }
  return true;
}

export function getHalfDayTimeWindow(
  event: CompanyCalendarEvent,
  session: "morning" | "afternoon"
): { start: string; end: string } {
  const start = event.start_time || "00:00";
  const end = event.end_time || "23:59";

  if (session === "morning") {
    return { start, end: end };
  }
  return { start, end };
}

export function generateICS(
  events: CompanyCalendarEvent[],
  timezone: string = COMPANY_TIMEZONE
): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TuneX//Company Calendar//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-TIMEZONE:${timezone}`,
  ];

  for (const event of events) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${event.id}@tunex`);
    lines.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`);

    const start = new Date(`${event.start_date}T${event.start_time || "00:00:00"}`);
    const startStr = start.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    lines.push(`DTSTART:${startStr}`);

    if (event.end_date) {
      const end = new Date(`${event.end_date}T${event.end_time || "23:59:00"}`);
      const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
      lines.push(`DTEND:${endStr}`);
    }

    lines.push(`SUMMARY:${event.title}`);
    if (event.description) lines.push(`DESCRIPTION:${event.description}`);
    if (event.location) lines.push(`LOCATION:${event.location}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function generateCSV(events: CompanyCalendarEvent[]): string {
  const headers = [
    "ID",
    "Title",
    "Description",
    "Start Date",
    "End Date",
    "Event Type",
    "Is Full Day",
    "Is Recurring",
    "Recurrence Rule",
    "Status",
    "Blocks Company Work",
    "Start Time",
    "End Time",
    "Location",
    "Organizer",
    "Created By",
    "Created At",
    "Updated At",
  ];

  const rows = events.map((e) =>
    [
      e.id,
      `"${(e.title || "").replace(/"/g, '""')}"`,
      `"${(e.description || "").replace(/"/g, '""')}"`,
      e.start_date,
      e.end_date || "",
      e.event_type,
      e.is_full_day,
      e.is_recurring,
      e.recurrence_rule || "",
      e.status,
      e.blocks_company_work,
      e.start_time || "",
      e.end_time || "",
      e.location || "",
      e.organizer || "",
      e.created_by || "",
      e.created_at,
      e.updated_at,
    ].join(",")
  );

  return [headers.join(","), ...rows].join("\r\n");
}

export function parseCSV(csv: string): Partial<CompanyCalendarEvent>[] {
  const lines = csv.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];

  const parseValue = (val: string): string => {
    val = val.trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      return val.slice(1, -1).replace(/""/g, '"');
    }
    return val;
  };

  const headers = lines[0]!.split(",").map((h) => parseValue(h).toLowerCase().replace(/\s+/g, "_"));

  const results: Partial<CompanyCalendarEvent>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i]!.split(",").map(parseValue);
    const obj: Record<string, unknown> = {};

    headers.forEach((header, idx) => {
      if (values[idx] !== undefined) {
        obj[header] = values[idx];
      }
    });

    if (obj.title && obj.start_date) {
      results.push({
        id: (obj.id as string) || undefined,
        title: obj.title as string,
        description: (obj.description as string) || null,
        start_date: obj.start_date as string,
        end_date: (obj.end_date as string) || null,
        event_type: obj.event_type as CalendarEventType,
        is_full_day: obj.is_full_day === "true" || obj.is_full_day === true,
        is_recurring: obj.is_recurring === "true" || obj.is_recurring === true,
        recurrence_rule: (obj.recurrence_rule as string) || null,
        status: (obj.status as CalendarEventStatus) || "active",
        blocks_company_work: obj.blocks_company_work === "true" || obj.blocks_company_work === true,
        start_time: (obj.start_time as string) || null,
        end_time: (obj.end_time as string) || null,
        location: (obj.location as string) || null,
        organizer: (obj.organizer as string) || null,
        created_by: (obj.created_by as string) || null,
        created_at: (obj.created_at as string) || undefined,
        updated_at: (obj.updated_at as string) || undefined,
      } as Partial<CompanyCalendarEvent>);
    }
  }

  return results;
}

export function getTodayCompanyStatus(
  events: CompanyCalendarEvent[],
  settings?: CompanyCalendarSettings | null,
  timezone: string = COMPANY_TIMEZONE
): CompanyWorkStatusResult {
  const today = toCompanyDate(new Date(), timezone);
  return getCompanyWorkStatus(today, events, settings, timezone);
}

export function getUpcomingHolidays(
  events: CompanyCalendarEvent[],
  limit = 5,
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  const holidayTypes: CalendarEventType[] = [
    "Public Holiday",
    "Company Holiday",
    "Festival Holiday",
    "National Holiday",
  ];

  return getUpcomingEvents(events, 100, timezone)
    .filter((e) => holidayTypes.includes(e.event_type))
    .slice(0, limit);
}

export function getBirthdayAndAnniversaryEvents(
  events: CompanyCalendarEvent[],
  profileData: {
    date_of_birth?: string | null;
    joining_date?: string | null;
    full_name: string;
  }[],
  currentDate: Date = new Date(),
  timezone: string = COMPANY_TIMEZONE
): CompanyCalendarEvent[] {
  const companyDate = toCompanyDate(currentDate, timezone);
  const month = companyDate.getMonth();
  const day = companyDate.getDate();

  const generated: CompanyCalendarEvent[] = [];

  for (const profile of profileData) {
    if (profile.date_of_birth) {
      const dob = parseDate(profile.date_of_birth);
      if (dob.getMonth() === month && dob.getDate() === day) {
        generated.push({
          id: `birthday-${profile.full_name}-${profile.date_of_birth}`,
          title: `${profile.full_name}'s Birthday`,
          description: "Employee birthday celebration",
          start_date: dateToIso(companyDate),
          end_date: dateToIso(companyDate),
          event_type: "Birthday",
          is_full_day: true,
          is_recurring: true,
          recurrence_rule: '{"frequency":"yearly"}',
          status: "active",
          blocks_company_work: false,
          created_by: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }

    if (profile.joining_date) {
      const joining = parseDate(profile.joining_date);
      if (joining.getMonth() === month && joining.getDate() === day) {
        const years = companyDate.getFullYear() - joining.getFullYear();
        generated.push({
          id: `anniversary-${profile.full_name}-${profile.joining_date}`,
          title: `${profile.full_name}'s Work Anniversary`,
          description: `${years} year${years !== 1 ? "s" : ""} at the company`,
          start_date: dateToIso(companyDate),
          end_date: dateToIso(companyDate),
          event_type: "Work Anniversary",
          is_full_day: true,
          is_recurring: true,
          recurrence_rule: '{"frequency":"yearly"}',
          status: "active",
          blocks_company_work: false,
          created_by: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }
  }

  return [...events, ...generated];
}

export function getCalendarDays(
  year: number,
  month: number,
  _timezone: string = COMPANY_TIMEZONE
): Date[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days: Date[] = [];

  const startDay = firstDay.getDay();
  for (let i = startDay - 1; i >= 0; i--) {
    days.push(new Date(year, month, -i));
  }

  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push(new Date(year, month, d));
  }

  const remaining = 7 - (days.length % 7);
  if (remaining < 7) {
    for (let i = 1; i <= remaining; i++) {
      days.push(new Date(year, month + 1, i));
    }
  }

  return days;
}

export const DEFAULT_COMPANY_SETTINGS: CompanyCalendarSettings = {
  id: "",
  key: "default",
  timezone: "Asia/Kolkata",
  working_days: [1, 2, 3, 4, 5],
  work_start_time: "09:00",
  work_end_time: "18:00",
  half_day_morning_cutoff: "13:00",
  holiday_behavior: "block_work",
  half_day_behavior: "block_morning",
  created_at: "",
  updated_at: "",
};

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getMonthName(month: number): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return months[month] ?? "Unknown";
}

export function get_short_month_name(month: number): string {
  return getMonthName(month).slice(0, 3);
}