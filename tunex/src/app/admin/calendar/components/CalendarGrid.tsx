"use client";

import { useMemo, useState } from "react";
import { format, isSameMonth, isSameDay, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getEventForDate, getCompanyWorkStatus, getEventColor, COMPANY_TIMEZONE } from "@/lib/calendar-utils";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";

interface CalendarGridProps {
  events: CompanyCalendarEvent[];
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  onToday: () => void;
  onEventClick: (event: CompanyCalendarEvent, date: Date) => void;
  settings?: CompanyCalendarSettings | null;
}

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarGrid({
  events,
  currentMonth,
  onMonthChange,
  onToday,
  onEventClick,
  settings,
}: CalendarGridProps) {
  const [viewYear, setViewYear] = useState(currentMonth.getFullYear());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = useMemo(() => {
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [calendarStart, calendarEnd]);

const today = useMemo(() => new Date(), []);

  const years = useMemo(() => {
    const current = today.getFullYear();
    return [current - 1, current, current + 1, current + 2];
  }, [today]);

  const handleYearChange = (year: number) => {
    const newDate = new Date(year, currentMonth.getMonth(), 1);
    onMonthChange(newDate);
    setViewYear(year);
  };

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              Company Calendar
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              {format(currentMonth, "MMMM yyyy")} · Timezone: {settings?.timezone ?? COMPANY_TIMEZONE}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={viewYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="h-8 rounded-md border border-violet-500/20 bg-violet-950/40 px-2 text-xs text-tx-primary"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={onToday}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onMonthChange(subMonths(currentMonth, 1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onMonthChange(addMonths(currentMonth, 1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-px bg-violet-500/10 rounded-lg overflow-hidden border border-violet-500/20">
          {WEEK_DAYS.map((day) => (
            <div
              key={day}
              className="bg-violet-950/60 p-2.5 text-center text-xs font-medium text-violet-300/70"
            >
              {day}
            </div>
          ))}
          {days.map((day) => {
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isToday = isSameDay(day, today);
            const dateKey = format(day, "yyyy-MM-dd");
            const event = getEventForDate(day, events, settings?.timezone ?? COMPANY_TIMEZONE);
            const workStatus = getCompanyWorkStatus(day, events, settings, settings?.timezone ?? COMPANY_TIMEZONE);
            const isWeekend = workStatus.status === "weekend_off";

            const statusLabel = isWeekend
              ? "Weekend Off"
              : workStatus.status === "holiday"
                ? "Office Holiday"
                : workStatus.status === "half_day"
                  ? "Half Day"
                  : workStatus.status === "event"
                    ? "Company Event"
                    : "Working Day";

            const statusColor = isWeekend
              ? "text-rose-400"
              : workStatus.status === "holiday"
                ? "text-emerald-400"
                : workStatus.status === "half_day"
                  ? "text-amber-400"
                  : workStatus.status === "event"
                    ? "text-rose-400"
                    : "text-cyan-400";

            return (
              <div
                key={dateKey}
                className="relative flex flex-col gap-1 p-2 min-h-[80px] transition-colors cursor-pointer group"
                onMouseEnter={() => {}}
                onMouseLeave={() => {}}
                onClick={() => onEventClick(event!, day)}
              >
                <span
                  className={cn(
                    "text-sm font-medium",
                    isToday
                      ? "flex items-center justify-center w-7 h-7 rounded-full bg-cyan-600 text-tx-primary"
                      : isCurrentMonth
                        ? isWeekend
                          ? "text-violet-300/40"
                          : "text-tx-primary"
                        : "text-violet-300/30"
                  )}
                >
                  {format(day, "d")}
                </span>

                {isCurrentMonth && (
                  <div className="mt-0.5 w-full space-y-0.5">
                    {isWeekend && !event && (
                      <div className="text-[9px] text-rose-400/70 font-medium">Weekend Off</div>
                    )}
                    {event && (
                      <div className="space-y-0.5">
                        <div
                          className={cn(
                            "flex items-center gap-1 rounded-md px-1 py-0.5 text-[10px] leading-tight truncate",
                            getEventColor(event.event_type)
                          )}
                          title={event.title}
                        >
                          <span className="truncate">{event.title}</span>
                        </div>
                        {isWeekend && (
                          <div className="text-[9px] text-rose-400/70 font-medium pl-1">Weekend Off</div>
                        )}
                        {workStatus.status === "holiday" && (
                          <div className="text-[9px] text-emerald-400/70 font-medium pl-1">Office Holiday</div>
                        )}
                      </div>
                    )}
                    {!event && !isWeekend && (
                      <div className={cn("text-[9px] font-medium", statusColor)}>
                        {statusLabel}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-violet-300/70">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-emerald-500/30" />
            <span>Office Holiday</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-rose-500/30" />
            <span>Weekend Off</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-amber-500/30" />
            <span>Half Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-cyan-500/30" />
            <span>Working Day</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
