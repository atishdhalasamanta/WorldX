"use client";

import { addDays, format, isToday } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarIcon, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { CompanyCalendarEvent, CompanyCalendarSettings } from "@/types";
import { getEventsForDate, EVENT_TYPE_COLORS, COMPANY_TIMEZONE } from "@/lib/calendar-utils";

interface DayViewProps {
  day: Date;
  events: CompanyCalendarEvent[];
  onDayChange: (date: Date) => void;
  onToday: () => void;
  onEventClick: (event: CompanyCalendarEvent, date: Date) => void;
  settings?: CompanyCalendarSettings | null;
}

export default function DayView({
  day,
  events,
  onDayChange,
  onToday,
  onEventClick,
  settings,
}: DayViewProps) {
  const timezone = settings?.timezone ?? COMPANY_TIMEZONE;
  const dayEvents = getEventsForDate(day, events, timezone);
  const allDayEvents = dayEvents.filter((e) => e.is_full_day);
  const timedEvents = dayEvents.filter((e) => !e.is_full_day && e.start_time);

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              Day View
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              {format(day, "EEEE, MMMM d, yyyy")}
              {isToday(day) && " (Today)"}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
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
              onClick={() => onDayChange(addDays(day, -1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onDayChange(addDays(day, 1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {allDayEvents.length > 0 && (
          <div>
            <h3 className="text-xs font-medium text-violet-300/70 uppercase tracking-wider mb-2">
              All-day Events
            </h3>
            <div className="space-y-2">
              {allDayEvents.map((event) => {
                const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
                return (
                  <div
                    key={event.id}
                    onClick={() => onEventClick(event, day)}
                    className={`rounded-lg p-3 cursor-pointer transition-all hover:scale-[1.02] border ${colorClass}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-tx-heading">{event.title}</span>
                      {event.start_time && (
                        <span className="text-xs text-violet-300/50">{event.start_time}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {timedEvents.length > 0 ? (
          <div>
            <h3 className="text-xs font-medium text-violet-300/70 uppercase tracking-wider mb-2">
              Scheduled Events
            </h3>
            <div className="space-y-2">
              {timedEvents
                .sort((a, b) => (a.start_time || "").localeCompare(b.start_time || ""))
                .map((event) => {
                  const colorClass = EVENT_TYPE_COLORS[event.event_type] || "";
                  return (
                    <div
                      key={event.id}
                      onClick={() => onEventClick(event, day)}
                      className={`rounded-lg p-3 cursor-pointer transition-all border-l-4 ${colorClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-tx-heading truncate">{event.title}</p>
                          <p className="text-xs text-violet-300/70 line-clamp-1">
                            {event.event_type}
                            {event.region && event.region !== "all-india" && ` · ${event.region}`}
                            {event.is_optional_holiday && " · Optional Holiday"}
                          </p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <div className="flex items-center gap-1 text-xs text-violet-300/50">
                            <Clock className="w-3 h-3" />
                            <span>{event.start_time}</span>
                            {event.end_time && <span> - {event.end_time}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : (
          timedEvents.length === 0 && allDayEvents.length === 0 && (
            <div className="text-center py-12">
              <Clock className="w-8 h-8 mx-auto mb-2 text-violet-300/50" />
              <p className="text-sm text-violet-300/70">No events scheduled for this day</p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
}
