"use client";

import { useMemo } from "react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, startOfWeek, endOfWeek } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon, CircleDot, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CompanyCalendarEvent } from "@/types";
import { EVENT_TYPE_COLORS, getEventForDate } from "@/lib/calendar-utils";

interface CalendarToolbarProps {
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  onToday: () => void;
  events: CompanyCalendarEvent[];
}

export default function CalendarToolbar({ currentMonth, onMonthChange, onToday, events }: CalendarToolbarProps) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const eventDays = useMemo(() => {
    const map = new Map<string, CompanyCalendarEvent>();
    days.forEach((day) => {
      const event = getEventForDate(day, events);
      if (event) {
        map.set(format(day, "yyyy-MM-dd"), event);
      }
    });
    return map;
  }, [days, events]);

  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
              {format(currentMonth, "MMMM yyyy")}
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
              onClick={() => onMonthChange(subMonths(currentMonth, 1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => onMonthChange(addMonths(currentMonth, 1))}
              className="border-violet-500/20 hover:bg-violet-950/30 text-tx-primary"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <div className="flex items-center gap-1.5">
            <CircleDot className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs text-violet-300/70">Holiday</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CircleDot className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs text-violet-300/70">Half Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CircleDot className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-xs text-violet-300/70">Company Event</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-px bg-violet-500/10 rounded-lg overflow-hidden border border-violet-500/20">
          {weekDays.map((day) => (
            <div
              key={day}
              className="bg-violet-950/60 p-2 text-center text-xs font-medium text-violet-300/70"
            >
              {day}
            </div>
          ))}
          {days.map((day) => {
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isToday = isSameDay(day, new Date());
            const dateKey = format(day, "yyyy-MM-dd");
            const event = eventDays.get(dateKey);
            const eventColor = event ? EVENT_TYPE_COLORS[event.event_type] || "" : "";

            return (
              <div
                key={dateKey}
                className={`relative flex flex-col items-center justify-center p-1.5 min-h-[60px] transition-colors ${
                  isCurrentMonth ? "bg-violet-950/20" : "bg-violet-950/5 text-violet-300/30"
                } ${isToday ? "ring-1 ring-inset ring-cyan-500/50" : ""}`}
              >
                <span
                  className={`text-sm ${
                    isToday
                      ? "flex items-center justify-center w-7 h-7 rounded-full bg-cyan-600 text-tx-primary font-bold"
                      : isCurrentMonth
                        ? "text-tx-primary"
                        : "text-violet-300/30"
                  }`}
                >
                  {format(day, "d")}
                </span>
                {event && isCurrentMonth && (
                  <div className="mt-1 w-full">
                    <span
                      className={`block truncate rounded-md px-1 py-0.5 text-[10px] leading-tight ${eventColor}`}
                      title={event.title}
                    >
                      {event.title}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
